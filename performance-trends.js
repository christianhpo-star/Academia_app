/* FORJA trend context. Observational patterns, never diagnosis or calorie changes.
   Evidence: IOC REDs 2023 doi:10.1136/bjsports-2023-106994;
   Murphy & Koehler 2022 doi:10.1111/sms.14075.
   Minimum samples and 5% trigger below are software heuristics, NOT validated clinical cut-offs. */
(function(root){
 'use strict';
 const E=root.AcademiaEngine||(typeof require==='function'?require('./engine.js'):null);
 const SETS=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);
 const CARDIO=root.ForjaCardio||(typeof require==='function'?require('./cardio.js'):null);
 const dayOf=(row)=>row?.day||row?.date||row?.timestamp?.slice(0,10)||'';
 const shift=(day,offset)=>{const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);};
 const median=arr=>{const n=arr.slice().sort((a,b)=>a-b);return n.length?(n.length%2?n[(n.length-1)/2]:(n[n.length/2-1]+n[n.length/2])/2):null;};
 const average=arr=>arr.length?arr.reduce((s,n)=>s+n,0)/arr.length:null;
 const round=n=>Math.round(n*10)/10;
 function upsertRecovery(rows,check){
   if(!check||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(check.day)||!['boa','normal','baixa'].includes(check.energy)||!['normal','moderada','alta'].includes(check.fatigue))return null;
   const keep=(Array.isArray(rows)?rows:[]).filter(row=>row.day!==check.day);
   return [...keep,{day:check.day,energy:check.energy,fatigue:check.fatigue,kneePain:check.kneePain??'',...(check.fatigueReported===false?{fatigueReported:false}:{})}].sort((a,b)=>a.day.localeCompare(b.day)).slice(-1095);
 }
 // Descriptive within-person comparisons. Sample minimums are display rules,
 // not physiological thresholds. See PMID 29345524 and PMID 26423706.
 const ACT=root.ForjaActivity||(typeof require==='function'?require('./activity.js'):null);
 function personalRecovery(state,endDay,training){
   const first=shift(endDay,-89),start=shift(endDay,-13),prior=shift(endDay,-27);
   const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=first&&d<=endDay&&
     Number.isFinite(Date.parse(d+'T12:00:00Z'))&&shift(d,0)===d;
   const diary=new Map(),days=new Map();
   for(const r of [state?.settings?.recoveryCheckin,...(state?.recoveryHistory||[])]){
     if(valid(r?.day)&&['normal','moderada','alta'].includes(r.fatigue)&&['baixa','normal','boa'].includes(r.energy))
       diary.set(r.day,r);
   }
   function collect(session,kind){
     const date=dayOf(session);
     if(!valid(date)||kind==='strength'&&CARDIO?.isStandalone(session))return;
     const group=days.get(date)||[];
     group.push(ACT.sessionLoad(session,kind));
     days.set(date,group);
   }
   for(const session of state?.sessions||[])collect(session,'strength');
   for(const session of state?.muay?.sessions||[])collect(session,'muay');
   function period(from,to){
     const groups=[...days].filter(([d])=>d>=from&&d<=to).map(([,group])=>group);
     const all=groups.flat(),paired=all.filter(s=>s.units!=null);
     const fatigue=groups.map(group=>average(group.map(s=>s.fatigue).filter(Number.isFinite))).filter(Number.isFinite);
     const reports=[...diary.values()].filter(r=>r.day>=from&&r.day<=to);
     return {days:groups.length,sessions:all.length,paired:paired.length,
       units:groups.length>=3&&paired.length===all.length?round(paired.reduce((sum,s)=>sum+s.units,0)):null,
       fatigueDays:fatigue.length,fatigue:fatigue.length>=3?round(median(fatigue)):null,
       checkins:reports.length,alerts:reports.filter(r=>r.energy==='baixa'||r.fatigue==='alta').length,
       strength:all.filter(r=>r.kind==='strength').length,muay:all.filter(r=>r.kind==='muay').length};
   }
   const before=period(prior,shift(start,-1)),now=period(start,endDay);
   const nextDay={};
   for(const key of ['strength','muay','both'])nextDay[key]={days:0,recorded:0,alerts:0};
   for(const [date,group] of days){
     if(date===endDay)continue;
     const key=group.some(s=>s.kind!==group[0].kind)?'both':group[0].kind;
     const row=nextDay[key],report=diary.get(shift(date,1));
     row.days++;
     if(!report)continue;
     row.recorded++;
     if(report.energy==='baixa'||report.fatigue==='alta')row.alerts++;
   }
   const higherLoad=before.units!=null&&now.units!=null&&now.units>before.units;
   const moreFatigue=before.fatigue!=null&&now.fatigue!=null&&now.fatigue>before.fatigue;
   const moreReports=before.checkins>=4&&now.checkins>=4&&
     now.alerts*before.checkins>before.alerts*now.checkins;
   const lowerStrength=training.decliningExercises>=2;
   const signals=[higherLoad&&'carga maior',moreFatigue&&'mais fadiga nas pernas',
     moreReports&&'maior proporção de dias com energia baixa ou fadiga alta',
     lowerStrength&&'queda de força estimada em vários exercícios'].filter(Boolean);
   return {before,now,nextDay,signals,coincidence:(higherLoad||lowerStrength)&&(moreFatigue||moreReports)};
 }
 function assess(state,endDay){
   const recentStart=shift(endDay,-13),previousStart=shift(endDay,-27),previousEnd=shift(endDay,-14);
   const dateOk=d=>typeof d==='string'&&d.length===10;
   const weights=(state?.weights||[]).filter(w=>dateOk(w.date)&&w.date<=endDay&&Number(w.weight)>0)
     .sort((a,b)=>a.date.localeCompare(b.date));
   const unique=new Map(weights.map(w=>[w.date,Number(w.weight)]));
   const previousWeights=[...unique].filter(([d])=>d>=previousStart&&d<=previousEnd).map(([,v])=>v);
   const recentWeights=[...unique].filter(([d])=>d>=recentStart&&d<=endDay).map(([,v])=>v);
   const weightReady=previousWeights.length>=3&&recentWeights.length>=3;
   const meanPrev=average(previousWeights),meanRecent=average(recentWeights);
   const weightChangePctWeek=weightReady?round((meanRecent-meanPrev)/meanPrev*100/2):null;
   const sessions=(state?.sessions||[]).filter(row=>!CARDIO?.isStandalone?.(row)&&dayOf(row)>=previousStart&&dayOf(row)<=endDay);
   const within=(rows,start,stop)=>rows.filter(row=>dayOf(row)>=start&&dayOf(row)<=stop);
   const recentSessions=within(sessions,recentStart,endDay),priorSessions=within(sessions,previousStart,previousEnd);
   function exerciseScores(rows){
     const map=new Map();
     for(const session of rows){
       const bestInSession=new Map();
       for(const ex of session.entries||[]){
         if(!ex||ex.skipped||ex.status==='skipped'||ex.sideSeries||SETS.isTimed(ex.id))continue;
         // Added external load is only part of a bodyweight movement's resistance.
         // It must never be treated as total load for Epley or decline alerts.
         if(SETS.allowsZero(ex))continue;
         const scored=SETS.workSets(ex).filter(set=>Number(set.reps)<=12)
           .map(set=>E?.estimateStrength(Number(set.load),Number(set.reps))).filter(Number.isFinite);
         if(!scored.length)continue;
         bestInSession.set(ex.id,Math.max(bestInSession.get(ex.id)||0,...scored));
       }
       for(const [id,best] of bestInSession){
         if(best<=0)continue;
         const arr=map.get(id)||[];arr.push(best);map.set(id,arr);
       }
     }
     return map;
   }
   const earlier=exerciseScores(priorSessions),later=exerciseScores(recentSessions);
   const comparisons=[...earlier.entries()].flatMap(([exerciseId,prev])=>{
     const next=later.get(exerciseId);
     if(prev.length<2||!next||next.length<2)return [];
     const base=median(prev),current=median(next);
     return [{exerciseId,before:round(base),now:round(current),changePct:round((current-base)/base*100),samplesBefore:prev.length,samplesNow:next.length}];
   });
   const down=comparisons.filter(row=>row.changePct<=-5);
   const recovery=(state?.recoveryHistory||[]).filter(row=>row.day>=recentStart&&row.day<=endDay);
   const lowEnergy=recovery.filter(row=>row.energy==='baixa').length;
   const highFatigue=recovery.filter(row=>row.fatigue==='alta').length;
   const enoughForEnergy=recovery.length>=4;
   const repeatedLower=down.length>=2;
   const review=repeatedLower&&(enoughForEnergy&&(lowEnergy>=2||highFatigue>=2));
   const personal=personalRecovery(state,endDay,{decliningExercises:down.length});
   return {personal,window:{recentStart,endDay,previousStart,previousEnd},
     weight:{ready:weightReady,previousCount:previousWeights.length,recentCount:recentWeights.length,
       previousMean:meanPrev==null?null:round(meanPrev),recentMean:meanRecent==null?null:round(meanRecent),
       pctPerWeek:weightChangePctWeek},
     training:{previousSessions:priorSessions.length,recentSessions:recentSessions.length,comparisons,decliningExercises:down.length,
       sufficient:comparisons.length>=2},
     recovery:{recordedDays:recovery.length,lowEnergyDays:lowEnergy,highFatigueDays:highFatigue,sufficient:enoughForEnergy},
     interpretation:review?'review':!comparisons.length&&!weightReady?'insufficient':'trend',
     warnings:[
       'Comparações de força só usam o mesmo exercício com >=2 sessões em cada quinzena e séries executadas de 1 a 12 repetições.',
       'Abdominais com peso corporal não entram na força estimada, mesmo quando há carga adicional registrada.',
       'Um treino com menor carga pode refletir descanso planejado, técnica, equipamento, dor, sono ou esforço distinto.',
       'O limiar de 5% e as quantidades mínimas de dados são regras exploratórias do aplicativo, não critérios clínicos.',
       'Energia e fadiga são autorrelatos; falta de check-in não equivale a energia normal.',
       'Sem gastos energéticos medidos, não calculamos disponibilidade energética/RED-S nem ajustamos a dieta automaticamente.'
     ]};
 }
 // Only mention completed days. Never infer today's energy from yesterday's session.
 function homeObservation(state,day){
   if(state?.settings?.recoveryCheckin?.day===day||state?.recoveryHistory?.some(r=>r.day===day))return '';
   const yesterday=shift(day,-1),start=shift(day,-7);
   const recent=s=>dayOf(s)>=start&&dayOf(s)<=yesterday;
   const strength=(state.sessions||[]).filter(s=>recent(s)&&!CARDIO?.isStandalone(s));
   const muay=(state.muay?.sessions||[]).filter(recent);
   if(!strength.length&&!muay.length)return '';
   const last=s=>dayOf(s)===yesterday;
   const weights=strength.some(last),fight=muay.some(last);
   const {personal}=assess(state,day);
   if(personal.coincidence){
     const {before,now}=personal;
     const load=before.units!=null&&now.units!=null&&now.units>before.units;
     const tired=before.fatigue!=null&&now.fatigue!=null&&now.fatigue>before.fatigue;
     if(load&&tired)return 'Sua carga e a fadiga nas pernas subiram na última quinzena.';
     if(load)return 'A carga subiu e o cansaço ficou mais frequente.';
     return 'A força estimada caiu em alguns exercícios e o cansaço aumentou.';
   }
   if(weights&&fight)return 'Ontem teve musculação e Muay Thai.';
   if(fight)return 'Ontem foi dia de Muay Thai.';
   if(weights)return 'Ontem foi dia de musculação.';
   return '';
 }
 const api={VERSION:1,shift,median,upsertRecovery,assess,homeObservation};root.ForjaPerformanceTrends=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
