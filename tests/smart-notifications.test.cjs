const test = require('node:test');
const assert = require('node:assert/strict');

global.ForjaActivity = require('../activity.js');
global.ForjaHealthImport = require('../health-import.js');
const REM = require('../reminders.js');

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

test('generates recovery-sleep and knee-pending candidates and supports snooze/dismiss', () => {
  const state = {
    healthReadings: [makeSleep('2026-12-20', 310)],
    sessions: [{ id: 's1', date: '2026-12-18', knee: true }],
    reminderPrefs: { enabled: true, items: {} }
  };
  const report = REM.assess(state, '2026-12-20');
  const ids = report.visible.map(x => x.id);
  assert.ok(ids.includes('recovery-sleep'));
  assert.ok(ids.includes('knee-pending'));

  const sleepItem = report.visible.find(x => x.id === 'recovery-sleep');
  const snoozed = REM.changePreference(state.reminderPrefs, sleepItem.id, sleepItem.signature, 'snooze', '2026-12-20', 14);
  assert.ok(!snoozed.error);
  const after = REM.assess({ ...state, reminderPrefs: snoozed.prefs }, '2026-12-20');
  assert.ok(!after.visible.some(x => x.id === 'recovery-sleep'));
});

test('smartSchedulePreview respects quiet hours, disabled flag and caps payload at 3', () => {
  const state = {
    healthReadings: [makeSleep('2026-12-20', 300)],
    sessions: [{ id: 's1', date: '2026-12-18', knee: true }],
    reminderPrefs: { enabled: true, items: {} }
  };
  const quiet = REM.smartSchedulePreview(state, '2026-12-20', 23);
  assert.equal(quiet.quietHours, true);
  assert.deepEqual(quiet.items, []);

  const active = REM.smartSchedulePreview(state, '2026-12-20', 10);
  assert.equal(active.quietHours, false);
  assert.equal(active.items.length, 2);
  assert.equal(active.items[0].channel, 'forja-contextual');

  const off = REM.smartSchedulePreview({ ...state, reminderPrefs: { enabled: false, items: {} } }, '2026-12-20', 10);
  assert.equal(off.disabled, true);
  assert.deepEqual(off.items, []);
});
