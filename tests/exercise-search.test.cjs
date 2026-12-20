'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const DATA=require('../data.js');
const SETS=require('../training-sets.js');
global.ForjaTrainingSets=SETS;
global.ForjaMuscleBody=require('../muscle-body.js');
global.ForjaAnatomy=require('../exercise-anatomy.js');
global.ForjaCatalogRecommendations=require('../catalog-recommendations.js');
const FLEX=require('../flex.js');
const SEARCH=require('../exercise-search.js');

const allExercises=FLEX.options(DATA.exercises,null);

test('normalizes accents, case and plurals',()=>{
 assert.equal(SEARCH.norm('Panturrilhas em Pé'), 'panturrilhas em pe');
 assert.ok(SEARCH.tokens('Panturrilhas').includes('panturrilha'));
});

test('finds exercises by colloquial PT/EN synonyms and equipment',()=>{
 const cases=[
  ['ombro', ids=>ids.some(id=>id.includes('elevacao')||id.includes('desenvolvimento'))],
  ['deltoide posterior', ids=>ids.some(id=>id.includes('voador-inverso')||id.includes('face-pull'))],
  ['parte de trás da coxa', ids=>ids.some(id=>id.includes('flexora')||id.includes('stiff'))],
  ['abdutora', ids=>ids.some(id=>id.includes('abdutora'))],
  ['graviton', ids=>ids.some(id=>id.includes('graviton')||id.includes('barra-fixa'))],
  ['panturrilha sentado', ids=>ids[0].includes('panturrilha-sentada')],
  ['lombar', ids=>ids.some(id=>id.includes('stiff')||id.includes('hiperextens')||id.includes('terra'))]
 ];
 for(const [q,pred] of cases){
  const res=SEARCH.search({exercises:allExercises,query:q});
  assert.ok(res.length>0, `Expected results for "${q}"`);
  assert.ok(pred(res.map(r=>r.exercise.id)), `Expected matching exercise for "${q}", got ${res.slice(0,5).map(r=>r.exercise.id)}`);
 }
});

test('differentiates primary and secondary muscle matches and prioritizes primary',()=>{
 const res=SEARCH.search({exercises:allExercises,region:'triceps'});
 assert.ok(res.some(r=>r.regionMatch==='primary'));
 assert.ok(res.some(r=>r.regionMatch==='secondary'));
 const firstSecondary=res.findIndex(r=>r.regionMatch==='secondary');
 const lastPrimary=res.findLastIndex(r=>r.regionMatch==='primary');
 assert.ok(lastPrimary<firstSecondary,'Primary matches must rank ahead of secondary matches');
});

test('combines anatomical region with text filter without hiding unperformed exercises',()=>{
 const state={sessions:[{id:'s1',day:'2026-12-18',planId:'B',entries:[{id:'supino-inclinado',sets:[{load:22,reps:10,warmup:false}]}]}]};
 const res=SEARCH.search({exercises:allExercises,region:'chest',query:'supino',state});
 assert.ok(res.length>=2);
 const inclinado=res.find(r=>r.exercise.id==='supino-inclinado');
 assert.ok(inclinado.signals.some(s=>s.kind==='history'&&s.label.includes('22 kg')));
 assert.ok(res.some(r=>!r.history),'Unperformed exercises must remain visible');
});

test('explicit search intent prevails over recommendation and preserves all IDs',()=>{
 const rec=new Map([['elevacao-lateral',{rank:1,region:'Ombro'}]]);
 const res=SEARCH.search({exercises:allExercises,query:'supino reto',recommendations:rec});
 assert.ok(res[0].exercise.name.toLowerCase().includes('supino reto'));
 assert.equal(new Set(allExercises.map(e=>e.id)).size, allExercises.length);
});
