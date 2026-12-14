'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CP3 = require('../consultive-prescription.js');

const register = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'evidence-register.json'), 'utf8'));

const baseInput = (o = {}) => ({
  adult: 'adult',
  safety: 'clear',
  contextConfirmed: true,
  readiness: 'ready',
  trend: 'consistent',
  goal: 'hypertrophy',
  experience: 'months',
  continuity: 'regular',
  technique: 'adequate',
  concurrent: 'none',
  days: 4,
  minutes: 60,
  ...o
});

test('safety, underfueling, fatigue and dedicated modality gates fail closed', () => {
  assert.equal(CP3.prescribe(baseInput({ safety: 'urgent' }), null, register).status, 'urgent_stop');
  assert.equal(CP3.prescribe(baseInput({ readiness: 'underfueling' }), null, register).status, 'professional_review');
  assert.equal(CP3.prescribe(baseInput({ readiness: 'fatigued' }), null, register).status, 'recovery_review');
  assert.equal(CP3.prescribe(baseInput({ goal: 'conditioning' }), null, register).status, 'modality_review');
  assert.equal(CP3.prescribe(baseInput({ goal: 'power' }), null, register).status, 'modality_review');
});

test('distinguishes evidence from heuristic, preserves goals and caps concurrent sets', () => {
  const res = CP3.prescribe(baseInput({ concurrent: 'hard' }), { sessions: [{ slot: 1 }, { slot: 2 }] }, register, undefined);
  assert.equal(res.status, 'consultive_prescription_ready');
  assert.equal(res.consultiveOnly, true);
  assert.equal(res.autoApply, false);
  assert.equal(res.preserveExistingGoals, true);
  assert.equal(res.calorieTarget, null);
  assert.equal(res.evidence.kind, 'canonical_literature');
  assert.equal(res.heuristic.kind, 'practical_starting_range_not_universal_rule');
  assert.deepEqual(res.heuristic.setsPerExercise, [2, 2]);
  assert.equal(res.historySummary.executedSets, null);
  assert.equal(res.healthConnectContext.watchCaloriesAddedToPal, false);
});

test('counts only executed resistance sets and proposes progression only for comparable history', () => {
  const sessions = [
    { day: '2026-12-06', entries: [{ id: 'pulley', unit: 'kg', variant: 'cable', sets: [{ reps: 12, load: 45, rir: 2 }] }], cardio: [{ type: 'esteira', minutes: 30 }] },
    { day: '2026-12-10', entries: [{ id: 'pulley', unit: 'kg', variant: 'cable', sets: [{ reps: 12, load: 45, rir: 2 }] }] }
  ];
  const res = CP3.prescribe(baseInput({ progressionContext: current() }), null, register, sessions, meta);
  assert.equal(res.status, 'consultive_prescription_ready');
  assert.equal(res.historySummary.executedSets, 2);
  assert.equal(res.progression.exercises[0].action, 'propose_load_step');
  assert.equal(res.progression.exercises[0].loadStepPendingUserConfirm, true);
});

test('HC3 observed duration triggers time review when exceeding budget without turning minutes into sets', () => {
  const T = Date.parse('2026-12-13T12:00:00Z');
  const samples = [1, 2, 3].map(i => ({
    id: 'hc-' + i,
    kind: 'strength',
    scope: 'strength_only',
    source: 'health-connect',
    status: 'confirmed',
    comparable: true,
    elapsedMs: 75 * 60000
  }));
  const res = CP3.prescribe(baseInput({ minutes: 60, durationSamples: samples }), null, register);
  assert.equal(res.healthConnectContext.observedElapsed.status, 'observed_elapsed_only');
  assert.equal(res.healthConnectContext.observedTimeReview, true);
});

const U = require('../unilateral-sets.js');
const meta = { pulley: { id: 'pulley', active: true, unit: 'kg' } };
const current = (overrides = {}) => ({ confirmed: true, asOfDay: '2026-12-14', byExercise: { pulley: { confirmed: true, unit: 'kg', variant: 'cable', execution: 'bilateral' } }, ...overrides });
const set = (o = {}) => ({ load: 45, reps: 12, rir: 2, ...o });
const session = (day, sets = [set()], o = {}) => ({ day, entries: [{ id: 'pulley', unit: 'kg', variant: 'cable', sets, ...o }] });
const good = () => [session('2026-12-06'), session('2026-12-10')];
const prescribe = (input = {}, history = good(), catalog = meta) => CP3.prescribe(baseInput({ progressionContext: current(), ...input }), null, register, history, catalog);
const proposed = r => !!r.progression?.exercises?.some(e => e.action === 'propose_load_step');

