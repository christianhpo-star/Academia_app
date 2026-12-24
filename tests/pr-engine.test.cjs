const test = require('node:test');
const assert = require('node:assert/strict');
const PR = require('../pr-engine.js');

test('estimated1RM computes Epley 1RM for valid strength sets and rejects invalid/timed', () => {
  assert.equal(PR.estimated1RM(100, 1), 100);
  assert.equal(PR.estimated1RM(80, 6), 96);
  assert.equal(PR.estimated1RM(0, 10), null);
  assert.equal(PR.estimated1RM(20, 25), null);
});

test('detectSessionPRs ignores first session and warmups, detects load/1rm/volume PRs strictly', () => {
  const exercises = [
    { id: 'supino', name: 'Supino reto', unit: 'kg', timed: false },
    { id: 'remada', name: 'Remada baixa', unit: 'kg', timed: false }
  ];
  const sessions = [
    {
      id: 's1',
      day: '2026-12-10',
      timestamp: '2026-12-10T18:00:00.000Z',
      entries: [
        { id: 'supino', sets: [{ load: 40, reps: 10, warmup: true }, { load: 60, reps: 8, warmup: false }] },
        { id: 'remada', sets: [{ load: 50, reps: 10, warmup: false }] }
      ]
    },
    {
      id: 's2',
      day: '2026-12-17',
      timestamp: '2026-12-17T18:00:00.000Z',
      blockTiming: { elapsed: 2400 },
      entries: [
        { id: 'supino', sets: [{ load: 90, reps: 3, warmup: true }, { load: 65, reps: 8, warmup: false }] },
        { id: 'remada', sets: [{ load: 50, reps: 12, warmup: false }] }
      ]
    }
  ];

  const first = PR.detectSessionPRs(sessions, 's1', exercises);
  assert.equal(first.prs.length, 0);
  assert.equal(first.totalSets, 2);

  const second = PR.detectSessionPRs(sessions, 's2', exercises);
  assert.equal(second.durationSec, 2400);
  assert.equal(second.prs.length, 2);
  assert.equal(second.prs[0].exerciseId, 'supino');
  assert.equal(second.prs[0].kind, 'load');
  assert.equal(second.prs[0].value, 65);
  assert.equal(second.prs[1].exerciseId, 'remada');
  assert.equal(second.prs[1].kind, '1rm');
});

test('renderCelebrationCard renders KPIs and PR badges safely', () => {
  const html = PR.renderCelebrationCard({
    sessionId: 's2',
    totalVolume: 1120,
    totalSets: 6,
    totalReps: 54,
    durationSec: 2700,
    prs: [{ exerciseId: 'supino', exerciseName: 'Supino <Reto>', kind: 'load', value: 65, previous: 60, unit: 'kg' }]
  }, 'Treino A', s => String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;'));

  assert.match(html, /Novo recorde pessoal/);
  assert.match(html, /45 min/);
  assert.match(html, /Supino &lt;Reto&gt;/);
  assert.match(html, /Compartilhar resumo/);
});
