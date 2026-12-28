'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const N=require('../nutrition.js');
const CAT=require('../nutrition-catalog.js');
let seq=0;
const id=prefix=>prefix+'-'+(++seq);
const entry=item=>({id:id('meal'),date:'2026-12-27',mealType:'snack',time:null,notes:'',items:[item]});

test('Red Velvet Starbucks and cafe cappuccinos exist, validate and contain no ≈ symbol',()=>{
  const expectedIds=[
    'recipe:torta-red-velvet-starbucks',
    'recipe:cappuccino-pistache-mr-black',
    'recipe:cappuccino-tradicional-cafeteria',
    'recipe:cappuccino-italiano-cafeteria',
    'recipe:cappuccino-baunilha-cafeteria',
    'recipe:cappuccino-caramelo-cafeteria',
    'recipe:cappuccino-avela-cafeteria',
    'recipe:cappuccino-mocha-chocolate-cafeteria',
    'recipe:cappuccino-gelado-iced-cafeteria',
    'drink:starbucks-frappuccino-classico-280ml',
    'drink:starbucks-frappuccino-caramelo-280ml',
    'drink:starbucks-frappuccino-mocha-280ml',
  ];
  for(const fid of expectedIds){
    const food=CAT.find(fid);
    assert.ok(food,'missing '+fid);
    assert.equal(N.validFood(food),true,'invalid '+fid);
    assert.equal(/≈/.test(JSON.stringify(food)),false,'no ≈ in '+fid);
  }
});

test('search finds Red Velvet, Mr. Black pistachio and common chain cappuccinos by natural terms',()=>{
  assert.ok(CAT.search('red velvet').some(f=>f.id==='recipe:torta-red-velvet-starbucks'));
  assert.ok(CAT.search('starbucks red velvet').some(f=>f.id==='recipe:torta-red-velvet-starbucks'));
  assert.ok(CAT.search('pistache').some(f=>f.id==='recipe:cappuccino-pistache-mr-black'));
  assert.ok(CAT.search('mr black').some(f=>f.id==='recipe:cappuccino-pistache-mr-black'));
  assert.ok(CAT.search('blackccino').some(f=>f.id==='recipe:cappuccino-pistache-mr-black'));
  assert.ok(CAT.search('capuccino avela').some(f=>f.id==='recipe:cappuccino-avela-cafeteria'));
  assert.ok(CAT.search('caramelo').some(f=>f.id==='recipe:cappuccino-caramelo-cafeteria'));
  assert.ok(CAT.search('baunilha').some(f=>f.id==='recipe:cappuccino-baunilha-cafeteria'));
  assert.ok(CAT.search('mocha').some(f=>f.id==='recipe:cappuccino-mocha-chocolate-cafeteria'));
  assert.ok(CAT.search('cappuccino gelado').some(f=>f.id==='recipe:cappuccino-gelado-iced-cafeteria'));
  assert.ok(CAT.search('starbucks cappuccino').some(f=>f.id==='drink:starbucks-frappuccino-classico-280ml'));
});

test('estimated items stay out of observedTotals and scale cleanly in recordedBreakdown',()=>{
  const slice=CAT.makeItem('recipe:torta-red-velvet-starbucks','slice',1,id);
  assert.ok(slice);
  assert.equal(slice.grams,140);
  assert.equal(slice.estimate.central.energyKcal,539);
  assert.equal(N.observedTotals([entry(slice)],'2026-12-27').totals.energyKcal,null);
  const rv=N.recordedBreakdown([entry(slice)],'2026-12-27');
  assert.equal(rv.totals.energyKcal,539);
  assert.equal(rv.ranges.energyKcal.low,476);
  assert.equal(rv.ranges.energyKcal.high,602);

  const pistache=CAT.makeItem('recipe:cappuccino-pistache-mr-black','cup',1,id);
  assert.ok(pistache);
  assert.equal(pistache.grams,300);
  assert.equal(pistache.estimate.central.energyKcal,366);
  assert.equal(N.observedTotals([entry(pistache)],'2026-12-27').totals.energyKcal,null);
  assert.equal(N.recordedBreakdown([entry(pistache)],'2026-12-27').totals.energyKcal,366);

  const rtd=CAT.makeItem('drink:starbucks-frappuccino-classico-280ml','serving',1,id);
  assert.ok(rtd);
  assert.equal(rtd.unit,'ml');
  assert.equal(rtd.quantity,280);
  assert.equal(N.observedTotals([entry(rtd)],'2026-12-27').totals.energyKcal,171);
});
