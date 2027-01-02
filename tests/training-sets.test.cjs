const test = require('node:test');
const assert = require('node:assert/strict');
const SETS = require('../training-sets.js');
const set = (load = 0, reps = 12, warmup = false) => ({load, reps, warmup});

test('zero external load is valid for reviewed bodyweight IDs including inclined crunch and lumbar extension', () => {
  for (const id of ['abdominal-solo', 'abdominal-inverso', 'abdominal-inclinado', 'extensao-lombar-horizontal', 'extensao-lombar-45']) {
    assert.equal(SETS.allowsZero(id), true);
    assert.equal(SETS.allowsZero({id}), true);
    assert.equal(SETS.performed(set(), id), true);
    assert.equal(SETS.performed(set('0', '12'), {id}), true);
  }
  for (const id of ['abdominal-polia', 'pallof-press', 'supino-halteres', 'custom-core', undefined]) {
    assert.equal(SETS.allowsZero(id), false);
    assert.equal(SETS.performed(set(), id), false);
  }
  assert.equal(SETS.allowsZero({id: 'custom-core', bodyweight: true}), false);
});

test('blank or malformed values never stand in for bodyweight execution', () => {
  for (const load of ['', '  ', null, undefined, false, true, [], [0], {}, NaN, Infinity, -1, 1501]) {
    assert.equal(SETS.validLoad(load, 'abdominal-solo'), false, String(load));
    assert.equal(SETS.performed({load, reps: 12}, 'abdominal-solo'), false, String(load));
  }
  for (const reps of ['', ' ', null, undefined, false, true, [], [12], {}, NaN, Infinity, -1, 0, 1.5, 101])
    assert.equal(SETS.performed({load: 0, reps}, 'abdominal-solo'), false, String(reps));
  assert.equal(SETS.performed(null, 'abdominal-solo'), false);
  assert.equal(SETS.performed([], 'abdominal-solo'), false);
});

test('only executed working sets contribute; saved objects stay unchanged', () => {
  const entry = {id: 'abdominal-inverso', sets: [set(), set(0, 10, true), set(0, ''), set('', 10), set(2.5, 15)]};
  const before = structuredClone(entry);
  assert.deepEqual(SETS.workSets(entry), [entry.sets[0], entry.sets[4]]);
  assert.deepEqual(entry, before);
  assert.deepEqual(SETS.workSets(null), []);
  assert.equal(SETS.performed(set(1500, 100), 'abdominal-polia'), true);
  assert.equal(SETS.performed(set(2.5, 10), 'supino-halteres'), true);
});

const mkSession = (id, day, entries, extra = {}) => ({
  id, day, timestamp: day + 'T12:00:00Z', planId: 'A', entries, ...extra,
});

test('load anomaly triggers on 60-80 kg -> 150 kg and allows normal progression', () => {
  const ex = { id: 'pulley-aberto', name: 'Pulley frente', unit: 'kg', low: 10, high: 12, step: 5 };
  const sessions = [
    mkSession('s1', '2026-12-01', [{ id: 'pulley-aberto', sets: [{ load: 60, reps: 12, warmup: false }, { load: 70, reps: 10, warmup: false }] }]),
    mkSession('s2', '2026-12-08', [{ id: 'pulley-aberto', sets: [{ load: 70, reps: 12, warmup: false }, { load: 80, reps: 10, warmup: false }] }]),
  ];
  const before = structuredClone(sessions);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 85, reps: 10, warmup: false }, ex, { sessions }), null);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 95, reps: 10, warmup: false }, ex, { sessions }), null);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 100, reps: 10, warmup: false }, ex, { sessions }), null);
  const high = SETS.checkSetAnomalyDetails({ load: 150, reps: 10, warmup: false }, ex, { sessions });
  assert.equal(high.kind, 'load_high');
  assert.match(high.message, /150 kg/);
  assert.match(high.message, /60–80 kg/);
  const tenth = SETS.checkSetAnomalyDetails({ load: 750, reps: 10, warmup: false }, ex, { sessions });
  assert.equal(tenth.kind, 'load_high');
  assert.match(tenth.message, /75 kg\?/);
  assert.deepEqual(sessions, before);
});

test('load anomaly detects abrupt drop on working sets only (ignores warmup and drops)', () => {
  const ex = { id: 'pulley-aberto', name: 'Pulley frente', unit: 'kg', low: 10, high: 12, step: 5 };
  const sessions = [
    mkSession('s1', '2026-12-01', [{ id: 'pulley-aberto', sets: [{ load: 70, reps: 10, warmup: false }, { load: 70, reps: 10, warmup: false }] }]),
  ];
  const low = SETS.checkSetAnomalyDetails({ load: 8, reps: 10, warmup: false }, ex, { sessions });
  assert.equal(low.kind, 'load_low');
  assert.match(low.message, /\[W\]/);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 8, reps: 12, warmup: true }, ex, { sessions }), null);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 70, reps: 10, warmup: false, drops: [{ load: 8, reps: 10 }] }, ex, { sessions }), null);
});

