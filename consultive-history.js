/* U1B.2A: read-only history adapter for CP3; never prescribes from a side. */
(function(root){
 'use strict';
 const S=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
 const U=()=>root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const own=(x,k)=>obj(x)&&Object.hasOwn(x,k);
 const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
 const token=x=>typeof x==='string'&&x.length>0&&x.length<=200&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x);
 const rir=x=>x!==null&&x!==undefined&&x!==''&&(typeof x==='number'||typeof x==='string'&&x.trim()!=='')&&Number.isInteger(Number(x))&&Number(x)>=0&&Number(x)<=10?Number(x):null;
 const result=(status,extra={})=>({status,executedSets:null,partialPairs:null,logicalWorkSlots:null,sideWorkSets:null,sideEntries:[],comparableByKey:{},unclassifiedEntries:0,reviewExerciseIds:[],...extra});
 function summarize(sessions,metaById){
  if(sessions==null)return result('unknown');
  if(!S||!Array.isArray(sessions)||sessions.length>5000)return result('invalid');
  const byKey=Object.create(null),sideEntries=[],sideWorkSets={left:0,right:0},seen=new Set(),reviewIds=new Set();
  let complete=0,partial=0,unclassified=0;
  for(const s of sessions){
   if(!obj(s)||!Array.isArray(s.entries)||s.entries.length>200)return result('invalid');
   if(s.id!==undefined){if(!token(s.id)||seen.has(s.id))return result('invalid');seen.add(s.id);}
   const exSeen=new Set();
   for(const e of s.entries){
    if(!obj(e)||!token(e.id)||exSeen.has(e.id)||!Array.isArray(e.sets)||e.sets.length>12||e.sets.some(st=>!obj(st)))return result('invalid');
    exSeen.add(e.id);
    if(own(e,'sideSeries')){
     const q=U()?.counts(e,'saved'),h=U()?.sideHistory(e);
     if(!q?.ok||!h?.ok)return result('invalid');
     complete+=q.completePairs;partial+=q.partialPairs;
     for(const k of ['left','right'])sideWorkSets[k]+=q.bySide[k].workSets;
     if(q.logicalWorkSlots){reviewIds.add(e.id);sideEntries.push({exerciseId:e.id,day:day(s.day)?s.day:null,context:h.context,completePairs:q.completePairs,partialPairs:q.partialPairs,bySide:h.bySide,autoProgress:false});}
     continue;
    }
    const work=S.workSets(e);complete+=work.length;
    if(!work.length)continue;
    const meta=own(metaById,e.id)?metaById[e.id]:null;
    // A present-day catalogue label cannot establish historical comparability.
    // Do not estimate load, infer historical units/variants, or use isometry,
    // bodyweight or assistance as ordinary external-load progression.
    const compare=!work.some(S.paired)&&work.length===e.sets.filter(st=>!st.warmup).length&&day(s.day)&&['kg','kg/halter'].includes(e.unit)&&token(e.variant)&&!S.isTimed(e)&&!S.allowsZero(e)&&!['graviton-barra','graviton-paralelas'].includes(e.id)&&e.assistance!==true&&meta?.assistance!==true&&e.loadDirection!=='decrease'&&meta?.loadDirection!=='decrease'&&!(meta?.knee===true||e.knee===true)&&!(Number(e.pain)>0||Number(s.kneeNextDay)>0);
    if(!compare){unclassified++;reviewIds.add(e.id);continue;}
    const rs=work.map(st=>rir(st.rir)),loads=work.map(st=>Number(st.load)),reps=work.map(st=>Number(st.reps));
    const key=JSON.stringify([e.id,e.unit,e.variant]);
    (byKey[key]??=[]).push({day:s.day,sets:work.length,maxLoad:Math.max(...loads),minLoad:Math.min(...loads),minReps:Math.min(...reps),maxReps:Math.max(...reps),minRir:rs.every(n=>n!==null)?Math.min(...rs):null});
   }
  }
  for(const rows of Object.values(byKey))rows.sort((a,b)=>a.day.localeCompare(b.day));
  return result(complete||partial?'observed':'empty',{executedSets:complete,partialPairs:partial,logicalWorkSlots:complete+partial,sideWorkSets,sideEntries,comparableByKey:{...byKey},unclassifiedEntries:unclassified,reviewExerciseIds:[...reviewIds].sort()});
 }
 function progression(history,repRange,concurrentHard){
  if(!history||history.status==='unknown')return {status:'history_unknown',action:'establish_baseline'};
  if(history.status==='invalid'||!Array.isArray(repRange)||repRange.length!==2||!repRange.every(Number.isFinite))return {status:'history_invalid',action:'review_history'};
  const exercises=Object.entries(history.comparableByKey).map(([key,rows])=>{
   if(history.reviewExerciseIds.includes(JSON.parse(key)[0]))return {key,status:'history_review_required',action:'review_before_progression'};
   if(rows.length<2)return {key,status:'insufficient_comparable',action:'keep_baseline'};
   const a=rows[rows.length-2],b=rows[rows.length-1];
   if(concurrentHard||[a,b].some(r=>r.minRir===null||r.minRir<1))return {key,status:'effort_review',action:'review_before_progression'};
   if(a.day===b.day||rows.filter(r=>r.day===a.day||r.day===b.day).length!==2||a.minLoad!==a.maxLoad||b.minLoad!==b.maxLoad||a.maxLoad!==b.maxLoad||a.sets!==b.sets)return {key,status:'comparison_review',action:'keep_baseline'};
   if([a,b].every(r=>r.minReps>=repRange[1]&&r.minRir>=2))return {key,status:'ready_for_small_increment',action:'propose_load_step',loadStepPendingUserConfirm:true};
   return {key,status:'double_progression',action:'review_reps_within_range'};
  });
  return {status:'ok',exercises,sideReviewRequired:history.sideEntries.length>0,unclassifiedEntries:history.unclassifiedEntries,autoApply:false};
 }
 const api=Object.freeze({summarize,progression});root.ForjaConsultiveHistory=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
