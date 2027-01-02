const test = require('node:test');
const assert = require('node:assert/strict');
const Durable = require('../durable-store.js');

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    dump() { return Object.fromEntries(map); },
  };
}

function makeFakeIndexedDB() {
  const stores = new Map();
  let lastTxOptions = null;
  let forceFailPut = false;
  let putCount = 0;

  function makeReq(executor) {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null };
    queueMicrotask(() => {
      try {
        executor(req);
      } catch (err) {
        req.error = err;
        req.onerror?.({ target: req });
      }
    });
    return req;
  }

  return {
    get lastTxOptions() { return lastTxOptions; },
    get putCount() { return putCount; },
    setForceFailPut(v) { forceFailPut = v; },
    seed(storeName, obj) {
      const m = stores.get(storeName) || new Map();
      m.set(obj.key, structuredClone(obj));
      stores.set(storeName, m);
    },
    readRaw(storeName, key) {
      const m = stores.get(storeName);
      return m ? structuredClone(m.get(key) || null) : null;
    },
    open() {
      const req = { result: null, error: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: name => stores.has(name) },
          createObjectStore(name) {
            if (!stores.has(name)) stores.set(name, new Map());
          },
          close() {},
          transaction(storeName, mode, options) {
            lastTxOptions = { mode, options };
            const m = stores.get(storeName) || new Map();
            const tx = { error: null, oncomplete: null, onerror: null, onabort: null };
            let ops = 0;
            let aborted = false;
            const settleComplete = () => {
              if (!aborted && ops === 0) queueMicrotask(() => { if (!aborted) tx.oncomplete?.(); });
            };
            tx.abort = () => {
              aborted = true;
              queueMicrotask(() => tx.onabort?.());
            };
            tx.objectStore = () => ({
              get(key) {
                ops++;
                return makeReq(r => {
                  r.result = m.has(key) ? structuredClone(m.get(key)) : undefined;
                  r.onsuccess?.({ target: r });
                  ops--;
                  settleComplete();
                });
              },
              put(value) {
                ops++;
                putCount++;
                queueMicrotask(() => {
                  if (aborted) { ops--; return; }
                  if (forceFailPut) {
                    aborted = true;
                    tx.error = new Error('quota_exceeded');
                    ops--;
                    tx.onerror?.({ target: tx });
                    return;
                  }
                  m.set(value.key, structuredClone(value));
                  ops--;
                  settleComplete();
                });
              },
            });
            return tx;
          },
        };
        req.result = db;
        req.onupgradeneeded?.({ target: req });
        req.onsuccess?.({ target: req });
      });
      return req;
    },
  };
}

const KEY = 'forja.academia.v1';
const DRAFT_KEY = 'forja.academia.draft.v1';
const JOURNAL_KEY = 'forja.academia.unilateral-transaction.v1';

test('strict durability option and monotonic sequence are used on commits', async () => {
  const storage = makeMemoryStorage();
  const idb = makeFakeIndexedDB();
  const d = Durable.create({ indexedDB: idb, storage });

  const v1 = JSON.stringify({ version: 1, sessions: [{ id: 's1' }] });
  const v2 = JSON.stringify({ version: 1, sessions: [{ id: 's1' }, { id: 's2' }] });
  const [r1, r2] = await Promise.all([d.commit(KEY, v1), d.commit(KEY, v2)]);
  await d.whenCommitted();

  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r1.seq, 1);
  assert.equal(r2.seq, 2);
  assert.deepEqual(idb.lastTxOptions, { mode: 'readwrite', options: { durability: 'strict' } });
  assert.equal(idb.readRaw('kv', KEY).value, v2);
  assert.equal(d.status().durableMode, 'strict');
  assert.equal(d.status().pending, 0);
});

