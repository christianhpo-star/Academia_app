const test = require('node:test');
const assert = require('node:assert/strict');

global.ForjaDailyRoutine = require('../daily-routine.js');
global.ForjaNotificationHeroes = require('../notification-heroes.js');
const P = require('../notification-plan.js');
const R = global.ForjaDailyRoutine;
const H = global.ForjaNotificationHeroes;

const at = (d, h = 0, m = 0) => new Date(2027, 0, d, h, m).getTime();
const prefs = change => { const p = P.defaults(); change(p); return p; };
const build = (state, p, now, kneePending = []) => P.build({ state, prefs: p, now, kneePending });
const session = (id, ms) => ({ id, timestamp: new Date(ms).toISOString() });

test('tudo desligado não gera avisos', () => {
  assert.deepEqual(build({}, P.defaults(), at(2, 10)), []);
});

test('refeições: 14 dias, pula horário passado e refeição registrada', () => {
  const state = { nutrition: { entries: [{ date: '2027-01-02', mealType: 'dinner' }] } };
  const items = build(state, prefs(p => { p.meals.enabled = true; }), at(2, 11, 30));
  assert.deepEqual(items.filter(i => i.when.startsWith('2027-01-02')).map(i => i.id), ['meal-2027-01-02-lunch']);
  assert.equal(items.length, 1 + 13 * 3);
  assert.equal(items.at(-1).when, '2027-01-15T20:00');
  assert.equal(items[0].route, 'meal:lunch');
  assert.equal(items[0].type, 'meal');
});

// O alarme é inexato: recalcular depois do horário não pode apagar o aviso que o Android ainda vai mostrar.
test('vencido há menos de 2 h continua na lista; registrado, confirmado ou velho não', () => {
  const p = prefs(x => { x.meals.enabled = true; });
  const has = (state, now) => build(state, p, now).some(i => i.id === 'meal-2027-01-02-lunch');
  assert.ok(has({}, at(2, 13)));
  assert.ok(has({}, at(2, 14, 59)));
  assert.ok(!has({}, at(2, 15, 1)));
  assert.ok(!has({ nutrition: { entries: [{ date: '2027-01-02', mealType: 'lunch' }] } }, at(2, 13, 5)));
});

test('herói: arquivo no item, sem repetir em seguida, e estável ao recalcular', () => {
  const p = prefs(x => { x.meals.enabled = true; });
  const items = build({}, p, at(2, 10));
  const files = H.HEROES.map(h => h.file);
  items.forEach((item, i) => {
    assert.ok(files.includes(item.hero), item.hero);
    assert.equal(item.title, H.HEROES.find(h => h.file === item.hero).name);
    if (i) assert.notEqual(item.hero, items[i - 1].hero);
  });
  assert.deepEqual(build({}, p, at(2, 10, 30)), items);
  const fixed = build({}, prefs(x => { x.meals.enabled = true; x.hero = 'maya'; }), at(2, 10));
  assert.ok(fixed.every(i => i.hero === 'afro_f' && i.title === 'Maya'));
});

test('depois de um aviso disparar, o próximo mantém o herói e não repete o que acabou de falar', () => {
  const p = prefs(x => { x.meals.enabled = true; });
  for (let day = 2; day < 30; day++) {
    const before = build({}, p, at(day, 10));
    const after = build({}, p, at(day, 13, 5));
    // before[0] é o café (ainda recente às 10 h); before[1], o almoço; before[2], o jantar.
    assert.equal(after[0].id, before[1].id);
    assert.equal(after[0].hero, before[1].hero);
    assert.equal(after[1].id, before[2].id);
    assert.equal(after[1].hero, before[2].hero);
    assert.notEqual(after[1].hero, after[0].hero);
  }
});

test('recalcular no dia seguinte mantém os heróis já escolhidos', () => {
  const p = prefs(x => { x.meals.enabled = true; });
  let changed = 0;
  for (let day = 2; day < 60; day++) {
    const today = build({}, p, at(day, 10));
    const tomorrow = build({}, p, at(day + 1, 0, 10));
    const byId = new Map(today.map(i => [i.id, i.hero]));
    for (const item of tomorrow.slice(0, 6)) if (byId.get(item.id) !== item.hero) changed++;
  }
  assert.equal(changed, 0);
});

