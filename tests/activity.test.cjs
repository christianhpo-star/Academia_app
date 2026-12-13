const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../activity.js');
const day=n=>new Date(Date.UTC(2026,10,1+n,12)).toISOString().slice(0,10);
const steps=(n,count)=>Array.from({length:n},(_,i)=>A.upsertSteps([],day(i),count).item);
const workout=i=>({day:day(i),timestamp:day(i)+'T12:00:00Z'});
test('legacy backups and missing days are not zeros',()=>{
  assert.equal(A.validSteps(undefined),true);
  assert.equal(A.validSteps([]),true);
  assert.equal(A.assess({sessions:Array.from({length:14},(_,i)=>workout(i)),muay:{sessions:[]}},day(27)).suggestedFactor,null);
  const result=A.upsertSteps([],day(0),0);
  assert.equal(result.item.steps,0);
  assert.equal(A.assess({activitySteps:[result.item]},day(0)).windows.last7.stepDays,1);
  assert.equal(A.assess({activitySteps:[result.item]},day(0)).windows.last7.avgSteps,0);
});
test('validations, correction and idempotent backup merge',()=>{
  const d=day(0);
  const start=A.upsertSteps([],d,'8324');
  assert.equal(start.items[0].steps,8324);
  const updated=A.upsertSteps(start.items,d,'9300');
  assert.equal(updated.items.length,1);
  assert.equal(updated.items[0].steps,9300);
  assert.ok(A.upsertSteps([],d,'100001').error);
  assert.ok(A.upsertSteps([],d,'1.7').error);
  assert.ok(A.upsertSteps([],'2026-11-31','5000').error);
  const backup=[start.items[0],A.upsertSteps([],day(1),5700).item];
  const merged=A.mergeSteps(updated.items,backup);
  assert.equal(merged.length,2);
  assert.equal(merged[0].steps,9300);
  assert.deepEqual(A.mergeSteps(merged,backup),merged);
  assert.equal(A.validSteps([{...updated.items[0],steps:-1}]),false);
});
test('short history only suggests a provisional category with representative steps',()=>{
  const records=steps(7,6000);
  const state={activitySteps:records,sessions:[workout(0),workout(2)],muay:{sessions:[workout(4)]}};
  const a=A.assess(state,day(6));
  assert.equal(a.coverage,'limitada');
  assert.equal(a.windows.last7.stepDays,7);
  assert.equal(a.windows.last7.workoutDays,3);
  assert.equal(a.windows.last14.avgSteps,6000);
  assert.equal(a.suggestedFactor,1.375);
  assert.deepEqual(a.range,[1.2,1.55]);
  assert.ok(a.warnings.some(s=>s.includes('não é PAL medido')));
});
test('concentrated step days and incomplete histories do not infer an activity factor',()=>{
  const state={activitySteps:steps(7,11000),sessions:steps(7,1000).map((_,i)=>workout(i)),muay:{sessions:[]}};
  const a=A.assess(state,day(6));
  assert.equal(a.suggestedFactor,null);
  assert.equal(a.windows.last7.workoutDays,7);
});
test('step band is not a validated PAL equation; training can only change one category with coverage',()=>{
  const records=steps(21,8000);
  const workouts=Array.from({length:14},(_,i)=>workout(i+7));
  const a=A.assess({activitySteps:records,sessions:workouts,muay:{sessions:[]}},day(20));
  assert.equal(a.coverage,'ampla');
  assert.equal(a.suggestedFactor,1.725);
  assert.equal(a.windows.last14.workoutDays,14);
  assert.deepEqual(a.range,[1.55,1.9]);
  const low=A.assess({activitySteps:steps(21,1800),sessions:workouts,muay:{sessions:[]}},day(20));
  assert.equal(low.suggestedFactor,1.2);
  assert.equal(low.windows.last28.avgSteps,1800);
});

const batch=(date,rows,epoch=Date.parse(date+'T15:00:00Z'))=>({status:'ok',day:date,epochMillis:epoch,rows});
const automatic=(date,steps,closedWindow=true)=>({date,steps,closedWindow});
test('Health Connect imports one aggregate per date, preserves manual conflicts and supports explicit resolution',()=>{
 const d=day(6),manual=steps(1,5000);
 const out=A.syncHealthSteps(manual,batch(d,[automatic(day(0),6200),automatic(day(1),0),automatic(d,4000,false)]),d);
 assert.equal(out.items.length,3);assert.equal(out.items[0].steps,5000);assert.equal(out.items[1].steps,0);
 assert.equal(out.conflicts.length,1);assert.equal(manual.length,1);
 const chosen=A.chooseHealthStep(out.items,out.conflicts[0]);assert.equal(chosen.items[0].steps,6200);assert.equal(chosen.items[0].source,'health-connect');
 assert.ok(A.chooseHealthStep(A.upsertSteps(out.items,day(0),5100).items,out.conflicts[0]).error);
 assert.equal(A.validSteps(JSON.parse(JSON.stringify(chosen.items))),true);
 assert.deepEqual(A.mergeSteps(chosen.items,manual),chosen.items);
});
test('newer aggregate can decrease; stale, absent and partial values never erase local records',()=>{
 const d=day(6),at=Date.parse(d+'T15:00:00Z');
 let a=A.syncHealthSteps([],batch(d,[automatic(d,8000,false)],at),d).items;
 const b=A.syncHealthSteps(a,batch(d,[automatic(d,7000,false)],at+1000),d).items;
 assert.equal(b[0].steps,7000);
 assert.deepEqual(A.syncHealthSteps(b,batch(d,[automatic(d,9999,false)],at),d).items,b);
 assert.deepEqual(A.syncHealthSteps(b,batch(d,[],at+2000),d).items,b);
 assert.equal(A.assess({activitySteps:b},d).windows.last7.stepDays,0);
 assert.equal(A.assess({activitySteps:b},day(7)).windows.last7.stepDays,0);
 const closed=A.syncHealthSteps(b,batch(day(7),[automatic(d,8100)],at+86400000),day(7)).items;
 assert.equal(A.assess({activitySteps:closed},day(7)).windows.last7.avgSteps,8100);
});
test('malformed, duplicate, future, out-of-window, wrong-day and permission-denied reads fail atomically',()=>{
 const d=day(27),manual=steps(1,5000);
 for(const invalid of [batch(d,[automatic(d,3)]),batch(d,[automatic(day(28),10)]),batch(d,[automatic(day(-1),10)]),batch(d,[automatic(day(1),10),automatic(day(1),20)]),batch(d,[automatic(day(1),null)]),batch(day(26),[]),{status:'denied'}]){
  assert.ok(A.syncHealthSteps(manual,invalid,d).error);assert.equal(manual[0].steps,5000);
 }
});