test('reconcile restores newer IDB write after abrupt kill dropped localStorage flush', async () => {
  const v1 = JSON.stringify({ version: 1, sessions: [] });
  const v2 = JSON.stringify({ version: 1, sessions: [{ id: 'muay-block-1' }] });
  const idb = makeFakeIndexedDB();
  const storage1 = makeMemoryStorage({ [KEY]: v1 });
  const d1 = Durable.create({ indexedDB: idb, storage: storage1 });
  await d1.commit(KEY, v1);
  await d1.whenCommitted();
  // Snapshot flushed state before abrupt kill drops the second write in localStorage
  const flushedSnapshot = storage1.dump();
  await d1.commit(KEY, v2);
  await d1.whenCommitted();

  const afterKillStorage = makeMemoryStorage(flushedSnapshot);
  const d2 = Durable.create({ indexedDB: idb, storage: afterKillStorage });
  const res = await d2.reconcile(afterKillStorage);
  assert.equal(res.ok, true);
  assert.deepEqual(res.restored, [KEY]);
  assert.equal(afterKillStorage.getItem(KEY), v2);

  // Subsequent commit continues monotonically past seq 2
  const v3 = JSON.stringify({ version: 1, sessions: [{ id: 'muay-block-1' }, { id: 'muay-block-2' }] });
  const r3 = await d2.commit(KEY, v3);
  assert.equal(r3.seq, 3);
});

test('reconcile recovers first write on empty localStorage after kill at 0 ms', async () => {
  const v1 = JSON.stringify({ version: 1, muay: { draft: { activities: [{ id: 'a1' }] } } });
  const idb = makeFakeIndexedDB();
  const d1 = Durable.create({ indexedDB: idb, storage: makeMemoryStorage() });
  await d1.commit(KEY, v1);

  const emptyAfterKill = makeMemoryStorage();
  const d2 = Durable.create({ indexedDB: idb, storage: emptyAfterKill });
  const res = await d2.reconcile(emptyAfterKill);
  assert.equal(res.ok, true);
  assert.deepEqual(res.restored, [KEY]);
  assert.equal(emptyAfterKill.getItem(KEY), v1);
});

test('reconcile respects direct external localStorage edits and corrupt injection', async () => {
  const v1 = JSON.stringify({ version: 1, sessions: [] });
  const v2 = JSON.stringify({ version: 1, sessions: [{ id: 'newer' }] });
  const idb = makeFakeIndexedDB();
  const storage = makeMemoryStorage();
  const d1 = Durable.create({ indexedDB: idb, storage });
  await d1.commit(KEY, v1);
  const flushed = storage.dump();
  await d1.commit(KEY, v2);

  // External process overwrote KEY with corrupt JSON without touching meta
  const tampered = makeMemoryStorage({ ...flushed, [KEY]: '{corrupt' });
  const d2 = Durable.create({ indexedDB: idb, storage: tampered });
  const res = await d2.reconcile(tampered);
  assert.equal(res.ok, true);
  assert.deepEqual(res.restored, []);
  assert.deepEqual(res.skipped, [KEY]);
  assert.equal(tampered.getItem(KEY), '{corrupt');
});

test('discard tombstone prevents draft resurrection after abrupt kill', async () => {
  const draft = JSON.stringify({ version: 1, savedAt: '2027-01-01T12:00:00Z', draft: { planId: 'A', entries: {} } });
  const idb = makeFakeIndexedDB();
  const storage = makeMemoryStorage({ [DRAFT_KEY]: draft });
  const d1 = Durable.create({ indexedDB: idb, storage });
  await d1.commit(DRAFT_KEY, draft);
  const beforeDiscard = storage.dump();
  storage.removeItem(DRAFT_KEY);
  await d1.commit(DRAFT_KEY, null);

  // Kill reverted localStorage back to before discard
  const afterKill = makeMemoryStorage(beforeDiscard);
  const d2 = Durable.create({ indexedDB: idb, storage: afterKill });
  const res = await d2.reconcile(afterKill);
  assert.equal(res.ok, true);
  assert.deepEqual(res.restored, [DRAFT_KEY]);
  assert.equal(afterKill.getItem(DRAFT_KEY), null);
});

