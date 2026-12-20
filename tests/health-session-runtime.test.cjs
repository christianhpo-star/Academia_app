'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const R = require('../health-session-runtime.js');
const C = require('../cardio.js');

const M = 60000;
const D = 86400000;
const T = Date.parse('2026-12-13T12:00:00Z');
const DAY = '2026-12-13';

function memStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  let failOnce = opts.failSetOnceOn;
  return {
    get: k => (map.has(k) ? map.get(k) : null),
    set: (k, v) => {
      if (failOnce === k) { failOnce = null; throw new Error('disk_full'); }
      map.set(k, v);
    },
    remove: k => { map.delete(k); }
  };
}

const rec = (o = {}) => ({
  op: 'upsert',
  origin: 'com.sec.android.app.shealth',
  recordId: 'hc-1',
  kind: 'strength',
  sourceType: 'STRENGTH_TRAINING',
  start: T - 60 * M,
  end: T,
  modifiedAt: T,
  startOffset: -180,
  endOffset: -180,
  ...o
});

const batch = (events, readAt = T + M) => ({
  status: 'ok',
  events,
  readAt,
  windowStart: readAt - 28 * D,
  windowEnd: readAt
});

const state = () => ({
  sessions: [{
    id: 'w1',
    planId: 'A',
    day: DAY,
    timestamp: new Date(T + 5 * M).toISOString(),
    entries: [{ id: 'pulley', sets: [{ reps: 10, load: 45 }] }]
  }],
  muay: { sessions: [], draft: null }
});

test('runtime serializes concurrent imports without losing records or touching draft/legacy keys', async () => {
  const store = memStorage({ forja_draft: '{"active":true}', forja_state: '{"plans":["A"]}' });
  const rt = R.createRuntime({ storage: store, draftKey: 'forja_draft', legacyKey: 'forja_state', CARDIO: C });

  const [r1, r2] = await Promise.all([
    rt.importBatch(batch([rec({ recordId: 'hc-1' })]), true),
    rt.importBatch(batch([rec({ recordId: 'hc-2', start: T - 120 * M, end: T - 65 * M })], T + 2 * M), true)
  ]);

  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r2.archive.items.length, 2);
  assert.equal(store.get('forja_draft'), '{"active":true}');
  assert.equal(store.get('forja_state'), '{"plans":["A"]}');
});

test('runtime prevents re-importing removed records (tombstone protection)', async () => {
  const store = memStorage();
  const rt = R.createRuntime({ storage: store, CARDIO: C });

  await rt.importBatch(batch([rec({ recordId: 'hc-1', modifiedAt: T })], T + M), true);
  const del = await rt.importBatch(batch([{ op: 'delete', origin: 'com.sec.android.app.shealth', recordId: 'hc-1' }], T + 2 * M), true);
  assert.equal(del.ok, true);
  assert.equal(del.archive.items[0].status, 'removed');

  const reimport = await rt.importBatch(batch([rec({ recordId: 'hc-1', modifiedAt: T + 3 * M })], T + 4 * M), true);
  assert.equal(reimport.ok, true);
  assert.equal(reimport.archive.items[0].status, 'removed');
  assert.equal(reimport.conflicts[0].reason, 'removed_reappeared');
});

test('runtime links session, exports backup, and rolls back on write failure', async () => {
  const store = memStorage({ forja_state: '{"sessions":[]}' });
  const rt = R.createRuntime({ storage: store, legacyKey: 'forja_state', CARDIO: C });

  await rt.importBatch(batch([rec({ recordId: 'hc-1' })]), true);
  const win = { fromDay: '2026-12-12', toDay: DAY };
  const proj = rt.getProjection(state(), win);
  assert.equal(proj.ok, true);
  assert.equal(proj.review.decisions.length, 1);

  const d = proj.review.decisions[0];
  const rev = await rt.applyReview(state(), win, {
    key: d.key,
    token: d.token,
    action: 'link',
    localId: proj.projection.locals[0].id,
    confirmed: true
  });
  assert.equal(rev.ok, true);
  assert.equal(rev.archive.review.links.length, 1);

  const exp = rt.exportBackup({ schemaVersion: 1, sessions: state().sessions }, true);
  assert.equal(exp.ok, true);
  assert.equal(exp.payload.healthSessions.items.length, 1);

  const failStore = memStorage({ forja_state: '{"sessions":[]}' }, { failSetOnceOn: R.DEFAULT_ARCHIVE_KEY });
  const failRt = R.createRuntime({ storage: failStore, legacyKey: 'forja_state', CARDIO: C });
  const rst = await failRt.restoreBackup(exp.payload, true, p => { failStore.set('forja_state', JSON.stringify(p)); return true; });
  assert.equal(rst.ok, false);
  assert.equal(rst.rolledBack, true);
  assert.equal(failStore.get('forja_state'), '{"sessions":[]}');
});

test('runtime retention prunes old unreferenced tombstones only', async () => {
  const store = memStorage();
  const rt = R.createRuntime({ storage: store, CARDIO: C });
  const oldTime = T - 35 * D;

  await rt.importBatch(batch([rec({ recordId: 'old-1', start: oldTime - 60 * M, end: oldTime, modifiedAt: oldTime })], oldTime), true);
  await rt.importBatch(batch([{ op: 'delete', origin: 'com.sec.android.app.shealth', recordId: 'old-1' }], T - 20 * D), true);

  const pruned = await rt.runRetention('2026-12-01');
  assert.equal(pruned.ok, true);
  assert.equal(pruned.pruned, 1);
  assert.equal(pruned.archive.items.length, 0);
});
