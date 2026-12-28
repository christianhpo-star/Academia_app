const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../performance-trends.js');
const makeSession=(day,ex,load,reps=8)=>({day,timestamp:day+'T12:00:00Z',planId:'B',
  entries:[{id:ex,sets:[{load,reps,rir:2,warmup:false}]}]});
test('recoveries are one per calendar day and missing days stay absent',()=>{
 let records=[];
 records=P.upsertRecovery(records,{day:'2026-11-13',energy:'baixa',fatigue:'alta',kneePain:''});
 records=P.upsertRecovery(records,{day:'2026-11-13',energy:'normal',fatigue:'normal',kneePain:''});
 assert.equal(records.length,1);assert.equal(records[0].energy,'normal');
 assert.equal(P.upsertRecovery(records,{day:'bad',energy:'normal',fatigue:'normal'}),null);
});
test('weight trend requires both 14-day windows and excludes future rows',()=>{
 const state={weights:[{date:'2026-10-20',weight:85},{date:'2026-10-24',weight:84.8},{date:'2026-10-27',weight:84.6},
 {date:'2026-11-04',weight:84.2},{date:'2026-11-09',weight:84},{date:'2026-11-15',weight:83.7},
 {date:'2026-11-17',weight:69}],sessions:[],recoveryHistory:[]};
 const report=P.assess(state,'2026-11-16');
 assert.equal(report.weight.ready,true);
 assert.ok(report.weight.pctPerWeek<0);
 assert.equal(report.weight.recentCount,3);
 assert.equal(P.assess({...state,weights:state.weights.slice(0,4)},'2026-11-16').weight.ready,false);
});
test('only comparable exercise and repeated recovery signals raise a review note',()=>{
 const earlier=['2026-10-23','2026-10-28'],later=['2026-11-08','2026-11-12'];
 const sessions=[...earlier.flatMap(day=>[makeSession(day,'squat',100),makeSession(day,'bench',80)]),
 ...later.flatMap(day=>[makeSession(day,'squat',90),makeSession(day,'bench',70)])];
 const recoveryHistory=['2026-11-04','2026-11-07','2026-11-10','2026-11-12'].map((day,i)=>
 ({day,energy:i<2?'baixa':'normal',fatigue:i<2?'alta':'normal'}));
 const r=P.assess({sessions,recoveryHistory,weights:[]},'2026-11-16');
 assert.equal(r.training.comparisons.length,2);
 assert.equal(r.training.decliningExercises,2);
 assert.equal(r.interpretation,'review');
 const insufficient=P.assess({sessions,recoveryHistory:[],weights:[]},'2026-11-16');
 assert.notEqual(insufficient.interpretation,'review');
 assert.equal(insufficient.recovery.recordedDays,0);
});
test('training record comparisons ignore warmup and out-of-range rep scores',()=>{
 const report=P.assess({sessions:[{day:'2026-11-10',entries:[{id:'squat',sets:[
 {load:100,reps:8,warmup:true},{load:90,reps:20,warmup:false},{load:80,reps:8,warmup:false}]}]}],
 weights:[],recoveryHistory:[]},'2026-11-16');
 assert.equal(report.training.comparisons.length,0);
 assert.equal(report.interpretation,'insufficient');
});

test('bodyweight abdominal sets remain training sessions without producing load-based decline alerts',()=>{
 const earlier=['2026-10-23','2026-10-28'],later=['2026-11-08','2026-11-12'];
 const sessions=[...earlier.flatMap(day=>[
   makeSession(day,'abdominal-solo',10),makeSession(day,'abdominal-inverso',5)]),
 ...later.flatMap(day=>[
   makeSession(day,'abdominal-solo',2.5),makeSession(day,'abdominal-inverso',0)])];
 const before=structuredClone(sessions);
 const recoveryHistory=['2026-11-04','2026-11-07','2026-11-10','2026-11-12'].map(day=>
   ({day,energy:'baixa',fatigue:'alta'}));
 const r=P.assess({sessions,recoveryHistory,weights:[]},'2026-11-16');
 assert.equal(r.training.previousSessions,4);
 assert.equal(r.training.recentSessions,4);
 assert.deepEqual(r.training.comparisons,[]);
 assert.equal(r.training.decliningExercises,0);
 assert.notEqual(r.interpretation,'review');
 assert.deepEqual(sessions,before);
});