test('corrupt IDB payload and delete tombstone on main archive are safely skipped', async () => {
  const idb = makeFakeIndexedDB();
  const storage = makeMemoryStorage({ [KEY]: JSON.stringify({ version: 1, sessions: [{ id: 'safe' }] }) });
  idb.seed('kv', { key: KEY, seq: 5, hash: 'bad', value: '{not-json' });
  idb.seed('kv', { key: DRAFT_KEY, seq: 5, hash: 'bad', value: JSON.stringify({ version: 99 }) });
  idb.seed('kv', { key: JOURNAL_KEY, seq: 2, hash: 'null', value: null });

  const d = Durable.create({ indexedDB: idb, storage });
  const res = await d.reconcile(storage);
  assert.equal(res.ok, true);
  assert.deepEqual(res.skipped.sort(), [DRAFT_KEY, KEY].sort());
  assert.equal(JSON.parse(storage.getItem(KEY)).sessions[0].id, 'safe');

  const delMain = await d.commit(KEY, null);
  assert.equal(delMain.ok, false);
  assert.equal(delMain.error, 'delete_forbidden');
});

test('unavailable indexedDB and write errors degrade cleanly without throwing', async () => {
  const storage = makeMemoryStorage();
  const noIdb = Durable.create({ indexedDB: null, storage });
  assert.equal((await noIdb.reconcile(storage)).reason, 'unavailable');
  assert.equal((await noIdb.commit(KEY, JSON.stringify({ version: 1 }))).error, 'unavailable');

  const idb = makeFakeIndexedDB();
  idb.setForceFailPut(true);
  const failing = Durable.create({ indexedDB: idb, storage });
  const res = await failing.commit(KEY, JSON.stringify({ version: 1 }));
  assert.equal(res.ok, false);
  assert.equal(res.error, 'quota_exceeded');
  assert.equal(failing.status().pending, 0);
});

const OWNER_KEY = 'forja.cloud.owner.v1';

test('reconcile refuses IDB restore across mismatched cloud owners and sign-out boundaries', async () => {
  const stateA = JSON.stringify({ version: 1, sessions: [{ id: 'a1' }] });
  const stateB = JSON.stringify({ version: 1, sessions: [{ id: 'b1' }] });
  const draftA = JSON.stringify({ version: 1, savedAt: '2027-01-01T12:00:00Z', draft: { planId: 'A', entries: {} } });
  const idb = makeFakeIndexedDB();

  const storage = makeMemoryStorage({ [OWNER_KEY]: 'u-A', [KEY]: stateA, [DRAFT_KEY]: draftA });
  const d1 = Durable.create({ indexedDB: idb, storage });
  await d1.commit(KEY, stateA);
  await d1.commit(DRAFT_KEY, draftA);
  const flushedA = storage.dump();

  // Account switch u-A -> u-B writes owner='u-B', StateB and null draft tombstone to IDB
  storage.setItem(OWNER_KEY, 'u-B');
  storage.setItem(KEY, stateB);
  storage.removeItem(DRAFT_KEY);
  await d1.commit(KEY, stateB);
  await d1.commit(DRAFT_KEY, null);

  // Simulate 0 ms kill rolling localStorage back to u-A (stale owner, stateA, draftA)
  const rolledBackToA = makeMemoryStorage(flushedA);
  const d2 = Durable.create({ indexedDB: idb, storage: rolledBackToA });
  const resA = await d2.reconcile(rolledBackToA);
  assert.equal(resA.ok, true);
  assert.deepEqual(resA.restored, []);
  assert.deepEqual(resA.skipped.sort(), [DRAFT_KEY, KEY].sort());
  assert.equal(rolledBackToA.getItem(KEY), stateA);
  assert.equal(rolledBackToA.getItem(DRAFT_KEY), draftA);

  // When owner='u-B' IS flushed while KEY/DRAFT_KEY stayed stale, reconcile restores u-B cleanly
  const ownerBOnly = makeMemoryStorage({ ...flushedA, [OWNER_KEY]: 'u-B' });
  const d3 = Durable.create({ indexedDB: idb, storage: ownerBOnly });
  const resB = await d3.reconcile(ownerBOnly);
  assert.equal(resB.ok, true);
  assert.deepEqual(resB.restored.sort(), [DRAFT_KEY, KEY].sort());
  assert.equal(ownerBOnly.getItem(KEY), stateB);
  assert.equal(ownerBOnly.getItem(DRAFT_KEY), null);
});

