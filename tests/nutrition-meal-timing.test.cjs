const test=require('node:test');
const assert=require('node:assert/strict');
const {mealTiming}=require('../nutrition-ui.js');
const day='2026-12-24';
const at=(hour,mealType='breakfast',date=day,retro=false)=>
  mealTiming({mealType,date},day,new Date(2026,11,24,hour,8),retro);

test('Meal time uses the local clock only inside the current meal period',()=>{
  assert.equal(at(8).time,'08:08');
  assert.equal(at(8).estimatedPeriod,null);
  assert.equal(at(11).time,null);
  assert.equal(at(11,'lunch').time,'11:08');
  assert.equal(at(20,'dinner').time,'20:08');
  assert.equal(at(23,'supper').time,'23:08');
  assert.equal(at(15,'snack').time,'15:08');
});

test('Late, backdated and closing entries keep registration separate from consumption',()=>{
  for(const entry of [at(20),at(8,'breakfast','2026-12-23'),at(8,'breakfast',day,true)]){
    assert.equal(entry.time,null);
    assert.equal(entry.estimatedPeriod,'05:00–11:00');
    assert.ok(Number.isFinite(Date.parse(entry.recordedAt)));
  }
  assert.equal(at(8,'other','2026-12-23').estimatedPeriod,null);
});
