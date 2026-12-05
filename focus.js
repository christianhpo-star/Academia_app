(function install(root) {
  'use strict';
  const SETS = root.ForjaTrainingSets || (typeof require === 'function' ? require('./training-sets.js') : null);
  const validPositive = v => v !== '' && v != null && Number.isFinite(Number(v)) && Number(v) > 0;
  const performed = (set, idOrEntry) => SETS.performed(set, idOrEntry);
  const workPerformed = (set, idOrEntry) => performed(set, idOrEntry) && !set.warmup;
  function summary(entries) {
    const list=Object.values(entries||{}).filter(Boolean);
    let completed=0, effectiveSets=0;
    const byExercise={};
    for(const entry of list) {
      const sets=Array.isArray(entry.sets)?entry.sets:[];
      const working=sets.filter(set=>!set.warmup);
      const done=working.filter(set=>workPerformed(set,entry)).length;
      const finished=working.length>0 && done===working.length;
      byExercise[entry.id]={finished,done,total:working.length};
      if(finished)completed++;
      effectiveSets+=done;
    }
    return {total:list.length,completed,effectiveSets,byExercise};
  }
  function selectedId(entries,preferred) {
    const list=Object.keys(entries||{});
    if(preferred && list.includes(preferred))return preferred;
    const stats=summary(entries).byExercise;
    return list.find(id=>!stats[id]?.finished)||list[0]||null;
  }
  function quickLoad(entry,index,mode,previousSets=[]) {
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
    for(const entry of list){
      let logged=false;
      for(const set of (entry.sets||[])){
        if(performed(set,entry)){
          logged=true;
          if(!set.warmup) {
            report.effectiveSets++;
            if(set.rir==null||set.rir==='')report.missingRir++;
          }
        }else if(set.reps!==''&&set.reps!=null && Number(set.reps)>0)report.partialSets++;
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
    return {day,energy:raw.energy,fatigue:raw.fatigue,kneePain:knee};
  }
  // An optional rest clock is purely UI state. An absolute deadline avoids drift
  // when Android throttles background JavaScript. No storage or training effects.
  const restDurations=Object.freeze([60,90,120,180]);
  function startRest(seconds, now=Date.now()) {
    if(!restDurations.includes(seconds)||!Number.isFinite(now))return null;
    return {seconds,endAt:now+seconds*1000};
  }
  function restRemaining(timer, now=Date.now()) {
    if(!timer||!Number.isFinite(timer.endAt)||!Number.isFinite(now))return 0;
    return Math.max(0,Math.ceil((timer.endAt-now)/1000));
  }
  root.ForjaFocus={performed,workPerformed,summary,selectedId,quickLoad,review,todayCheckin,restDurations,startRest,restRemaining};
  if(typeof module!=='undefined' && module.exports)module.exports=root.ForjaFocus;
})(typeof globalThis !== 'undefined'?globalThis:this);
