/* FORJA — Durable write-through journal via IndexedDB ({ durability: 'strict' }).
 * Mitigates Chromium/WebView async localStorage LevelDB flush loss on abrupt kill
 * without artificial delays or changes to the JSON schemas of tracked keys.
 */
(function installForjaDurable(root) {
  'use strict';

  const DB_NAME = 'forja-durable-v1';
  const DB_VERSION = 1;
  const STORE = 'kv';
  const META_KEY = 'forja.durable.meta.v1';
  const OWNER_KEY = 'forja.cloud.owner.v1';
  const TRACKED_KEYS = Object.freeze([
    'forja.academia.v1',
    'forja.academia.draft.v1',
    'forja.academia.unilateral-transaction.v1',
  ]);
  const NO_DELETE_KEYS = new Set(['forja.academia.v1']);
  const TRACKED_SET = new Set(TRACKED_KEYS);

  function fingerprint(value) {
    if (value === null || value === undefined) return 'null';
    const str = String(value);
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return str.length + ':' + (h >>> 0).toString(16).padStart(8, '0');
  }

  function validValueForKey(key, value) {
    if (value === null) return !NO_DELETE_KEYS.has(key);
    if (typeof value !== 'string') return false;
    try {
      const parsed = JSON.parse(value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
      if (key === 'forja.academia.v1') {
        return parsed.version === 1 || parsed.version === 2;
      }
      if (key === 'forja.academia.draft.v1') {
        return (parsed.version === 1 || parsed.version === 2) &&
          Boolean(parsed.draft && typeof parsed.draft === 'object');
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function readOwner(storage) {
    if (!storage) return '';
    try {
      return storage.getItem(OWNER_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function readMeta(storage) {
    if (!storage) return {};
    try {
      const raw = storage.getItem(META_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeMeta(storage, meta) {
    if (!storage) return;
    try {
      storage.setItem(META_KEY, JSON.stringify(meta));
    } catch (_) {
      /* primary localStorage write already succeeded; IDB still persists seq/value */
    }
  }

  function create(options) {
    const opts = options || {};
    const idbFactory = 'indexedDB' in opts ? opts.indexedDB : root.indexedDB;
    const defaultStorage = 'storage' in opts ? opts.storage : (() => {
      try { return root.localStorage || null; } catch (_) { return null; }
    })();
    const dbName = opts.dbName || DB_NAME;
    const timeoutMs = Number.isFinite(opts.timeoutMs) ? opts.timeoutMs : 2500;
    const emit = typeof opts.onEvent === 'function'
      ? opts.onEvent
      : (name, detail) => {
          try {
            if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
              root.dispatchEvent(new root.CustomEvent(name, { detail }));
            }
          } catch (_) {}
        };

    let dbPromise = null;
    let dbOpen = false;
    let queue = Promise.resolve();
    let pending = 0;
    let lastError = null;
    const failures = new Map();
    let durableMode = 'uninitialized';
    const seqByKey = Object.create(null);
    const hashByKey = Object.create(null);
    const lastCommittedSeq = Object.create(null);

    function openDB() {
      if (!idbFactory || typeof idbFactory.open !== 'function') {
        return Promise.resolve(null);
      }
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        let settled = false;
        const done = (fn, val) => {
          if (settled) return;
          settled = true;
          fn(val);
        };
        let req;
        try {
          req = idbFactory.open(dbName, DB_VERSION);
        } catch (err) {
          dbPromise = null;
          done(reject, err);
          return;
        }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            db.createObjectStore(STORE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => {
          const db = req.result;
          dbOpen = true;
          db.onversionchange = () => {
            try { db.close(); } catch (_) {}
            dbOpen = false;
            dbPromise = null;
          };
          done(resolve, db);
        };
        req.onerror = () => {
          dbOpen = false;
          dbPromise = null;
          done(reject, req.error || new Error('idb_open_failed'));
        };
        req.onblocked = () => {
          /* let caller timeout cleanly if blocked by another context */
        };
      });
      return dbPromise;
    }

    function openTx(db, mode) {
      if (mode === 'readwrite') {
        try {
          const tx = db.transaction(STORE, 'readwrite', { durability: 'strict' });
          durableMode = 'strict';
          return tx;
        } catch (err) {
          if (err && err.name === 'TypeError') {
            durableMode = 'default';
            return db.transaction(STORE, 'readwrite');
          }
          throw err;
        }
      }
      return db.transaction(STORE, 'readonly');
    }

    function withTimeout(promise, ms) {
      if (!(ms > 0)) return promise;
      let timer;
      return Promise.race([
        promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('idb_timeout')), ms);
        }),
      ]).finally(() => clearTimeout(timer));
    }

    async function readAll(db) {
      return new Promise((resolve, reject) => {
        const out = Object.create(null);
        let tx;
        try {
          tx = openTx(db, 'readonly');
        } catch (err) {
          reject(err);
          return;
        }
        const store = tx.objectStore(STORE);
        let remaining = TRACKED_KEYS.length;
        let failed = false;
        for (const key of TRACKED_KEYS) {
          const req = store.get(key);
          req.onsuccess = () => {
            if (req.result) out[key] = req.result;
            remaining -= 1;
            if (remaining === 0 && !failed) resolve(out);
          };
          req.onerror = () => {
            if (failed) return;
            failed = true;
            reject(req.error || new Error('idb_read_failed'));
          };
        }
        tx.onerror = () => {
          if (failed) return;
          failed = true;
          reject(tx.error || new Error('idb_tx_failed'));
        };
      });
    }

    async function reconcile(storageArg) {
      const storage = storageArg || defaultStorage;
      const restored = [];
      const skipped = [];
      if (!storage || !idbFactory || typeof idbFactory.open !== 'function') {
        return { ok: false, reason: 'unavailable', restored, skipped };
      }
      try {
        const db = await withTimeout(openDB(), timeoutMs);
        if (!db) return { ok: false, reason: 'unavailable', restored, skipped };
        const records = await withTimeout(readAll(db), timeoutMs);
        const meta = readMeta(storage);
        const lsOwner = readOwner(storage);
        let metaChanged = false;

        for (const key of TRACKED_KEYS) {
          const rec = records[key];
          const metaEntry = meta[key] && typeof meta[key] === 'object' ? meta[key] : null;
          const metaSeq = Number.isInteger(metaEntry?.seq) && metaEntry.seq > 0 ? metaEntry.seq : 0;
          const idbSeq = Number.isInteger(rec?.seq) && rec.seq > 0 ? rec.seq : 0;
          seqByKey[key] = Math.max(seqByKey[key] || 0, metaSeq, idbSeq);
          if (idbSeq > 0) lastCommittedSeq[key] = Math.max(lastCommittedSeq[key] || 0, idbSeq);
          if (!rec || idbSeq <= metaSeq) {
            if (metaEntry && typeof metaEntry.hash === 'string') {
              hashByKey[key] = metaEntry.hash;
            }
            continue;
          }
          const recOwner = Object.hasOwn(rec, 'owner') && typeof rec.owner === 'string' ? rec.owner : '';
          // Never restore IDB data belonging to a different cloud owner (or sign-out state).
          if (recOwner !== lsOwner) {
            skipped.push(key);
            continue;
          }
          let lsVal = null;
          try {
            lsVal = storage.getItem(key);
          } catch (_) {
            skipped.push(key);
            continue;
          }
          if (!validValueForKey(key, rec.value)) {
            skipped.push(key);
            continue;
          }
          // Already identical in localStorage (e.g., writeMeta skipped on quota): sync meta cleanly.
          if (lsVal === rec.value || (lsVal === null && rec.value === null)) {
            const syncHash = rec.value === null ? 'null' : fingerprint(rec.value);
            meta[key] = { seq: idbSeq, hash: syncHash, owner: recOwner };
            hashByKey[key] = syncHash;
            metaChanged = true;
            continue;
          }
          // Preserve direct external localStorage modifications (e.g., recovery tests or manual edits).
          if (lsVal !== null && metaEntry && typeof metaEntry.hash === 'string' &&
              fingerprint(lsVal) !== metaEntry.hash) {
            skipped.push(key);
            continue;
          }
          if (rec.value === null) {
            try { storage.removeItem(key); } catch (_) { skipped.push(key); continue; }
            meta[key] = { seq: idbSeq, hash: 'null', owner: recOwner };
            hashByKey[key] = 'null';
            metaChanged = true;
            restored.push(key);
          } else {
            const recHash = fingerprint(rec.value);
            try { storage.setItem(key, rec.value); } catch (_) { skipped.push(key); continue; }
            meta[key] = { seq: idbSeq, hash: recHash, owner: recOwner };
            hashByKey[key] = recHash;
            metaChanged = true;
            restored.push(key);
          }
        }
        if (metaChanged) writeMeta(storage, meta);
        lastError = null;
        if (restored.length) {
          emit('forja:durable-reconcile', { restored: restored.slice(), skipped: skipped.slice() });
        }
        return { ok: true, restored, skipped };
      } catch (err) {
        lastError = err ? String(err.message || err) : 'reconcile_failed';
        try { console.warn('FORJA durable reconcile fallback:', err); } catch (_) {}
        return { ok: false, reason: lastError, restored, skipped };
      }
    }

    // schedulePush runs in the same turn as the archive write. Attach its
    // immutable operation to that write before the queued transaction starts.
    let scheduled = null;
    const syncKey = uid => 'sync.v1.' + encodeURIComponent(uid);
    function checkpoint(uid, raw, ticket, meta, storage = defaultStorage) {
      if (!uid || readOwner(storage) !== uid || !validValueForKey(TRACKED_KEYS[0], raw))
        return Promise.resolve({ok:false,error:'owner_or_archive_mismatch'});
      const sync = {key:syncKey(uid), owner:uid, ticket, meta};
      if (scheduled && scheduled.owner===uid && scheduled.value===raw && !scheduled.sync) {
        scheduled.sync=sync;
        return scheduled.task;
      }
      return commit(TRACKED_KEYS[0], raw, storage, sync);
    }

    async function readCheckpoint(uid) {
      if (!uid || !idbFactory) return null;
      await whenCommitted();
      const db=await withTimeout(openDB(),timeoutMs);
      if (!db) return null;
      return withTimeout(new Promise((resolve,reject)=>{
        const req=openTx(db,'readonly').objectStore(STORE).get(syncKey(uid));
        req.onsuccess=()=>resolve(req.result?.owner===uid ? req.result : null);
        req.onerror=()=>reject(req.error||Error('checkpoint_read_failed'));
      }),timeoutMs);
    }

    function commit(key, rawValueOrNull, storageArg, sync=null) {
      if (!TRACKED_SET.has(key)) return Promise.resolve({ ok: false, key, error: 'untracked_key' });
      const value = rawValueOrNull === null || rawValueOrNull === undefined ? null : String(rawValueOrNull);
      if (value === null && NO_DELETE_KEYS.has(key)) {
        return Promise.resolve({ ok: false, key, error: 'delete_forbidden' });
      }
      const storage = storageArg || defaultStorage;
      const meta = readMeta(storage);
      const owner = readOwner(storage);
      const metaSeq = Number.isInteger(meta[key]?.seq) && meta[key].seq > 0 ? meta[key].seq : 0;
      const nextSeq = Math.max(seqByKey[key] || 0, metaSeq) + 1;
      const hash = fingerprint(value);
      seqByKey[key] = nextSeq;
      hashByKey[key] = hash;
      meta[key] = { seq: nextSeq, hash, owner };
      writeMeta(storage, meta);


      const slot={owner,value,sync};
      if(key===TRACKED_KEYS[0])scheduled=slot;
      pending += 1;
      const task = queue.then(async () => {
        if(scheduled===slot)scheduled=null;
        try {
          const db = await openDB();
          if (!db) throw Error('unavailable');
          const writtenSeq = await new Promise((resolve, reject) => {
            let tx;
            let putSeq = nextSeq;
            try {
              tx = openTx(db, 'readwrite');
            } catch (err) {
              reject(err);
              return;
            }
            const store = tx.objectStore(STORE);
            const getReq = store.get(key);
            getReq.onsuccess = () => {
              const existing = getReq.result;
              if (existing && Number.isInteger(existing.seq) && existing.seq >= putSeq) {
                putSeq = existing.seq + 1;
              }
              try {
                store.put({ key, seq: putSeq, hash, owner, value, updatedAt: Date.now() });
                if(slot.sync){
                  // Only retain the outstanding payload while offline. A successful
                  // acknowledgement replaces it with the confirmed inventory.
                  const row={...slot.sync,seq:putSeq};
                  if(row.ticket){
                    const snapshot=JSON.parse(value);
                    for(const k of ['healthReadings','healthMonthly','healthWeightReports'])delete snapshot[k];
                    row.snapshot=JSON.stringify(snapshot);
                  }
                  store.put(row);
                }
              } catch (err) {
                try { tx.abort(); } catch (_) {}
                reject(err);
              }
            };
            getReq.onerror = () => {
              reject(getReq.error || new Error('idb_get_failed'));
            };
            tx.oncomplete = () => resolve(putSeq);
            tx.onerror = () => reject(tx.error || new Error('idb_commit_failed'));
            tx.onabort = () => reject(tx.error || new Error('idb_commit_aborted'));
          });

          seqByKey[key] = Math.max(seqByKey[key] || 0, writtenSeq);
          lastCommittedSeq[key] = Math.max(lastCommittedSeq[key] || 0, writtenSeq);
          if (writtenSeq > nextSeq && (seqByKey[key] <= writtenSeq) && hashByKey[key] === hash) {
            const latestMeta = readMeta(storage);
            const curMetaSeq = Number.isInteger(latestMeta[key]?.seq) ? latestMeta[key].seq : 0;
            if (curMetaSeq <= writtenSeq) {
              latestMeta[key] = { seq: writtenSeq, hash, owner };
              writeMeta(storage, latestMeta);
            }
          }
          failures.delete(key);
          lastError = failures.values().next().value?.error || null;
          const result = { ok: true, key, seq: writtenSeq, durableMode };
          emit('forja:durable-commit', result);
          return result;
        } catch (err) {
          lastError = err ? String(err.message || err) : 'commit_failed';
          failures.set(key,{owner,hash,error:lastError,sync:slot.sync});
          const result = { ok: false, key, seq: nextSeq, error: lastError };
          try { console.warn('FORJA durable commit failed:', err); } catch (_) {}
          emit('forja:durable-error', result);
          return result;
        } finally {
          pending -= 1;
        }
      });
      slot.task=task;
      queue = task.then(() => undefined, () => undefined);
      return task;
    }

    async function whenCommitted() {
      let barrier;
      do { barrier = queue; await barrier; } while (barrier !== queue);
      return { ok: !failures.size, failedKeys: [...failures.keys()], error: failures.values().next().value?.error || null };
    }

    async function retryFailed(storage = defaultStorage) {
      await whenCommitted();
      for (const [key, failed] of [...failures]) {
        if (!storage || readOwner(storage) !== failed.owner) continue;
        const value = storage.getItem(key);
        if (fingerprint(value) === failed.hash) await commit(key, value, storage, failed.sync);
      }
      return whenCommitted();
    }

    function status() {
      return {
        dbOpen,
        pending,
        durableMode,
        lastError,
        lastCommittedSeq: { ...lastCommittedSeq },
        trackedKeys: TRACKED_KEYS.slice(),
      };
    }

    return Object.freeze({
      TRACKED_KEYS,
      META_KEY,
      DB_NAME,
      reconcile,
      commit,
      checkpoint,readCheckpoint,
      whenCommitted,
      retryFailed,
      status,
    });
  }

  const instance = create();
  const api = Object.freeze({
    DB_NAME,
    META_KEY,
    TRACKED_KEYS,
    fingerprint,
    create,
    reconcile: storage => instance.reconcile(storage),
    commit: (key, raw, storage) => instance.commit(key, raw, storage),
    retryFailed: storage => instance.retryFailed(storage),
    checkpoint: (...args)=>instance.checkpoint(...args),
    readCheckpoint: uid=>instance.readCheckpoint(uid),
    whenCommitted: () => instance.whenCommitted(),
    status: () => instance.status(),
  });
  root.ForjaDurable = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
