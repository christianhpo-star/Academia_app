'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const data = require('../data.js');
const flex = require('../flex.js');
const sets = require('../training-sets.js');
const anatomy = require('../exercise-anatomy.js');
const dose = require('../dose.js');
const muscleMap = require('../muscle-map.js');

const TODAY = '2026-12-26';

test('bird-dog is available in flex catalog, bodyweight sets, anatomy and dose', () => {
  const ex = flex.catalog.find(item => item.id === 'bird-dog');
  assert.ok(ex, 'bird-dog should exist in flex.catalog');
  assert.equal(ex.active, false);
  assert.equal(ex.bodyweight, true);
  assert.equal(ex.repPerSide, true);
  assert.equal(ex.complement, 'abdomen');
  assert.equal(sets.allowsZero('bird-dog'), true);
  assert.ok(anatomy.describe('bird-dog'));
  assert.equal(dose.workSets({ id: 'bird-dog', sets: [{ load: 0, reps: 12, warmup: false }] }).length, 1);
});

test('all MUAY_SHARED_EXERCISES map to valid catalog, anatomy and dose entries', () => {
  const knownIds = new Set([
    ...data.exercises.map(ex => ex.id),
    ...flex.catalog.map(ex => ex.id),
  ]);
  const map = muscleMap.MUAY_SHARED_EXERCISES;
  assert.deepEqual(Object.keys(map).sort(), [
    'bird-dog', 'bridge', 'calf', 'dead-bug', 'plank', 'reverse-lunge', 'side-plank',
  ]);
  for (const [drillId, canonicalId] of Object.entries(map)) {
    assert.ok(knownIds.has(canonicalId), `${drillId} -> ${canonicalId} missing from catalog`);
    assert.ok(anatomy.describe(canonicalId), `${canonicalId} missing from anatomy`);
  }
});

test('shared Muay home drills contribute sets to muscle-map heat map', () => {
  const state = {
    exercises: [...data.exercises],
    sessions: [],
    muay: {
      sessions: [{
        id: 'muay-home-1',
        day: TODAY,
        place: 'casa',
        kind: 'individual',
        activities: [
          { id: 'a1', name: 'Prancha frontal', homeDrillId: 'plank', unit: 'sec', sets: 3, quantity: 30 },
          { id: 'a2', name: 'Prancha lateral', homeDrillId: 'side-plank', unit: 'sec', sets: 2, quantity: 25 },
          { id: 'a3', name: 'Dead bug', homeDrillId: 'dead-bug', unit: 'reps', sets: 2, quantity: 10 },
          { id: 'a4', name: 'Bird dog', homeDrillId: 'bird-dog', unit: 'reps', sets: 2, quantity: 12 },
          { id: 'a5', name: 'Ponte de glúteos', homeDrillId: 'bridge', unit: 'reps', sets: 2, quantity: 15 },
          { id: 'a6', name: 'Elevação de panturrilha unilateral', homeDrillId: 'calf', unit: 'reps', sets: 2, quantity: 15 },
          { id: 'a7', name: 'Afundo reverso controlado', homeDrillId: 'reverse-lunge', unit: 'reps', sets: 2, quantity: 10 },
        ],
      }],
    },
  };
  const m = muscleMap.model(state, TODAY, 7);
  assert.equal(m.muayCore.sessions, 1);
  // abs: plank(3) + dead-bug(2) + bird-dog(2) = 7 direct; side-plank(2) = 1 indirect -> total 8
  assert.equal(m.byId.abs.directSets, 7);
  assert.equal(m.byId.abs.indirectSets, 2);
  assert.ok(m.byId.abs.level > 0);
  // glutes: bridge(2) direct + reverse-lunge(2) indirect
  assert.equal(m.byId.glutes.directSets, 2);
  assert.equal(m.byId.glutes.indirectSets, 2);
  assert.equal(m.byId.calves.directSets, 2);
  assert.equal(m.byId.quadriceps.directSets, 2);

  const html = muscleMap.content(state, TODAY, { days: 7, selected: 'abs' });
  assert.match(html, /via Muay em casa/);
});

test('pure Muay combat drills stay out of heat-map directSets', () => {
  const state = {
    exercises: [...data.exercises],
    sessions: [],
    muay: {
      sessions: [{
        id: 'muay-combat-1',
        day: TODAY,
        place: 'casa',
        kind: 'individual',
        activities: [
          { id: 'c1', name: 'Aquecimento dinâmico', homeDrillId: 'warmup', unit: 'min', sets: 1, quantity: 5 },
          { id: 'c2', name: 'Jab isolado', homeDrillId: 'jab', unit: 'reps', sets: 3, quantity: 15 },
          { id: 'c3', name: 'Chute circular lento', homeDrillId: 'round-kick', unit: 'reps', sets: 3, quantity: 8 },
          { id: 'c4', name: 'Teep controlado', homeDrillId: 'teep', unit: 'reps', sets: 3, quantity: 10 },
          { id: 'c5', name: 'Sparring', category: 'sparring', unit: 'min', sets: 3, quantity: 3 },
        ],
      }],
    },
  };
  const m = muscleMap.model(state, TODAY, 7);
  assert.equal(m.muayCore.sessions, 0);
  assert.equal(m.totalSets, 0);
  assert.equal(m.byId.abs.directSets, 0);
  assert.equal(m.byId.quadriceps.directSets, 0);
});

test('same canonical exercise on the same day is not double-counted', () => {
  const state = {
    exercises: [...data.exercises],
    sessions: [{
      id: 'str-1',
      day: TODAY,
      entries: [
        { id: 'prancha-frontal', sets: [{ load: 0, reps: 30, warmup: false }, { load: 0, reps: 30, warmup: false }] },
      ],
    }],
    muay: {
      sessions: [{
        id: 'muay-dup-1',
        day: TODAY,
        place: 'casa',
        kind: 'individual',
        activities: [
          { id: 'd1', name: 'Prancha frontal', homeDrillId: 'plank', unit: 'sec', sets: 3, quantity: 30 },
          { id: 'd2', name: 'Bird dog', homeDrillId: 'bird-dog', unit: 'reps', sets: 2, quantity: 12 },
        ],
      }],
    },
  };
  const m = muscleMap.model(state, TODAY, 7);
  // Only strength prancha-frontal (2) + Muay bird-dog (2) = 4 direct abs sets (no plank double count)
  assert.equal(m.byId.abs.directSets, 4);
  assert.equal(m.muayCore.byId.abs, 2);
});
