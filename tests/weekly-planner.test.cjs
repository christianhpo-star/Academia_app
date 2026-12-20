'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../weekly-planner.js');
const D=require('../data.js');
const blocks=[{id:'A',title:'Puxar',exerciseIds:['remada-baixa']},{id:'B',title:'Empurrar',exerciseIds:['supino-halteres']},{id:'C',title:'Pernas',exerciseIds:['leg-press']},{id:'D',title:'Posteriores',exerciseIds:['stiff']},{id:'E',title:'Personalizado',exerciseIds:['remada-baixa','stiff']}];
const t=P.previewTemplate(blocks,D.exercises);
const d=n=>'2026-12-'+n;
const o=(n,b,status='planned')=>({id:'slot-'+n,blockId:b,day:d(n),status});
const input={weekStart:d(14),asOf:d(14),availableDays:[14,15,16,17,18].map(d),reviewDays:[],occurrences:[o(14,'A'),o(15,'B'),o(16,'C'),o(17,'D'),o(18,'E')]};
const run=x=>P.previewWeek({...input,...x},t);
test('ABC through ABCDE and custom preview use real exercise IDs; no mutation or application',()=>{
  const before=structuredClone(D.exercises);
  for(let n=3;n<=5;n++){const b=P.previewTemplate(blocks.slice(0,n),D.exercises);assert.equal(b.status,'review_template');assert.equal(b.blocks.length,n);assert.equal(b.autoApply,false);}
  assert.equal(t.blocks[4].exerciseIds[0],t.blocks[0].exerciseIds[0]);assert.deepEqual(D.exercises,before);
  t.blocks[0].exerciseIds.push('stiff');assert.deepEqual(blocks[0].exerciseIds,['remada-baixa']);t.blocks[0].exerciseIds.pop();
});
test('unknown identity, duplicate slot, duplicate movement within block, malformed input rejected',()=>{
 for(const x of [[{...blocks[0],exerciseIds:['fake']}],[blocks[0],blocks[0]],[{...blocks[0],exerciseIds:['stiff','stiff']}],null])
 assert.equal(P.previewTemplate(x,D.exercises).status,'invalid_template');
});
test('unchanged plan yields five original dates and no writes',()=>{
 const before=structuredClone(input);const a=run({});assert.equal(a.status,'review_week');assert.equal(a.autoApply,false);
 assert.ok(a.rows.every(r=>r.originalDay===r.proposedDay));assert.equal(a.requiresReview,false);assert.deepEqual(input,before);
});
test('loss of one day does not compress five sessions into four',()=>{
 const a=run({availableDays:[14,15,16,17].map(d)});assert.deepEqual(a.unplacedIds,['slot-18']);assert.equal(a.rows.at(-1).proposedDay,null);assert.ok(a.rows.slice(0,4).every(r=>r.reason==='unchanged'));
});
test('moves displaced appointment to spare explicitly available date',()=>{
 const a=run({availableDays:[14,15,16,17,19].map(d)});assert.equal(a.rows.at(-1).proposedDay,d(19));assert.equal(a.rows.at(-1).reason,'reschedule_review');
});
test('concurrent or recovery review date excluded; no conversion of other modalities',()=>{
 const a=run({reviewDays:[d(16)],availableDays:[14,15,16,17,18,19].map(d)});assert.equal(a.rows[2].proposedDay,d(19));assert.ok(!a.rows.some(r=>r.proposedDay===d(16)));assert.equal(a.rows.length,5);
});
test('past planned and unknown are preserved pending confirmation; missed explicit can move',()=>{
 const a=run({asOf:d(16),availableDays:[16,17,18,19,20].map(d),occurrences:[o(14,'A','planned'),o(15,'B','missed'),o(16,'C','in_progress'),o(17,'D','unknown')]});
 assert.deepEqual(a.rows.map(r=>r.reason),['confirmation_required','reschedule_review','active_preserved','confirmation_required']);assert.equal(a.rows[1].proposedDay,d(18));
});
test('completed history preserved even on unavailable date',()=>{
 const a=run({asOf:d(16),availableDays:[d(17)],occurrences:[o(14,'A','completed'),o(16,'B','missed')]});assert.equal(a.rows[0].proposedDay,d(14));assert.equal(a.rows[0].reason,'completed_preserved');assert.equal(a.rows[1].proposedDay,d(17));
});
test('no available days and no next-week spill',()=>{
 const a=run({availableDays:[]});assert.equal(a.unplacedIds.length,5);assert.ok(a.rows.every(r=>r.proposedDay===null));
 assert.equal(run({availableDays:['2026-12-21']}).status,'invalid_week');
});
test('reject conflicting dates or IDs, unknown block, future completed, invalid dates and missing availability',()=>{
 for(const x of [{occurrences:[o(14,'A'),o(14,'B')]},{occurrences:[o(14,'Z')]},{occurrences:[o(17,'A','completed')]},{occurrences:[{...o(14,'A'),day:'2026-12-32'}]},{availableDays:undefined},{reviewDays:[d(14),d(14)]},{weekStart:d(15)},{asOf:d(21)}])
 assert.equal(run(x).status,'invalid_week');
});
test('civil date arithmetic across year boundary and deterministic preview',()=>{
 const x={weekStart:'2026-12-28',asOf:'2026-12-28',availableDays:['2027-01-01'],reviewDays:[],occurrences:[{id:'x',blockId:'A',day:'2026-12-28',status:'planned'}]};
 const a=P.previewWeek(x,t);assert.equal(a.weekEnd,'2027-01-03');assert.equal(a.rows[0].proposedDay,'2027-01-01');assert.deepEqual(a,P.previewWeek(x,t));
});
const context={date:'2026-12-31',hasDraft:false,base:blocks.slice(0,4),
  temporary:{start:'2026-12-31',end:'2027-01-02',blocks:blocks.slice(0,3)}};
