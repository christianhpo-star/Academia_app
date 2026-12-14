'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../unilateral-entry.js'),E=require('../unilateral-editor.js'),F=require('../focus.js'),UI=require('../unilateral-workout-ui.js');
const ex={id:'remada-unilateral-halter',unit:'kg/halter'};
const clone=x=>JSON.parse(JSON.stringify(x));
const empty=()=>UI.prepareEntry({id:ex.id,sets:[],pain:''},ex,'fixture-A',2,true).entry;
const action=(e,a,side='both',values={load:'20',result:'12',rir:'2',warmup:false},slotId='slot-1')=>{const r=E.edit(e,{action:a,side,values,slotId,confirmed:true});assert.equal(r.ok,true);return r.entry;};
const filled=()=>action(empty(),'fields');
const partial=()=>action(filled(),'confirm','left');
function fixture(){
 let record={version:2,draft:{planId:'A',entries:{[ex.id]:empty(),scalar:{id:'scalar',sets:[{load:30,reps:8}]}},notes:'preserve'}};
 let options,dirty=false,enabled=true,disposed=0,writes=0,allowWrite=true,badReadback=false;
 const host={};
 const gateway={enabled:()=>enabled,read:()=>clone(record),compareAndWrite(next,old){writes++;if(!allowWrite||JSON.stringify(old)!==JSON.stringify(record))return false;if(!badReadback)record=clone(next);return true;}};
 const editor={mount(el,o){options=o;return {ok:true,hasUnsavedInput:()=>dirty,viewState:()=>({selected:'slot-2',separated:true}),dispose(){disposed++;}};}};
 const c=UI.create({gateway,editor});
 return {c,host,gateway,get options(){return options},get record(){return record},get writes(){return writes},get disposed(){return disposed},dirty:v=>{dirty=v},enable:v=>{enabled=v},allowWrite:v=>{allowWrite=v},badReadback:v=>{badReadback=v}};
}
test('only a confirmed empty entry with explicit equipment context may start',()=>{
 assert.equal(UI.prepareEntry({id:ex.id,sets:[{load:20,reps:''}]},ex,'fixture-A',2,true).error,'preserve_existing');
 assert.equal(UI.prepareEntry({id:ex.id,sets:[]},ex,'fixture-A',2,false).error,'confirmation_required');
 assert.equal(UI.prepareEntry({id:ex.id,sets:[]},ex,'',2,true).error,'invalid_context');
 assert.equal(empty().sideSeries.length,2);
});
test('legacy progress and review retain their exact output shape',()=>{
 const entries={a:{id:'a',sets:[{load:20,reps:12,rir:null}]}};
 assert.deepEqual(F.summary(entries),{total:1,completed:1,effectiveSets:1,byExercise:{a:{finished:true,done:1,total:1}}});
 assert.deepEqual(F.review(entries),{effectiveSets:1,exercisesLogged:1,skipped:0,missingRir:1,partialSets:0});
});
test('partial and pending are not bilateral completion or effective pairs',()=>{
 const e=partial(),entries={[ex.id]:e};const s=F.summary(entries),r=F.review(entries);
 assert.equal(s.effectiveSets,0);assert.equal(s.partialSideSlots,1);assert.equal(s.completed,0);assert.equal(s.byExercise[ex.id].finished,false);
 assert.equal(r.unconfirmedSides,1);assert.equal(r.partialSideSlots,1);assert.equal(r.exercisesLogged,1);assert.equal(r.skipped,0);
});
test('two confirmed pairs finish an exercise, count once per pair',()=>{
 let e=action(filled(),'confirm');e=action(e,'fields','both',{load:'20',result:'10',rir:'2',warmup:false},'slot-2');e=action(e,'confirm','both',{},'slot-2');
 const s=F.summary({[ex.id]:e});assert.equal(s.effectiveSets,2);assert.equal(s.completed,1);assert.equal(s.partialSideSlots,0);
});
test('invalid lateral entry is review-required, not skipped or completed',()=>{
 const entries={[ex.id]:{id:ex.id,sets:[],sideSeries:null}};assert.equal(F.summary(entries).invalidSideEntries,1);assert.equal(F.review(entries).invalidSideEntries,1);assert.equal(F.review(entries).skipped,0);
 assert.match(F.quickLoad(entries[ex.id],0,'previous-session',[]).error,/lado/);
});
test('review requires explicit disposal of pending values and never mutates input',()=>{
 const e=partial(),entries={[ex.id]:e};const before=clone(entries);
 assert.equal(UI.prepareReview(entries).error,'review_pending_values');const r=UI.prepareReview(entries,true);assert.equal(r.partialPairs,1);assert.equal(r.entries[0].sideSeries[0].right.load,null);assert.equal(r.entries[0].sideSeries[0].left.load,20);assert.deepEqual(entries,before);
});
test('mount and review refuse disabled or version-one writer',()=>{
 const f=fixture();f.enable(false);assert.equal(f.c.attach(f.host,ex.id,'Test').error,'write_gate_closed');assert.equal(f.c.review().error,'write_gate_closed');f.enable(true);f.record.version=1;assert.equal(f.c.attach(f.host,ex.id,'Test').error,'invalid_draft');assert.equal(f.writes,0);
});
test('compare-and-write preserves other entries and draft metadata; stale snapshot rejected',()=>{
 const f=fixture();assert.equal(f.c.attach(f.host,ex.id,'Test').ok,true);const old=clone(f.record.draft.entries[ex.id]),n=filled();assert.equal(f.options.commit(n,old),true);assert.equal(f.record.draft.notes,'preserve');assert.equal(f.record.draft.entries.scalar.sets[0].load,30);assert.equal(f.options.commit(partial(),old),false);assert.equal(f.writes,1);
});
test('writer refusal and false readback do not acknowledge the edit',()=>{
 const f=fixture();f.c.attach(f.host,ex.id,'Test');const old=clone(f.record.draft.entries[ex.id]);f.allowWrite(false);assert.equal(f.options.commit(filled(),old),false);f.allowWrite(true);f.badReadback(true);assert.equal(f.options.commit(filled(),old),false);assert.deepEqual(f.record.draft.entries[ex.id],old);
});
test('dirty editor blocks release, review and reset; clean remount restores selection',()=>{
 const f=fixture();assert.equal(f.c.attach(f.host,ex.id,'Test').ok,true);assert.equal(f.c.attach({},ex.id,'Test').error,'already_mounted');f.dirty(true);assert.equal(f.c.release(),false);assert.equal(f.c.reset(),false);assert.equal(f.c.review().error,'unsaved_input');assert.equal(f.disposed,0);f.dirty(false);assert.equal(f.c.release(),true);assert.equal(f.disposed,1);f.c.attach({},ex.id,'Test');assert.deepEqual(f.options.viewState,{selected:'slot-2',separated:true});assert.equal(f.options.embedded,true);
});
