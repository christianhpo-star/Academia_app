'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../catalog-advice.js');
const F = require('../flex.js');
const D = require('../data.js');
const DOSE = require('../dose.js');
const ANATOMY = require('../exercise-anatomy.js');

const TODAY = '2026-12-31';
const row = (id, load = 20) => ({ id, pain: '', sets: [{ load, reps: '', rir: '', warmup: false }] });
const allOptions = draft => F.options(D.exercises, draft);

test('biceps replacement never suggests back or abdominal exercises from block A', () => {
  const draft = { planId: 'A', entries: { 'rosca-w': row('rosca-w') }, skipped: [{ id: 'rosca-maquina', reason: 'equipamento' }] };
  const result = A.suggest({ options: allOptions(draft), draft, exercises: D.exercises, settings: {}, strengthSessions: [], today: TODAY, dose: DOSE });
  assert.ok(result.recommendations.length > 0);
  for (const rec of result.recommendations) {
    assert.ok(DOSE.MAP[rec.id].direct.includes('biceps'), `expected biceps match, got ${rec.id}`);
    assert.equal(DOSE.MAP[rec.id].direct.includes('costas'), false);
    assert.equal(DOSE.MAP[rec.id].direct.includes('abdomen'), false);
  }
});

test('triceps replacement never suggests pure chest or shoulder exercises from block B', () => {
  const draft = { planId: 'B', entries: { 'triceps-corda': row('triceps-corda') }, skipped: [{ id: 'mergulho-maquina', reason: 'equipamento' }] };
  const result = A.suggest({ options: allOptions(draft), draft, exercises: D.exercises, settings: {}, strengthSessions: [], today: TODAY, dose: DOSE });
  assert.ok(result.recommendations.length > 0);
  for (const rec of result.recommendations) {
    assert.ok(DOSE.MAP[rec.id].direct.includes('triceps'), `expected triceps match, got ${rec.id}`);
  }
});

test('arm-day custom draft recommends biceps and triceps variations regardless of planId', () => {
  const draft = {
    planId: 'BRACOS',
    energy: 'leve',
    entries: {
      'rosca-w': { id: 'rosca-w', pain: 0, sets: [{ load: 20, reps: 10, rir: 2, warmup: false }] },
      'triceps-corda': { id: 'triceps-corda', pain: 0, sets: [{ load: 25, reps: 12, rir: 2, warmup: false }] },
    },
  };
  const analysis = {
    candidates: [{ exerciseId: 'rosca-w', exercise: 'Rosca direta · barra W', muscleId: 'biceps', muscle: 'Bíceps' }],
  };
  const res = A.suggest({
    options: allOptions(draft), draft, exercises: D.exercises, settings: {},
    strengthSessions: [], today: TODAY, dose: DOSE, mode: 'extra', analysis,
  });
  const extras = res.recommendations.filter(r => r.kind === 'extra-exercise');
  assert.ok(extras.length > 0, 'expected biceps extra-exercise variations on custom BRACOS plan');
  assert.ok(extras.every(r => DOSE.MAP[r.id].direct.includes('biceps')));
});

test('all 8 newly added machines with visuals are mapped in DOSE and ANATOMY cleanly', () => {
  const expected = {
    'puxada-articulada': 'costas',
    'pullover-maquina': 'costas',
    'abdominal-maquina': 'abdomen',
    'rosca-maquina': 'biceps',
    'supino-declinado-maquina': 'peito',
    'mergulho-maquina': 'triceps',
    'agachamento-pendulo': 'quadriceps',
    'belt-squat': 'quadriceps',
    'gluteo-coice-maquina': 'gluteos',
    'extensao-lombar-maquina': 'gluteos',
  };
  for (const [id, muscle] of Object.entries(expected)) {
    assert.ok(DOSE.MAP[id]?.direct?.includes(muscle), `${id} should directly target ${muscle}`);
    assert.ok(ANATOMY.describe(id), `${id} should have anatomy entry`);
  }
});