const resolve=patch=>P.previewForDay({...context,...patch},D.exercises);
test('inclusive dates and return to base across year boundary',()=>{
  for(const [date,source,n] of [['2026-12-30','base',4],['2026-12-31','temporary',3],['2027-01-02','temporary',3],['2027-01-03','base',4]]){
    const r=resolve({date});assert.equal(r.source,source);assert.equal(r.blocks.length,n);assert.equal(r.autoApply,false);
  }
});
test('active draft wins even after expiry; absent draft status is unknown',()=>{
  assert.equal(resolve({hasDraft:true,date:'2027-01-03'}).status,'preserve_draft');
  assert.equal(resolve({hasDraft:undefined}).status,'invalid_context');
});
test('invalid date, reversed window and missing identities block preview',()=>{
  assert.equal(resolve({date:'2026-02-29'}).status,'invalid_context');
  assert.equal(resolve({temporary:{...context.temporary,end:'2026-12-29'}}).status,'invalid_interval');
  assert.equal(resolve({temporary:{...context.temporary,blocks:[]}}).status,'invalid_temporary');
  assert.equal(resolve({base:[]}).status,'invalid_base');
});
test('no alias to original blocks or exercise lists; absence uses base',()=>{
  const before=structuredClone(context);
  resolve({}).blocks[0].exerciseIds.pop();
  const r=resolve({temporary:null});assert.equal(r.source,'base');r.blocks.pop();
  assert.deepEqual(context,before);
});

test('FA3.2 civil Monday to Sunday across year and leap day',()=>{
  const days=P.weekDates('2027-01-03');
  assert.deepEqual([days[0],days[6],P.weekDates('2027-01-03',1)[0]],['2026-12-28','2027-01-03','2027-01-04']);
  assert.equal(P.weekDates('2028-02-29')[1],'2028-02-29');
  assert.deepEqual(P.weekDates('2027-02-29'),[]);
});
test('FA3.2 shared days, empty week, bad dates and duplicates',()=>{
  const date='2026-12-28';
  const check=(availableDays,muayDays=[])=>P.validAvailability({[date]:{availableDays,muayDays}});
  assert.ok(check([date],[date]));
  assert.ok(check([]));
  assert.ok(!check([date,date]));
  assert.ok(!check([],['2027-01-04']));
  assert.ok(!check(null));
  assert.ok(!P.validAvailability({'2026-12-29':{availableDays:[],muayDays:[]}}));
});
test('FA3.2 backup union keeps local choices and reports conflicts',()=>{
  const a='2026-12-28',b='2027-01-04';
  const empty={availableDays:[],muayDays:[]},local={[a]:{availableDays:[a],muayDays:[]}};
  assert.deepEqual(P.mergeAvailability(local,{[a]:empty,[b]:empty}),{conflict:true,weeks:{...local,[b]:empty}});
  assert.equal(P.mergeAvailability(local,local).conflict,false);
  assert.equal(P.mergeAvailability(local,{[a]:null}),null);
});

