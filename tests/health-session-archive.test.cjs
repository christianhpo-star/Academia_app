'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../health-sessions.js'),R=require('../health-session-review.js'),A=require('../health-session-archive.js'),C=require('../cardio.js');
const M=60000,D=86400000,T=Date.parse('2026-12-13T12:00:00Z'),day='2026-12-13';
const window={fromDay:'2026-12-12',toDay:day};
const record=(o={})=>({op:'upsert',origin:'com.example.health',recordId:'r1',kind:'strength',sourceType:'STRENGTH_TRAINING',start:T-60*M,end:T,modifiedAt:T,startOffset:-180,endOffset:-180,...o});
const batch=(events,readAt=T+M)=>({status:'ok',events,readAt,windowStart:T-28*D,windowEnd:readAt});
const archive=(events=[record()])=>A.stageImport(undefined,batch(events),true).next;
const strength=(o={})=>({id:'s1',planId:'A',day,timestamp:new Date(T+5*M).toISOString(),entries:[{id:'movement',sets:[{reps:10,load:20}]}],...o});
const muay=(o={})=>({id:'s1',day,timestamp:new Date(T+5*M).toISOString(),duration:45,activities:[{id:'a1'}],...o});
const state=(sessions=[strength()],muaySessions=[])=>({sessions,muay:{sessions:muaySessions,draft:null},nutrition:{settings:{target:2100}},weights:[{weight:75}]});
const command=(a,s,action='link')=>{const p=A.projectLocal(s,window,C),d=R.review(a.items,p.locals,a.review).decisions[0];return {key:d.key,token:d.token,action,localId:p.locals[0]?.id,confirmed:true};};
const link=(a,s=state())=>A.stageReview(a,s,window,C,command(a,s)).next;
test('real archive shapes: namespaced ids; recording timestamp is never activity end',()=>{
 const s=state([strength({cardio:[{type:'esteira',minutes:10}]})],[muay()]),before=structuredClone(s),p=A.projectLocal(s,window,C);
 assert.equal(p.ready,true);assert.deepEqual(p.locals.map(x=>[x.id,x.kind,x.start,x.end]),[['workout:s1','strength',null,null],['cardio:s1','cardio',null,null],['muay:s1','martial_arts',null,null]]);assert.equal(p.reported[0].associatedCardioMinutes,10);assert.equal(p.reported[0].reportedMinutes,null);assert.equal(p.reported[1].reportedMinutes,45);assert.deepEqual(s,before);
});
test('actual cardio parser distinguishes standalone cardio from strength plus cardio',()=>{
 const s=state([strength({id:'free',planId:'FREE',entries:[],cardio:[{type:'bicicleta',minutes:'15,5'}]}),strength({cardio:[{type:'escada',minutes:10}]})]);const p=A.projectLocal(s,window,C);
 assert.equal(p.ready,true);assert.deepEqual(p.locals.map(x=>[x.id,x.kind]),[['workout:free','cardio'],['workout:s1','strength'],['cardio:s1','cardio']]);assert.equal(p.reported[0].reportedMinutes,15.5);assert.equal(p.reported[1].associatedCardioMinutes,10);assert.equal(p.locals.length,3);
});
test('no civil date inferred from retrospective timestamps; invalid history blocks review',()=>{
 const s=state([strength({day:undefined}),strength({id:undefined}),strength({id:'old',day:'2026-11-10'})]);const p=A.projectLocal(s,window,C);assert.equal(p.ready,false);assert.equal(p.locals.length,0);assert.deepEqual(p.issues.map(x=>x.reason),['missing_civil_day','missing_stable_id']);assert.equal(A.stageReview(archive(),s,window,C,{}).error,'local_review_required');
});
test('duplicate local id, invalid cardio and empty Muay fail closed; no silent session count',()=>{
 const s=state([strength(),strength(),strength({id:'bad',cardio:[{type:'esteira',minutes:-1}]})],[muay({activities:[]})]);const p=A.projectLocal(s,window,C);assert.equal(p.ready,false);assert.deepEqual(p.issues.map(x=>x.reason),['duplicate_id','invalid_cardio','invalid_martial_arts']);
});
test('bounded projection and legacy absent Muay archive',()=>{
 assert.equal(A.projectLocal({sessions:[strength()]},window,C).ready,true);assert.equal(A.projectLocal(state(),{fromDay:'2026-10-01',toDay:day},C).error,'invalid_projection_input');assert.equal(A.projectLocal(state(),window,null).error,'invalid_projection_input');
});
test('legacy absent optional archive and malformed archives are handled without throwing',()=>{
 assert.equal(A.validArchive(undefined),true);for(const value of [null,[],{}, {...A.empty(),version:2},{...A.empty(),review:undefined},{...A.empty(),review:{links:null,ignored:[]}}, {...A.empty(),extra:1}])assert.equal(A.validArchive(value),false);
});
test('no permission or partial read cannot create or erase archive',()=>{
 const a=archive();assert.equal(A.stageImport(undefined,batch([record()]),false).next,undefined);assert.deepEqual(A.stageImport(a,batch([record({end:T-M})]),false).next,a);assert.deepEqual(A.stageImport(a,{status:'partial'},true).next,a);assert.equal(A.stageImport(undefined,batch([]),true).next,undefined);
});
test('fresh import proposal clones and never mutates current archive or batch',()=>{
 const a=archive(),b=batch([record({recordId:'r2',start:T-90*M,end:T-61*M})],T+2*M),before=structuredClone({a,b}),out=A.stageImport(a,b,true);assert.equal(out.next.items.length,2);out.next.items[0].kind='walking';assert.deepEqual({a,b},before);
});
test('unknown explicit deletion does not disappear into successful batch',()=>{
 const a=archive(),b=batch([{op:'delete',origin:'com.example.health',recordId:'missing'},record({recordId:'r2'})],T+2*M);assert.equal(A.stageImport(a,b,true).error,'unknown_delete_requires_review');assert.equal(a.items.length,1);
});
test('known deletion preserves confirmed local session and stale source tombstone',()=>{
 const s=state(),a=link(archive(),s),before=structuredClone(s);const x=A.stageImport(a,batch([{op:'delete',origin:'com.example.health',recordId:'r1'}],T+2*M),true).next;assert.equal(x.items[0].status,'removed');assert.equal(x.review.links.length,1);assert.equal(R.review(x.items,A.projectLocal(s,window,C).locals,x.review).missingLinks.length,1);assert.deepEqual(s,before);
});
test('explicit review uses a fresh projection and detects changed history',()=>{
 const a=archive(),s=state(),c=command(a,s),changed=state([strength(),strength({id:'second'})]);assert.equal(A.stageReview(a,changed,window,C,c).error,'stale_review');const next=A.stageReview(a,s,window,C,c).next;assert.equal(next.review.links.length,1);assert.equal(a.review.links.length,0);
});
test('linked legacy session obtains observed interval without fabricated manual times',()=>{
 const a=archive(),s=state(),p=A.projectLocal(s,window,C),next=link(a,s),out=R.summarize(next.items,p.locals,next.review,{start:T-D,end:T+M,...window});assert.equal(out.sessions,1);assert.equal(out.elapsedMs,60*M);assert.equal(p.locals[0].end,null);
});
test('export requires affirmative opt-in and contains no unrelated profile fields',()=>{
 const a=archive();assert.deepEqual(A.exportCandidate(a,false),{included:false,archive:undefined});const out=A.exportCandidate(a,true);assert.equal(out.included,true);assert.deepEqual(Object.keys(out.archive),['version','items','review']);out.archive.items.length=0;assert.equal(a.items.length,1);
});
test('older backup without HC3 preserves current; no confirmation no restore',()=>{
 const a=archive();assert.equal(A.restoreCandidate(a,undefined,false).error,'confirmation_required');assert.deepEqual(A.restoreCandidate(a,undefined,true).next,a);assert.equal(A.restoreCandidate(undefined,undefined,true).next,undefined);
});
test('first restore round-trips exact candidate; disjoint restore merges without touching base',()=>{
 const a=archive(),b=archive([record({recordId:'r2'})]),saved=JSON.parse(JSON.stringify(A.exportCandidate(a,true).archive));assert.deepEqual(A.restoreCandidate(undefined,saved,true).next,a);const x=A.restoreCandidate(a,b,true).next;assert.equal(x.items.length,2);assert.equal(a.items.length,1);assert.deepEqual(A.restoreCandidate(x,b,true).next,x);
});
test('same source revision with different read freshness chooses newer read only',()=>{
 const a=archive(),b=A.stageImport(a,batch([record()],T+2*M),true).next;assert.deepEqual(A.restoreCandidate(a,b,true).next,b);assert.deepEqual(A.restoreCandidate(b,a,true).next,b);
});
test('conflicting revision or removed/live restore does not overwrite local',()=>{
 const a=archive(),corrected=A.stageImport(a,batch([record({end:T-M,modifiedAt:T+M})],T+2*M),true).next,removed=A.stageImport(a,batch([{op:'delete',origin:'com.example.health',recordId:'r1'}],T+2*M),true).next;for(const b of [corrected,removed]){assert.equal(A.restoreCandidate(a,b,true).error,'restore_conflict');assert.equal(A.restoreCandidate(b,a,true).error,'restore_conflict');}
});
test('older backup cannot resurrect a link that was removed or ignore choice that was reversed',()=>{
 const a=archive(),linked=link(a),ignored=A.stageReview(a,state(),window,C,command(a,state(),'ignore')).next;for(const b of [linked,ignored]){assert.equal(A.restoreCandidate(a,b,true).error,'restore_conflict');assert.equal(A.restoreCandidate(b,a,true).error,'restore_conflict');}
});
test('restore rejects one local id claimed by two different external records',()=>{
 const a=link(archive()),b=link(archive([record({recordId:'r2'})]));assert.equal(A.restoreCandidate(a,b,true).error,'restore_conflict');assert.equal(a.review.links.length,1);
});
test('dangling review references fail validation and restore',()=>{
 const a=link(archive());assert.equal(A.validArchive({...a,items:[]}),false);assert.equal(A.restoreCandidate(undefined,{...a,items:[]},true).error,'invalid_archive');
});
test('link requires source civil dates to be covered across midnight',()=>{
 const start=Date.parse('2026-12-13T02:30:00Z'),a=archive([record({start,end:start+60*M})]),s=state(),p=A.projectLocal(s,window,C),d=R.review(a.items,p.locals,a.review).decisions[0],c={key:d.key,token:d.token,action:'link',localId:p.locals[0].id,confirmed:true};
 assert.equal(A.stageReview(a,s,{fromDay:day,toDay:day},C,c).error,'projection_window_incomplete');assert.ok(A.stageReview(a,s,window,C,c).next);
});
test('missing source timezone keeps legacy link pending',()=>{
 const a=archive([record({startOffset:null,endOffset:null})]),s=state();assert.equal(A.stageReview(a,s,window,C,command(a,s)).error,'source_timezone_review_required');
});
