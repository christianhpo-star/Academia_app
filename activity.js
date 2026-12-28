/* FORJA activity history: recorded steps and finished sessions, never calories burned. */
(function(root){
  'use strict';
  const CARDIO=root.ForjaCardio||(typeof require==='function'?require('./cardio.js'):null);
  const SETS=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
  const SIDE=root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
  const dayOK=d=>{
    if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
    const t=new Date(d+'T12:00:00Z');return !Number.isNaN(t.getTime())&&t.toISOString().slice(0,10)===d;
  };
  const dateNumber=d=>Date.parse(d+'T12:00:00Z');
  const daysApart=(start,end)=>Math.round((dateNumber(end)-dateNumber(start))/86400000);
  const earliest=(day,days)=>{
    const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-(days-1));
    return d.toISOString().slice(0,10);
  };
  const validStep=row=>row&&typeof row==='object'&&!Array.isArray(row)&&
    dayOK(row.date)&&row.id==='steps-'+row.date&&
    (row.source==='samsung-health-manual'||(row.source==='health-connect'&&
      typeof row.closedWindow==='boolean'&&typeof row.syncedAt==='string'&&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.syncedAt)&&
      Number.isFinite(Date.parse(row.syncedAt))&&new Date(row.syncedAt).toISOString()===row.syncedAt))&&
    Number.isInteger(row.steps)&&row.steps>=0&&row.steps<=100000;
  function validSteps(rows){
    if(rows===undefined)return true; // Backups from before the steps feature
    if(!Array.isArray(rows)||rows.length>2500)return false;
    const seen=new Set();
    return rows.every(row=>{
      if(!validStep(row)||seen.has(row.date))return false;
      seen.add(row.date);return true;
    });
  }
  function upsertSteps(rows,date,steps){
    if(!validSteps(rows)||!dayOK(date))return {error:'Confira a data.'};
    const count=typeof steps==='string'&&/^\d+$/.test(steps.trim())?Number(steps.trim()):steps;
    if(!Number.isInteger(count)||count<0||count>100000)
      return {error:'Informe um número inteiro de passos entre 0 e 100.000.'};
    const row={id:'steps-'+date,date,steps:count,source:'samsung-health-manual'};
    const next=(rows||[]).some(x=>x.date===date)
      ?rows.map(x=>x.date===date?row:x):[...(rows||[]),row];
    return validSteps(next)?{items:next,item:row}:{error:'Histórico de passos inválido.'};
  }
  function mergeSteps(current,incoming){
    if(!validSteps(current)||!validSteps(incoming))throw new Error('Histórico de passos inválido.');
    const result=(current||[]).slice(),days=new Set(result.map(x=>x.date));
    for(const row of incoming||[])if(!days.has(row.date)){result.push(row);days.add(row.date);}
    return result;
  }
  // Health Connect supplies already deduplicated daily aggregates. Never add
  // totals from distinct sources or overwrite a manual day without consent.
  function syncHealthSteps(current,batch,day){
    if(!validSteps(current)||!dayOK(day)||batch?.status!=='ok'||batch.day!==day||
       !Number.isSafeInteger(batch.epochMillis)||batch.epochMillis<0||batch.epochMillis>8640000000000000||
       !Array.isArray(batch.rows)||batch.rows.length>28)return {error:'Sincronização inválida ou desatualizada.'};
    const syncedAt=new Date(batch.epochMillis).toISOString(),seen=new Set(),incoming=[];
    for(const value of batch.rows){
      if(!value||!dayOK(value.date)||value.date<earliest(day,28)||value.date>day||
         seen.has(value.date)||value.closedWindow!==(value.date<day))return {error:'Intervalo de passos inválido.'};
      const row={id:'steps-'+value.date,date:value.date,steps:value.steps,source:'health-connect',closedWindow:value.closedWindow,syncedAt};
      if(!validStep(row))return {error:'Total de passos inválido.'};
      seen.add(row.date);incoming.push(row);
    }
    const items=(current||[]).slice(),byDate=new Map(items.map((row,index)=>[row.date,index])),conflicts=[];
    for(const row of incoming){
      const index=byDate.get(row.date);
      if(index===undefined){byDate.set(row.date,items.length);items.push(row);continue;}
      const old=items[index];
      if(old.source==='samsung-health-manual'){
        if(old.steps!==row.steps)conflicts.push({date:row.date,manualSteps:old.steps,health:row});
      }else if(Date.parse(row.syncedAt)>Date.parse(old.syncedAt)){
        items[index]=row; // decreases are valid corrections, not missing data
      }
    }
    return validSteps(items)?{items,conflicts,received:incoming.length}:{error:'Limite ou histórico inválido.'};
  }
  function chooseHealthStep(current,conflict){
    if(!validSteps(current)||!conflict||!validStep(conflict.health)||conflict.health.source!=='health-connect'||conflict.date!==conflict.health.date)return {error:'Conflito inválido.'};
    const old=(current||[]).find(row=>row.date===conflict.date);
    if(!old||old.source!=='samsung-health-manual'||old.steps!==conflict.manualSteps)return {error:'O registro mudou. Sincronize novamente.'};
    return {items:current.map(row=>row.date===conflict.date?conflict.health:row)};
  }
  const sessionDate=s=>s?.day||s?.date||s?.timestamp?.slice(0,10)||null;
  const median=values=>{
    const arr=values.slice().sort((a,b)=>a-b);
    if(!arr.length)return null;
    const i=Math.floor(arr.length/2);
    return arr.length%2?arr[i]:Math.round((arr[i-1]+arr[i])/2);
  };
  // Count completed entries like the workout history. A left/right pair is one logical set.
  function workSummary(session){
    const skipped=new Set((Array.isArray(session.skipped)?session.skipped:[]).map(x=>typeof x==='string'?x:x?.id));
    const entries=Array.isArray(session.entries)?session.entries:[];
    let exercises=0,sets=0;
    for(const entry of entries){
      if(!entry||entry.skipped||entry.status==='skipped'||skipped.has(entry.id))continue;
      let count;
      if(entry.sideSeries){
        if(entries.filter(e=>e?.id===entry.id).length!==1)continue;
        const side=SIDE?.counts(entry,'saved');
        count=side?.ok?side.logicalWorkSlots:0;
      }else count=SETS?.workSets(entry).length||0;
      if(count){exercises++;sets+=count;}
    }
    return {exercises,sets};
  }
  // Session RPE (Haddad et al., 2017). Do not convert legacy categorical energy
  // or per-set RIR to session RPE. Missing observations are not zeroes.
  const score=value=>Number.isFinite(value)&&value>=0&&value<=10?value:null;
  const positive=value=>Number.isFinite(value)&&value>0?value:null;
  function sessionLoad(session,kind,cardioMinutes=0){
    const report=kind==='muay'?session:session.postWorkout;
    const effort=score(report?.intensity);
    const fatigue=score(report?.fatigueScore);
    const seconds=positive(session.blockTiming?.elapsed);
    const minutes=positive(report?.duration)??(kind==='cardio'?positive(cardioMinutes):
      kind==='strength'&&seconds?seconds/60:null);
    return {kind,minutes,effort,fatigue,units:minutes!=null&&effort!=null?minutes*effort:null};
  }
  function loadSummary(rows,checkins){
    const paired=rows.filter(r=>r.units!=null);
    const sum=(list,key)=>list.reduce((total,r)=>total+r[key],0);
    const average=key=>{
      const valid=rows.filter(r=>r[key]!=null);
      return {count:valid.length,value:valid.length?sum(valid,key)/valid.length:null};
    };
    const byKind={};
    for(const row of paired)byKind[row.kind]=(byKind[row.kind]||0)+row.units;
    return {total:rows.length,paired:paired.length,units:paired.length?sum(paired,'units'):null,
      minutes:sum(paired,'minutes'),byKind,effort:average('effort'),fatigue:average('fatigue'),
      missingDuration:rows.filter(r=>r.minutes==null).length,
      recoveryDays:checkins.length,lowEnergy:checkins.filter(c=>c.energy==='baixa').length,
      highFatigue:checkins.filter(c=>c.fatigue==='alta').length};
  }
  function assess(state,day){
    if(!dayOK(day))return {error:'Data de referência inválida.'};
    const first=earliest(day,90);
    const validDate=d=>dayOK(d)&&d>=first&&d<=day;
    const records=(state?.activitySteps||[]).filter(row=>validStep(row)&&validDate(row.date));
    const complete=records.filter(row=>row.source!=='health-connect'||(row.closedWindow&&row.date<day));
    const strength=[],cardio=[],muay=[],volume=[];
    for(const session of state?.sessions||[]){
      const date=sessionDate(session);
      if(!validDate(date))continue;
      const onlyCardio=CARDIO?.isStandalone?.(session);
      (onlyCardio?cardio:strength).push(date);
      const cardioMinutes=CARDIO?.summarize(session.cardio).totalMinutes||0;
      const load=sessionLoad(session,onlyCardio?'cardio':'strength',cardioMinutes);
      volume.push({date,...load,...(onlyCardio?{}:workSummary(session)),
        strengthMinutes:!onlyCardio&&load.minutes?Math.max(1,Math.round(load.minutes)):0,cardioMinutes});
    }
    for(const session of state?.muay?.sessions||[]){
      const date=sessionDate(session);
      if(!validDate(date))continue;
      muay.push(date);
      const load=sessionLoad(session,'muay');
      volume.push({date,...load,muayExercises:session.activities?.length||0,muayMinutes:load.minutes||0});
    }
    const recovery=new Map();
    for(const check of [state?.settings?.recoveryCheckin,...(state?.recoveryHistory||[])]){
      if(validDate(check?.day)&&['boa','normal','baixa'].includes(check.energy)&&
        ['normal','moderada','alta'].includes(check.fatigue))recovery.set(check.day,check);
    }
    const activeDays=new Set([...strength,...muay,...cardio]);
    const period=n=>{
      const from=earliest(day,n);
      const daySteps=complete.filter(row=>row.date>=from);
      const days=[...activeDays].filter(d=>d>=from);
      const rows=volume.filter(row=>row.date>=from);
      const totals={};
      for(const key of ['exercises','sets','strengthMinutes','cardioMinutes','muayExercises','muayMinutes']){
        totals[key]=rows.reduce((sum,row)=>sum+(row[key]||0),0);
      }
      const documented=new Set(rows.filter(row=>row.exercises).map(row=>row.date));
      return {periodDays:n,stepDays:daySteps.length,...totals,
        muayMinutes:Math.round((totals.muayMinutes||0)*10)/10,
        cardioMinutes:Math.round((totals.cardioMinutes||0)*10)/10,
        load:loadSummary(rows,[...recovery.values()].filter(check=>check.day>=from)),
        exercisesPerDay:documented.size?Math.round(totals.exercises/documented.size*10)/10:null,
        avgSteps:daySteps.length?Math.round(daySteps.reduce((sum,row)=>sum+row.steps,0)/daySteps.length):null,
        strength:strength.filter(d=>d>=from).length,
        cardio:cardio.filter(d=>d>=from).length,
        muay:muay.filter(d=>d>=from).length,
        workoutDays:days.length};
    };
    const windows={last7:period(7),last14:period(14),last28:period(28),last90:period(90)};
    // Estimate recorded frequency only over observed history, never extrapolate a partial week.
    const dates=[...activeDays,...complete.map(r=>r.date)].sort();
    const observedDays=dates.length?daysApart(dates[0],day)+1:0;
    const routine={observedDays,weeklyDays:observedDays>=7&&activeDays.size?
      Math.round(activeDays.size*70/observedDays)/10:null};
    // Keep the established nutritional heuristic on the recent 28-day sample.
    const cutoff=earliest(day,28);
    const steps=complete.filter(row=>row.date>=cutoff);
    const sorted=steps.slice().sort((a,b)=>a.date.localeCompare(b.date));
    const avg=windows.last28.avgSteps;
    const span=sorted.length?daysApart(sorted[0].date,sorted.at(-1).date):0;
    const stepOverlap=steps.filter(row=>activeDays.has(row.date)).length;
    const concentrated=steps.length>=7&&stepOverlap/steps.length>=0.8&&steps.length<14;
    const representative=steps.length>=7&&span>=6&&!concentrated;
    const coverage=steps.length>=21&&span>=20?'ampla':steps.length>=14&&span>=13?'moderada':'limitada';
    const warnings=[
      'O fator é heurística do FORJA, não é PAL medido nem estimativa validada individualmente.',
      'Sem registro de passos ou treinos não significa ausência de atividade; não inferimos descanso ou sedentarismo.',
      'Passos incluem deslocamentos e parte dos exercícios: não somamos calorias dos treinos outra vez.'
    ];
    if(records.some(row=>row.date>=cutoff&&!complete.includes(row)))warnings.push('Dias parciais do Health Connect ficam fora da sugestão de atividade até nova leitura do intervalo encerrado.');
    if(!steps.length)warnings.push('Registre passos de pelo menos 7 dias diferentes, incluindo dias sem treino, para sugerir um fator.');
    else if(steps.length<7||span<6)warnings.push('Amostra insuficiente: faltam dias distribuídos pela semana para sugerir um fator.');
    if(concentrated)warnings.push('Passos concentrados em dias com treino: adicione dias sem treino antes de obter uma sugestão.');
    if(representative&&coverage==='limitada')warnings.push('Sugestão provisória: registre 14–21 dias de passos para representar melhor a rotina.');
    let suggestedFactor=null;
    if(representative){
      // Provisional conservative category, not a mathematical conversion of steps to PAL.
      // Exercise days influence at most one category; no separate calorie addition.
      // Step-count bands are FORJA review categories, never an individual PAL equation.
      const base=avg<4000?1.2:avg<7500?1.375:avg<11000?1.55:1.725;
      const mayUseTraining=coverage!=='limitada'&&windows.last14.workoutDays>=6&&avg>=4000;
      const next={1.2:1.375,1.375:1.55,1.55:1.725,1.725:1.725};
      suggestedFactor=mayUseTraining?next[base]:base;
    }
    const bands={1.2:[1.2,1.375],1.375:[1.2,1.55],1.55:[1.375,1.725],1.725:[1.55,1.9]};
    return {day,windows,routine,stepDays:steps.length,spanDays:span,
      medianSteps:median(steps.map(row=>row.steps)),coverage,
      suggestedFactor,range:suggestedFactor?bands[suggestedFactor]:null,
      evidence:'diário de passos + sessões concluídas; observações sem medição direta de energia',warnings};
  }
  const api={validStep,validSteps,upsertSteps,mergeSteps,assess,sessionLoad,syncHealthSteps,chooseHealthStep};
  root.ForjaActivity=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
