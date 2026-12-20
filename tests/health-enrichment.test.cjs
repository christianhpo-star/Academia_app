'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../health-sessions.js'),R=require('../health-session-review.js'),E=require('../health-enrichment.js');
const M=60000,T=Date.parse('2026-12-20T15:00:00Z'),D=86400000;
const fields={energyKcal:350,proteinG:20,carbsG:30,fatG:10,fiberG:null};
const meal=(o={})=>({origin:'com.example.synthetic',recordId:'m1',start:T,end:T+M,modifiedAt:T+M,startOffset:-180,endOffset:-180,mealType:'lunch',name:'Refeição sintética',nutrients:fields,...o});
const batch=(items,status='ok')=>({items,status,readAt:T+2*M,windowStart:T-D,windowEnd:T+2*M});
const local=(o={})=>({id:'local-1',date:'2026-12-20',time:'12:00',mealType:'lunch',items:[{id:'item1',foodId:null,label:'Manual sintético',unit:'portion',quantity:1,grams:null,nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},source:null}],...o});
test('new meals without conflict project automatically; preserve raw totals and unknown names/values',()=>{
  const x=meal({name:null}),s=E.stageMeals([],batch([x]));assert.equal(s.changed,1);
  const p=E.reviewMeals(s.items,[local({mealType:'breakfast',time:'08:00'})]);assert.equal(p.external.length,1);assert.equal(p.localEntries.length,1);assert.equal(p.external[0].record.name,null);assert.equal(p.external[0].record.nutrients.fiberG,null);
  assert.equal(p.coverage,'unknown');assert.equal(E.stageMeals(s.items,batch([x])).changed,0);
});
test('conflicts preserve both sources; explicit version choice only changes effective projection and is reversible',()=>{
  const a=[meal()],l=[local()],before=structuredClone({a,l}),p=E.reviewMeals(a,l),d=p.decisions[0];assert.equal(d.action,'review_conflict');assert.equal(p.external.length,0);
  const v=E.chooseMeal(a,l,[],{...d,keep:'external',confirmed:true});assert.equal(v.projection.localEntries.length,0);assert.equal(v.projection.external.length,1);
  const restored=E.chooseMeal(a,l,v.choices,{...d,keep:'local',confirmed:true});assert.equal(restored.projection.localEntries.length,1);assert.equal(restored.projection.external.length,0);assert.deepEqual({a,l},before);
  const stale=E.reviewMeals(a,[local({notes:'changed'})],v.choices);assert.equal(stale.decisions[0].action,'review_conflict');assert.equal(stale.localEntries.length,1);
  assert.equal(E.chooseMeal(a,[local({notes:'changed'})],v.choices,{...d,keep:'external',confirmed:true}).error,'stale_or_ambiguous_review');
});
test('partial/denied reads preserve data; duplicate identities and same-revision conflict fail closed',()=>{
  const a=[meal()];for(const status of ['partial','denied','error'])assert.deepEqual(E.stageMeals(a,batch([],status)).items,a);
  assert.deepEqual(E.stageMeals(a,batch([])).items,a);
  assert.equal(E.stageMeals(a,batch([meal(),meal()])).error,'invalid_batch');
  assert.equal(E.stageMeals(a,batch([meal({name:'other'})])).error,'ambiguous_revision');
});
test('unknown timezone, midnight crossing and competing external or local matches are pending',()=>{
  assert.equal(E.reviewMeals([meal({startOffset:null})],[]).decisions[0].action,'review_timezone');
  assert.equal(E.reviewMeals([meal(),meal({recordId:'other'})],[]).external.length,0);
  const p=E.reviewMeals([meal()],[local(),local({id:'local-2'})]);assert.equal(E.chooseMeal([meal()],[local(),local({id:'local-2'})],[],{...p.decisions[0],keep:'external',confirmed:true}).error,'stale_or_ambiguous_review');
});
const event={op:'upsert',origin:'com.example.synthetic',recordId:'s1',kind:'strength',sourceType:'STRENGTH_TRAINING',start:T-60*M,end:T,modifiedAt:T,startOffset:-180,endOffset:-180};
const sources=H.applyBatch(undefined,{status:'ok',events:[event],readAt:T+M,windowStart:T-D,windowEnd:T+M}).items;
const locals=[{id:'workout:1',kind:'strength',day:'2026-12-20',start:null,end:null}];
const d=R.review(sources,locals,R.empty()).decisions[0];
const link=R.change(sources,locals,R.empty(),{...d,action:'link',localId:locals[0].id,confirmed:true}).next;
const metric=(kind,rows,extra={})=>({kind,rows,status:'ok',sessionKey:d.key,sessionModifiedAt:T,start:event.start,end:T,origin:event.origin,...extra});
const heart=(time,bpm,recordId='h1',origin=event.origin)=>({time,bpm,recordId,origin});
const kcal=(start,end,kcal,recordId='k1',origin=event.origin)=>({start,end,kcal,recordId,origin});
const grants={exercise:true,heartRate:true,activeCalories:true};
test('confirmed legacy date-only workout is enriched without altering manual history',()=>{
  const original=structuredClone(locals);
  const x=E.workoutEnrichment(sources,locals,link,[metric('heartRate',[heart(T-M,130),heart(T-2*M,150)]),metric('activeCalories',[kcal(event.start,T-30*M,100),kcal(T-30*M,T,150,'k2')])],grants).workouts[0];
  assert.equal(x.elapsedMs,60*M);assert.equal(x.activeCaloriesKcal,250);assert.equal(x.activeCaloriesCoverage,'recorded_only');assert.deepEqual(x.heartRate,{minBpm:130,maxBpm:150,meanSampleBpm:140,sampleCount:2});assert.deepEqual(locals,original);
});
test('unconfirmed or revoked links and stale, outside, overlapping or foreign metrics are not attributed',()=>{
  assert.equal(E.workoutEnrichment(sources,locals,R.empty(),[],grants).workouts.length,0);
  assert.equal(E.workoutEnrichment(sources,locals,link,[],{exercise:false}).status,'denied');
  const runs=[
    [metric('heartRate',[heart(T,140)]),metric('activeCalories',[kcal(event.start-1,T,250)])],
    [metric('heartRate',[heart(T-M,140,'h1','com.example.foreign')]),metric('activeCalories',[kcal(event.start,T,250)],{sessionModifiedAt:T-1})],
    [metric('heartRate',[heart(T-M,140),heart(T-M,150,'h2')]),metric('activeCalories',[kcal(event.start,T,250),kcal(T-M,T,5,'k2')])],
    [metric('heartRate',[],{status:'partial'}),metric('activeCalories',[])]
  ];
  for(const b of runs){const w=E.workoutEnrichment(sources,locals,link,b,grants).workouts[0];assert.equal(w.heartRate,null);assert.equal(w.activeCaloriesKcal,null);}
  const x=E.workoutEnrichment(sources,locals,link,[metric('heartRate',[heart(T-M,140)]),metric('activeCalories',[kcal(event.start,T,250)])],{exercise:true}).workouts[0];assert.equal(x.heartRate,null);assert.equal(x.activeCaloriesKcal,null);assert.equal(x.elapsedMs,60*M);
});
test('distance contiguous covers the interval; elapsed pace and sample speed are distinct',()=>{
  const distance=(start,end,meters,id='d1')=>({start,end,meters,recordId:id,origin:event.origin});
  const speed=(time,metersPerSecond,id='v1')=>({time,metersPerSecond,recordId:id,origin:event.origin});
  const all={...grants,distance:true,speed:true};
  const w=E.workoutEnrichment(sources,locals,link,[metric('distance',[distance(event.start,T,6000)]),metric('speed',[speed(T-M,2),speed(T-2*M,3)])],all).workouts[0];
  assert.equal(w.distanceMeters,6000);assert.equal(w.distanceCoverage,'session_interval');assert.equal(w.elapsedPaceSecondsPerKm,600);assert.equal(w.elapsedSpeedKmh,6);
  assert.equal(w.speed.sampleCount,2);assert.ok(Math.abs(w.speed.meanSampleKmh-9)<1e-8);
  const gap=E.workoutEnrichment(sources,locals,link,[metric('distance',[distance(event.start,T-M,5000)])],all).workouts[0];assert.equal(gap.distanceMeters,5000);assert.equal(gap.elapsedPaceSecondsPerKm,null);assert.equal(gap.distanceCoverage,'recorded_only');
  const bad=E.workoutEnrichment(sources,locals,link,[metric('distance',[distance(event.start,T,6000),distance(T-M,T,100,'d2')]),metric('speed',[speed(T,2)])],all).workouts[0];assert.equal(bad.distanceMeters,null);assert.equal(bad.speed,null);
});
test('group decision retains only explicitly checked rows, reverses and expires on change',()=>{
  const a=[meal(),meal({recordId:'m2'})],l=[local(),local({id:'local-2'})],before=structuredClone({a,l});
  const g=E.reviewMeals(a,l).groups[0];
  const cmd={key:g.key,token:g.token,selected:[g.keys[1]],retained:[g.ids[0]],confirmed:true};
  const v=E.chooseGroup(a,l,[],cmd);assert.equal(v.projection.external.length,1);assert.equal(v.projection.external[0].record.recordId,'m2');assert.deepEqual(v.projection.localEntries,[l[0]]);
  assert.equal(E.reviewMeals(a.slice().reverse(),l,v.choices).external.length,1);
  assert.equal(E.reviewMeals(a,[local({notes:'change'}),l[1]],v.choices).external.length,0);
  for(const change of [{confirmed:false},{selected:['unknown']},{selected:[g.key,g.key]},{retained:[],selected:[]},{token:'stale'}])assert.ok(E.chooseGroup(a,l,[],{...cmd,...change}).error);
  const reverted=E.chooseGroup(a,l,v.choices,{...cmd,selected:[],retained:g.ids});
  assert.equal(reverted.projection.external.length,0);assert.deepEqual(reverted.projection.localEntries,l);assert.deepEqual({a,l},before);
});
test('external-only group allows selecting distinct items, ambiguous timezone remains pending',()=>{
  const a=[meal(),meal({recordId:'m2'}),meal({recordId:'m3',startOffset:null})],g=E.reviewMeals(a,[]).groups[0];
  const p=E.chooseGroup(a,[],[],{...g,selected:g.keys,retained:[],confirmed:true}).projection;
  assert.equal(p.external.length,2);assert.equal(p.decisions.filter(d=>d.action==='review_timezone').length,1);
});
