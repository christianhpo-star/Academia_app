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

test('90-day routine counts distinct days, mixed sessions, edges and future dates',()=>{
  const state={sessions:[-1,0,61,62,83,89,90].map(workout),
    muay:{sessions:[workout(83),workout(84)]},
    activitySteps:steps(3,4000)};
  state.sessions.push({...workout(83),planId:'FREE',entries:[],cardio:[{type:'esteira',minutes:30}]});
  const a=A.assess(state,day(89));
  assert.deepEqual(a.routine,{observedDays:90,weeklyDays:0.5});
  assert.equal(a.windows.last90.strength,5);
  assert.equal(a.windows.last90.stepDays,3);
  assert.equal(a.windows.last28.strength,3);
  assert.equal(a.windows.last7.cardio,1);
  assert.equal(a.windows.last7.muay,2);
  assert.equal(a.windows.last7.workoutDays,3);
  assert.equal(a.suggestedFactor,null);
});
test('training frequency without steps, incomplete week and absent records',()=>{
  const sessions=Array.from({length:90},(_,i)=>workout(i)).filter((_,i)=>i%7<4);
  assert.equal(A.assess({sessions},day(89)).routine.weeklyDays,4);
  assert.equal(A.assess({sessions:[workout(88)]},day(89)).routine.weeklyDays,null);
  assert.equal(A.assess({},day(89)).routine.observedDays,0);
});

test('workload counts completed work, paired sides once and mixed cardio separately',()=>{
  const U=require('../unilateral-sets.js');
  const id='remada-unilateral-halter';
  const side=U.create(U.context({id,unit:'kg/halter'},'confirmed-bench-A'),'s1');
  const pair=U.confirmEqual(side,{status:'performed',load:20,result:12,rir:2,warmup:false},true).row;
  const set={load:12,reps:10};
  const session={day:day(0),entries:[
    {id,sets:[],sideSeries:[pair]},
    {id:'supino-halteres',sets:[{...set,warmup:true},set,set]},
    {id:'skip',skipped:true,sets:[set]},
    {id:'empty',sets:[{reps:'',load:50}]}
  ],blockTiming:{elapsed:1800},cardio:[{type:'esteira',minutes:15}]};
  const w=A.assess({sessions:[session],muay:{sessions:[{day:day(0),duration:45,activities:[{},{}]}]}},day(0)).windows.last7;
  assert.equal(w.workoutDays,1);
  assert.deepEqual([w.exercises,w.exercisesPerDay,w.sets,w.strengthMinutes],[2,2,3,30]);
  assert.deepEqual([w.cardio,w.cardioMinutes,w.muayExercises,w.muayMinutes],[0,15,2,45]);
});

test('session RPE: mixed session counted once, standalone cardio, Muay and daily recovery',()=>{
  const day0=day(0),cardio=[{type:'esteira',minutes:20}];
  const check={day:day0,energy:'baixa',fatigue:'alta'};
  const state={sessions:[
    {day:day0,blockTiming:{elapsed:3600},cardio,postWorkout:{intensity:6,fatigueScore:0}},
    {day:day0,planId:'FREE',entries:[],cardio,postWorkout:{intensity:4}}],
    muay:{sessions:[{day:day0,duration:30,intensity:8,fatigueScore:6}]},
    recoveryHistory:[check],settings:{recoveryCheckin:check}};
  const snapshot=JSON.stringify(state);
  const w=A.assess(state,day(0)).windows.last7;
  assert.deepEqual(w.load.byKind,{strength:360,cardio:80,muay:240});
  assert.deepEqual([w.load.paired,w.load.minutes,w.load.units],[3,110,680]);
  assert.deepEqual(w.load.fatigue,{count:2,value:3});
  assert.deepEqual(w.load.effort,{count:3,value:6});
  assert.deepEqual([w.load.recoveryDays,w.load.lowEnergy,w.load.highFatigue],[1,1,1]);
  assert.equal(JSON.stringify(state),snapshot);
});
test('missing data, invalid scores, zero and time windows never turn into invented load',()=>{
  const sessions=[
    {day:day(89),energy:'normal',blockTiming:{elapsed:1800}},
    {day:day(89),postWorkout:{intensity:8}},
    {day:day(89),postWorkout:{intensity:11,duration:30}},
    {day:day(62),postWorkout:{intensity:0,duration:20}},
    {day:day(0),postWorkout:{intensity:9,duration:30}},
    {day:day(90),postWorkout:{intensity:6,duration:60}}];
  const {last7,last28,last90}=A.assess({sessions},day(89)).windows;
  assert.equal(last7.load.units,null);
  assert.equal(last7.load.effort.count,1);
  assert.equal(last7.load.missingDuration,1);
  assert.equal(last28.load.units,0);
  assert.equal(last28.load.paired,1);
  assert.equal(last90.load.units,270);
  assert.equal(last90.load.total,5);
});
