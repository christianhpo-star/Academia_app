const test=require('node:test');
const assert=require('node:assert/strict');
const focus=require('../focus');
const bridge=require('../native/android-notifications/forja-notifications');
const rows=[{id:'a',count:3},{id:'b',count:2,seconds:30}];
function session(elapsed,restTotal,restCount){
 return {planId:'A',entries:[{id:'a',sets:[{},{},{}]},{id:'b',sideSeries:[{},{}]}],blockTiming:{elapsed,restCount,restTotal}};
}
test('preview counts unilateral pairs once and omits the last pause',()=>{
 assert.deepEqual(focus.blockSummary(rows,[],'A'),{sets:5,minutes:9,rest:90,samples:0,restCount:0});
 assert.equal(focus.blockSummary([{id:'x',count:1,seconds:60}],[],'A').minutes,1);
 assert.equal(focus.blockSummary([],[],'D').minutes,0);
});
test('timed breaks use a weighted average, durations already include rest, other plans and changed counts excluded',()=>{
 const changed=session(300,90,1);changed.entries[0].sets.pop();
 const other={...session(900,120,1),planId:'D'};
 const m=focus.blockSummary(rows,[session(900,120,2),session(1500,120,1),other,changed],'A');
 assert.deepEqual(m,{sets:5,rest:80,restCount:3,minutes:20,samples:2});
 const cardio={...session(2400,60,1),cardio:[{}]};
 assert.equal(focus.blockSummary(rows,[cardio],'A').samples,0);
});
test('rest timer ignores accidental taps, caps at deadline and tracks early stop',()=>{
 const t=focus.startRest(90,1000);
 assert.equal(focus.elapsedRest(t,2300),0);
 assert.equal(focus.elapsedRest(t,41000),40);
 assert.equal(focus.elapsedRest(t,200000),90);
});
test('native rest alert receives only the deadline and supports cancellation',async()=>{
 const prev=global.Capacitor;
 try{
  const calls=[],endAt=Date.now()+90000;
  global.Capacitor={Plugins:{ForjaNotifications:{
    scheduleRest:async x=>{calls.push(x);return {status:'scheduled'}},
    cancelRest:async()=>{calls.push('stop');return {status:'cancelled'}}
  }}};
  assert.equal((await bridge.scheduleRest(endAt)).status,'scheduled');
  assert.equal((await bridge.cancelRest()).status,'cancelled');
  assert.deepEqual(calls,[{endAt},'stop']);
  assert.equal((await bridge.scheduleRest(1)).status,'expired');
  delete global.Capacitor;
  assert.equal((await bridge.scheduleRest(endAt)).status,'unavailable');
 }finally{global.Capacitor=prev;}
});
