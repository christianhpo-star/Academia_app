/* U1A: isolated candidate for explicit side records; no live state migration. */
(function(root){
  'use strict';
  const SETS=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
  const groups={limb:['remada-unilateral-halter','puxada-unilateral-polia','elevacao-lateral-polia','elevacao-lateral-unilateral-polia','triceps-unilateral-polia','extensora-unilateral','flexora-unilateral','panturrilha-unilateral-pe','bulgaro','passada-reversa','afundo-estatico','avanco-halteres','step-up-baixo','passada-lateral-halter','prancha-lateral'],direction:['pallof-press','flexao-lateral-polia','woodchop-polia'],alternating:['abdominal-bicicleta','dead-bug']};
  const sides=['left','right'];
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const exact=(x,keys)=>obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
  const token=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=200&&!/[\x00-\x1f\x7f]/.test(x);
  const finite=x=>typeof x==='number'&&Number.isFinite(x);
  const classification=id=>Object.keys(groups).find(k=>groups[k].includes(id))||null;
  const ids=Object.freeze(Object.values(groups).flat());
  const validContext=c=>!!SETS&&exact(c,['exerciseId','unit','variantKey','sideMeaning','resultKind'])&&classification(c.exerciseId)===c.sideMeaning&&c.sideMeaning!==null&&['kg','kg/halter'].includes(c.unit)&&token(c.variantKey)&&c.resultKind===(SETS?.isTimed(c.exerciseId)?'seconds':'reps');
  // variantKey must come from a confirmed, stable equipment/execution identity;
  // ID or display name alone cannot establish comparison across machines.
  function context(ex,variantKey){
    if(!SETS||!obj(ex)||ex.assistance===true||ex.loadDirection==='decrease'||!classification(ex.id))return null;
    const c={exerciseId:ex.id,unit:ex.unit,variantKey,sideMeaning:classification(ex.id),resultKind:SETS.isTimed(ex.id)?'seconds':'reps'};
    return validContext(c)?c:null;
  }
  const sameContext=(a,b)=>validContext(a)&&validContext(b)&&Object.keys(a).every(k=>a[k]===b[k]);
  const blank=()=>({status:'pending',load:null,result:null,rir:null,warmup:false});
  function validSide(s,c){
    if(!validContext(c)||!exact(s,['status','load','result','rir','warmup'])||!['pending','performed','skipped'].includes(s.status)||typeof s.warmup!=='boolean')return false;
    if(s.status==='skipped')return s.load===null&&s.result===null&&s.rir===null&&!s.warmup;
    const validResult=n=>Number.isInteger(n)&&n>=(c.resultKind==='seconds'?5:1)&&n<=(c.resultKind==='seconds'?300:100);
    if(s.load!==null&&(!finite(s.load)||!SETS.validLoad(s.load,c.exerciseId)))return false;
    if(s.result!==null&&!validResult(s.result))return false;
    if(s.rir!==null&&(!finite(s.rir)||s.rir<0||s.rir>10))return false;
    return s.status!=='performed'||(s.load!==null&&s.result!==null&&SETS.performed({load:s.load,reps:s.result},c.exerciseId));
  }
  function validRow(r){return exact(r,['version','slotId','context','left','right'])&&r.version===1&&token(r.slotId)&&validContext(r.context)&&sides.every(k=>validSide(r[k],r.context));}
  const clone=x=>JSON.parse(JSON.stringify(x));
  function create(c,slotId){if(!validContext(c)||!token(slotId))return null;return {version:1,slotId,context:clone(c),left:blank(),right:blank()};}
  // Called only for explicit edits. Confirming or clearing a final state is
  // separate from prefill. The caller must obtain user confirmation.
  function edit(r,k,value,confirmed=false){
    if(!validRow(r)||!sides.includes(k)||!validSide(value,r.context))return {ok:false,error:'invalid_side'};
    if((r[k].status!=='pending'||value.status!=='pending')&&confirmed!==true)return {ok:false,error:'confirmation_required'};
    return {ok:true,row:{...clone(r),[k]:clone(value)}};
  }
  function confirmEqual(r,values,confirmed=false){
    if(!validRow(r)||!obj(values))return {ok:false,error:'invalid_side'};
    if(confirmed!==true)return {ok:false,error:'confirmation_required'};
    const v={status:'performed',load:values.load,result:values.result,rir:values.rir??null,warmup:values.warmup??false};
    if(!validSide(v,r.context))return {ok:false,error:'invalid_side'};
    // Never overwrite a performed, skipped, or differently entered side.
    if(sides.some(k=>r[k].status==='skipped'||['load','result','rir'].some(f=>r[k][f]!==null&&r[k][f]!==v[f])||((r[k].status==='performed'||r[k].warmup)&&r[k].warmup!==v.warmup)))return {ok:false,error:'side_conflict'};
    return {ok:true,row:{...clone(r),left:clone(v),right:clone(v)}};
  }
  function copyPending(r,from,confirmed=false){
    if(!validRow(r)||!sides.includes(from))return {ok:false,error:'invalid_side'};
    if(confirmed!==true)return {ok:false,error:'confirmation_required'};
    const to=from==='left'?'right':'left',a=r[from],b=r[to];
    if(a.status==='skipped'||b.status!=='pending'||(b.warmup&&!a.warmup)||['load','result','rir'].some(f=>b[f]!==null&&b[f]!==a[f]))return {ok:false,error:'side_conflict'};
    return edit(r,to,{...a,status:'pending'});
  }
  const working=s=>s.status==='performed'&&!s.warmup;
  function summarize(rows,c){
    if(!validContext(c)||!Array.isArray(rows)||rows.length>200||rows.some(r=>!validRow(r)||!sameContext(c,r.context))||new Set(rows.map(r=>r.slotId)).size!==rows.length)return {ok:false,error:'invalid_rows'};
    const bySide=Object.fromEntries(sides.map(k=>[k,{workSets:0,warmups:0,skipped:0,pending:0,resultTotal:null}]));
    let completePairs=0,partialPairs=0,performedPairs=0;
    for(const r of rows){
      const count=sides.filter(k=>working(r[k])).length;
      completePairs+=Number(count===2);partialPairs+=Number(count===1);
      performedPairs+=Number(sides.every(k=>r[k].status==='performed'));
      for(const k of sides){const s=r[k],a=bySide[k];
        if(working(s)){a.workSets++;a.resultTotal=(a.resultTotal??0)+s.result;}
        else if(s.status==='performed')a.warmups++;
        else a[s.status]++;
      }
    }
    return {ok:true,completePairs,partialPairs,performedPairs,logicalWorkSlots:completePairs+partialPairs,bySide,resultKind:c.resultKind,unit:c.unit};
  }
  function compareSide(previous,current,k,comparable=false){
    if(comparable!==true||!sides.includes(k)||!validRow(previous)||!validRow(current)||!sameContext(previous.context,current.context)||!working(previous[k])||!working(current[k]))return null;
    const a=previous[k],b=current[k];return {side:k,loadDelta:b.load-a.load,resultDelta:b.result-a.result,rirDelta:a.rir===null||b.rir===null?null:b.rir-a.rir,unit:current.context.unit,resultKind:current.context.resultKind,autoProgress:false};
  }
  // No side reconstruction from old flags or present-day exercise metadata.
  function legacySummary(entry){return {legacyWorkSets:SETS.workSets(entry).length,sideHistory:null,comparableBySide:false};}
  const api=Object.freeze({ids,classification,context,validRow,create,edit,confirmEqual,copyPending,summarize,compareSide,legacySummary});
  root.ForjaUnilateralSets=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
