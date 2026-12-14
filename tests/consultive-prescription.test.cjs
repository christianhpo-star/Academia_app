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
  const res = CP3.prescribe(baseInput(), null, register, sessions);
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