test('recuperação: 24 h, fora do silêncio, um aviso só', () => {
  assert.equal(P.recoveryAt(at(1, 18)), at(2, 18));
  assert.equal(P.recoveryAt(at(1, 23)), at(3, 7));
  assert.equal(P.recoveryAt(at(1, 5)), at(2, 7));
  const pending = [session('velha', at(0, 10)), session('b', at(2, 9)), session('a', at(1, 18))];
  const items = build({}, prefs(p => { p.recovery = true; }), at(2, 10), pending);
  assert.deepEqual(items.map(i => [i.id, i.route, i.at]), [['recovery-a', 'knee:a', at(2, 18)]]);
});

test('rotina: um aviso por horário, mesmo em silêncio, sem nome do item', () => {
  let a = R.addCustom(R.defaults(), 'Losartana', '23:00').archive;
  a = R.addCustom(a, 'Vitamina D', '23:00').archive;
  a = R.addCustom(a, 'Água').archive;
  const p = prefs(x => { x.routine = true; });
  const items = build({ dailyRoutine: a }, p, at(2, 10));
  assert.equal(items.length, 14);
  assert.equal(items[0].id, 'routine-2027-01-02-2300');
  assert.equal(items[0].route, 'routine');
  assert.doesNotMatch(items[0].title + items[0].body, /Losartana|Vitamina/);
  for (const s of a.customItems.filter(s => s.time)) a = R.toggleRecord(a, s.id, '2027-01-02').archive;
  assert.equal(build({ dailyRoutine: a }, p, at(2, 10)).length, 13);
});

test('armazenamento corrompido volta ao padrão', () => {
  assert.deepEqual(P.normalize('x'), P.defaults());
  assert.equal(P.normalize({ version: 1, hero: 'ninguem' }).hero, 'surprise');
  assert.equal(P.normalize({ version: 1, hero: 'kael' }).hero, 'kael');
  assert.equal(P.load({ getItem: () => '{quebrado' }).recovery, false);
  assert.equal(P.load(undefined).rest, true);
  const quiet = prefs(x => { x.meals.slots.supper.time = '22:30'; });
  assert.equal(P.normalize(quiet).meals.slots.supper.time, '21:30');
});

test('preferências ficam na chave própria e sobrevivem à releitura', () => {
  const data = new Map();
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(P.store(storage, prefs(x => { x.recovery = true; x.meals.slots.snack.on = true; })), true);
  assert.deepEqual([...data.keys()], ['forja.notifications.v1']);
  assert.equal(P.load(storage).recovery, true);
  assert.equal(P.load(storage).meals.slots.snack.on, true);
  assert.equal(P.store({ setItem: () => { throw new Error('cheio'); } }, P.defaults()), false);
});

test('aviso ao abrir o app nunca leva dado de saúde', () => {
  const preview = { disabled: false, quietHours: false, items: [
    { id: 'knee-pending', title: 'Avaliação do joelho pendente', body: 'joelho', signature: '1' },
    { id: 'recovery-sleep', title: 'Sono curto', body: '5h10 de sono', signature: '2' },
    { id: 'weight-check', title: 'Variação de peso', body: 'pesagens', signature: '3' }] };
  const off = P.lockSafe(preview, P.defaults());
  assert.equal(off.items.length, 1);
  assert.equal(off.items[0].title, 'FORJA');
  assert.equal(off.items[0].body, 'Há uma sugestão de revisão esperando.');
  const on = P.lockSafe(preview, prefs(p => { p.recovery = true; p.hero = 'maya'; }));
  assert.deepEqual(on.items.map(i => i.id), ['recovery-sleep', 'weight-check']);
  assert.equal(on.items[0].title, 'Maya');
  assert.equal(on.items[0].body, H.render('maya', 'recovery').body);
  assert.equal(on.items[1].title, 'FORJA');
  assert.deepEqual(P.lockSafe({ disabled: true, items: [] }, P.defaults()).items, []);
});