const [mon,tue,wed,thu]=P.weekDates('2026-12-28');
const simulate=(extra={})=>P.suggestWeek({
  weekStart:mon,asOf:mon,availability:{availableDays:[mon,tue,wed],muayDays:[mon]},
  queue:{pending:['A','C'],id:'A'},blocksByDay:{[mon]:['A','C'],[tue]:['A','C'],[wed]:['A','C']},...extra
});
test('FA3.3 prefers separate dates and never writes a schedule',()=>{
  const input={queue:{pending:['C','A'],id:'A'}};
  const r=simulate(input);
  assert.deepEqual(r.rows.map(x=>[x.date,x.blockId]),[[tue,'A'],[wed,'C']]);
  assert.equal(r.autoApply,false);
  assert.deepEqual(input.queue.pending,['C','A']);
});
test('FA3.3 honors a temporary block that expires before the last slot',()=>{
  const r=simulate({blocksByDay:{[tue]:['A','C'],[wed]:['A']}});
  assert.deepEqual(r.rows.map(x=>x.blockId),['C','A']);
});
test('FA3.3 keeps today recommendation and flags necessary shared days',()=>{
  const r=simulate({queue:{pending:['C','A'],id:'A'},availability:{availableDays:[mon,tue],muayDays:[mon]}});
  assert.deepEqual(r.rows[0],{date:mon,blockId:'A',muay:true});
  assert.equal(r.rows.length,2);
});
test('FA3.3 no past, occupied, rest or absent block assignments',()=>{
  const r=simulate({asOf:tue,occupied:[wed],queue:{pending:['C'],rest:true}});
  assert.deepEqual(r.rows,[]);
  assert.deepEqual(r.unplacedIds,['C']);
  assert.deepEqual(simulate({blocksByDay:{}}).rows,[]);
  assert.deepEqual(simulate({availability:{availableDays:[],muayDays:[mon]}}).rows,[]);
});
test('FA3.3 draft and side review pause simulation',()=>{
  assert.equal(simulate({hasDraft:true}).status,'preserve_draft');
  assert.equal(simulate({queue:{sideReviewRequired:true}}).status,'review_sides');
});
test('FA3.3 upcoming week uses only pending blocks, once per block',()=>{
  const next='2027-01-04';
  const r=simulate({weekStart:next,queue:{pending:['C']},blocksByDay:{[next]:['A','C']},
    availability:{availableDays:[next],muayDays:[]}});
  assert.deepEqual(r.rows,[{date:next,blockId:'C',muay:false}]);
  assert.equal(simulate({weekStart:thu}).status,'invalid_week');
});

const recoveryFixture=extra=>P.recoveryContext({asOf:mon,...extra});
const lower={lower:true,muscles:['quadriceps']},upper={lower:false,muscles:['chest']};
const profiles=Object.fromEntries([mon,tue,wed,thu].map(date=>[date,{A:upper,C:lower,D:lower}]));
test('FA3.4 optional effort validates, round trips and flags backup differences',()=>{
  const old={availableDays:[],muayDays:[mon]};
  const saved=n=>({[mon]:{...old,muayEffort:{[mon]:n}}});
  assert.ok(P.validAvailability({[mon]:old}));
  for(const n of [1,10])assert.ok(P.validAvailability(saved(n)));
  for(const n of [0,11,3.2,'9'])assert.ok(!P.validAvailability(saved(n)));
  assert.ok(!P.validAvailability({[mon]:{...old,muayEffort:{[tue]:8}}}));
  assert.deepEqual(P.mergeAvailability(saved(9),saved(7)),{weeks:saved(9),conflict:true});
});
test('FA3.4 planned effort reserves only its day, actual overrides forecast',()=>{
  const planned={[mon]:9};
  const r=simulate({profiles,recovery:recoveryFixture({planned})});
  assert.deepEqual(r.protectedDays,[mon]);
  assert.equal(r.rows[0].blockId,'A');
  const actual=recoveryFixture({planned,recorded:[{day:mon,intensity:4}]});
  assert.equal(actual.levels[mon],0);
  assert.deepEqual(simulate({recovery:actual}).protectedDays,[]);
});
test('FA3.4 fatigue, maximum effort and check-in protect today only',()=>{
  for(const data of [{checkin:{energy:'baixa'}},{checkin:{fatigue:'alta'}},
    {recorded:[{day:'2026-12-27',intensity:9},{day:mon,intensity:3}]},
    {recorded:[{day:mon,fatigue:'alta'}]}]){
    assert.deepEqual(simulate({recovery:recoveryFixture(data)}).protectedDays,[mon]);
  }
  assert.equal(recoveryFixture({recorded:[{day:'2026-12-26',intensity:10},{day:tue,intensity:10}]}).rest,false);
});
test('FA3.4 intense Muay prioritizes upper blocks by composition, not letters',()=>{
  const opts={availability:{availableDays:[tue,wed],muayDays:[mon]},queue:{pending:['C','A']},profiles};
  assert.equal(simulate({...opts,recovery:recoveryFixture({planned:{[mon]:6}})}).rows[0].blockId,'C');
  assert.equal(simulate({...opts,recovery:recoveryFixture({planned:{[mon]:7}})}).rows[0].blockId,'A');
  assert.equal(simulate({...opts,profiles:{[tue]:{C:upper,A:lower},[wed]:{C:upper,A:lower}},
    recovery:recoveryFixture({recorded:[{day:mon,fatigue:'moderada'}]})}).rows[0].blockId,'C');
});
test('FA3.4 space repeated muscles and explain unavoidable overlap',()=>{
  const opts={profiles,blocksByDay:{[mon]:['C','D'],[tue]:['C','D'],[wed]:['C','D']},queue:{pending:['C','D']},recovery:recoveryFixture({}),
    availability:{availableDays:[mon,tue,wed],muayDays:[]}};
  assert.deepEqual(simulate(opts).rows.map(r=>r.date),[mon,wed]);
  const r=simulate({...opts,availability:{availableDays:[mon,tue],muayDays:[]}});
  assert.ok(r.rows[1].reasons[0].includes('grupo muscular'));
  const prior=recoveryFixture({trained:{'2026-12-27':['quadriceps']}});
  assert.equal(simulate({...opts,queue:{pending:['C']},recovery:prior}).rows[0].date,tue);
});

