const test = require('node:test');
const assert = require('node:assert/strict');
const NB = require('../native/android-notifications/forja-notifications.js');

const withPlugin = async (plugin, run) => {
  const previous = global.Capacitor;
  global.Capacitor = plugin ? { Plugins: { ForjaNotifications: plugin } } : undefined;
  try { await run(); } finally { global.Capacitor = previous; }
};

test('fora do aplicativo, os métodos novos respondem unavailable sem erro', async () => {
  await withPlugin(null, async () => {
    assert.equal((await NB.schedulePlan([])).status, 'unavailable');
    assert.equal((await NB.cancelPlan()).status, 'unavailable');
    assert.equal((await NB.testNotification({ type: 'meal' })).status, 'unavailable');
    assert.deepEqual(await NB.consumeRoute(), { status: 'unavailable', route: '' });
    assert.equal(NB.onRoute(() => {}), false);
  });
});

test('o plano vai inteiro para o plugin', async () => {
  const calls = [];
  await withPlugin({ schedulePlan: async data => { calls.push(data); return { status: 'scheduled', count: 1 }; } }, async () => {
    const items = [{ id: 'meal-2027-01-02-lunch' }];
    assert.deepEqual(await NB.schedulePlan(items), { status: 'scheduled', count: 1 });
    assert.deepEqual(calls, [{ items }]);
  });
});

test('só rotas conhecidas chegam ao app', async () => {
  let route = 'knee:session-1798-ab12';
  await withPlugin({ consumeRoute: async () => ({ route }) }, async () => {
    assert.equal((await NB.consumeRoute()).route, 'knee:session-1798-ab12');
    for (const ok of ['workout', 'routine', 'meal:lunch']) { route = ok; assert.equal((await NB.consumeRoute()).route, ok); }
    for (const bad of ['javascript:alert(1)', 'meal:', 'knee:a b', 'outra', 5]) { route = bad; assert.equal((await NB.consumeRoute()).route, ''); }
  });
});

test('o aviso de toque com o app aberto é repassado', async () => {
  const listeners = [];
  await withPlugin({ addListener: (name, handler) => listeners.push([name, handler]) }, async () => {
    const handler = () => {};
    assert.equal(NB.onRoute(handler), true);
    assert.deepEqual(listeners, [['forjaRoute', handler]]);
  });
});

test('o descanso leva herói e mensagem, e segue funcionando sem eles', async () => {
  const calls = [];
  await withPlugin({ scheduleRest: async data => { calls.push(data); return { status: 'scheduled' }; } }, async () => {
    const endAt = Date.now() + 60000;
    await NB.scheduleRest(endAt, { title: 'Kael', body: 'x', hero: 'afro_m' });
    await NB.scheduleRest(endAt);
    assert.deepEqual(calls, [{ endAt, title: 'Kael', body: 'x', hero: 'afro_m' }, { endAt }]);
  });
});