test('load anomaly checks intra-session jumps and first-entry soft caps', () => {
  const dbEx = { id: 'supino-halteres', name: 'Supino halteres', unit: 'kg/halter', low: 8, high: 12, step: 2.5 };
  const legEx = { id: 'leg-press', name: 'Leg press', unit: 'kg', low: 10, high: 12, step: 5 };
  const isoEx = { id: 'rosca-w', name: 'Rosca W', unit: 'kg', low: 10, high: 12, step: 2.5 };
  const barEx = { id: 'supino-barra', name: 'Supino barra', unit: 'kg', low: 6, high: 10, step: 5 };
  assert.equal(SETS.checkSetAnomalyDetails({ load: 150, reps: 10 }, barEx, { priorSessionLoads: [70] }).kind, 'load_intra_high');
  assert.equal(SETS.checkSetAnomalyDetails({ load: 55, reps: 10 }, barEx, {}), null);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 85, reps: 10 }, dbEx, {}).kind, 'load_first_high');
  assert.equal(SETS.checkSetAnomalyDetails({ load: 160, reps: 10 }, isoEx, {}).kind, 'load_first_high');
  assert.equal(SETS.checkSetAnomalyDetails({ load: 260, reps: 10 }, barEx, {}).kind, 'load_first_high');
  assert.equal(SETS.checkSetAnomalyDetails({ load: 460, reps: 10 }, legEx, {}).kind, 'load_first_high');
});

test('historicalLoadStats isolates Squad, bilateral vs unilateral, adjustedIds and unit mismatches', () => {
  const ex = { id: 'supino-maquina', name: 'Supino máquina', unit: 'kg', low: 8, high: 12, step: 5 };
  const sessions = [
    mkSession('solo', '2026-12-01', [{ id: 'supino-maquina', sets: [{ load: 60, reps: 10, warmup: false }, { load: 80, reps: 8, warmup: false }] }]),
    mkSession('squad-1', '2026-12-05', [{ id: 'supino-maquina', sets: [{ load: 160, reps: 10, warmup: false }] }], { planId: 'SQUAD', prescription: { source: 'squad' } }),
    mkSession('adj-1', '2026-12-06', [{ id: 'supino-maquina', sets: [{ load: 140, reps: 10, warmup: false }] }], { adjustedIds: ['supino-maquina'] }),
    mkSession('unit-1', '2026-12-07', [{ id: 'supino-maquina', unit: 'kg/halter', sets: [{ load: 20, reps: 10, warmup: false }] }]),
    mkSession('uni-1', '2026-12-08', [{ id: 'supino-maquina', sets: [{ execution: 'unilateral', warmup: false, left: { load: 20, reps: 10 }, right: { load: 20, reps: 10 } }] }]),
  ];
  const biStats = SETS.historicalLoadStats(ex, sessions, { mode: 'bilateral' });
  assert.equal(biStats.sessionCount, 1);
  assert.equal(biStats.max, 80);
  assert.equal(SETS.checkSetAnomalyDetails({ load: 150, reps: 10 }, ex, { sessions }).kind, 'load_high');
  const uniStats = SETS.historicalLoadStats(ex, sessions, { mode: 'unilateral' });
  assert.equal(uniStats.sessionCount, 1);
  assert.equal(uniStats.max, 20);
});

test('reps anomaly checks scalar, paired unilateral, drops and sideSeries result (skips timed)', () => {
  const ex = { id: 'supino-maquina', name: 'Supino máquina', unit: 'kg', low: 8, high: 12, step: 5 };
  const timedEx = { id: 'prancha-frontal', name: 'Prancha', unit: 'kg', low: 20, high: 40, step: 5, timeBased: true };
  assert.equal(SETS.checkSetAnomalyDetails({ load: 60, reps: 60 }, ex, {}).kind, 'reps_high');
  assert.equal(SETS.checkSetAnomalyDetails({ load: 0, reps: 90 }, timedEx, {}), null);
  const pairedAnom = SETS.checkSetAnomalyDetails({
    execution: 'unilateral',
    left: { load: 20, reps: 10 },
    right: { load: 20, reps: 55 },
  }, ex, {});
  assert.equal(pairedAnom.kind, 'reps_high');
  assert.equal(pairedAnom.side, 'right');
  const dropAnom = SETS.checkSetAnomalyDetails({ load: 60, reps: 10, drops: [{ load: 40, reps: 45 }] }, ex, {});
  assert.equal(dropAnom.kind, 'reps_high');
  assert.equal(dropAnom.dropIndex, 0);
  const sideAnom = SETS.checkSetAnomalyDetails({ status: 'performed', load: 20, result: 50, rir: 2, warmup: false }, ex, { mode: 'unilateral' });
  assert.equal(sideAnom.kind, 'reps_high');
  assert.equal(sideAnom.field, 'result');
});