function volumeFixture(directSets,extra={}){
  return {validToday:true,coverage:1,completedSessions:3,totalSets:10,
    byId:{chest:{label:'Peitoral',directSets,indirectSets:4,lastDay:null}},...extra};
}
function reviewVolume(extra={}){
  return P.muscleReview({asOf:mon,targets:['chest'],month:volumeFixture(2),recent:volumeFixture(0),
    week:volumeFixture(0),planned:[],...extra});
}
test('FA3.5 reject sparse, unmapped and incomplete side history',()=>{
  for(const flags of [{coverage:.79},{completedSessions:2},{sideCoveragePartial:true},{coverage:null}])
    assert.equal(reviewVolume({month:volumeFixture(0,flags)}).status,'insufficient_history');
  assert.equal(reviewVolume({recent:volumeFixture(0,{coverage:.5})}).rows.length,0);
});
test('FA3.5 simulated sets remain separate from logged direct and indirect work',()=>{
  const row=reviewVolume({planned:[{id:'C',direct:{chest:3}},{id:'B',direct:{chest:2},review:true}]}).rows[0];
  assert.deepEqual([row.weekDirect,row.direct7,row.indirect7,row.direct30,row.projected],[0,0,4,2,5]);
  assert.deepEqual(row.blocks,['C','B']);
  assert.equal(row.review,true);
  assert.equal(reviewVolume().autoApply,false);
});
test('FA3.5 compare three complete windows without inferring a target',()=>{
  const opts={recent:volumeFixture(3),week:volumeFixture(1),month:volumeFixture(21),
    previous:[6,5,7].map(n=>volumeFixture(n))};
  const row=reviewVolume(opts).rows[0];
  assert.deepEqual(row.trend,[6,5,7]);
  assert.equal(row.weekDirect,1);
  opts.previous[1]=volumeFixture(3);
  assert.equal(reviewVolume(opts).rows.length,0);
  opts.previous[1]=volumeFixture(5,{coverage:.4});
  assert.equal(reviewVolume(opts).rows.length,0);
});
test('FA3.5 indirect exposure does not reset last direct date and prompts recovery review',()=>{
  const month=volumeFixture(4);
  month.byId.chest.exercises=[{directSets:4,lastDay:'2026-12-07'},{directSets:0,lastDay:mon}];
  const recent=volumeFixture(0);
  recent.byId.chest.lastDay=mon;
  assert.equal(reviewVolume({month,recent}).rows[0].review,true);
  month.byId.chest.exercises[0].lastDay='2026-12-08';
  assert.equal(reviewVolume({month,recent}).rows.length,0);
});