test('reconcile heals stale meta when localStorage already matches IDB (quota meta fallback)', async () => {
  const v1 = JSON.stringify({ version: 1, sessions: [{ id: 's1' }] });
  const v2 = JSON.stringify({ version: 1, sessions: [{ id: 's1' }, { id: 's2' }] });
  const idb = makeFakeIndexedDB();
  const baseStorage = makeMemoryStorage({ [KEY]: v1 });
  const d1 = Durable.create({ indexedDB: idb, storage: baseStorage });
  await d1.commit(KEY, v1);
  const staleMeta = baseStorage.getItem(Durable.META_KEY);

  await d1.commit(KEY, v2);
  // Emulate LS having v2 while writeMeta failed (meta remained at v1)
  const healedStorage = makeMemoryStorage({ [KEY]: v2, [Durable.META_KEY]: staleMeta });
  const d2 = Durable.create({ indexedDB: idb, storage: healedStorage });
  const res = await d2.reconcile(healedStorage);
  assert.equal(res.ok, true);
  assert.deepEqual(res.restored, []);
  assert.deepEqual(res.skipped, []);
  assert.equal(JSON.parse(healedStorage.getItem(Durable.META_KEY))[KEY].seq, 2);
});

test('failed writes survive unrelated commits and retry only for the same owner', async()=>{
  const idb=makeFakeIndexedDB(),owner='forja.cloud.owner.v1',raw=JSON.stringify({version:1});
  const storage=makeMemoryStorage({[owner]:'A',[KEY]:raw});
  const d=Durable.create({storage,indexedDB:idb});
  idb.setForceFailPut(true);
  await d.commit(KEY,raw);
  idb.setForceFailPut(false);
  await d.commit(DRAFT_KEY,null);
  assert.deepEqual((await d.whenCommitted()).failedKeys,[KEY]);
  storage.setItem(owner,'B');
  assert.equal((await d.retryFailed()).ok,false);
  storage.setItem(owner,'A');
  assert.equal((await d.retryFailed()).ok,true);
  assert.equal(d.status().lastError,null);
});

test('9.2.35 pending operations remain isolated, survive quota failure and clear only on ack',async()=>{
  const owner='forja.cloud.owner.v1',storage=makeMemoryStorage({[owner]:'A'});
  const idb=makeFakeIndexedDB(),d=Durable.create({storage,indexedDB:idb});
  const raw=JSON.stringify({version:1,sessions:[],healthReadings:[{id:'private'}]});
  storage.setItem(KEY,raw);
  const ticket=JSON.stringify({id:'1',removed:{sessions:['d']}});
  const first=d.commit(KEY,raw);
  const save=d.checkpoint('A',raw,ticket,{revision:1});
  assert.equal(first,save);
  assert.equal((await d.whenCommitted()).ok,true);
  const saved=await d.readCheckpoint('A');
  assert.equal(saved.ticket,ticket);
  assert.equal(saved.seq,(await first).seq);
  assert.equal(saved.snapshot.includes('private'),false);
  storage.setItem(owner,'B');
  assert.equal(await d.readCheckpoint('B'),null);
  assert.equal((await d.checkpoint('A',raw,null,{})).ok,false);
  storage.setItem(owner,'A');
  idb.setForceFailPut(true);
  assert.equal((await d.checkpoint('A',raw,null,{revision:2})).ok,false);
  assert.equal((await d.whenCommitted()).ok,false);
  assert.equal((await d.readCheckpoint('A')).ticket,ticket);
  idb.setForceFailPut(false);
  assert.equal((await d.retryFailed()).ok,true);
  const ack=await d.readCheckpoint('A');
  assert.equal(ack.ticket,null);
  assert.equal(ack.snapshot,undefined);
});
