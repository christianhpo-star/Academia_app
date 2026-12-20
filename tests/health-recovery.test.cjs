const test = require('node:test');
const assert = require('node:assert/strict');

global.ForjaActivity = require('../activity.js');
global.ForjaTrainingSets = require('../training-sets.js');
global.ForjaUnilateralSets = require('../unilateral-sets.js');
global.ForjaUnilateralEntry = require('../unilateral-entry.js');
global.ForjaConsultiveHistory = require('../consultive-history.js');
global.ForjaConsultivePlanner = require('../consultive-planner.js');
const HEALTH = require('../health-import.js');
global.ForjaHealthImport = HEALTH;
const PLANNER = require('../weekly-planner.js');
const PRESCRIPTION = require('../consultive-prescription.js');
global.ForjaConsultivePrescription = PRESCRIPTION;
const CUI = require('../consultive-ui.js');
const DATA = require('../data.js');

function makeSleep(day, minutes) {
  const end = Date.parse(`${day}T07:00:00-03:00`);
  const start = end - minutes * 60000;
  return {
    id: `hc-sleep-${day}`,
    kind: 'sleep',
    date: day,
    source: 'health-connect',
    origin: 'com.sec.android.app.shealth',
    recordId: `sleep-${day}`,
    start,
    measuredAt: end,
    syncedAt: end + 60000,
    stages: { awake: 0, light: minutes * 60000, deep: 0, rem: 0, sleeping: 0, unknown: 0 }
  };
}

function makeSteps(day, steps) {
  return {
    id: `steps-${day}`,
    date: day,
    steps,
    source: 'health-connect',
    closedWindow: false,
    syncedAt: `${day}T12:00:00.000Z`
  };
}

test('recoverySignals returns unknown when no sleep or steps exist', () => {
  const sig = HEALTH.recoverySignals({ healthReadings: [], activitySteps: [] }, '2026-12-19');
  assert.equal(sig.hasSleep, false);
  assert.equal(sig.sleepLevel, 'unknown');
  assert.equal(sig.hasSteps, false);
  assert.equal(sig.activityLevel, 'unknown');
  assert.deepEqual(sig.reasons, []);
});

test('recoverySignals classifies short (<6h), moderate (6-7h), adequate (>=7h) sleep and high steps', () => {
  const low = HEALTH.recoverySignals({
    healthReadings: [makeSleep('2026-12-19', 320)],
    activitySteps: [makeSteps('2026-12-18', 14500)]
  }, '2026-12-19');
  assert.equal(low.hasSleep, true);
  assert.equal(low.sleepMinutes, 320);
  assert.equal(low.sleepLevel, 'low');
  assert.equal(low.activityLevel, 'high');
  assert.equal(low.reasons.length, 2);

  const mod = HEALTH.recoverySignals({
    healthReadings: [makeSleep('2026-12-19', 390)],
    activitySteps: [makeSteps('2026-12-19', 7200)]
  }, '2026-12-19');
  assert.equal(mod.sleepLevel, 'moderate');
  assert.equal(mod.activityLevel, 'normal');

  const ok = HEALTH.recoverySignals({
    healthReadings: [makeSleep('2026-12-19', 450)],
    activitySteps: []
  }, '2026-12-19');
  assert.equal(ok.sleepLevel, 'adequate');
  assert.deepEqual(ok.reasons, []);
});

test('weekly-planner recoveryContext protects low-sleep day and surfaces moderate/steps reasons', () => {
  const lowSig = HEALTH.recoverySignals({ healthReadings: [makeSleep('2026-12-19', 300)], activitySteps: [] }, '2026-12-19');
  const ctxLow = PLANNER.recoveryContext({ asOf: '2026-12-19', healthSignals: lowSig });
  assert.equal(ctxLow.rest, true);
  assert.equal(ctxLow.healthRest, true);

  const adj = PLANNER.adjustmentOptions({
    report: { status: 'review_muscles', rows: [{ id: 'shoulders', label: 'Ombros', projected: false }] },
    planned: [],
    catalog: [],
    recent: { byId: {} },
    month: { byId: {} },
    recovery: ctxLow,
    asOf: '2026-12-19'
  });
  assert.equal(adj.status, 'recovery');

  const modSig = HEALTH.recoverySignals({
    healthReadings: [makeSleep('2026-12-19', 390)],
    activitySteps: [makeSteps('2026-12-19', 13200)]
  }, '2026-12-19');
  const ctxMod = PLANNER.recoveryContext({ asOf: '2026-12-19', healthSignals: modSig });
  assert.equal(ctxMod.rest, false);
  const weekStart = PLANNER.weekDates('2026-12-19')[0];
  const sim = PLANNER.suggestWeek({
    weekStart,
    asOf: '2026-12-19',
    availability: { availableDays: ['2026-12-19'], muayDays: [] },
    queue: { id: 'D', pending: ['D'] },
    hasDraft: false,
    blocksByDay: { '2026-12-19': ['D'] },
    recovery: ctxMod,
    profiles: { '2026-12-19': { D: { lower: true, muscles: ['quadriceps'] } } }
  });
  assert.equal(sim.status, 'review_week');
  assert.ok(sim.rows[0].reasons.includes('volume elevado de passos recentes'));
  assert.ok(sim.rows[0].reasons.includes('sono moderado na noite anterior'));
});

test('consultive-prescription surfaces sleepReview without adding watch calories to PAL', () => {
  const lowSig = HEALTH.recoverySignals({ healthReadings: [makeSleep('2026-12-19', 310)], activitySteps: [] }, '2026-12-19');
  const evidence = {
    entries: Object.values(PRESCRIPTION.DOSE_TABLE).flatMap(s => s.evidenceRefIds).map(id => ({ id }))
  };
  const out = PRESCRIPTION.prescribe({
    safety: 'clear',
    adult: 'adult',
    goal: 'hypertrophy',
    days: 4,
    minutes: 50,
    contextConfirmed: true,
    experience: 'months',
    continuity: 'regular',
    technique: 'adequate',
    readiness: 'ready',
    trend: 'consistent',
    concurrent: 'none',
    healthSignals: lowSig
  }, null, evidence, [], Object.fromEntries(DATA.exercises.map(e => [e.id, e])));
  assert.equal(out.status, 'consultive_prescription_ready');
  assert.equal(out.healthConnectContext.sleepReview, true);
  assert.equal(out.healthConnectContext.sleepMinutes, 310);
  assert.equal(out.healthConnectContext.watchCaloriesAddedToPal, false);
});

test('consultive-ui surfaces Health Connect sleep and activity context in plans assistant', () => {
  const html = CUI.renderPlansAssistant({
    exercises: DATA.exercises,
    sessions: [],
    healthReadings: [makeSleep('2026-12-19', 310)],
    activitySteps: [makeSteps('2026-12-19', 13200)]
  }, { id: 'A', title: 'Costas' }, '2026-12-19');
  assert.ok(html.includes('data-cp4-health'), 'Expected Health Connect note in CP4 assistant');
  assert.ok(html.includes('5h 10min'), html);
  assert.ok(html.includes('passos elevados recentes'), html);
});
