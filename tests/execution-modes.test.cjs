const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../training-sets.js');
const E=require('../engine.js');
const ex={id:'supino-halteres',unit:'kg/halter',sets:1,low:8,high:12,step:2};
const set=(load,reps=12)=>({load,reps,rir:2});
const pair=(left,right)=>({execution:'unilateral',left:set(left),right:set(right,9)});
const session=(timestamp,...sets)=>({timestamp,day:timestamp,entries:[{id:ex.id,sets}]});

test('catalog eligibility distinguishes equipment checks and fixed exercises',()=>{
  assert.equal(S.flexible.size,55);
  assert.equal(S.conditional.size,39);
  assert.ok(S.conditional.has('extensora'));
  assert.ok(!S.flexible.has('supino-barra'));
  assert.ok(!S.flexible.has('flexora-d'));
});
test('mixed sessions keep separate bilateral, left and right progression',()=>{
  const old=session('2026-11-01',set(24));
  const mixed=session('2026-11-02',set(24),pair(16,18));
  const recent=session('2026-11-03',pair(16,18));
  const sessions=[old,recent,mixed],snapshot=JSON.stringify(sessions);
  assert.equal(E.recommend(ex,sessions).next,26);
  assert.equal(E.recommend(ex,sessions,'left').next,18);
  assert.equal(E.recommend(ex,sessions,'right').level,'hold');
  assert.equal(E.historyOf(sessions,ex.id).length,2);
  assert.equal(E.historyOf(sessions,ex.id,'left')[0].entry.sets[0].load,16);
  assert.equal(E.topSet(recent.entries[0]),null);
  assert.equal(E.sessionActivity(recent).performed,true);
  assert.equal(JSON.stringify(sessions),snapshot);
});
test('partial sides and invalid drops cannot be saved',()=>{
  const row=pair(16,18);
  row.right.reps='';
  assert.equal(S.performed(row,ex),false);
  assert.equal(S.normalizeSeries(row,ex),null);
  row.right.reps=10;
  row.drops=[pair(12,14),pair(11,14)];
  assert.equal(S.normalizeSeries(row,ex),null);
  row.drops[1].right.load=10;
  const saved=S.normalizeSeries(row,ex);
  assert.equal(saved.drops.length,2);
  assert.equal(S.workSets({id:ex.id,sets:[saved]}).length,1);
  assert.equal(S.normalizeSeries({...row,warmup:true},ex),null);
  assert.equal(S.normalizeSeries({...set(20),drops:[set(22)]},ex),null);
  assert.equal(S.normalizeSeries({...set(20),drops:[set(17)]},ex).drops[0].load,17);
});
