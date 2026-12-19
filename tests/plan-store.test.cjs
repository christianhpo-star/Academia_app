'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const U=require('../unilateral-storage.js'),A=require('../unilateral-entry.js'),E=require('../unilateral-editor.js');
const {KEY,DRAFT,JOURNAL}=U,ex={id:'remada-unilateral-halter',unit:'kg/halter'},scalar={id:'pulley',unit:'kg'},knee={id:'extensora-unilateral',unit:'kg',knee:true};
const clone=x=>JSON.parse(JSON.stringify(x)),raw=JSON.stringify,T='2026-12-14T15:00:00.000Z';
const empty=(id=ex.id)=>({id,sets:[{load:'',reps:'',rir:'',warmup:false}],pain:''});
const side=(exercise=ex)=>A.begin(empty(exercise.id),exercise,'fixture-machine',['slot-1'],true).entry;
const draft=(entry=side(),version=2)=>({version,savedAt:T,draft:{planId:'A',energy:'normal',notes:'preserve',entries:{[entry.id]:entry}}});
const entry=(e,action,side='both',values={load:'20',result:'12',rir:'2',warmup:false})=>{const q=E.edit(e,{action,side,slotId:'slot-1',values,confirmed:true});assert.equal(q.ok,true);return q.entry;};
function fixture(){
 const state={version:1,sessions:[{id:'existing',planId:'B',timestamp:T,day:'2026-12-13',entries:[{id:scalar.id,sets:[{load:30,reps:8,rir:null,warmup:false}],pain:null}]}],exercises:[ex,scalar,knee],settings:{goal:'preserve'},nutrition:{entries:[{id:'meal'}]},muay:{sessions:[{id:'muay'}]}};
 const map=new Map([[KEY,raw(state)]]),writes=[];let locked=true;
 const storage={get:k=>map.get(k)??null,set(k,v){writes.push(['set',k]);map.set(k,v)},remove(k){writes.push(['remove',k]);map.delete(k)}};
 // Synthetic app boundary: actual U1 validators run inside the writer. Full
 // nutrition/Muay/cardio validation belongs to the existing shell adapter.
 const config={storage,ownsExclusive:()=>locked,validateState:s=>!!s.settings&&!!s.nutrition&&!!s.muay&&Array.isArray(s.exercises),validateDraft:(d,s)=>d.draft.planId==='A',validateSession:(s,d,archive,work)=>work>0&&s.notes===d.notes,mergeOther:(a,b)=>({...b,...a,exercises:[...a.exercises,...b.exercises.filter(e=>!a.exercises.some(x=>x.id===e.id))]})};
 const host=U.create(config);return {state,map,writes,storage,config,host,lock:v=>{locked=v},snap:()=>host.snapshot(),fresh:()=>U.create(config)};
}
function begin(f,record=draft()){assert.equal(f.host.begin(f.snap().raw,record,true).ok,true);return record;}
function edit(f,record,next){const candidate=clone(record);candidate.draft.entries[next.id]=next;assert.equal(f.host.gateway.compareAndWrite(candidate,record),true);return candidate;}
function partial(f){let d=begin(f),e=entry(d.draft.entries[ex.id],'fields');d=edit(f,d,e);e=entry(e,'confirm','left');return edit(f,d,e);}
function makeSession(f,discard=true){const s=f.snap(),p=U.prepareEntries(s.draft,s.state,discard);assert.equal(p.ok,true);return {id:'new',planId:'A',timestamp:T,day:'2026-12-14',entries:p.entries,notes:s.draft.draft.notes};}
const preserved=f=>{const s=JSON.parse(f.map.get(KEY));assert.deepEqual(s.nutrition,f.state.nutrition);assert.deepEqual(s.muay,f.state.muay);assert.deepEqual(s.settings,f.state.settings);assert.deepEqual(s.sessions[0],f.state.sessions[0]);};
const store=require('../plan-store.cjs'),boot=require('../unilateral-bootstrap.js');
const plan={version:1,base:[{id:'A',title:'A',exerciseIds:[ex.id]}],temporary:{start:'2026-12-19',end:'2026-12-20',blocks:[{id:'B',title:'B',exerciseIds:[scalar.id]}]}};
test('real Node Web Locks, save, unilateral editor, reload, partial finish, backup and release',async()=>{
 const f=fixture(),lock=await boot.acquireExclusive(navigator.locks);
 assert.ok(lock.ok);
 try{
 f.config.ownsExclusive=lock.lease.owns;f.host=f.fresh();f.snap=()=>f.host.snapshot();
 assert.equal((await boot.acquireExclusive(navigator.locks)).error,'exclusive_busy');
 const expected=f.snap().raw;
 assert.ok(store.save(f.host,expected,plan,true).ok);
 assert.equal(store.save(f.host,expected,plan,true).error,'stale_snapshot');
 partial(f);
 assert.equal(store.save(f.host,f.snap().raw,plan,true).error,'preserve_draft');
 f.host=f.fresh();
 const session=makeSession(f),before=f.snap().raw;
 assert.equal(f.host.finish(before,session,false).error,'review_pending_values');
 assert.ok(f.host.finish(before,session,true).ok);
 assert.equal(f.host.finish(before,session,true).error,'stale_snapshot');
 const backup=f.fresh().backup().archive;
 assert.deepEqual(backup.planLibrary,plan);
 assert.equal(backup.sessions[1].entries[0].sideSeries[0].left.load,20);
 assert.equal(backup.sessions[1].entries[0].sideSeries[0].right.load,null);
 preserved(f);
 }finally{lock.lease.release()}
 assert.equal(f.host.snapshot().error,'exclusive_required');
});
test('no consent, invalid template, quota or journal never overwrite the original',()=>{
 const f=fixture(),original=f.snap().raw;
 assert.equal(store.save(f.host,original,plan,false).error,'confirmation_required');
 assert.equal(store.save(f.host,original,{...plan,base:[]},true).error,'invalid_library');
 f.storage.set=()=>{throw Error('quota')};
 assert.equal(store.save(f.host,original,plan,true).ok,false);
 assert.equal(f.map.get(KEY),original.state);
 f.map.set(JOURNAL,'interrupted');
 assert.equal(store.save(f.fresh(),original,plan,true).error,'recovery_required');
 assert.equal(f.map.get(KEY),original.state);
});
