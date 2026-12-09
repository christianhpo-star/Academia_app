/* Local plan tests intentionally use synthetic data, not the bundled prescription. */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fixture=()=>({schemaVersion:2,meals:{lunch:[{
  id:'fixture-lunch',label:'Opção de teste',page:1,
  groups:[{label:'Alternativas',choices:[
    {name:'Alimento fictício A',qty:null,unit:'g'},
    {name:'Alimento fictício B',qty:2,unit:'unit'}
  ]},{label:'Opcional',optional:true,choices:[{name:'Não adicionar',qty:0,unit:'g'}]}],
  notes:['Exemplo sintético.']
}]}});
global.ForjaPrescription=fixture();
const PLAN=require('../nutrition-presets.js');
delete global.ForjaPrescription;
const N=require('../nutrition.js');
const encode=x=>JSON.stringify(x);
const from=x=>PLAN.fromLocalPlan(encode(x));

test('local plan exposes independent frozen presets without activating or mutating legacy',()=>{
  const before=PLAN.data;
  const plan=fixture();plan.meals.lunch[0].id='local-lunch';
  const local=from(plan);
  assert.equal(local.find('local-lunch').title,'Opção de teste');
  assert.equal(PLAN.find('local-lunch'),null);
  assert.equal(PLAN.data,before);
  assert.equal(local.forMeal('lunch').length,1);
  assert.ok(Object.isFrozen(local.data.meals.lunch[0].groups[0].choices));
  assert.ok(Object.isFrozen(local.recipes));
  plan.meals.lunch[0].groups[0].choices[0].name='alterado';
  assert.equal(local.find('local-lunch').groups[0].choices[0].name,'Alimento fictício A');
});
test('unknown mass requires entry and alternatives never become a combined meal',()=>{
  const p=from(fixture());
  let n=0;const id=k=>k+'-'+(++n);
  assert.equal(p.makeEntry('fixture-lunch','2026-12-08',id),null);
  const grams=p.makeEntry('fixture-lunch','2026-12-08',id,[0,0],[75,0]);
  assert.ok(N.validEntry(grams));
  assert.equal(grams.items.length,1);
  assert.equal(grams.items[0].grams,75);
  assert.equal(grams.items[0].nutrientsPer100g.energyKcal,null);
  const units=p.makeEntry('fixture-lunch','2026-12-08',id,[1,0]);
  assert.ok(N.validEntry(units));
  assert.equal(units.items[0].quantity,2);
  assert.equal(units.items[0].grams,null);
  assert.equal(units.items[0].label,'Alimento fictício B');
});
test('projection excludes unrelated metadata and unknown keys',()=>{
  const plan=fixture();
  plan.source={unrelated:'synthetic'};
  plan.profile={unrelated:'synthetic'};
  plan.meals.lunch[0].unexpected='synthetic';
  const clean=PLAN.parseLocalPlan(encode(plan));
  assert.deepEqual(Object.keys(clean),['schemaVersion','meals']);
  assert.equal(Object.hasOwn(clean.meals.lunch[0],'unexpected'),false);
  assert.ok(Object.isFrozen(clean));
});
test('invalid input fails closed without touching the active plan',()=>{
  const before=PLAN.data;
  for(const bad of [null,'','{',' '.repeat(524289),'{"schemaVersion":2,"meals":{}}']){
    assert.throws(()=>PLAN.fromLocalPlan(bad),/incompatível/);
  }
  assert.equal(PLAN.data,before);
});
test('reject duplicate ids, malformed groups, bad quantities and invalid catalog IDs',()=>{
  const mutations=[
    p=>p.meals.dinner=[p.meals.lunch[0]],
    p=>p.meals.lunch[0].groups=[],
    p=>p.meals.lunch[0].groups[0].choices=[],
    p=>p.meals.lunch[0].groups[0].choices[0].qty=-1,
    p=>p.meals.lunch[0].groups[0].choices[0].qty='12',
    p=>delete p.meals.lunch[0].groups[0].choices[0].qty,
    p=>p.meals.lunch[0].groups[0].choices[0].unit='kg',
    p=>p.meals.lunch[0].groups[0].choices[0].foodId='not a valid id',
    p=>p.meals.lunch[0].notes=['x'.repeat(601)],
    p=>p.meals.lunch[0].page=-1
  ];
  for(const mutate of mutations){const p=fixture();mutate(p);assert.throws(()=>from(p),/incompatível/);}
});
test('reject prototype-key meals and oversized lists',()=>{
  assert.throws(()=>PLAN.parseLocalPlan('{"schemaVersion":2,"meals":{"__proto__":[]}}'),/incompatível/);
  const p=fixture();p.meals.lunch[0].groups[0].choices=Array(101).fill({name:'Fixture',qty:1,unit:'g'});
  assert.throws(()=>from(p),/incompatível/);
});
test('unknown catalog reference stays an unknown nutritional snapshot',()=>{
  const p=fixture();p.meals.lunch[0].groups[0].choices[0]={name:'Fixture',qty:12,unit:'g',foodId:'synthetic:missing'};
  let n=0;const entry=from(p).makeEntry('fixture-lunch','2026-12-08',k=>k+'-'+(++n));
  assert.ok(N.validEntry(entry));
  assert.equal(entry.items[0].foodId,null);
  assert.equal(entry.items[0].nutrientsPer100g.proteinG,null);
});

test('optional local document roundtrips with the full original metadata and no history mutation',()=>{
  const doc=fixture();doc.source={description:'Synthetic metadata preserved outside projection'};
  const raw=JSON.stringify(doc,null,2);
  const a={...N.archive(),localMealPlan:raw};
  assert.ok(N.validArchive(a));
  assert.equal(PLAN.documentForArchive(a),raw);
  assert.deepEqual(N.merge(undefined,JSON.parse(JSON.stringify(a))),a);
  assert.equal(PLAN.forArchive(a).find('fixture-lunch').title,'Opção de teste');
  assert.equal(Object.hasOwn(PLAN.forArchive(a).data,'source'),false);
  const other=fixture();other.meals.lunch[0].id='backup-lunch';
  const b={...N.archive(),localMealPlan:encode(other)};
  assert.equal(N.merge(a,b).localMealPlan,raw);
  assert.equal(N.merge(N.archive(),b).localMealPlan,b.localMealPlan);
  assert.equal(N.merge(a,N.archive()).localMealPlan,raw);
  assert.equal(N.validArchive({...a,localMealPlan:'{invalid'}),false);
  assert.equal(N.validArchive({...a,localMealPlan:null}),false);
});
test('legacy backup export reads whole bundled document without activating it',()=>{
  const a=N.archive(),before=encode(a);
  const raw=PLAN.documentForArchive(a);
  assert.deepEqual(JSON.parse(raw),PLAN.data);
  assert.equal(encode(a),before);
  assert.equal(PLAN.forArchive(a),PLAN);
  assert.equal(N.merge(a,N.archive()).localMealPlan,undefined);
});
