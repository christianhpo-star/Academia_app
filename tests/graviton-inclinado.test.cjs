const test=require('node:test');
const assert=require('node:assert/strict');
const DATA=require('../data.js');
const FLEX=require('../flex.js');
const ANATOMY=require('../exercise-anatomy.js');
const expected=[
  ['graviton-barra','A',['lats']],
  ['graviton-paralelas','B',['chest','triceps']],
  ['abdominal-inclinado','A',['abs']]
];
test('Graviton pull-up, dip and incline crunch are independent searchable options',()=>{
  const options=FLEX.options(DATA.exercises);
  assert.equal(new Set(options.map(e=>e.id)).size,options.length);
  for(const [id,group,muscles] of expected){
    const item=options.find(e=>e.id===id);
    assert.ok(item,id);assert.equal(item.group,group);
    assert.equal(item.active,false);
    assert.ok(ANATOMY.coveredIds.includes(id),id);
    for(const muscle of muscles)assert.ok(ANATOMY.describe(id).main.includes(muscle));
    assert.ok(FLEX.options(DATA.exercises,null,id).some(e=>e.id===id));
  }
  assert.ok(FLEX.options(DATA.exercises,null,'graviton').some(e=>e.id==='graviton-barra'));
  assert.ok(FLEX.options(DATA.exercises,null,'graviton').some(e=>e.id==='graviton-paralelas'));
  assert.ok(FLEX.options(DATA.exercises,null,'abdominal inclinado').some(e=>e.id==='abdominal-inclinado'));
  assert.equal(options.find(e=>e.id==='graviton-barra').assistance,true);
  assert.equal(options.find(e=>e.id==='graviton-paralelas').loadDirection,'decrease');
  assert.equal(options.find(e=>e.id==='abdominal-inclinado').bodyweight,true);
});
