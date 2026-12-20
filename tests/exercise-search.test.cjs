'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const DATA=require('../data.js');
const SETS=require('../training-sets.js');
global.ForjaTrainingSets=SETS;
global.ForjaMuscleBody=require('../muscle-body.js');
global.ForjaExerciseAnatomy=require('../exercise-anatomy.js');
global.ForjaCatalogRecommendations=require('../catalog-recommendations.js');
const FLEX=require('../flex.js');
const SEARCH=require('../exercise-search.js');

const allExercises=FLEX.options(DATA.exercises,null);

test('normalizes accents, case, stopwords and plurals',()=>{
 assert.equal(SEARCH.norm('Panturrilhas em Pé'), 'panturrilhas em pe');
 assert.ok(SEARCH.tokens('Panturrilhas em Pé').includes('panturrilha'));
 assert.deepEqual(SEARCH.tokens('Supino inclinado com halteres'), ['supino','inclinad','halter']);
});

test('compound and colloquial queries rank direct matches first without broad pollution',()=>{
 const cases=[
  ['supino reto', r=>r[0].exercise.name.toLowerCase().includes('supino reto')],
  ['supino inclinado com halteres', r=>r[0].exercise.id==='supino-inclinado'&&!r.some(x=>x.exercise.id==='supino-barra')],
  ['remada na maquina', r=>r.length>0&&r[0].exercise.name.toLowerCase().includes('remada')],
  ['deltoide posterior', r=>r.some(x=>x.exercise.id==='voador-inverso'||x.exercise.id==='face-pull')],
  ['panturrilha sentado', r=>r[0].exercise.id.includes('panturrilha-sentada')],
  ['parte de trás da coxa', r=>r.some(x=>x.exercise.id.includes('flexora')||x.exercise.id==='stiff')],
  ['abdominal inclinado', r=>r[0].exercise.id.includes('abdominal-inclinado')],
  ['graviton', r=>r.some(x=>x.exercise.id.includes('graviton')||x.exercise.id.includes('barra-fixa'))],
  ['abdutora', r=>r[0].exercise.id.includes('abdutora')||r[0].exercise.id.includes('abducao')],
  ['adutora', r=>r[0].exercise.id.includes('adutora')||r[0].exercise.id.includes('aducao')],
  ['extensor lombar', r=>r.some(x=>x.exercise.id.includes('lombar')||x.exercise.id.includes('hiperextens'))],
  ['elevação lateral na polia', r=>r[0].exercise.id.includes('elevacao-lateral')&&r[0].exercise.id.includes('polia')],
  ['tríceps com corda', r=>r[0].exercise.id==='triceps-corda']
 ];
 for(const [q,pred] of cases){
  const res=SEARCH.search({exercises:allExercises,query:q});
  assert.ok(res.length>0, `Expected results for "${q}"`);
  assert.ok(pred(res), `Failed precision check for "${q}", top=${res.slice(0,5).map(x=>x.exercise.id)}`);
 }
});

test('negative checks: incompatible terms and unrelated queries return empty or exclude wrong muscles',()=>{
 assert.equal(SEARCH.search({exercises:allExercises,query:'xyzinexistente123'}).length, 0);
 assert.equal(SEARCH.search({exercises:allExercises,query:'supino panturrilha'}).length, 0);
 const peck=SEARCH.search({exercises:allExercises,query:'peck deck inverso'});
 assert.equal(peck.length, 1);
 assert.equal(peck[0].exercise.id, 'voador-inverso');
});

test('differentiates primary and secondary muscle matches and prioritizes primary',()=>{
 const res=SEARCH.search({exercises:allExercises,region:'triceps'});
 assert.ok(res.some(r=>r.regionMatch==='primary'));
 assert.ok(res.some(r=>r.regionMatch==='secondary'));
 const firstSecondary=res.findIndex(r=>r.regionMatch==='secondary');
 const lastPrimary=res.findLastIndex(r=>r.regionMatch==='primary');
 assert.ok(lastPrimary<firstSecondary,'Primary matches must rank ahead of secondary matches');
});

test('FA3 underworkedRegions and cautionRegions surface contextual signals without hiding unperformed',()=>{
 const res=SEARCH.search({
  exercises:allExercises,
  region:'rearDelts',
  underworkedRegions:['rearDelts'],
  cautionRegions:['rearDelts']
 });
 assert.ok(res.length>0);
 assert.ok(res[0].signals.some(s=>s.kind==='underworked'));
 assert.ok(res[0].signals.some(s=>s.kind==='caution'));
 assert.ok(res.every(r=>!r.history),'Unperformed exercises must remain visible');
});

test('explicit search intent prevails over recommendation and preserves all IDs without mutation',()=>{
 const rec=new Map([['elevacao-lateral',{rank:1,region:'Ombro'}]]);
 const before=JSON.stringify(allExercises);
 const res=SEARCH.search({exercises:allExercises,query:'supino reto',recommendations:rec});
 assert.ok(res[0].exercise.name.toLowerCase().includes('supino reto'));
 assert.equal(JSON.stringify(allExercises), before);
 assert.equal(new Set(allExercises.map(e=>e.id)).size, allExercises.length);
});
