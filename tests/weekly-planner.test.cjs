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
