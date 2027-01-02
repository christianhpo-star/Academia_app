(function install(root) {
  'use strict';
  const SETS = root.ForjaTrainingSets || (typeof require === 'function' ? require('./training-sets.js') : null);
  const sideAdapter=()=>root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
  const hasSide=e=>!!e&&Object.hasOwn(e,'sideSeries');
  const sides=['left','right'];
  const workSide=s=>s.status==='performed'&&!s.warmup;
  const pendingInput=s=>s.status==='pending'&&(s.load!==null||s.result!==null||s.rir!==null||s.warmup);
  const validPositive = v => v !== '' && v != null && Number.isFinite(Number(v)) && Number(v) > 0;
  const performed = (set, idOrEntry) => SETS.performed(set, idOrEntry);
  const workPerformed = (set, idOrEntry) => performed(set, idOrEntry) && !set.warmup;
  function summary(entries) {
    const list=Object.values(entries||{}).filter(Boolean);
    let completed=0, effectiveSets=0, sideData=false, partialSideSlots=0, invalidSideEntries=0;
    const byExercise={};
    for(const entry of list) {
      if(hasSide(entry)) {
        sideData=true;
        const q=sideAdapter()?.inspect(entry,'draft');
        if(!q?.ok){invalidSideEntries++;byExercise[entry.id]={finished:false,done:0,total:0,invalidSide:true};continue;}
        const work=entry.sideSeries.filter(r=>!sides.every(k=>r[k].status==='performed'&&r[k].warmup));
        const done=q.side.completePairs,partial=q.side.partialPairs;
        const finished=work.length>0&&done===work.length;
        byExercise[entry.id]={finished,done,total:work.length,partialSideSlots:partial};
        if(finished)completed++;
        // A partial slot is not a bilateral effective set. Surface it separately.
        effectiveSets+=done;partialSideSlots+=partial;continue;
      }
      const sets=Array.isArray(entry.sets)?entry.sets:[];
      const working=sets.filter(set=>!set.warmup);
      const done=working.filter(set=>workPerformed(set,entry)).length;
      const finished=working.length>0 && done===working.length;
      byExercise[entry.id]={finished,done,total:working.length};
      if(finished)completed++;
      effectiveSets+=done;
    }
    return {total:list.length,completed,effectiveSets,byExercise,...(sideData?{partialSideSlots,invalidSideEntries}:{})};
  }
  function selectedId(entries,preferred) {
    const list=Object.keys(entries||{});
    if(preferred && list.includes(preferred))return preferred;
    const stats=summary(entries).byExercise;
    return list.find(id=>!stats[id]?.finished)||list[0]||null;
  }
  function previousLoad(entry,index,previousSets){
    const row=entry?.sets?.[index],ref=previousSets?.[index];
    if(!row||!ref||hasSide(entry)||SETS.paired(row)||SETS.paired(ref)||
       !!row.warmup!==!!ref.warmup||!SETS.performed(ref,entry)||
       row.drops?.length||row.reps!=null&&row.reps!==''||row.editedLoad||
       Number(ref.load)<=0)return null;
    const result=quickLoad(entry,index,'previous-session',previousSets);
    return result.error?null:result.load;
  }
  function quickLoad(entry,index,mode,previousSets=[]) {
    if(hasSide(entry))return {error:'Consulte as séries por lado antes de copiar cargas.'};
    if(!entry || !Array.isArray(entry.sets) || !Number.isInteger(index) ||
      index<0 || index>=entry.sets.length)return {error:'Série não encontrada.'};
    const target=entry.sets[index];
    if(performed(target,entry)||validPositive(target.reps))
      return {error:'A série já possui repetições; preserve o registro antes de copiar outra carga.'};
    let source;
    if(mode==='previous-session')source=previousSets[index];
    else if(mode==='last-set' && index>0)source=entry.sets[index-1];
    else return {error:'Não existe uma série anterior disponível.'};
    if(!source || !SETS.validLoad(source.load,entry))
      return {error:'A série de referência não possui carga registrada.'};
    return {load:String(source.load)};
  }
  // Inspect what the user actually logged; never promote guesses to execution.
  function review(entries) {
    const list=Object.values(entries||{}).filter(Boolean);
    const report={effectiveSets:0,exercisesLogged:0,skipped:0,missingRir:0,partialSets:0};
    let sideData=false;
    for(const entry of list){
      if(hasSide(entry)){
        if(!sideData){sideData=true;Object.assign(report,{partialSideSlots:0,unconfirmedSides:0,invalidSideEntries:0});}
        const q=sideAdapter()?.inspect(entry,'draft');
        if(!q?.ok){report.invalidSideEntries++;continue;}
        report.effectiveSets+=q.side.completePairs;
        report.partialSideSlots+=q.side.partialPairs;
        const rows=entry.sideSeries;
        report.unconfirmedSides+=rows.reduce((n,r)=>n+sides.filter(k=>pendingInput(r[k])).length,0);
        report.missingRir+=rows.filter(r=>sides.some(k=>workSide(r[k])&&r[k].rir===null)).length;
        if(rows.some(r=>sides.some(k=>r[k].status==='performed')))report.exercisesLogged++;
        else if(!rows.some(r=>sides.some(k=>pendingInput(r[k]))))report.skipped++;
        continue;
      }
      let logged=false;
      for(const set of (entry.sets||[])){
        if(performed(set,entry)){
          logged=true;
          if(!set.warmup) {
            report.effectiveSets++;
            if(SETS.parts(set).some(v=>v.rir==null||v.rir===''))report.missingRir++;
          }
        }else if(SETS.paired(set)?SETS.started(set):set.reps!==''&&set.reps!=null && Number(set.reps)>0)report.partialSets++;
      }
      if(logged)report.exercisesLogged++;else report.skipped++;
    }
    return report;
  }
  // Energy/fatigue settings from earlier days are not evidence of today's recovery.
  function todayCheckin(settings, day) {
    const raw=settings?.recoveryCheckin;
    if(!raw||raw.day!==day)return null;
    if(!['boa','normal','baixa'].includes(raw.energy) ||
       !['normal','moderada','alta'].includes(raw.fatigue))return null;
    const knee=raw.kneePain===null||raw.kneePain===undefined?'':String(raw.kneePain);
    if(knee!=='' && (!Number.isInteger(Number(knee))||Number(knee)<0||Number(knee)>10))return null;
    return {day,energy:raw.energy,fatigue:raw.fatigue,kneePain:knee,...(raw.fatigueReported===false?{fatigueReported:false}:{})};
  }
  // An optional rest clock is purely UI state. An absolute deadline avoids drift
  // when Android throttles background JavaScript. No storage or training effects.
  const restDurations=Object.freeze([60,90,120,180]);
  // Summary only. Never infer performed sets from a timer.
  function elapsedRest(timer,now=Date.now()){
    if(!timer||!restDurations.includes(timer.seconds)||!Number.isFinite(timer.endAt))return 0;
    const elapsed=timer.seconds-restRemaining(timer,now);
    return elapsed>=5?elapsed:0;
  }
  function blockSummary(rows,sessions,planId){
    const sets=rows.reduce((sum,r)=>sum+r.count,0);
    const planned=new Map(rows.map(x=>[x.id,x.count]));
    const comparable=sessions.filter(s=>s.planId===planId&&s.entries?.length===rows.length&&
      s.entries.every(e=>planned.has(e.id)&&planned.get(e.id)===(e.sideSeries||e.sets)?.length))
      .sort((a,b)=>String(b.timestamp).localeCompare(String(a.timestamp))).slice(0,5);
    let restCount=0,restTotal=0;
    const seconds=[];
    for(const s of comparable){
      const t=s.blockTiming;
      if(!t)continue;
      if(Number.isInteger(t.restCount)&&t.restCount>0&&Number.isFinite(t.restTotal)&&
         t.restTotal>=5*t.restCount&&t.restTotal<=180*t.restCount){
        restCount+=t.restCount;restTotal+=t.restTotal;
      }
      if(!s.cardio?.length&&Number.isFinite(t.elapsed)&&t.elapsed>=Math.max(60,sets*10)&&t.elapsed<=14400)
        seconds.push(t.elapsed);
    }
    const rest=restCount?Math.round(restTotal/restCount):90;
    const active=rows.reduce((sum,r)=>sum+r.count*(r.seconds||45),0);
    const duration=seconds.length?seconds.reduce((a,b)=>a+b,0)/seconds.length:active+Math.max(0,sets-1)*rest;
    return {sets,rest,restCount,samples:seconds.length,minutes:sets?Math.max(1,Math.round(duration/60)):0};
  }
  function startRest(seconds, now=Date.now()) {
    if(!restDurations.includes(seconds)||!Number.isFinite(now))return null;
    return {seconds,endAt:now+seconds*1000};
  }
  function restRemaining(timer, now=Date.now()) {
    if(!timer||!Number.isFinite(timer.endAt)||!Number.isFinite(now))return 0;
    return Math.max(0,Math.ceil((timer.endAt-now)/1000));
  }
  function pairs(draft){
    const used=new Set();
    return (Array.isArray(draft?.bisets)?draft.bisets:[]).filter(pair=>{
      if(!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||
        !pair.every(id=>typeof id==='string'&&!used.has(id)&&Object.hasOwn(draft.entries,id)&&
          !hasSide(draft.entries[id])&&draft.entries[id].sets?.length))return false;
      pair.forEach(id=>used.add(id));
      return true;
    });
  }
  function bisetNext(draft,id,index){
    const pair=pairs(draft).find(p=>p.includes(id));
    if(!pair)return null;
    const current=draft.entries[id],row=current.sets[index];
    if(!row||!SETS.normalizeSeries(row,current))return null;
    const partner=pair.find(x=>x!==id);
    const pending=key=>draft.entries[key].sets.findIndex(s=>!SETS.normalizeSeries(s,draft.entries[key]));
    const own=pending(id),other=pending(partner);
    if(row.warmup)return {id,index:own,rest:false};
    const count=key=>draft.entries[key].sets.filter(s=>!s.warmup&&SETS.normalizeSeries(s,draft.entries[key])).length;
    const first=count(pair[0]),second=count(pair[1]);
    const next=own<0?partner:other<0?id:first<=second?pair[0]:pair[1];
    const target=pending(next);
    return {id:target<0?id:next,index:target,rest:target>=0&&(first===second||next===id)};
  }
  root.ForjaFocus={pairs,bisetNext,elapsedRest,blockSummary,performed,workPerformed,summary,selectedId,previousLoad,quickLoad,review,todayCheckin,restDurations,startRest,restRemaining};
  if(typeof module!=='undefined' && module.exports)module.exports=root.ForjaFocus;
})(typeof globalThis !== 'undefined'?globalThis:this);
