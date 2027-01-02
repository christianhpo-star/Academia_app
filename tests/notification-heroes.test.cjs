const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../notification-heroes.js');

const MEALS = ['breakfast', 'lunch', 'snack', 'dinner', 'supper'];

test('12 heróis, sem marcador sobrando, com imagem no repositório', () => {
  assert.equal(H.HEROES.length, 12);
  assert.equal(new Set(H.HEROES.map(h => h.id)).size, 12);
  for (const h of H.HEROES) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/brand/heroes', `forja_hero_${h.file}.webp`)), h.id);
    for (const kind of ['rest', 'meal', 'recovery', 'routine'])
      for (const meal of MEALS) {
        const r = H.render(h.id, kind, meal);
        assert.equal(r.title, h.name);
        assert.ok(r.body.length > 0);
        assert.doesNotMatch(r.body, /[{}]/);
      }
    for (const kind of ['recovery', 'routine'])
      assert.doesNotMatch(H.render(h.id, kind).body, /\b(joelho|sono|dor|rem[eé]dio|medicamento|suplemento|peso)\b/i);
  }
});

test('preposição concorda com a refeição', () => {
  assert.equal(H.render('dante', 'meal', 'lunch').body, 'E o registro do almoço? Está no banco de reservas!');
  assert.equal(H.render('dante', 'meal', 'supper').body, 'E o registro da ceia? Está no banco de reservas!');
  assert.equal(H.render('kael', 'meal', 'breakfast').body, 'Café da manhã pendente. Registre para manter o controle.');
  assert.equal(H.render('rafael', 'meal', 'supper').body, 'Missão aberta: registrar a ceia. Recompensa: diário em dia.');
});

test('favorito fixo; surpresa não repete o anterior e passa por todos', () => {
  assert.equal(H.pick('kael', 'x', 'kael'), 'kael');
  let prev = '';
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const id = H.pick(H.SURPRISE, 'k' + i, prev);
    assert.notEqual(id, prev);
    assert.ok(H.HEROES.some(h => h.id === id));
    seen.add(id);
    prev = id;
  }
  assert.equal(seen.size, 12);
});

test('surpresa é estável para a mesma chave; herói desconhecido vale como surpresa', () => {
  assert.equal(H.pick(H.SURPRISE, 'meal-2027-01-02-lunch', 'kael'), H.pick(H.SURPRISE, 'meal-2027-01-02-lunch', 'kael'));
  assert.ok(H.HEROES.some(h => h.id === H.pick('ninguem', 'x')));
});
