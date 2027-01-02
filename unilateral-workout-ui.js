/* U1C.2C: one card editor, an explicit version-2 writer owned by the host.
 * This module never accesses app state, localStorage or the old scalar writer. */
(function(root){
 'use strict';
 const A=root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
 const E=root.ForjaUnilateralEditor||(typeof require==='function'?require('./unilateral-editor.js'):null);
 const fail=error=>({ok:false,error});
 const clone=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const hasSide=e=>!!e&&Object.hasOwn(e,'sideSeries');
 const methods=(x,keys)=>x&&keys.every(k=>typeof x[k]==='function');
 // Initialize before scalar seeding, or only from a demonstrably empty entry.
 // Equipment identity is explicitly supplied by the caller, never inferred.
 function prepareEntry(entry,ex,variantKey,slots,confirmed){
  if(!Number.isInteger(slots)||slots<1||slots>12)return fail('invalid_slots');
  return A.begin(entry,ex,variantKey,Array.from({length:slots},(_,i)=>'slot-'+(i+1)),confirmed===true);
 }
 function prepareReview(entries,discardConfirmed=false){
  if(!entries||typeof entries!=='object'||Array.isArray(entries))return fail('invalid_entries');
  const results=[];
  for(const [id,e] of Object.entries(entries)){
   if(!e||e.id!==id)return fail('entry_identity');
   if(!hasSide(e))continue;
   const result=A.finalize(e,discardConfirmed===true);
   if(!result.ok)return {...result,exerciseId:id};
   results.push(result);
  }
  return {ok:true,entries:results.map(r=>r.entry),completePairs:results.reduce((n,r)=>n+r.completePairs,0),partialPairs:results.reduce((n,r)=>n+r.partialPairs,0)};
 }
 // The gateway is a future transactional writer of the complete v2 draft.
 // Merely loading the editor or importing a side entry cannot authorize it.
 function create({gateway,sideIcon,badge,icon,liveIcon,onChange=()=>{},onReview=()=>{},ask,guardConfirm,editor=E}={}){
  if(!methods(gateway,['enabled','read','compareAndWrite'])||!methods(editor,['mount']))throw Error('unilateral_gateway_required');
  const mounted=new Map(),selection=new Map();
  const enabled=()=>gateway.enabled()===true;
  const validRecord=r=>r?.version===2&&A.validateDraft(r).ok;
  function attach(host,id,name){
   if(!enabled())return fail('write_gate_closed');
   if(!host||mounted.has(host)||[...mounted.values()].some(x=>x.id===id))return fail('already_mounted');
   const before=gateway.read();
   if(!validRecord(before)||!hasSide(before.draft.entries[id]))return fail('invalid_draft');
   const initial=clone(before.draft.entries[id]);
   const view=editor.mount(host,{entry:initial,name,ask,guardConfirm,sideIcon,badge,icon,liveIcon,embedded:true,viewState:selection.get(id),
    commit(next,expected){
     try{
      if(!enabled())return false;
      const current=gateway.read();
      if(!validRecord(current)||next.id!==id||!equal(current.draft.entries[id],expected)||!A.inspect(next,'draft').ok||!hasSide(next))return false;
      const candidate=clone(current);candidate.draft.entries[id]=clone(next);
      if(!validRecord(candidate)||gateway.compareAndWrite(candidate,clone(current))!==true)return false;
      const saved=gateway.read();
      if(!validRecord(saved)||!equal(saved,candidate))return false;
      // Notification never changes the acknowledged outcome of the write.
      try{onChange(id,clone(next));}catch(_){}
      return true;
     }catch(_){return false;}
    },onReview:r=>onReview(id,r)});
   if(!view?.ok)return view||fail('mount_failed');
   mounted.set(host,{id,view});return {ok:true};
  }
  const dirty=()=>[...mounted.values()].some(x=>x.view.hasUnsavedInput());
  function release(){
   // Check all editors before disposing any, so one rejected buffer keeps the
   // whole card tree intact. Caller must run this BEFORE changing navigation.
   if(dirty())return false;
   for(const {id,view} of mounted.values()){
    if(typeof view.viewState==='function')selection.set(id,view.viewState());
    view.dispose();
   }
   mounted.clear();return true;
  }
  function reset(){if(!release())return false;selection.clear();return true;}
  return Object.freeze({attach,hasUnsavedInput:dirty,release,reset,review(discardConfirmed){
   if(dirty())return fail('unsaved_input');
   if(!enabled())return fail('write_gate_closed');
   const r=gateway.read();return validRecord(r)?prepareReview(r.draft.entries,discardConfirmed):fail('invalid_draft');
  }});
 }
 const api=Object.freeze({prepareEntry,prepareReview,create});root.ForjaUnilateralWorkoutUI=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