const optionEx=(id,region,sets=3)=>({id,name:id,main:[region],sets,safe:true,group:'A'});
function optionFixture(){
  const source=optionEx('press','chest'),other=optionEx('fly','chest'),target=optionEx('curl','biceps');
  return {asOf:mon,report:{status:'review_muscles',rows:[{id:'biceps',label:'Bíceps',projected:0}]},
    planned:[{id:'A',date:tue,direct:{chest:6},total:6,items:[source,other]}],
    recent:{byId:{chest:{directSets:6}}},month:{byId:{chest:{directSets:9}}},
    recovery:recoveryFixture({}),catalog:[target]};
}
test('FA3.6 swap requires redundant direct work and preserves source',()=>{
  const data=optionFixture(),before=JSON.stringify(data);
  const result=P.adjustmentOptions(data);
  assert.equal(result.autoApply,false);
  assert.equal(result.options[0].kind,'swap');
  assert.equal(result.options[0].target.id,'curl');
  assert.equal(result.options[0].source.id,'press');
  assert.equal(JSON.stringify(data),before);
  data.recent.byId.chest.directSets=5;
  assert.equal(P.adjustmentOptions(data).options[0].kind,'exercise');
  data.recent.byId.chest.directSets=6;
  data.planned[0].items.pop();
  assert.equal(P.adjustmentOptions(data).options[0].kind,'exercise');
});
test('FA3.6 prefer known movement, never propose a blocked exercise',()=>{
  const data=optionFixture();
  data.catalog.push({...optionEx('known','biceps'),familiar:true});
  assert.equal(P.adjustmentOptions(data).options[0].target.id,'known');
  data.catalog.forEach(e=>e.safe=false);
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
});
test('FA3.6 no adjustments for fatigue, pain, shared dates or incomplete evidence',()=>{
  for(const checkin of [{kneePain:2},{fatigue:'alta'},{fatigue:'moderada'},{energy:'baixa'}]){
    assert.deepEqual(P.adjustmentOptions({...optionFixture(),recovery:recoveryFixture({checkin})}).options,[]);
  }
  const data=optionFixture();
  data.planned[0].review=true;
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
  data.planned[0].review=false;
  data.report.status='insufficient_history';
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
});
test('FA3.6 avoid nearby intense Muay or consecutive work for the target',()=>{
  const data=optionFixture();
  data.catalog[0].lower=true;
  data.recovery=recoveryFixture({planned:{[wed]:8}});
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
  data.recovery=recoveryFixture({trained:{[mon]:['biceps']}});
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
});
test('FA3.6 transfer one existing set only to a lighter nonconsecutive day',()=>{
  const data=optionFixture();
  data.report.rows=[{id:'chest',label:'Peitoral',projected:6}];
  const to={id:'B',date:thu,items:[optionEx('curl','biceps')],total:3,direct:{biceps:3}};
  data.planned.push(to);
  const move=P.adjustmentOptions(data).options[0];
  assert.deepEqual([move.kind,move.block,move.to,move.target.sets],['move','A','B',3]);
  to.total=5;
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
  to.total=3;to.date=wed;
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
  to.date=thu;to.review=true;
  assert.deepEqual(P.adjustmentOptions(data).options,[]);
});

test('FA3.7 compare a swap and isolate by date, block and week',()=>{
  const data=optionFixture(), o=P.adjustmentOptions(data).options[0];
  const change=P.makeChange(o,data.planned), saved={[mon]:change};
  assert.equal(change.before,3);
  assert.equal(P.validChanges(saved),true);
  assert.deepEqual(P.changeFor(saved,tue,'A'),{change,add:true,remove:true});
  for(const d of [mon,wed,'2027-01-05'])assert.equal(P.changeFor(saved,d,'A'),null);
  assert.equal(P.changeFor(saved,tue,'C'),null);
  assert.equal(P.changeFor({},tue,'A'),null);
});
test('FA3.7 explicit donor required for an exercise and no last set removal',()=>{
  const data=optionFixture();
  data.recent.byId.chest.directSets=0;
  const o=P.adjustmentOptions(data).options[0];
  assert.equal(P.makeChange(o,data.planned),null);
  assert.equal(P.makeChange(o,data.planned,'press').source,'press');
  data.planned[0].items[0].sets=1;
  assert.equal(P.makeChange(o,data.planned,'press'),null);
});
test('FA3.7 transfer splits dates without changing the catalog or warmups',()=>{
  const data=optionFixture();
  data.report.rows=[{id:'chest',label:'Peitoral',projected:6}];
  data.planned.push({id:'B',date:thu,items:[optionEx('curl','biceps')],total:3,direct:{biceps:3}});
  const o=P.adjustmentOptions(data).options[0], x=P.makeChange(o,data.planned), saved={[mon]:x};
  assert.equal(P.changeFor(saved,tue,'A').add,false);
  assert.equal(P.changeFor(saved,thu,'B').remove,false);
  assert.equal(P.validChanges({[mon]:{...x,toDate:'2027-01-04'}}),false);
  const sets=[{warmup:true,load:5},{load:10},{load:15}];
  assert.deepEqual(P.changeSets(sets,'remove'),sets.slice(0,2));
  assert.equal(P.changeSets(sets,'add').filter(s=>!s.warmup).length,1);
  assert.equal(sets.length,3);
});
