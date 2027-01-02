/* U1C.2D.1 - durable v2 writer candidate. The shell must own one exclusive
 * lease across ALL writers; this module does not install itself or migrate on read. */
(function(root){
 'use strict';
 const A=root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
 const S=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
 const KEY='forja.academia.v1',DRAFT='forja.academia.draft.v1',JOURNAL='forja.academia.unilateral-transaction.v1';
 const clone=x=>JSON.parse(JSON.stringify(x)), json=x=>JSON.stringify(x), equal=(a,b)=>json(a)===json(b);
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x), hasSide=e=>obj(e)&&Object.hasOwn(e,'sideSeries');
 const exact=(x,keys)=>obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 const fail=error=>({ok:false,error});
 const sideKeys=['left','right'];
 const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
 const validTime=s=>typeof s==='string'&&s.length<=40&&Number.isFinite(Date.parse(s));
 const pairShape=p=>exact(p,['state','draft'])&&typeof p.state==='string'&&(p.draft===null||typeof p.draft==='string');
 const pairEqual=(a,b)=>pairShape(a)&&pairShape(b)&&a.state===b.state&&a.draft===b.draft;
 const rawShape=p=>exact(p,['state','draft'])&&(p.state===null||typeof p.state==='string')&&(p.draft===null||typeof p.draft==='string');
 const rawEqual=(a,b)=>rawShape(a)&&rawShape(b)&&a.state===b.state&&a.draft===b.draft;
 const omit=(o,k)=>{const n={...o};delete n[k];return n;};
 const numeric=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
 const blankRow=r=>sideKeys.every(k=>r[k].status==='pending'&&r[k].load===null&&r[k].result===null&&r[k].rir===null&&!r[k].warmup);

 // New sessions only: keep the scalar interpretation of the current app;
 // lateral values are canonical and never projected into scalar rows.
 function prepareEntries(record,state,discardConfirmed=false){
  if(!A?.validateDraft(record).ok||record.version!==2||!Array.isArray(state?.exercises)||record.draft.editingId)return fail('invalid_draft');
  const entries=[];let work=0;
  for(const raw of Object.values(record.draft.entries)){
   const ex=state.exercises.find(e=>e.id===raw.id);if(!ex)return {...fail('unknown_exercise'),exerciseId:raw.id};
   const issue=error=>({...fail(error),exerciseId:raw.id});
   let result,hasWork=false;
   if(hasSide(raw)){
    const r=A.finalize(raw,discardConfirmed===true);if(!r.ok)return issue(r.error);
    const performed=r.entry.sideSeries.some(row=>sideKeys.some(k=>row[k].status==='performed'));
    if(!performed)continue;
    result={id:raw.id,sets:[],sideSeries:r.entry.sideSeries};hasWork=r.hasWork;
   }else{
    const sets=[];
    for(const row of raw.sets){
     if(S.paired(row)||row.drops?.length){
      if(!S.started(row))continue;
      const saved=S.normalizeSeries(row,ex);
      if(!saved)return issue('invalid_execution');
      sets.push(saved);continue;
     }
     const load=numeric(row.load),reps=numeric(row.reps),rir=numeric(row.rir);
     if(row.reps===null||row.reps===undefined||row.reps==='')continue;
     if(!S.performed(row,ex)||(row.rir!==null&&row.rir!==undefined&&row.rir!==''&&rir===null)||(rir!==null&&(!Number.isInteger(rir)||rir<0||rir>10)))return issue('invalid_scalar_set');
     sets.push({load,reps,rir,warmup:!!row.warmup});
    }
    if(!sets.some(s=>!s.warmup))continue;
    result={id:raw.id,sets};hasWork=true;
   }
   const painPresent=raw.pain!==''&&raw.pain!=null;
   if(ex.knee&&painPresent&&(!Number.isInteger(Number(raw.pain))||Number(raw.pain)<0||Number(raw.pain)>5))return issue('invalid_pain');
   if(typeof raw.note==='string'&&raw.note.trim())result.note=raw.note.trim().slice(0,1000);
   result.pain=ex.knee&&painPresent?Number(raw.pain):null;
   entries.push(result);if(hasWork)work++;
  }
  return {ok:true,entries,work};
 }
 function create({storage,ownsExclusive,validateState,validateDraft,validateSession,mergeOther}={}){
  if(!A||!S||!storage||!['get','set','remove'].every(k=>typeof storage[k]==='function')||
    ![ownsExclusive,validateState,validateDraft,validateSession,mergeOther].every(f=>typeof f==='function'))throw Error('unilateral_storage_dependencies');
  let busy=false,fault=false;
  const lease=()=>ownsExclusive()===true;
  const rawPair=()=>({state:storage.get(KEY)??null,draft:storage.get(DRAFT)??null});
  const journal=()=>storage.get(JOURNAL)??null;
  function decode(pair){
   try{
    if(!pairShape(pair))return fail('state_required');
    const state=JSON.parse(pair.state),draft=pair.draft===null?null:JSON.parse(pair.draft);
    if(!obj(state)||![1,2].includes(state.version)||Object.hasOwn(state,'strengthDraft')||validateState(clone(state))!==true||!Array.isArray(state.exercises))return fail('invalid_state');
    if(pair.draft!==null&&(!A.validateDraft(draft).ok||!validTime(draft.savedAt)||validateDraft(clone(draft),clone(state))!==true))return fail('invalid_draft');
    const checked=A.validateArchive({...state,...(draft?{strengthDraft:draft}:{})});if(!checked.ok)return checked;
    const known=new Set(state.exercises.map(e=>e.id));
    if(state.sessions.some(s=>s.entries.some(e=>!known.has(e.id))))return fail('unknown_exercise');
    if(draft){const staged=draft.draft.editExercises||[];if(!Array.isArray(staged))return fail('invalid_draft');
     const all=new Set([...known,...staged.map(e=>e.id)]);
     if(Object.keys(draft.draft.entries).some(id=>!all.has(id)))return fail('unknown_exercise');}
    return {ok:true,state,draft,raw:clone(pair)};
   }catch(_){return fail('invalid_storage');}
  }
  function ready(){
   try{if(!lease())return fail('exclusive_required');if(fault||journal()!==null)return fail('recovery_required');return decode(rawPair());}
   catch(_){return fail('storage_unavailable');}
  }
  function operation(fn){if(busy)return fail('busy');busy=true;try{return fn();}catch(_){return fail('storage_unavailable');}finally{busy=false;}}
  function checkExpected(expected){const r=ready();return !r.ok?r:pairEqual(r.raw,expected)?r:fail('stale_snapshot');}
  function rawNext(state,draft){return {state:json(state),draft:draft===null?null:json(draft)};}
  const allowedNext=(before,after)=>before.ok&&after.ok&&after.state.version>=before.state.version;
  // A single-key change needs no multi-key journal. Web Storage writes
  // to one key are atomic; never compensate a rejected/ambiguous write.
  function writeSingle(before,after,key){
   if(!lease()||journal()!==null||!pairEqual(rawPair(),before))return fail('stale_snapshot');
   try{const value=key===KEY?after.state:after.draft;if(value===null)storage.remove(key);else storage.set(key,value);}catch(_){/* inspect the actual stored result */}
   try{
    if(lease()&&journal()===null&&pairEqual(rawPair(),after))return {ok:true};
    if(lease()&&journal()===null&&pairEqual(rawPair(),before))return fail('write_failed');
   }catch(_){}
   fault=true;return fail('recovery_required');
  }
  function readJournal(){
   const raw=journal();if(raw===null)return fail('no_transaction');
   try{const j=JSON.parse(raw);
    if(!exact(j,['format','version','before','after'])||j.format!=='forja-unilateral-transaction'||j.version!==1||!pairShape(j.before)||!pairShape(j.after)||pairEqual(j.before,j.after)||!allowedNext(decode(j.before),decode(j.after)))return fail('invalid_journal');
    const current=rawPair();
    const phase=pairEqual(current,j.before)?'before':pairEqual(current,j.after)?'after':current.state===j.after.state&&current.draft===j.before.draft?'state_written':'conflict';
    return {ok:true,raw,j,phase,current};
   }catch(_){return fail('invalid_journal');}
  }
  function still(raw,expected){return lease()&&journal()===raw&&pairEqual(rawPair(),expected);}
  function completeJournal(raw){
   fault=true;
   const r=readJournal();if(!r.ok||r.raw!==raw||r.phase==='conflict'||!lease())return fail('recovery_required');
   let current=r.current;const next=r.j.after;
   try{
    // State first: a v2 draft must never exist under a v1 archive.
    if(current.state!==next.state){if(!still(raw,current))return fail('recovery_required');storage.set(KEY,next.state);current={...current,state:next.state};if(!still(raw,current))return fail('recovery_required');}
    if(current.draft!==next.draft){if(!still(raw,current))return fail('recovery_required');if(next.draft===null)storage.remove(DRAFT);else storage.set(DRAFT,next.draft);current={...current,draft:next.draft};if(!still(raw,current))return fail('recovery_required');}
    if(!still(raw,next))return fail('recovery_required');
    storage.remove(JOURNAL);
    if(!lease()||journal()!==null||!pairEqual(rawPair(),next))return fail('recovery_required');
    fault=false;return {ok:true};
   }catch(_){return fail('recovery_required');}
  }
  function transition(before,after){
   if(!allowedNext(decode(before),decode(after)))return fail('invalid_candidate');
   if(!lease()||journal()!==null||!pairEqual(rawPair(),before))return fail('stale_snapshot');
   if(pairEqual(before,after))return {ok:true};
   if(before.state===after.state)return writeSingle(before,after,DRAFT);
   if(before.draft===after.draft)return writeSingle(before,after,KEY);
   const raw=json({format:'forja-unilateral-transaction',version:1,before,after});
   try{storage.set(JOURNAL,raw);}catch(_){/* no data mutation before verified journal */}
   if(!still(raw,before)){
    if(journal()===null&&pairEqual(rawPair(),before))return fail('journal_write_failed');
    fault=true;return fail('recovery_required');
   }
   return completeJournal(raw);
  }
  // First use: materialize only a missing v1 archive. An existing legacy
  // draft must validate against the actual initial catalog and stays byte-exact.
  function initialize(expected,initialState){
   return operation(()=>{
    if(!lease())return fail('exclusive_required');
    if(fault||journal()!==null)return fail('recovery_required');
    if(!rawShape(expected)||expected.state!==null||!rawEqual(rawPair(),expected))return fail('stale_snapshot');
    if(!obj(initialState)||initialState.version!==1||!Array.isArray(initialState.sessions)||initialState.sessions.length!==0)return fail('invalid_initial_state');
    const next={state:json(initialState),draft:expected.draft};
    if(!decode(next).ok)return fail('invalid_candidate');
    if(!lease()||journal()!==null||!rawEqual(rawPair(),expected))return fail('stale_snapshot');
    try{storage.set(KEY,next.state);}catch(_){/* determine actual result */}
    try{
     if(lease()&&journal()===null&&rawEqual(rawPair(),next))return {ok:true};
     if(lease()&&journal()===null&&rawEqual(rawPair(),expected))return fail('write_failed');
    }catch(_){}
    fault=true;return fail('recovery_required');
   });
  }
  // A v2 archive must also support ordinary planned and empty free drafts.
  // Loads may be seeded, but execution must be recorded by the editor.
  function startDraft(expected,record){
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||r.draft!==null||record?.version!==2||!A.validateDraft(record).ok||record.draft.editingId)return fail('invalid_draft');
    if(Object.values(record.draft.entries).some(e=>hasSide(e)||e.sets.some(x=>x.reps!==null&&x.reps!==undefined&&x.reps!=='')))return fail('preserve_existing');
    return transition(r.raw,{state:r.raw.state,draft:json(record)});
   });
  }
  // A compatible v1 draft restored into an existing v2 archive must be
  // adopted explicitly; do not change its contents or savedAt.
  function adoptLegacyDraft(expected,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||r.draft?.version!==1)return fail('invalid_draft');
    return transition(r.raw,{state:r.raw.state,draft:json({...r.draft,version:2})});
   });
  }
  // Adding a side exercise to a workout already in progress is NOT conversion
  // of an old scalar entry. Build the new empty entry from the actual catalog.
  // Preserve all existing entries, notes, cardio, planned and skipped data.
  function appendSide(expected,request,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(!r.draft||r.draft.draft.editingId||!obj(request)||!validTime(request.savedAt))return fail('invalid_draft');
    const d=r.draft.draft,id=request.exerciseId;
    const ex=r.state.exercises.find(e=>e.id===id);
    if(!ex||Object.hasOwn(d.entries,id)||(d.skipped||[]).some(x=>x.id===id)||Object.keys(d.entries).length>=30)return fail('preserve_existing');
    const added=d.addedIds??[],planned=d.plannedIds??[];
    if(!Array.isArray(added)||!Array.isArray(planned)||added.includes(id)||planned.includes(id))return fail('preserve_existing');
    const prepared=A.begin({id,sets:[],pain:''},ex,request.variantKey,request.slotIds,true);
    if(!prepared.ok)return prepared;
    const next={...r.draft,version:2,savedAt:request.savedAt,draft:{...d,entries:{...d.entries,[id]:prepared.entry},addedIds:[...added,id]}};
    return transition(r.raw,rawNext({...r.state,version:2},next));
   });
  }
  // A new v2 draft may only start before scalar seeding, or convert a
  // demonstrably blank entry. No prefilled load or completed legacy row lost.
  function begin(expected,next,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(next?.version!==2||!A.validateDraft(next).ok||next.draft.editingId||!Object.values(next.draft.entries).some(hasSide))return fail('invalid_draft');
    if(r.draft){
     const old=r.draft.draft,n=next.draft;
     if(!equal(omit(old,'entries'),omit(n,'entries'))||!equal(Object.keys(old.entries),Object.keys(n.entries)))return fail('preserve_existing');
     for(const [id,e] of Object.entries(old.entries)){
      const fresh=n.entries[id];if(equal(e,fresh))continue;
      if(hasSide(e)||A.hasRecordedInput(e)||!hasSide(fresh)||A.hasRecordedInput(fresh)||!equal(omit(omit(e,'sets'),'sideSeries'),omit(omit(fresh,'sets'),'sideSeries')))return fail('preserve_existing');
     }
    }else if(Object.values(next.draft.entries).some(e=>hasSide(e)&&A.hasRecordedInput(e)))return fail('preserve_existing');
    return transition(r.raw,rawNext({...r.state,version:2},next));
   });
  }
  // Synchronous gateway used by the card coordinator. It only changes one
  // existing lateral entry, not session metadata or other exercises.
  function compareAndWrite(next,expectedDraft){
   return operation(()=>{
    const r=ready();if(!r.ok)return r;
    if(r.state.version!==2||r.draft?.version!==2||!equal(r.draft,expectedDraft)||next?.version!==2||!A.validateDraft(next).ok)return fail('stale_or_invalid_draft');
    const old=r.draft.draft,n=next.draft;
    if(!equal(omit(r.draft,'draft'),omit(next,'draft'))||!equal(omit(old,'entries'),omit(n,'entries'))||!equal(Object.keys(old.entries),Object.keys(n.entries)))return fail('preserve_existing');
    let changed=0;
    for(const [id,e] of Object.entries(old.entries)){
     const f=n.entries[id];if(equal(e,f))continue;changed++;
     if(changed>1||!hasSide(e)||!hasSide(f)||!equal(omit(e,'sideSeries'),omit(f,'sideSeries'))||!equal(e.sideSeries[0].context,f.sideSeries[0].context))return fail('preserve_existing');
     if(e.sideSeries.some(row=>!f.sideSeries.some(x=>x.slotId===row.slotId)&&!blankRow(row)))return fail('preserve_existing');
    }
    return transition(r.raw,{state:r.raw.state,draft:json(next)});
   }).ok===true;
  }
  // Non-strength state changes still pass the full host validator and may
  // never replace the session list or lower the archive version.
  function saveOtherState(expected,next){
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(!obj(next)||next.version!==r.state.version||!equal(next.sessions,r.state.sessions))return fail('preserve_existing');
    return transition(r.raw,{state:json(next),draft:r.raw.draft});
   });
  }
  // Ordinary draft metadata/scalar input can coexist with lateral records.
  // The side editor remains the only writer of the sideSeries payload.
  function updateDraft(expected,next,confirmed=false){
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||r.draft?.version!==2||next?.version!==2||!A.validateDraft(next).ok)return fail('invalid_draft');
    const old=r.draft.draft,n=next.draft;
    if(old.planId!==n.planId||old.editingId||n.editingId)return fail('preserve_existing');
    for(const [id,e] of Object.entries(old.entries)){
     const f=n.entries[id];
     if(!f){if(confirmed!==true||A.hasRecordedInput(e))return fail('preserve_existing');continue;}
     if(hasSide(e)&&(!hasSide(f)||!equal(e.sideSeries,f.sideSeries)))return fail('preserve_existing');
     if(!hasSide(e)&&hasSide(f))return fail('preserve_existing');
    }
    if(Object.entries(n.entries).some(([id,e])=>!Object.hasOwn(old.entries,id)&&hasSide(e)))return fail('preserve_existing');
    return transition(r.raw,{state:r.raw.state,draft:json(next)});
   });
  }
  function discardDraft(expected,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||r.draft?.version!==2)return fail('invalid_draft');
    return transition(r.raw,{state:r.raw.state,draft:null});
   });
  }
  function finish(expected,session,discardConfirmed=false){
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||r.draft?.version!==2||r.draft.draft.editingId)return fail('invalid_draft');
    const p=prepareEntries(r.draft,r.state,discardConfirmed);if(!p.ok)return p;
    const d=r.draft.draft;
    if(!obj(session)||typeof session.id!=='string'||!session.id||r.state.sessions.some(s=>s.id===session.id)||session.planId!==d.planId||!validDay(session.day)||!validTime(session.timestamp)||
       (d.day!==undefined&&session.day!==d.day)||!equal(session.entries,p.entries)||validateSession(clone(session),clone(d),clone(r.state),p.work)!==true)return fail('invalid_session');
    // Append exactly one validated record. No state overwrite from a stale UI.
    return transition(r.raw,rawNext({...r.state,sessions:[...r.state.sessions,clone(session)]},null));
   });
  }
  // Preserve the ordinary history controls after v2 activation. Only these
  // specific mutations are authorized; no generic session-list replacement.
  function deleteSession(expected,id,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    if(r.state.version!==2||typeof id!=='string'||r.draft?.draft.editingId===id||r.state.sessions.filter(s=>s.id===id).length!==1)return fail('invalid_session');
    return transition(r.raw,{state:json({...r.state,sessions:r.state.sessions.filter(s=>s.id!==id)}),draft:r.raw.draft});
   });
  }
  function setKneeNextDay(expected,id,value,now,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    const s=r.state.sessions.find(row=>row.id===id);
    if(r.state.version!==2||!s||!Number.isInteger(value)||value<0||value>5||!validTime(s.timestamp)||!Number.isSafeInteger(now)||now-Date.parse(s.timestamp)<86400000||r.draft?.draft.editingId===id)return fail('invalid_session');
    return transition(r.raw,{state:json({...r.state,sessions:r.state.sessions.map(row=>row.id===id?{...row,kneeNextDay:value}:row)}),draft:r.raw.draft});
   });
  }
  function setPostWorkout(expected,id,answer){
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;
    const session=r.state.sessions.at(-1);
    if(!session||session.id!==id||session.postWorkout||r.draft||!obj(answer)||!Object.keys(answer).length||
       Object.keys(answer).some(k=>!['energy','fatigueScore','kneePain','intensity'].includes(k))||
       ('energy' in answer&&!['leve','normal','intenso'].includes(answer.energy))||
       ['fatigueScore','intensity','kneePain'].some(k=>k in answer&&(!Number.isInteger(answer[k])||answer[k]<0||answer[k]>10)))return fail('invalid_session');
    const updated={...session,postWorkout:answer,energy:answer.energy||session.energy};
    return transition(r.raw,{state:json({...r.state,sessions:[...r.state.sessions.slice(0,-1),updated]}),draft:r.raw.draft});
   });
  }
  function backup(){
   return operation(()=>{const r=ready();return r.ok?{ok:true,archive:{...r.state,...(r.draft?{strengthDraft:r.draft}:{})}}:r;});
  }
  function mergeBackup(expected,incoming,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    const r=checkExpected(expected);if(!r.ok)return r;if(!obj(incoming))return fail('invalid_backup');
    const b=decode(rawNext(omit(incoming,'strengthDraft'),Object.hasOwn(incoming,'strengthDraft')?incoming.strengthDraft:null));if(!b.ok)return b;
    const merged=A.mergeSessions({...r.state,...(r.draft?{strengthDraft:r.draft}:{})},{...b.state,...(b.draft?{strengthDraft:b.draft}:{})});if(!merged.ok)return merged;
    // Existing app merger still owns nutrition, weight, catalog, Muay, etc.
    const other=mergeOther(clone(r.state),clone(b.state));if(!obj(other))return fail('invalid_merge');
    const state={...omit(other,'strengthDraft'),version:merged.version,sessions:merged.sessions};
    return transition(r.raw,rawNext(state,merged.strengthDraft??null));
   });
  }
  function inspectRecovery(){
   return operation(()=>{if(!lease())return fail('exclusive_required');const r=readJournal();return r.ok?{ok:true,phase:r.phase,receipt:r.raw}:r;});
  }
  function recover(receipt,action,confirmed){
   if(confirmed!==true)return fail('confirmation_required');
   return operation(()=>{
    if(!lease())return fail('exclusive_required');const r=readJournal();if(!r.ok)return r;
    if(receipt!==r.raw||r.phase==='conflict')return fail('recovery_conflict');
    if(action==='complete')return completeJournal(r.raw);
    if(action!=='cancel'||r.phase!=='before'||!still(r.raw,r.j.before))return fail('cannot_cancel');
    try{storage.remove(JOURNAL);if(journal()!==null||!lease()||!pairEqual(rawPair(),r.j.before))return fail('recovery_required');fault=false;return {ok:true};}catch(_){return fail('recovery_required');}
   });
  }
  const gateway=Object.freeze({enabled:()=>{const r=ready();return r.ok&&r.state.version===2&&r.draft?.version===2;},read:()=>{const r=ready();return r.ok?r.draft:null;},compareAndWrite});
  return Object.freeze({snapshot:ready,initialize,startDraft,adoptLegacyDraft,appendSide,begin,saveOtherState,updateDraft,discardDraft,finish,deleteSession,setKneeNextDay,setPostWorkout,backup,mergeBackup,inspectRecovery,recover,gateway});
 }
 const api=Object.freeze({create,prepareEntries,KEY,DRAFT,JOURNAL});root.ForjaUnilateralStorage=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
