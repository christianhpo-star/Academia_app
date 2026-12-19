'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

globalThis.ForjaCardio = require('../cardio.js');
globalThis.ForjaHealthSessions = require('../health-sessions.js');
globalThis.ForjaHealthSessionReview = require('../health-session-review.js');
globalThis.ForjaHealthSessionArchive = require('../health-session-archive.js');
globalThis.ForjaHealthSessionStore = require('../health-session-store.js');
globalThis.ForjaHealthSessionRuntime = require('../health-session-runtime.js');
globalThis.ForjaConsultivePlanner = require('../consultive-planner.js');
globalThis.ForjaConsultivePrescription = require('../consultive-prescription.js');

const UI = require('../consultive-ui.js');

test('renderPlansAssistant produces consultive HTML without mutating plans or goals', () => {
  const state = {
    exercises: [
      { id: 'pulley', name: 'Pulley frente', group: 'A', active: true, sets: 3, low: 10, high: 12 },
      { id: 'remada', name: 'Remada baixa', group: 'A', active: true, sets: 3, low: 10, high: 12 }
    ],
    sessions: []
  };
  const snapshot = JSON.stringify(state);
  const html = UI.renderPlansAssistant(state, { id: 'A', title: 'Costas + bíceps' }, '2026-12-14');
  assert.match(html, /Assistente consultivo \(CP3\/CP4\)/);
  const cp3 = globalThis.ForjaConsultivePrescription;
  assert.equal(cp3.prescribe(UI.buildInput(state), null, null, []).status, 'context_pending');
  assert.doesNotMatch(html, /cp4-dose|Evidência:|Heurística:/);
  // Exercise the positive rendering contract with an explicitly confirmed
  // synthetic context. This is not a confirmation path in the application.
  const original = cp3.prescribe;
  try {
    cp3.prescribe = (input, ...args) => original({...input, contextConfirmed:true}, ...args);
    const confirmed = UI.renderPlansAssistant(state, {id:'A', title:'Costas + bíceps'});
    assert.match(confirmed, /Evidência:/);
    assert.match(confirmed, /Heurística:/);
  } finally {
    cp3.prescribe = original;
  }
  assert.match(html, /Preservar ficha atual/);
  assert.equal(JSON.stringify(state), snapshot);
});

test('handleFieldChange updates goal/experience without auto-applying', () => {
  let rendered = 0;
  const render = () => { rendered += 1; };
  assert.equal(UI.handleFieldChange({ dataset: { cp4Field: 'goal' }, value: 'strength' }, render), true);
  assert.equal(UI.uiState.goal, 'strength');
  assert.equal(UI.uiState.open, true);
  assert.equal(rendered, 1);
  // Reset default for subsequent tests
  UI.handleFieldChange({ dataset: { cp4Field: 'goal' }, value: 'hypertrophy' }, () => {});
  UI.uiState.open = false;
});
