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
  assert.match(html, /Evidência:/);
  assert.match(html, /Heurística:/);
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
