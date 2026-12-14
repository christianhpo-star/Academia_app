/* U1B.1: candidate entry adapter, not connected to live storage. */
(function(root){
 'use strict';
 const U=root.ForjaUnilateralSets||(typeof require==='function'?require('./unilateral-sets.js'):null);
 const S=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const id=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=200&&!/[\x00-\x1f\x7f]/.test(x);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const hasSide=e=>obj(e)&&Object.hasOwn(e,'sideSeries');
 const fail=error=>({ok:false,error});
 const sides=['left','right'];
 const working=s=>s.status==='performed'&&!s.warmup;
 const emptySide=s=>s.status==='pending'&&s.load===null&&s.result===null&&s.rir===null&&!s.warmup;
 function inspect(e,phase='draft'){
  if(!U||!S||!['draft','saved'].includes(phase)||!obj(e)||!id(e.id)||!Array.isArray(e.sets)||e.sets.length>12||e.sets.some(s=>!obj(s)))return fail('invalid_entry');
  if(!hasSide(e))return {ok:true,mode:'legacy',legacyWorkSets:S.workSets(e).length,side:null};
  // Exclusive representations prevent summing one exercise twice. Existing
  // recorded legacy sets must not be converted or silently cleared.
  if(e.sets.length!==0||!Array.isArray(e.sideSeries)||e.sideSeries.length<1||e.sideSeries.length>12)return fail('invalid_side_layout');
  const rows=e.sideSeries;
  if(rows.some(r=>!U.validRow(r)||r.context.exerciseId!==e.id||sides.some(k=>r[k].rir!==null&&!Number.isInteger(r[k].rir))))return fail('invalid_side_row');
  const summary=U.summarize(rows,rows[0].context);
  if(!summary.ok)return fail(summary.error);
  // Saved pending sides are explicit unknowns, not unconfirmed draft values.
  if(phase==='saved'&&rows.some(r=>sides.some(k=>r[k].status==='pending'&&!emptySide(r[k]))))return fail('unconfirmed_saved_values');
  return {ok:true,mode:'side',legacyWorkSets:0,side:summary,context:clone(rows[0].context)};
 }
 function hasRecordedInput(e){
  if(!obj(e))return true;
  if(hasSide(e)){
   const q=inspect(e);
   return !q.ok||e.sideSeries.some(r=>sides.some(k=>!emptySide(r[k])));
  }
  // Protect incomplete legacy edits too, including malformed input.
  return !Array.isArray(e.sets)||e.sets.some(s=>!obj(s)||['load','reps','rir'].some(k=>s[k]!==undefined&&s[k]!==null&&s[k]!=='')||s.warmup===true);
 }
 function begin(e,ex,variantKey,slotIds,confirmed=false){
  if(confirmed!==true)return fail('confirmation_required');
  if(!inspect(e).ok||hasSide(e)||!obj(ex)||e.id!==ex.id||hasRecordedInput(e))return fail('preserve_existing');
  if(!Array.isArray(slotIds)||slotIds.length<1||slotIds.length>12||!slotIds.every(id)||new Set(slotIds).size!==slotIds.length)return fail('invalid_slots');
  const c=U.context(ex,variantKey);if(!c)return fail('invalid_context');
  const next={...clone(e),sets:[],sideSeries:slotIds.map(k=>U.create(c,k))};
  return inspect(next).ok?{ok:true,entry:next}:fail('invalid_side_layout');
 }
 function finalize(e,discardUnconfirmed=false){
  const q=inspect(e);if(!q.ok)return q;
  if(q.mode==='legacy')return fail('use_legacy_save');
  const pending=e.sideSeries.some(r=>sides.some(k=>r[k].status==='pending'&&!emptySide(r[k])));
  if(pending&&discardUnconfirmed!==true)return fail('review_pending_values');
  const next=clone(e);
  for(const r of next.sideSeries)for(const k of sides)if(r[k].status==='pending')r[k]={status:'pending',load:null,result:null,rir:null,warmup:false};
  const checked=inspect(next,'saved');if(!checked.ok)return checked;
  return {ok:true,entry:next,hasWork:checked.side.logicalWorkSlots>0,completePairs:checked.side.completePairs,partialPairs:checked.side.partialPairs};
 }
 // Consumer views deliberately do not manufacture a scalar load/reps pair.
 function counts(e,phase='saved'){
  const q=inspect(e,phase);if(!q.ok)return q;
  const s=q.side;
  return {ok:true,legacyWorkSets:q.legacyWorkSets,completePairs:s?.completePairs??0,partialPairs:s?.partialPairs??0,logicalWorkSlots:q.legacyWorkSets+(s?.logicalWorkSlots??0),bySide:s?.bySide??null,sideData:q.mode==='side'};
 }
 function sideHistory(e){
  const q=inspect(e,'saved');if(!q.ok)return q;
  if(q.mode==='legacy')return {ok:true,context:null,bySide:null,autoProgress:false};
  const bySide=Object.fromEntries(sides.map(k=>[k,e.sideSeries.filter(r=>working(r[k])).map(r=>({slotId:r.slotId,load:r[k].load,result:r[k].result,rir:r[k].rir}))]));
  return {ok:true,context:q.context,bySide,autoProgress:false};
 }
 function exportSideRows(e){
  const q=inspect(e,'saved');if(!q.ok)return q;
  if(q.mode==='legacy')return {ok:true,rows:[]}; // caller retains legacy CSV pathway
  return {ok:true,rows:e.sideSeries.flatMap(r=>sides.map(k=>({exerciseId:e.id,slotId:r.slotId,side:k,sideMeaning:r.context.sideMeaning,unit:r.context.unit,variantKey:r.context.variantKey,resultKind:r.context.resultKind,...clone(r[k])})))};
 }
 // Prospective compatibility gate: new data requires a version-2 state AND
 // draft envelope. Not a complete FORJA state validator or a migration.
 function entries(entries,phase,version){
  if(!Array.isArray(entries)||entries.length>200)return fail('invalid_entries');
  for(const e of entries){const q=inspect(e,phase);if(!q.ok)return q;if(q.mode==='side'&&version!==2)return fail('version_required');}
  if(new Set(entries.map(e=>e.id)).size!==entries.length)return fail('duplicate_entry');
  return {ok:true};
 }
 function validateDraft(record){
  if(!obj(record)||![1,2].includes(record.version)||!obj(record.draft)||!obj(record.draft.entries))return fail('invalid_draft');
  const d=record.draft;if(Object.entries(d.entries).some(([k,e])=>!obj(e)||e.id!==k))return fail('draft_identity');
  const a=entries(Object.values(d.entries),'draft',record.version);if(!a.ok)return a;
  // No hiding performed side data in a skipped entry or its metadata.
  if(d.skipped!==undefined&&(!Array.isArray(d.skipped)||d.skipped.some(r=>!obj(r)||hasSide(r)||hasSide(r.entry))))return fail('skipped_side_conflict');
  return {ok:true};
 }
 function validateArchive(a){
  if(!obj(a)||![1,2].includes(a.version)||!Array.isArray(a.sessions)||a.sessions.length>30000)return fail('invalid_archive');
  const seen=new Set();
  for(const s of a.sessions){
   if(!obj(s)||!id(s.id)||seen.has(s.id))return fail('session_identity');seen.add(s.id);
   const q=entries(s.entries,'saved',a.version);if(!q.ok)return q;
   if(s.skipped!==undefined&&(!Array.isArray(s.skipped)||s.skipped.some(r=>!obj(r)||hasSide(r)||hasSide(r.entry))))return fail('skipped_side_conflict');
  }
  if(Object.hasOwn(a,'strengthDraft')){
   const q=validateDraft(a.strengthDraft);if(!q.ok)return q;
   if(a.strengthDraft.version===2&&a.version!==2)return fail('version_required');
   const d=a.strengthDraft.draft;
   if(d.editingId!==undefined&&d.editingId!==null){const original=a.sessions.find(s=>s.id===d.editingId);if(!original||JSON.stringify(original)!==d.editOriginal)return fail('stale_edit');}
  }
  return {ok:true};
 }
 // Prepare only the strength-session portion of a merge. Existing app rules
 // still own all other fields and persistence; reject ambiguous side history.
 function mergeSessions(current,incoming){
  const a=validateArchive(current),b=validateArchive(incoming);if(!a.ok)return a;if(!b.ok)return b;
  const hasSideSession=s=>s.entries.some(hasSide);
  const next=clone(current.sessions),byId=new Map(next.map(s=>[s.id,s]));
  for(const s of incoming.sessions){
   const old=byId.get(s.id);
   if(old){if((hasSideSession(old)||hasSideSession(s))&&!equal(old,s))return fail('session_conflict');}
   else{const n=clone(s);next.push(n);byId.set(n.id,n);}
  }
  if(next.length>30000)return fail('session_limit');
  const left=current.strengthDraft,right=incoming.strengthDraft;
  if(left&&right&&!equal(left,right))return fail('draft_conflict');
  const version=Math.max(current.version,incoming.version),draft=left||right;
  const merged={version,sessions:next,...(draft?{strengthDraft:clone(draft)}:{})};
  // An imported editing draft can become stale when the local session wins.
  const q=validateArchive(merged);if(!q.ok)return q;
  return {ok:true,...merged};
 }
 const api=Object.freeze({inspect,hasRecordedInput,begin,finalize,counts,sideHistory,exportSideRows,validateDraft,validateArchive,mergeSessions});
 root.ForjaUnilateralEntry=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