test('confirmed context is mandatory; existing UI defaults cannot silently qualify', () => {
  for (const o of [{ contextConfirmed: undefined }, { contextConfirmed: false }, { concurrent: 'unknown' }, { experience: 'advanced' }, { readiness: undefined }, { trend: 'improving' }]) {
    const r = prescribe(o); assert.equal(r.status, 'context_pending'); assert.equal(r.heuristic, undefined);
  }
  assert.equal(prescribe({ contextConfirmed: false, safety: 'urgent' }).status, 'urgent_stop');
  assert.equal(prescribe({ goal: 'constructor' }).status, 'goal_pending');
});
test('no browser fallback to the unsafe reader when adapter scripts are absent', () => {
  const vm = require('node:vm');
  const sandbox = { ForjaConsultivePlanner: require('../consultive-planner.js') };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'consultive-prescription.js'), 'utf8'), sandbox);
  const r = sandbox.ForjaConsultivePrescription.prescribe(baseInput(), null, register, good());
  assert.equal(r.status, 'history_adapter_pending');
});
test('valid work only; warmups, absent and invalid load, incomplete reps never inflate totals', () => {
  const h = [session('2026-12-10', [set(), set({ warmup: true }), set({ load: null }), set({ load: -1 }), set({ reps: '' }), set({ reps: 101 })])];
  const r = prescribe({}, h);
  assert.equal(r.historySummary.executedSets, 1); assert.equal(r.historySummary.logicalWorkSlots, 1); assert.equal(proposed(r), false);
});
test('side pairs and partials stay separate, no scalar progression from side history', () => {
  const c = U.context({ id: 'remada-unilateral-halter', unit: 'kg/halter' }, 'halter-A');
  const v = { status: 'performed', load: 20, result: 12, rir: 2, warmup: false };
  const a = U.confirmEqual(U.create(c, 'a'), v, true).row;
  const b = U.edit(U.create(c, 'b'), 'left', v, true).row;
  const h = [session('2026-12-10'), { day: '2026-12-11', entries: [{ id: c.exerciseId, sets: [], sideSeries: [a, b] }] }];
  const before = structuredClone(h), r = prescribe({}, h);
  assert.equal(r.historySummary.executedSets, 2); assert.equal(r.historySummary.partialPairs, 1);
  assert.equal(r.historySummary.logicalWorkSlots, 3); assert.deepEqual(r.historySummary.sideWorkSets, { left: 2, right: 1 });
  assert.equal(r.progression.sideReviewRequired, true); assert.equal(proposed(r), false); assert.deepEqual(h, before);
});
test('invalid side entry fails closed, not zero', () => {
  const r = prescribe({}, [{ day: '2026-12-10', entries: [{ id: 'remada-unilateral-halter', sets: [], sideSeries: [] }] }]);
  assert.equal(r.historySummary.status, 'invalid'); assert.equal(r.historySummary.executedSets, null); assert.equal(r.progression.status, 'history_invalid');
});
test('progression requires the confirmed current equipment, unit and execution', () => {
  for (const o of [{ progressionContext: undefined }, { progressionContext: current({ confirmed: false }) }, { progressionContext: current({ byExercise: { pulley: { confirmed: true, unit: 'kg', variant: 'other', execution: 'bilateral' } } }) }, { progressionContext: current({ byExercise: { pulley: { confirmed: true, unit: 'kg', variant: 'cable', execution: 'unilateral' } } }) }]) assert.equal(proposed(prescribe(o)), false);
  for (const m of [{}, { pulley: { ...meta.pulley, active: false } }, { pulley: { ...meta.pulley, unit: 'kg/halter' } }, { pulley: { ...meta.pulley, knee: true } }, { pulley: { ...meta.pulley, assistance: true } }, { pulley: { ...meta.pulley, repPerSide: true } }]) assert.equal(proposed(prescribe({}, good(), m)), false);
  assert.equal(proposed(prescribe()), true);
});
test('missing RIR, unknown recovery, return to training or concurrent hard activity block increase', () => {
  for (const o of [{ readiness: 'unknown' }, { trend: 'unknown' }, { technique: 'learning' }, { continuity: 'returning' }, { experience: 'starting' }, { concurrent: 'hard' }]) assert.equal(proposed(prescribe(o)), false);
  for (const rir of [null, '', 0, 1, 11]) assert.equal(proposed(prescribe({}, [session('2026-12-06', [set({ rir })]), good()[1]])), false);
});
test('stale or future observations and intervening different variant block older proposal', () => {
  const old = [session('2026-10-01'), session('2026-10-02')];
  assert.equal(proposed(prescribe({}, old)), false);
  assert.equal(proposed(prescribe({}, [good()[0], session('2026-12-15')])), false);
  assert.equal(proposed(prescribe({}, [...good(), session('2026-12-11', [set()], { variant: 'new-machine' })])), false);
  assert.equal(proposed(prescribe({ progressionContext: current({ asOfDay: '2026-02-30' }) })), false);
});
test('legacy unilateral IDs cannot masquerade as bilateral progression', () => {
  const id = 'remada-unilateral-halter';
  const h = good().map(s => ({ ...s, entries: [{ ...s.entries[0], id }] }));
  const pc = current({ byExercise: { [id]: { confirmed: true, unit: 'kg', variant: 'cable', execution: 'bilateral' } } });
  assert.equal(proposed(prescribe({ progressionContext: pc }, h, { [id]: { id, unit: 'kg', active: true } })), false);
});
test('unknown versus empty history; duration never alters the volume heuristic', () => {
  const unknown = CP3.prescribe(baseInput(), null, register, undefined);
  const empty = prescribe({}, []);
  assert.equal(unknown.historySummary.executedSets, null); assert.equal(empty.historySummary.executedSets, 0);
  const samples = [1, 2, 3].map(i => ({ id: String(i), kind: 'strength', scope: 'strength_only', source: 'health-connect', status: 'confirmed', comparable: true, elapsedMs: 90 * 60000 }));
  const observed = prescribe({ durationSamples: samples }, []);
  assert.deepEqual(observed.heuristic, empty.heuristic); assert.equal(observed.healthConnectContext.observedTimeReview, true);
});
