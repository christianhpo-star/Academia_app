/* U1C.2D.2: preflight before migration or any live writer; exclusive lease
 * primitive for the v2 host. No migration, storage mutation or automatic repair. */
(function(root){
 'use strict';
 const KEY='forja.academia.v1',DRAFT='forja.academia.draft.v1',JOURNAL='forja.academia.unilateral-transaction.v1';
 const LOCK='forja-primary-writer-v1';
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const hasSide=e=>obj(e)&&Object.hasOwn(e,'sideSeries');
 const hasSideSession=s=>Array.isArray(s?.entries)&&s.entries.some(hasSide);
 const fail=(error,raw=null)=>({ok:false,error,raw});
 function readRaw(storage){
  const raw={state:storage.getItem(KEY),draft:storage.getItem(DRAFT),journal:storage.getItem(JOURNAL)};
  if(Object.values(raw).some(x=>x!==null&&typeof x!=='string'))throw Error('invalid_storage');
  return raw;
 }
 // Current shell only supports v1 writes. Do not let load()/ensureDraft()
 // normalize an unreadable or v2 archive before the future v2 host owns it.
 function inspectLegacy({storage,initial,validState,decodeDraft}={}){
  if(!storage||typeof storage.getItem!=='function'||![initial,validState,decodeDraft].every(f=>typeof f==='function'))return fail('preflight_unavailable');
  let raw;
  try{raw=readRaw(storage);}catch(_){return fail('storage_unavailable');}
  if(raw.journal!==null)return fail('transaction_pending',raw);
  let state;
  try{
   state=raw.state===null?initial():JSON.parse(raw.state);
   if(!obj(state))return fail('invalid_state',raw);
   if(state.version!==1||Object.hasOwn(state,'strengthDraft')||(Array.isArray(state.sessions)&&state.sessions.some(hasSideSession)))return fail('version_or_side_data',raw);
   if(!validState(state))return fail('invalid_state',raw);
  }catch(_){return fail('invalid_state',raw);}
  if(raw.draft!==null){
   try{
    const record=JSON.parse(raw.draft);
    if(!obj(record)||!obj(record.draft)||!obj(record.draft.entries))return fail('invalid_draft',raw);
    if(record.version!==1||Object.values(record.draft.entries).some(hasSide))return fail('version_or_side_data',raw);
    const decoded=decodeDraft(record,state.exercises);
    if(!obj(decoded)||decoded.version!==1||!obj(decoded.draft))return fail('invalid_draft',raw);
   }catch(_){return fail('invalid_draft',raw);}
  }
  return {ok:true,raw};
 }
 function recoveryEnvelope(raw){
  if(!obj(raw)||!['state','draft','journal'].every(k=>Object.hasOwn(raw,k)&&(raw[k]===null||typeof raw[k]==='string'))||Object.values(raw).every(x=>x===null))return null;
  // Exact strings, including invalid JSON, rather than a parsed approximation.
  return {format:'forja-storage-recovery',version:1,keys:{[KEY]:raw.state,[DRAFT]:raw.draft,[JOURNAL]:raw.journal}};
 }
 // A future host must acquire this lease before inspecting/migrating and
 // retain it across all participating writers. Never emulate a real lease.
 async function acquireExclusive(locks){
  if(typeof locks?.request!=='function')return fail('exclusive_unavailable');
  let active=false,releaseHold,resolveReady,settled=false;
  const ready=new Promise(resolve=>{resolveReady=resolve;});
  const hold=new Promise(resolve=>{releaseHold=resolve;});
  const finish=result=>{if(!settled){settled=true;resolveReady(result);}};
  const release=()=>{active=false;releaseHold();};
  const lease=Object.freeze({owns:()=>active,release});
  try{
   const request=locks.request(LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock){finish(fail('exclusive_busy'));return;}
    if(settled)return;
    active=true;finish({ok:true,lease});
    try{await hold;}finally{active=false;}
   });
   Promise.resolve(request).then(()=>{active=false;finish(fail('exclusive_unavailable'));},()=>{active=false;releaseHold();finish(fail('exclusive_unavailable'));});
  }catch(_){active=false;releaseHold();finish(fail('exclusive_unavailable'));}
  return ready;
 }
 const api=Object.freeze({inspectLegacy,recoveryEnvelope,acquireExclusive,KEY,DRAFT,JOURNAL,LOCK});
 root.ForjaUnilateralBootstrap=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
