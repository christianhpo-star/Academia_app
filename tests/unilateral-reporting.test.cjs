'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const U=require('../unilateral-sets.js'),A=require('../unilateral-entry.js'),S=require('../training-sets.js');
// Real complete consumers, real U1/SETS contracts. Minimal deterministic
// fixtures for unchanged anatomy/date/cardio/body dependencies. Profiles are
// checked against the reviewed catalogue at the checkpoint; no real user data.
const profiles={
  'remada-unilateral-halter':{main:['lats','rhomboids','midTraps'],assist:['biceps']},
  'remada-baixa':{main:['lats','rhomboids','midTraps'],assist:['biceps']},
  'supino-halteres':{main:['chest'],assist:['frontDelts','triceps']},
  'prancha-lateral':{main:['obliques'],assist:['abs']},
  'pallof-press':{main:['obliques'],assist:['abs']},
  'dead-bug':{main:['abs'],assist:['obliques']}
};
const validDate=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T12:00:00Z'))&&new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day;
const dose={workSets:S.workSets,validDate,dayAge:(today,day)=>validDate(today)&&validDate(day)?(Date.parse(today+'T12:00:00Z')-Date.parse(day+'T12:00:00Z'))/86400000:NaN};
const cardio={summarize:rows=>({entries:rows||[],totalMinutes:(rows||[]).reduce((n,r)=>n+r.minutes,0)}),label:x=>x,paceLabel:()=>''};
function load(withAdapter=true){
 const sandbox={ForjaTrainingSets:S,ForjaExerciseAnatomy:{describe:id=>profiles[id]||null},ForjaDose:dose,ForjaCardio:cardio};
 if(withAdapter)sandbox.ForjaUnilateralEntry=A;
 for(const file of ['muscle-history.js','share-summary.js']){
   if(file==='share-summary.js')sandbox.ForjaMuscleBody={regions:sandbox.ForjaMuscleHistory.REGIONS};
   vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
 }
 return {H:sandbox.ForjaMuscleHistory,SH:sandbox.ForjaShareSummary};
}
const {H,SH}=load();
const id='remada-unilateral-halter',today='2026-12-14';
const value=(load=20,result=12,extra={})=>({status:'performed',load,result,rir:2,warmup:false,...extra});
const context=(exerciseId=id,unit='kg/halter')=>U.context({id:exerciseId,unit},'equipment-A');
function row(slot='1',l=value(),r=value(17.5,10),c=context()){
 let a=U.create(c,slot);if(l)a=U.edit(a,'left',l,true).row;if(r)a=U.edit(a,'right',r,true).row;return a;
}
const entry=(rows=[row()],exerciseId=id)=>({id:exerciseId,sets:[],sideSeries:rows});
const scalar=(exerciseId='supino-halteres',sets=[{load:35,reps:8,rir:2,warmup:false}])=>({id:exerciseId,sets});
const session=(entries,day=today,extra={})=>({id:'s-'+day,day,planId:'A',timestamp:day+'T17:00:00Z',entries,...extra});
const state=(entries,extra={})=>({exercises:[{id,name:'Remada unilateral',unit:'kg'}, {id:'supino-halteres',name:'Supino',unit:'kg/halter'}, {id:'prancha-lateral',name:'Prancha lateral',unit:'kg'}],sessions:[session(entries,today,extra)],muay:{sessions:[]}});
const map=(entries,extra={})=>H.analyze({today,strengthSessions:[session(entries,today,extra)]});
const share=(entries,extra={})=>SH.build(state(entries,extra),'s-'+today);
const plain=x=>JSON.parse(JSON.stringify(x));
test('legacy bilateral mapping and share defaults unchanged',()=>{
 const e=scalar('supino-halteres',[{load:30,reps:10},{load:50,reps:10,warmup:true},{load:null,reps:8}]);
 const h=map([e]),m=share([e]);assert.equal(h.knownSets,1);assert.equal(h.byId.chest.total,1);assert.equal(h.byId.triceps.total,.5);assert.equal(m.largest.load,30);assert.equal(m.regions.find(r=>r.id==='chest').total,1);assert.equal(h.coverage,1);assert.equal(m.hasMuscles,true);
});
test('three pairs contribute three sets, not six, to anatomical map',()=>{
 const e=entry([row('1'),row('2'),row('3')]);const h=map([e]),m=share([e]);assert.equal(h.totalSets,3);assert.equal(h.completePairs,3);assert.equal(h.byId.lats.directSets,3);assert.equal(h.byId.biceps.total,1.5);assert.equal(m.regions.find(r=>r.id==='lats').total,3);assert.equal(m.sideStats.completePairs,3);assert.equal(m.sideChoices.length,6);assert.equal(m.hasMuscles,true);
});
test('partial pair retained but never allocated to symmetric anatomical totals',()=>{
 const e=entry([row('1',value(),null)]),h=map([e]),m=share([e]);assert.equal(h.partialPairs,1);assert.equal(h.totalSets,0);assert.equal(h.byId.lats.total,0);assert.equal(h.coverage,null);assert.equal(h.completedSessions,1);assert.equal(h.sideCoveragePartial,true);assert.deepEqual(plain(h.sideObservations[0].workSetsBySide),{left:1,right:0});assert.equal(m.mapCoveragePartial,true);assert.equal(m.hasMuscles,false);assert.equal(m.sideChoices.length,1);
});
test('mixed scalar and side entries show only complete sets in totals; legacy sticker map disabled for partial',()=>{
 const e=entry([row('1'),row('2',value(),null)]),h=map([e,scalar()]),m=share([e,scalar()]);assert.equal(h.totalSets,2);assert.equal(h.partialPairs,1);assert.equal(h.byId.chest.total,1);assert.equal(h.byId.lats.total,1);assert.equal(m.sideStats.partialPairs,1);assert.equal(m.hasMuscles,false);assert.equal(m.largest.exerciseId,'supino-halteres');
});
test('side metrics remain out of automatic load highlights and preserve historical unit',()=>{
 const m=share([entry([row('1',value(200,10),value(150,8))])]);assert.equal(m.largest,null);assert.equal(m.loadChoices.length,0);assert.equal(m.sideChoices[0].unit,'kg/halter');assert.match(m.sideChoices[0].label,/Lado esquerdo.*200 kg\/halter.*10 rep\./);assert.match(m.sideChoices[1].label,/Lado direito.*150 kg\/halter.*8 rep\./);assert.ok(m.sideChoices.every(r=>!Object.hasOwn(r,'rir')&&!Object.hasOwn(r,'variantKey')));
});
test('timed sides retain seconds, direction and alternating reference have distinct labels',()=>{
 const timed=share([entry([row('1',value(0,30),value(0,25),context('prancha-lateral','kg'))],'prancha-lateral')]);assert.match(timed.sideChoices[0].label,/Peso do corpo × 30 s$/);assert.equal(timed.sideChoices[0].resultKind,'seconds');assert.equal(timed.loadChoices.length,0);
 const directional=share([entry([row('1',value(10),value(10),context('pallof-press','kg'))],'pallof-press')]);assert.match(directional.sideChoices[1].label,/Direção direita/);
 const alternating=share([entry([row('1',value(0),value(0),context('dead-bug','kg'))],'dead-bug')]);assert.match(alternating.sideChoices[0].label,/Referência: lado esquerdo/);
});
test('warmups, skipped and empty pending sides never become work or share choices',()=>{
 const e=entry([row('1',value(10,8,{warmup:true}),null),row('2',null,null),row('3',null,value(20,10))]);const h=map([e]),m=share([e]);assert.equal(h.completePairs,0);assert.equal(h.partialPairs,1);assert.equal(m.sideChoices.length,1);assert.equal(m.sideChoices[0].side,'right');assert.equal(m.sideChoices[0].load,20);
});
test('incompatible side representation or nonempty pending saved values cannot enter aggregates or export',()=>{
 const r=row('1',value(),null);const pending=U.edit(r,'right',{...value(),status:'pending'},false).row;
 for(const e of [{id,sets:[],sideSeries:null},{...entry(),sets:[{load:30,reps:10}]},entry([pending]),entry([row(),row()])]){const h=map([e]);assert.equal(h.invalidSideEntries,1);assert.equal(h.sideCoveragePartial,true);assert.equal(h.coverage,null);assert.equal(h.totalSets,0);assert.equal(share([e]),null);}
});
test('duplicate exercise identity cannot double count scalar and side entries',()=>{
 const entries=[entry(),scalar(id)];const h=map(entries);assert.equal(h.invalidSideEntries,1);assert.equal(h.totalSets,0);assert.equal(h.sideCoveragePartial,true);assert.equal(share(entries),null);
});
test('conflicting skipped metadata is rejected rather than quietly losing side execution',()=>{
 for(const e of [entry(),{...entry(),skipped:true},{...entry(),status:'skipped'}]){const extra=e.skipped||e.status?{}:{skipped:[{id}]};const h=map([e],extra);assert.equal(h.invalidSideEntries,1);assert.equal(h.totalSets,0);assert.equal(share([e],extra),null);}
});
test('missing browser adapter is fail closed for side records but legacy works',()=>{
 const {H,SH}=load(false),s=state([entry()]);const h=H.analyze({today,strengthSessions:s.sessions});assert.equal(h.invalidSideEntries,1);assert.equal(h.coverage,null);assert.equal(SH.build(s,s.sessions[0].id),null);const legacy=state([scalar()]);assert.equal(H.analyze({today,strengthSessions:legacy.sessions}).knownSets,1);assert.equal(SH.build(legacy,legacy.sessions[0].id).largest.load,35);
});
test('window and duplicate session rules also apply to side observations',()=>{
 const a=session([entry()]),old=session([entry()],'2026-11-20');const h=H.analyze({today,days:7,strengthSessions:[a,a,old]});assert.equal(h.completePairs,1);assert.equal(h.duplicateSessions,1);assert.equal(h.sideObservations.length,1);assert.equal(h.completedSessions,1);
});
test('cardio stays separate and model builders never mutate saved inputs',()=>{
 const s=state([entry([row('1'),row('2',value(),null)])],{cardio:[{type:'escada',minutes:12}]});const before=structuredClone(s);const h=H.analyze({today,strengthSessions:s.sessions}),m=SH.build(s,s.sessions[0].id);assert.equal(h.stair.minutes,12);assert.equal(h.byId.quadriceps.total,0);assert.equal(m.cardioTotal,12);assert.equal(m.regions.find(r=>r.id==='quadriceps').total,0);assert.deepEqual(s,before);
});