test('abdominal cable resistance retains comparable strength scores',()=>{
 const sessions=['2026-10-23','2026-10-28','2026-11-08','2026-11-12'].map((day,index)=>
   makeSession(day,'abdominal-polia',index<2?20:22.5,10));
 const r=P.assess({sessions,weights:[],recoveryHistory:[]},'2026-11-16');
 assert.equal(r.training.comparisons.length,1);
 assert.equal(r.training.comparisons[0].exerciseId,'abdominal-polia');
 assert.ok(r.training.comparisons[0].changePct>0);
});

test('personal recovery compares two separate fortnights, mixed training and next day once',()=>{
 const end='2026-12-27',day=n=>P.shift(end,-n);
 const sessions=[],muay={sessions:[]},recoveryHistory=[];
 for(const n of [1,4,7,10,15,18,21,24]){
   const recent=n<=13;
   const row=makeSession(day(n),'supino-halteres',recent?30:40);
   row.blockTiming={elapsed:1800};
   row.postWorkout={intensity:recent?8:4,fatigueScore:recent?6:2};
   sessions.push(row);
   muay.sessions.push({day:day(n),duration:30,intensity:6,fatigueScore:recent?8:4});
   recoveryHistory.push({day:day(n-1),energy:recent?'baixa':'boa',fatigue:recent?'alta':'normal'});
 }
 const state={sessions,muay,recoveryHistory},original=structuredClone(state);
 const r=P.assess(state,end).personal;
 assert.deepEqual([r.before.units,r.now.units,r.before.fatigue,r.now.fatigue],[1200,1680,3,7]);
 assert.equal(r.coincidence,true);
 assert.equal(P.homeObservation(state,end),'');
 assert.match(P.homeObservation({...state,recoveryHistory:recoveryHistory.filter(x=>x.day!==end)},end),/carga e a fadiga/);
 assert.deepEqual(r.nextDay.both,{days:8,recorded:8,alerts:4});
 assert.equal(r.nextDay.strength.days,0);
 assert.deepEqual(state,original);
 delete sessions[0].postWorkout.intensity;
 assert.equal(P.assess(state,end).personal.now.units,null);
});
test('next day excludes today, future rows and standalone cardio, missing reports are unknown',()=>{
 const day='2026-12-27',d=n=>P.shift(day,n);
 const sessions=[{day:d(-1)},{day},{day:d(-90)},{day:d(-3),planId:'FREE',entries:[],cardio:[{type:'esteira',minutes:30}]}];
 const r=P.assess({sessions,muay:{sessions:[{day:d(-2)},{day:d(1)}]},
   recoveryHistory:[{day,energy:'baixa',fatigue:'alta'}]},day).personal;
 assert.deepEqual(r.nextDay.strength,{days:1,recorded:1,alerts:1});
 assert.deepEqual(r.nextDay.muay,{days:1,recorded:0,alerts:0});
 assert.equal(r.now.units,null);
 assert.equal(r.now.fatigue,null);
 assert.equal(r.coincidence,false);
});

test('home observation uses yesterday, no generic nudges or repeated questions',()=>{
 const day='2026-12-27',yesterday=P.shift(day,-1);
 const state={sessions:[{day},{day:P.shift(day,1)},{day:P.shift(day,-4)}]};
 assert.equal(P.homeObservation(state,day),'');
 state.sessions.push({day:yesterday});
 assert.match(P.homeObservation(state,day),/musculação/);
 state.muay={sessions:[{day:yesterday}]};
 assert.match(P.homeObservation(state,day),/musculação e Muay Thai/);
 state.sessions=[];
 assert.match(P.homeObservation(state,day),/Muay Thai/);
 state.recoveryHistory=[{day,energy:'normal',fatigue:'normal'}];
 assert.equal(P.homeObservation(state,day),'');
});
