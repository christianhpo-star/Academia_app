const test=require('node:test');
const assert=require('node:assert/strict');
const focus=require('../focus.js');
const make=(a=2,b=2)=>{
  const entry=(id,n)=>({id,sets:Array.from({length:n},()=>({load:20,reps:''}))});
  return {entries:{a:entry('a',a),b:entry('b',b)},bisets:[['a','b']]};
};
function complete(d,id,i){
  d.entries[id].sets[i].reps=8;
  return focus.bisetNext(d,id,i);
}
test('alternates, rests between rounds and survives serialization',()=>{
  const d=make();
  assert.deepEqual(complete(d,'a',0),{id:'b',index:0,rest:false});
  const saved=JSON.parse(JSON.stringify(d));
  assert.deepEqual(complete(saved,'b',0),{id:'a',index:1,rest:true});
  assert.deepEqual(complete(saved,'a',1),{id:'b',index:1,rest:false});
  assert.equal(complete(saved,'b',1).index,-1);
});
test('uneven rounds never create sets or skip warmups',()=>{
  const d=make(3,1);
  d.entries.a.sets[0].warmup=true;
  assert.deepEqual(complete(d,'a',0),{id:'a',index:1,rest:false});
  complete(d,'a',1);
  assert.deepEqual(complete(d,'b',0),{id:'a',index:2,rest:true});
  assert.equal(complete(d,'a',2).index,-1);
  assert.equal(d.entries.b.sets.length,1);
});
test('missing, duplicate and unsupported partners are ignored',()=>{
  const d=make();
  d.bisets=[null,['a','a'],['c','a'],['a','b'],['b','a']];
  assert.deepEqual(focus.pairs(d),[['a','b']]);
  assert.equal(focus.bisetNext(d,'a',0),null);
  d.entries.b.sideSeries=[];
  assert.deepEqual(focus.pairs(d),[]);
});
