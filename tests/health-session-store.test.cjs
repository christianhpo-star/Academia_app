'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const A = require('../health-session-archive.js');
const S = require('../health-session-store.js');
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
      if (failOnce === k) { failOnce = null; throw new Error('quota_exceeded'); }
      if (opts.corruptOn === k) { map.set(k, '{bad_json'); return; }
      map.set(k, v);
    },
    remove: k => {
      if (opts.failRemoveOn === k) throw new Error('remove_denied');
      map.delete(k);
    },
    raw: () => Object.fromEntries(map.entries())
  };
}

const record = (o = {}) => ({
  op: 'upsert',
  origin: 'com.example.health',
  recordId: 'r1',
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

const archive = (events = [record()]) => A.stageImport(undefined, batch(events), true).next;
const strength = (o = {}) => ({
  id: 's1',
  planId: 'A',
  day: DAY,
  timestamp: new Date(T + 5 * M).toISOString(),
  entries: [{ id: 'movement', sets: [{ reps: 10, load: 20 }] }],
  ...o
});

test('commitTransaction persists valid archive and protects active draft', () => {
  const store = memStorage({ draftKey: '{"inProgress":true}' });
  const a = archive();
  const res = S.commitTransaction(store, { archiveKey: 'hc3', draftKey: 'draftKey', next: a });
  assert.equal(res.ok, true);
  assert.deepEqual(res.archive, a);
  assert.equal(store.get('draftKey'), '{"inProgress":true}');
  assert.equal(S.readArchive(store, 'hc3').ok, true);
});

test('commitTransaction rejects draft key collision and corrupt existing archive', () => {
  const store = memStorage({ hc3: '{corrupt', draftKey: '{"x":1}' });
  assert.equal(S.readArchive(store, 'hc3').error, 'corrupt_archive');
  assert.equal(S.commitTransaction(store, { archiveKey: 'draftKey', draftKey: 'draftKey', next: archive() }).error, 'draft_key_collision');
  assert.equal(store.get('hc3'), '{corrupt');
});

test('commitTransaction rolls back to previous raw value on write or readback failure', () => {
  const prev = archive([record({ recordId: 'old' })]);
  const prevRaw = JSON.stringify(prev);

  const s1 = memStorage({ hc3: prevRaw }, { failSetOnceOn: 'hc3' });
  const r1 = S.commitTransaction(s1, { archiveKey: 'hc3', next: archive([record({ recordId: 'new' })]) });
  assert.equal(r1.ok, false);
  assert.equal(r1.rolledBack, true);
  assert.equal(s1.get('hc3'), prevRaw);

  const s2 = memStorage({}, { corruptOn: 'hc3' });
  const r2 = S.commitTransaction(s2, { archiveKey: 'hc3', next: archive() });
  assert.equal(r2.ok, false);
  assert.equal(r2.rolledBack, true);
  assert.equal(s2.get('hc3'), null);
});

test('exportBackupEnvelope keeps legacy payload untouched unless explicitly included', () => {
  const a = archive();
  const store = memStorage({ hc3: JSON.stringify(a) });
  const base = { schemaVersion: 1, sessions: [strength()] };

  const withoutHc = S.exportBackupEnvelope(store, 'hc3', base, false);
  assert.equal(withoutHc.ok, true);
  assert.equal(withoutHc.included, false);
  assert.equal('healthSessions' in withoutHc.payload, false);

  const withHc = S.exportBackupEnvelope(store, 'hc3', base, true);
  assert.equal(withHc.ok, true);
  assert.equal(withHc.included, true);
  assert.deepEqual(withHc.payload.healthSessions, a);
  assert.equal('healthSessions' in base, false);
});

test('restoreBackupEnvelope aborts before legacy write on conflict and rolls back on commit error', () => {
  const existing = archive([record({ recordId: 'r1', end: T })]);
  const conflicting = archive([record({ recordId: 'r1', end: T - M })]);
  const store = memStorage({ hc3: JSON.stringify(existing), legacy: '{"sessions":[]}' });

  let legacyCalled = false;
  const conflictRes = S.restoreBackupEnvelope(store, {
    archiveKey: 'hc3',
    legacyKey: 'legacy',
    incoming: { sessions: [strength()], healthSessions: conflicting },
    confirmed: true,
    writeLegacy: () => { legacyCalled = true; return true; }
  });
  assert.equal(conflictRes.ok, false);
  assert.equal(conflictRes.error, 'restore_conflict');
  assert.equal(legacyCalled, false);

  const failStore = memStorage({ hc3: JSON.stringify(existing), legacy: '{"sessions":[]}' }, { failSetOnceOn: 'hc3' });
  const failRes = S.restoreBackupEnvelope(failStore, {
    archiveKey: 'hc3',
    legacyKey: 'legacy',
    incoming: { sessions: [strength()], healthSessions: archive([record({ recordId: 'r2' })]) },
    confirmed: true,
    writeLegacy: p => { failStore.set('legacy', JSON.stringify(p.sessions)); return true; }
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.rolledBack, true);
  assert.equal(failStore.get('legacy'), '{"sessions":[]}');
});

test('civilWindow handles DST boundaries without day drift and projectWindowed stays bounded', () => {
  const w = S.civilWindow('2026-11-01', 28);
  assert.deepEqual(w, { fromDay: '2026-10-04', toDay: '2026-11-01' });
  assert.equal(S.civilWindow('2026-11-01', 32).error, 'invalid_window_args');

  const localWin = S.civilWindow(DAY, 1);
  const res = S.projectWindowed({ sessions: [strength()], muay: { sessions: [] } }, archive(), localWin, C);
  assert.equal(res.ok, true);
  assert.equal(res.projection.ready, true);
  assert.equal(res.review.decisions.length, 1);
});

test('pruneTombstones removes only old unreferenced tombstones and deleteArchive requires confirmation', () => {
  const oldRec = record({ recordId: 'old', start: T - 35 * D - 60 * M, end: T - 35 * D, modifiedAt: T - 35 * D });
  const liveRec = record({ recordId: 'live', start: T - 35 * D - 120 * M, end: T - 35 * D - 60 * M, modifiedAt: T - 35 * D });
  const init = A.stageImport(undefined, batch([oldRec, liveRec], T - 35 * D), true).next;
  const delOld = A.stageImport(
    init,
    batch([{ op: 'delete', origin: 'com.example.health', recordId: 'old' }], T - 20 * D),
    true
  ).next;
  const pruned = S.pruneTombstones(delOld, '2026-12-01');
  assert.equal(pruned.ok, true);
  assert.equal(pruned.pruned, 1);
  assert.deepEqual(pruned.next.items.map(x => x.recordId), ['live']);

  const store = memStorage({ hc3: JSON.stringify(delOld) });
  assert.equal(S.deleteArchive(store, 'hc3', false).error, 'confirmation_required');
  assert.equal(S.deleteArchive(store, 'hc3', true).ok, true);
  assert.equal(store.get('hc3'), null);
});
