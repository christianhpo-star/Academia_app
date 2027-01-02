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

// Quem decide o que está pendente é o app (mesma regra da tela do histórico).
const KNEE = { kneePending: [{ id: 's1', day: '2026-12-18' }] };

test('generates recovery-sleep and knee-pending candidates and supports snooze/dismiss', () => {
  const state = {
    healthReadings: [makeSleep('2026-12-20', 310)],
    sessions: [],
    reminderPrefs: { enabled: true, items: {} }
  };
  const report = REM.assess(state, '2026-12-20', KNEE);
  const ids = report.visible.map(x => x.id);
  assert.ok(ids.includes('recovery-sleep'));
  assert.ok(ids.includes('knee-pending'));

  const sleepItem = report.visible.find(x => x.id === 'recovery-sleep');
  const snoozed = REM.changePreference(state.reminderPrefs, sleepItem.id, sleepItem.signature, 'snooze', '2026-12-20', 14);
  assert.ok(!snoozed.error);
  const after = REM.assess({ ...state, reminderPrefs: snoozed.prefs }, '2026-12-20', KNEE);
  assert.ok(!after.visible.some(x => x.id === 'recovery-sleep'));
});

test('smartSchedulePreview respects quiet hours, disabled flag and caps payload at 3', () => {
  const state = {
    healthReadings: [makeSleep('2026-12-20', 300)],
    sessions: [],
    reminderPrefs: { enabled: true, items: {} }
  };
  const quiet = REM.smartSchedulePreview(state, '2026-12-20', 23, KNEE);
  assert.equal(quiet.quietHours, true);
  assert.deepEqual(quiet.items, []);

  const active = REM.smartSchedulePreview(state, '2026-12-20', 10, KNEE);
  assert.equal(active.quietHours, false);
  assert.equal(active.items.length, 2);
  assert.equal(active.items[0].channel, 'forja-contextual');

  const off = REM.smartSchedulePreview({ ...state, reminderPrefs: { enabled: false, items: {} } }, '2026-12-20', 10, KNEE);
  assert.equal(off.disabled, true);
  assert.deepEqual(off.items, []);
});

test('ForjaNotificationsBridge fails closed when denied and deduplicates per day/signature', async () => {
  const NB = require('../native/android-notifications/forja-notifications.js');
  const prevCap = global.Capacitor;
  const prevSess = global.sessionStorage;
  const store = new Map();
  global.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  let shown = 0;
  let granted = false;
  global.Capacitor = {
    Plugins: {
      ForjaNotifications: {
        status: async () => ({ status: granted ? 'granted' : 'denied' }),
        requestPermission: async () => ({ status: granted ? 'granted' : 'denied' }),
        showContextual: async () => { shown++; return { status: 'shown' }; }
      }
    }
  };
  try {
    const preview = { disabled: false, quietHours: false, items: [{ id: 'recovery-sleep', title: 'Sono', body: 'Curto', signature: 'sig1' }] };
    const r1 = await NB.syncContextual(preview, '2026-12-20');
    assert.equal(r1.status, 'denied');
    assert.equal(shown, 0);

    granted = true;
    const r2 = await NB.syncContextual(preview, '2026-12-20');
    assert.equal(r2.status, 'shown');
    assert.equal(shown, 1);

    const r3 = await NB.syncContextual(preview, '2026-12-20');
    assert.equal(r3.status, 'deduplicated');
    assert.equal(shown, 1);
  } finally {
    global.Capacitor = prevCap;
    global.sessionStorage = prevSess;
  }
});
