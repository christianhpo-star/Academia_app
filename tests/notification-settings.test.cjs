const test = require('node:test');
const assert = require('node:assert/strict');

global.ForjaNotificationHeroes = require('../notification-heroes.js');
global.ForjaDailyRoutine = require('../daily-routine.js');
const P = require('../notification-plan.js');
global.ForjaNotificationPlan = P;
const S = require('../notification-settings.js');

const granted = { granted: true };
// O botão de um tipo: o que ele mostra e o que vai pedir.
const button = (html, type) => html.match(new RegExp(`<button[^>]*data-action="notif-type" data-type="${type}"[^>]*>([^<]*)</button>`));

test('apply liga e desliga cada tipo sem mutar a entrada', () => {
  const base = P.defaults(), copy = JSON.stringify(base);
  for (const type of ['rest', 'meals', 'recovery', 'routine']) {
    const { prefs } = S.apply(base, 'notif-type', { type });
    assert.equal(type === 'meals' ? prefs.meals.enabled : prefs[type], type !== 'rest', type);
  }
  assert.equal(S.apply(base, 'notif-type', { type: 'rest', on: 'true' }).prefs.rest, true);
  assert.equal(S.apply(base, 'notif-type', { type: 'recovery', on: 'false' }).prefs.recovery, false);
  assert.equal(S.apply(base, 'notif-meal', { meal: 'snack' }).prefs.meals.slots.snack.on, true);
  assert.equal(S.apply(base, 'notif-time', { meal: 'lunch', time: '12:30' }).prefs.meals.slots.lunch.time, '12:30');
  assert.equal(S.apply(base, 'notif-hero', { hero: 'maya' }).prefs.hero, 'maya');
  assert.equal(S.apply(base, 'notif-hero', { hero: 'surprise' }).prefs.hero, 'surprise');
  assert.equal(JSON.stringify(base), copy);
});

test('horário em silêncio, refeição, tipo e herói desconhecidos são recusados', () => {
  const base = P.defaults();
  for (const [action, data] of [
    ['notif-time', { meal: 'supper', time: '22:30' }], ['notif-time', { meal: 'lunch', time: '' }],
    ['notif-time', { meal: 'brunch', time: '10:00' }], ['notif-meal', { meal: 'brunch' }],
    ['notif-type', { type: 'outro' }], ['notif-hero', { hero: 'ninguem' }], ['notif-outro', {}]
  ]) {
    const result = S.apply(base, action, data);
    assert.ok(result.error, action + JSON.stringify(data));
    assert.equal(result.prefs, undefined);
  }
  assert.match(S.apply(base, 'notif-time', { meal: 'supper', time: '22:30' }).error, /22h.*7h/);
});

test('uma linha por tipo; descanso vem ligado e os demais desligados', () => {
  const html = S.render(P.defaults(), granted);
  assert.equal(button(html, 'rest')[1], 'Desativar');
  for (const type of ['meals', 'recovery', 'routine']) assert.equal(button(html, type)[1], 'Ativar', type);
  assert.match(html, /data-action="notif-test" data-type="rest"/);
  assert.doesNotMatch(html, /data-action="notif-test" data-type="meals"/);
  assert.match(html, /reminder-exact-alarm/);
  assert.doesNotMatch(html, /data-notif-time=/);
});

test('refeições ligadas mostram os cinco horários e o que está marcado', () => {
  const html = S.render(S.apply(P.defaults(), 'notif-type', { type: 'meals' }).prefs, granted);
  assert.equal((html.match(/data-notif-time=/g) || []).length, 5);
  assert.match(html, /data-notif-meal="lunch" checked/);
  assert.match(html, /data-notif-meal="snack"(?! checked)/);
  assert.match(html, /data-notif-time="snack" value="16:30"[^>]*disabled/);
  assert.match(html, /data-action="notif-test" data-type="meals"/);
});

test('sem permissão nada aparece ligado e o botão pede para ligar, não desligar', () => {
  const html = S.render(P.defaults(), { granted: false });
  assert.equal(button(html, 'rest')[1], 'Ativar');
  assert.match(button(html, 'rest')[0], /data-on="true"/);
  assert.doesNotMatch(html, /Ligado/);
});

test('o caminho nos ajustes do Android aparece após recusa, não antes de perguntar', () => {
  assert.doesNotMatch(S.render(P.defaults(), { granted: false }), /Ajustes do Android/);
  assert.match(S.render(P.defaults(), { granted: false, denied: true }), /Ajustes do Android › Apps › FORJA › Notificações/);
  const enabled = S.apply(P.defaults(), 'notif-type', { type: 'recovery' }).prefs;
  assert.match(S.render(enabled, { granted: false }), /Ajustes do Android/);
  assert.doesNotMatch(S.render(enabled, granted), /Ajustes do Android/);
});

test('herói: fechado mostra a escolha; aberto oferece Surpresa e os 12', () => {
  const closed = S.render(P.defaults(), granted);
  assert.match(closed, /Surpresa · alterna entre os 12/);
  assert.doesNotMatch(closed, /data-action="notif-hero" data-hero=/);
  const open = S.render(S.apply(P.defaults(), 'notif-hero', { hero: 'kael' }).prefs, { granted: true, open: true });
  assert.equal((open.match(/data-action="notif-hero" data-hero=/g) || []).length, 13);
  assert.match(open, /data-hero="kael" aria-pressed="true"/);
  assert.match(open, /Kael · Foco no treino · sério/);
  assert.match(open, /Descanso encerrado\. Postura, respiração, execução\./);
  assert.match(open, /assets\/brand\/heroes\/forja_hero_afro_m\.webp/);
});
