const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../muscle-map.js');
const day='2026-11-22';
const set=(load,reps=10,extra={})=>({load,reps,warmup:false,...extra});
const entry=(id,sets,extra={})=>({id,sets,...extra});
const session=(id,day,entries,extra={})=>({id,day,entries,...extra});
test('compares matched rep counts and distinct recorded days, not duplicate sessions or warmups',()=>{
 const bench=(...sets)=>entry('supino-halteres',sets);
 const assisted=load=>entry('graviton-paralelas',[set(load)]);
 const state={sessions:[
 session('outside','2026-11-08',[bench(set(900))]),
 session('p1','2026-11-09',[bench(set(20),set(22)),assisted(40)]),
 session('p2','2026-11-15',[bench(set(24)),assisted(35)]),
 session('r1','2026-11-16',[bench(set(26),set(40,8),set(100,10,{warmup:true})),assisted(30)]),
 session('r2','2026-11-22',[bench(set(28)),assisted(25)]),
 session('r2','2026-11-22',[bench(set(100))]),
 session('skip','2026-11-18',[bench(set(80))],{skipped:['supino-halteres']}),
 session('skip2','2026-11-19',[entry('supino-halteres',[set(80)],{status:'skipped'})]),
 session('future','2026-11-23',[bench(set(900))])
 ],recoveryHistory:[{day:'2026-11-16',energy:'baixa',fatigue:'alta'},
 {day:'2026-11-22',energy:'boa',fatigue:'normal'},{day:'2026-11-23',energy:'baixa',fatigue:'alta'}]};
 const before=JSON.stringify(state),p=M.regionProgress(state,day,7,'chest');
 assert.equal(p.priorStart,'2026-11-09');assert.equal(p.priorEnd,'2026-11-15');
 assert.equal(p.start,'2026-11-16');assert.equal(p.end,day);
 assert.equal(p.current.days,2);assert.equal(p.previous.days,2);
 assert.equal(p.comparable,true);assert.equal(p.comparisons.length,1);
 assert.deepEqual(p.comparisons[0],{exerciseId:'supino-halteres',reps:10,prior:23,recent:27,priorDays:2,recentDays:2});
 assert.deepEqual(p.recovery,{days:2,lowEnergy:1,highFatigue:1});
 assert.equal(JSON.stringify(state),before);
 const html=M.content(state,day,{days:7,selected:'chest'});
 assert.match(html,/Comparar períodos/);assert.match(html,/23 → 27 unidade não confirmada · 10 reps/);assert.match(html,/Comparação provisória/);
 assert.match(html,/Autorrelato geral/);
});
test('missing periods and same-day repeated sets do not imply a comparable change',()=>{
 const state={sessions:[session('p1','2026-11-15',[entry('supino-halteres',[set(20),set(22)])]),
 session('p2','2026-11-15',[entry('supino-halteres',[set(24)])]),
 session('r1','2026-11-22',[entry('supino-halteres',[set(30),set(32)])])]};
 const p=M.regionProgress(state,day,7,'chest');
 assert.equal(p.comparable,true);assert.equal(p.comparisons.length,0);
 const empty=M.regionProgress({sessions:[]},day,7,'chest');
 assert.equal(empty.comparable,false);assert.equal(empty.recovery.days,0);
 assert.match(M.content({},day,{days:7,selected:'chest'}),/Ausência de registro não comprova redução/);
});
