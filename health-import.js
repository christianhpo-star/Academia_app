/* FORJA: import private Samsung Health screenshot transcriptions without faking daily history. */
(function(root){
  'use strict';
  const ACT=root.ForjaActivity||(typeof require==='function'?require('./activity.js'):null);
  const FORMAT='FORJA_SAMSUNG_HEALTH_IMPORT_V1';
  const SOURCE='samsung-health-screenshot';
  const dayOK=d=>{
    if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
    const date=new Date(d+'T12:00:00Z');
    return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===d;
  };
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const real=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const daysOfMonth=ym=>{
    if(typeof ym!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym))return null;
    const [year,month]=ym.split('-').map(Number);
    return new Date(Date.UTC(year,month,0)).getUTCDate();
  };
  const validMonthly=row=>{
    if(!row||typeof row!=='object'||Array.isArray(row))return false;
    const days=daysOfMonth(row.month);
    if(!days||row.id!=='health-month-'+row.month||row.source!==SOURCE||
       row.periodStart!==row.month+'-01'||!dayOK(row.periodEnd)||
       !row.periodEnd.startsWith(row.month)||typeof row.complete!=='boolean')return false;
    const endDay=Number(row.periodEnd.slice(-2));
    return integer(row.daysCovered,1,days)&&row.daysCovered===endDay&&
      row.complete===(endDay===days)&&integer(row.steps,0,3500000)&&
      integer(row.activeMinutes,0,60000)&&integer(row.activityKcal,0,500000)&&
      integer(row.goalDays,0,row.daysCovered);
  };
  function validMonthlyList(rows){
    if(rows===undefined)return true; // legacy local states and backups
    if(!Array.isArray(rows)||rows.length>240)return false;
    const months=new Set();
    return rows.every(row=>{
      if(!validMonthly(row)||months.has(row.month))return false;
      months.add(row.month);return true;
    });
  }
  const validWeightReport=row=>{
    if(!row||typeof row!=='object'||Array.isArray(row)||!dayOK(row.date)||
       row.id!=='health-weight-'+row.date||row.source!==SOURCE||
       !real(row.weightKg,20,350)||!real(row.reportedBmi,10,80))return false;
    return (row.weightChangeKg==null||real(row.weightChangeKg,-100,100))&&
      (row.bmiChange==null||real(row.bmiChange,-20,20));
  };
  function validWeightReports(rows){
    if(rows===undefined)return true;
    if(!Array.isArray(rows)||rows.length>2500)return false;
    const seen=new Set();
    return rows.every(row=>{
      if(!validWeightReport(row)||seen.has(row.date))return false;
      seen.add(row.date);return true;
    });
  }
  const validDaily=row=>ACT.validStep(row)&&row.source==='samsung-health-manual'&&
    (row.activeMinutes===undefined||integer(row.activeMinutes,0,1440))&&
    (row.activityKcal===undefined||integer(row.activityKcal,0,20000));
  function validImport(payload,asOf){
    if(!payload||typeof payload!=='object'||Array.isArray(payload)||
       payload.format!==FORMAT||!dayOK(asOf))return false;
    const monthly=payload.monthlySummaries,daily=payload.dailySteps,weight=payload.weightReports;
    if(!Array.isArray(monthly)||monthly.length>48||!validMonthlyList(monthly)||
       !Array.isArray(daily)||daily.length>1000||!ACT.validSteps(daily)||
       !Array.isArray(weight)||weight.length>100||!validWeightReports(weight))return false;
    return monthly.every(r=>r.periodEnd<=asOf)&&daily.every(r=>validDaily(r)&&r.date<=asOf)&&
      weight.every(r=>r.date<=asOf);
  }
  function mergeMonthly(current,incoming){
    if(!validMonthlyList(current)||!validMonthlyList(incoming))throw Error('Resumos mensais incompatíveis');
    const out=(current||[]).slice(),months=new Set(out.map(x=>x.month));
    for(const row of incoming||[])if(!months.has(row.month)){out.push(row);months.add(row.month);}
    return out;
  }
  function mergeWeightReports(current,incoming){
    if(!validWeightReports(current)||!validWeightReports(incoming))throw Error('Pesagens relatadas incompatíveis');
    const out=(current||[]).slice(),dates=new Set(out.map(x=>x.date));
    for(const row of incoming||[])if(!dates.has(row.date)){out.push(row);dates.add(row.date);}
    return out;
  }
  function apply(current,payload,asOf){
    if(!validImport(payload,asOf))return {error:'Arquivo Samsung Health incompatível ou com datas futuras.'};
    if(!validMonthlyList(current.healthMonthly)||!validWeightReports(current.healthWeightReports)||
       !ACT.validSteps(current.activitySteps))return {error:'Os dados locais precisam ser verificados antes da importação.'};
    const monthly=mergeMonthly(current.healthMonthly,payload.monthlySummaries);
    const daily=ACT.mergeSteps(current.activitySteps,payload.dailySteps);
    const reports=mergeWeightReports(current.healthWeightReports,payload.weightReports);
    const dates=new Set((current.weights||[]).map(w=>w.date));
    const weights=(current.weights||[]).slice();
    let addedWeights=0,alreadyWeighted=0;
    for(const row of payload.weightReports){
      if(dates.has(row.date)){alreadyWeighted++;continue;}
      weights.push({id:'health-import-weight-'+row.date,date:row.date,weight:row.weightKg,source:SOURCE});
      dates.add(row.date);addedWeights++;
    }
    const changes={
      monthly:monthly.length-(current.healthMonthly||[]).length,
      daily:daily.length-(current.activitySteps||[]).length,
      weightReports:reports.length-(current.healthWeightReports||[]).length,
      weights:addedWeights,existingWeightDays:alreadyWeighted
    };
    return {next:{...current,healthMonthly:monthly,healthWeightReports:reports,activitySteps:daily,weights},
      changes,warnings:[
        'Resumos mensais nunca são repartidos em dias individuais.',
        'Calorias de atividade não são gasto energético diário total.',
        'O IMC informado é um indicador calculado; não foi tratado como medida de gordura.',
        ...(alreadyWeighted?['Pesagem já existente na mesma data foi preservada.']:[])
      ]};
  }
  function averages(rows){
    if(!validMonthlyList(rows))return [];
    return (rows||[]).slice().sort((a,b)=>a.month.localeCompare(b.month)).map(row=>({
      month:row.month,complete:row.complete,daysCovered:row.daysCovered,
      stepsPerCalendarDay:Math.round(row.steps/row.daysCovered),steps:row.steps,
      activityMinutes:row.activeMinutes,activityKcal:row.activityKcal,goalDays:row.goalDays
    }));
  }
  // HC2: independent observed metrics, never infer BIA fields or training readiness.
  const METRICS=Object.freeze(['weight','bodyFat','basal','sleep']);
  const METRIC_RANGE=Object.freeze({weight:[30,350],bodyFat:[1,75],basal:[400,5000]});
  const STAGES=Object.freeze(['awake','light','deep','rem','sleeping','unknown']);
  const millis=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000;
  const localDay=n=>{
    const d=new Date(n);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  };
  const originOK=s=>typeof s==='string'&&s.length<=200&&/^[A-Za-z0-9_.]+$/.test(s);
  const recordOK=s=>typeof s==='string'&&s.length>0&&s.length<=120&&/^[A-Za-z0-9_.:-]+$/.test(s);
  const sourceOK=r=>r&&dayOK(r.date)&&millis(r.measuredAt)&&millis(r.syncedAt)&&r.measuredAt<=r.syncedAt&&originOK(r.origin)&&recordOK(r.recordId);
  function metricOK(r){
    if(!sourceOK(r)||r.source!=='health-connect'||!METRICS.includes(r.kind)||r.id!=='hc-'+r.kind+'-'+r.date)return false;
    if(r.kind!=='sleep')return real(r.value,...METRIC_RANGE[r.kind]);
    const duration=r.measuredAt-r.start;
    if(!millis(r.start)||duration<=0||duration>48*3600000||!r.stages||Array.isArray(r.stages)||Object.keys(r.stages).length!==STAGES.length)return false;
    return STAGES.every(k=>integer(r.stages[k],0,duration))&&STAGES.reduce((sum,k)=>sum+r.stages[k],0)<=duration;
  }
  function validMetrics(rows){
    if(rows===undefined)return true;
    if(!Array.isArray(rows)||rows.length>12000)return false;
    const seen=new Set();
    return rows.every(r=>{
      if(!metricOK(r)||r.kind==='weight'||seen.has(r.id))return false;
      seen.add(r.id);return true;
    });
  }
  function validConnectedWeights(rows){
    return Array.isArray(rows)&&rows.every(w=>w&&(
      w.source!=='health-connect'||(!w.initial&&sourceOK(w)&&w.id==='hc-weight-'+w.date&&real(w.weight,...METRIC_RANGE.weight))));
  }
  function mergeMetrics(current,incoming){
    if(!validMetrics(current)||!validMetrics(incoming))throw Error('Histórico de saúde incompatível.');
    const result=(current||[]).slice(),ids=new Set(result.map(r=>r.id));
    for(const row of incoming||[])if(!ids.has(row.id)){ids.add(row.id);result.push(row);}
    if(!validMetrics(result))throw Error('Limite de histórico de saúde.');
    return result;
  }
  const compareMetric=(a,b)=>{
    // For sleep choose one main session by wake date, not an overlapping sum.
    const duration=r=>r.measuredAt-r.start;
    if(a.kind==='sleep'&&duration(a)!==duration(b))return duration(a)-duration(b);
    return a.measuredAt-b.measuredAt||a.recordId.localeCompare(b.recordId)||a.origin.localeCompare(b.origin);
  };
  function applyMetricBatch(state,batch,day){
    if(!state||!validMetrics(state.healthReadings)||!validConnectedWeights(state.weights)||
       !dayOK(day)||batch?.status!=='ok'||batch.day!==day||!METRICS.includes(batch.kind)||
       !millis(batch.epochMillis)||localDay(batch.epochMillis)!==day||!Array.isArray(batch.rows)||batch.rows.length>1000)return {error:'Leitura de saúde inválida ou desatualizada.'};
    const first=new Date(day+'T12:00:00Z');first.setUTCDate(first.getUTCDate()-27);
    const earliest=first.toISOString().slice(0,10),byDay=new Map(),seen=new Set();
    for(const row of batch.rows){
      if(!row||!dayOK(row.date)||row.date<earliest||row.date>day||!millis(row.measuredAt)||localDay(row.measuredAt)!==row.date||!recordOK(row.recordId)||seen.has(row.recordId))return {error:'Registro de saúde inválido ou duplicado.'};
      seen.add(row.recordId);
      // Explicit projection; never retain titles, notes, or arbitrary raw data.
      const next={id:'hc-'+batch.kind+'-'+row.date,kind:batch.kind,date:row.date,source:'health-connect',
        origin:row.origin,recordId:row.recordId,measuredAt:row.measuredAt,syncedAt:batch.epochMillis};
      if(batch.kind==='sleep'){next.start=row.start;next.stages=Object.fromEntries(STAGES.map(k=>[k,row.stages?.[k]]));}
      else next.value=row.value;
      if(!metricOK(next))return {error:'Valor ou intervalo de saúde incompatível.'};
      const prior=byDay.get(next.date);
      if(!prior||compareMetric(next,prior)>0)byDay.set(next.date,next);
    }
    let weights=state.weights.slice(),healthReadings=(state.healthReadings||[]).slice(),conflicts=[];
    for(const row of byDay.values()){
      if(row.kind==='weight'){
        const matching=weights.filter(w=>w.date===row.date);
        if(matching.some(w=>w.source!=='health-connect')){
          if(matching.some(w=>Number(w.weight)!==row.value))conflicts.push({date:row.date,weight:row.value});
          continue; // manual, historical import and reference remain untouched
        }
        if(matching.length>1)return {error:'Mais de uma pesagem automática na data.'};
        const old=matching[0];
        if(old&&(row.syncedAt<=old.syncedAt||row.measuredAt<old.measuredAt))continue;
        const item={id:row.id,date:row.date,weight:row.value,source:row.source,origin:row.origin,
          recordId:row.recordId,measuredAt:row.measuredAt,syncedAt:row.syncedAt};
        if(old)weights=weights.map(w=>w===old?item:w);
        else if(weights.some(w=>w.id===item.id))return {error:'Identificador de pesagem em conflito.'};
        else weights.push(item);
      }else{
        const old=healthReadings.find(r=>r.id===row.id);
        if(old&&(row.syncedAt<=old.syncedAt||(row.recordId!==old.recordId&&compareMetric(row,old)<0)))continue;
        if(old)healthReadings=healthReadings.map(r=>r===old?row:r);else healthReadings.push(row);
      }
    }
    if(weights.length>10000||!validConnectedWeights(weights)||!validMetrics(healthReadings))return {error:'Limite ou histórico incompatível.'};
    // Weight profile update uses the same observed-weight selection in app.js,
    // within a single save transaction. No caloric targets are altered here.
    return {weights,healthReadings,conflicts,received:byDay.size};
  }
  function metricHistory(state,kind,day){
    return (state?.healthReadings||[]).filter(r=>r.kind===kind&&metricOK(r)&&r.date<=day).slice().sort((a,b)=>b.date.localeCompare(a.date));
  }
  function sleepSummary(row){
    if(!metricOK(row)||row.kind!=='sleep')return null;
    const duration=row.measuredAt-row.start;
    const {awake,light,deep,rem,sleeping,unknown}=row.stages;
    const knownSleep=light+deep+rem+sleeping,covered=awake+knownSleep+unknown;
    return {sessionMinutes:Math.round(duration/60000),sleepMinutes:covered===duration&&unknown===0?Math.round(knownSleep/60000):null,
      awakeMinutes:Math.round(awake/60000),lightMinutes:Math.round(light/60000),deepMinutes:Math.round(deep/60000),remMinutes:Math.round(rem/60000),
      unstagedMinutes:Math.round((duration-covered+unknown+sleeping)/60000),hasStages:covered>0};
  }
  function recoverySignals(state,asOf){
    if(!dayOK(asOf))return {hasSleep:false,sleepMinutes:null,sleepLevel:'unknown',hasSteps:false,todaySteps:null,yesterdaySteps:null,activityLevel:'unknown',reasons:[]};
    const d=new Date(asOf+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);
    const yesterday=d.toISOString().slice(0,10);
    const sleepRow=metricHistory(state,'sleep',asOf).find(r=>r.date===asOf)||null;
    const summary=sleepRow?sleepSummary(sleepRow):null;
    const sleepMinutes=summary?(summary.sleepMinutes??summary.sessionMinutes):null;
    const hasSleep=Number.isFinite(sleepMinutes)&&sleepMinutes>0;
    const sleepLevel=!hasSleep?'unknown':sleepMinutes<360?'low':sleepMinutes<420?'moderate':'adequate';
    const stepsRows=Array.isArray(state?.activitySteps)?state.activitySteps:[];
    const validStepRow=row=>row&&ACT?.validStep?.(row);
    const todayRow=stepsRows.find(r=>r?.date===asOf&&validStepRow(r))||null;
    const yestRow=stepsRows.find(r=>r?.date===yesterday&&validStepRow(r))||null;
    const todaySteps=todayRow?todayRow.steps:null;
    const yesterdaySteps=yestRow?yestRow.steps:null;
    const hasSteps=todaySteps!==null||yesterdaySteps!==null;
    const activityLevel=!hasSteps?'unknown':((todaySteps!==null&&todaySteps>=12000)||(yesterdaySteps!==null&&yesterdaySteps>=14000))?'high':'normal';
    const reasons=[];
    if(sleepLevel==='low')reasons.push('Sono curto registrado ('+Math.floor(sleepMinutes/60)+'h '+String(sleepMinutes%60).padStart(2,'0')+'min): priorize recuperação.');
    else if(sleepLevel==='moderate')reasons.push('Sono moderado ('+Math.floor(sleepMinutes/60)+'h '+String(sleepMinutes%60).padStart(2,'0')+'min): atenção ao esforço.');
    if(activityLevel==='high')reasons.push('Volume elevado de passos recentes ('+(todaySteps>=12000?todaySteps+' hoje':yesterdaySteps+' ontem')+').');
    return {hasSleep,sleepMinutes,sleepLevel,hasSteps,todaySteps,yesterdaySteps,activityLevel,reasons};
  }
  const api={FORMAT,SOURCE,validMonthly,validMonthlyList,validWeightReport,validWeightReports,
    validImport,mergeMonthly,mergeWeightReports,apply,averages,METRICS,validMetrics,validConnectedWeights,mergeMetrics,applyMetricBatch,metricHistory,sleepSummary,recoverySignals};
  root.ForjaHealthImport=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
