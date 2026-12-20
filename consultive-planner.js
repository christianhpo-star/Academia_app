/* FORJA: isolated consultive planner. No storage, network, UI or prescription. */
(function(root){
 'use strict';
 const GOALS=Object.freeze({
  hypertrophy:['muscle_growth','currier-2026-acsm','pelland-2026-dose','currier-2023-prescription'],
  fat_loss:['preserve_muscle','lopez-2022-fat-loss','murphy-2022-deficit'],
  recomposition:['recomposition','naddafha-2026-recomposition','longland-2016-protein','murphy-2022-deficit'],
  strength:['strength_skill','currier-2026-acsm','currier-2023-prescription'],
  health:['function_and_adherence','who-2020','currier-2026-acsm'],
  conditioning:['aerobic_capacity','who-2020','jayedi-2024-aerobic','schumann-2022-concurrent'],
  power:['power_quality','currier-2026-acsm','schumann-2022-concurrent'],
  mobility:['controlled_range','currier-2026-acsm'],
  muscular_endurance:['local_endurance','currier-2026-acsm'],
  maintenance:['retain_adaptation','currier-2026-acsm']
 });
 const PATTERNS=Object.freeze({push:['chest-press','shoulder-press'],pull:['row','vertical-pull'],knee:['leg-press','squat','unilateral-knee'],hip:['hinge','hip-thrust'],trunk:['stability','crunch','pelvic-curl'],calf:['calf']});
 const primary=['push','pull','knee','hip','trunk'];
 const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const list=(a,max=200)=>Array.isArray(a)&&a.length<=max&&a.every(x=>typeof x==='string'&&x.length>0&&x.length<=200)&&new Set(a).size===a.length;
 const one=(x,a)=>a.includes(x);
 const canonicalGoal=g=>g==='muscle_gain'?'hypertrophy':g==='weight'?'undecided':g;
 const out=(status,extra={})=>({status,consultiveOnly:true,autoApply:false,calorieTarget:null,loadTarget:null,setTarget:null,...extra});
 // Only confirmed, unique, comparable elapsed intervals of strength-only sessions.
 // This statistic is context, not a measure of active time, dose or readiness.
 function durationContext(samples){
  if(samples===undefined||samples===null)return {minutes:null,count:0,status:'unknown'};
  if(!Array.isArray(samples)||samples.length>500)return {minutes:null,count:0,status:'invalid'};
  const seen=new Map(),bad=new Set();
  for(const x of samples){
   if(!obj(x)||typeof x.id!=='string'||!x.id||x.id.length>400)continue;
   const valid=x.kind==='strength'&&x.scope==='strength_only'&&x.source==='health-connect'&&x.status==='confirmed'&&x.comparable===true&&Number.isSafeInteger(x.elapsedMs)&&x.elapsedMs>0&&x.elapsedMs<=6*3600000;
   if(!valid){bad.add(x.id);continue;}
   if(seen.has(x.id)&&seen.get(x.id)!==x.elapsedMs)bad.add(x.id);
   else seen.set(x.id,x.elapsedMs);
  }
  const a=[...seen].filter(([id])=>!bad.has(id)).map(([,ms])=>ms/60000).sort((a,b)=>a-b);
  if(a.length<3)return {minutes:null,count:a.length,status:'insufficient'};
  const m=Math.floor(a.length/2);return {minutes:Math.round((a.length%2?a[m]:(a[m-1]+a[m])/2)*10)/10,count:a.length,status:'observed_elapsed_only'};
 }
 function plan(input,catalog,register){
  if(!obj(input))return out('invalid_input');
  if(input.safety==='urgent')return out('urgent_stop');
  if(input.adult!=='adult')return out('adult_scope_pending');
  if(input.safety==='review'||input.readiness==='underfueling')return out('professional_review');
  if(input.safety!=='clear')return out('safety_pending');
  if(input.readiness==='fatigued'||input.trend==='declining')return out('recovery_review');
  const goal=canonicalGoal(input.goal),secondary=canonicalGoal(input.secondary??'none');
  if(goal==='undecided')return out('explore_goal');
  if(!own(GOALS,goal)||secondary!=='none'&&(!own(GOALS,secondary)||secondary===goal))return out('goal_pending');
  if(!one(input.experience,['starting','months','years','unknown'])||!one(input.continuity,['regular','returning','unknown'])||!one(input.technique,['adequate','learning','unknown'])||!one(input.readiness,['ready','unknown'])||!one(input.concurrent,['none','hard','unknown'])||!one(input.trend,['consistent','unknown']))return out('context_pending');
  if(!Number.isInteger(input.days)||input.days<1||input.days>7||!Number.isFinite(input.minutes)||input.minutes<=0||input.minutes>180||input.concurrent==='unknown')return out('context_pending');
  const foundation=input.experience==='starting'||input.experience==='unknown'||input.technique!=='adequate'||input.continuity==='unknown'||input.readiness==='unknown';
  const returning=input.continuity==='returning';
  const energy={status:'review_only',preserveExisting:true};
  const observed=durationContext(input.durationSamples);
  const details={goal,secondary,focus:GOALS[goal][0],sourceIds:GOALS[goal].slice(1),evidenceStatus:'reference_only',energy,observed,observedTimeReview:observed.minutes!==null&&observed.minutes>input.minutes,concurrentReview:input.concurrent==='hard',secondaryReview:((goal==='hypertrophy'&&secondary==='fat_loss')||(goal==='fat_loss'&&secondary==='hypertrophy'))?'clarify_tradeoff':'keep_primary'};
  // Distinct modalities and power need a dedicated prescription review. Never
  // turn minutes into resistance sets or pretend a strength catalog is cardio.
  if(one(goal,['conditioning','mobility','power']))return out('modality_review',{...details,foundation:foundation||returning});
  if(!list(input.availableIds)||!list(input.excludeIds??[])||!list(input.priorityPatterns??[],6)||(input.priorityPatterns??[]).some(p=>!own(PATTERNS,p)))return out('equipment_pending',details);
  if(!Array.isArray(catalog)||catalog.length>200||!Array.isArray(register?.exerciseReview?.inventory)||!Array.isArray(register?.exerciseReview?.families)||!Array.isArray(register?.entries))return out('catalog_pending',details);
  if(catalog.some(x=>!obj(x)||typeof x.id!=='string'||!x.id||typeof x.name!=='string')||new Set(catalog.map(x=>x.id)).size!==catalog.length)return out('catalog_pending',details);
  const inv=register.exerciseReview.inventory, fam=register.exerciseReview.families;
  if(inv.length>1000||fam.length>100||register.entries.length>1000||inv.some(x=>!obj(x)||typeof x.id!=='string'||typeof x.name!=='string')||new Set(inv.map(x=>x.id)).size!==inv.length||fam.some(x=>!obj(x)||typeof x.id!=='string'||!list(x.exerciseIds,1000))||new Set(fam.map(x=>x.id)).size!==fam.length||register.entries.some(x=>!obj(x)||typeof x.id!=='string'))return out('catalog_pending',details);
  const sourceIds=new Set(register.entries.map(x=>x.id));
  if(details.sourceIds.some(id=>!sourceIds.has(id)))return out('evidence_pending',details);
  const inventory=new Map(register.exerciseReview.inventory.map(x=>[x.id,x.name]));
  const available=new Set(input.availableIds),excluded=new Set(input.excludeIds??[]);
  const families=new Map(register.exerciseReview.families.map(f=>[f.id,new Set(f.exerciseIds)]));
  const priority=input.priorityPatterns??[],patterns=[...primary,...(priority.includes('calf')?['calf']:[])];
  const options={};
  for(const p of patterns){const familyList=PATTERNS[p];options[p]=catalog.filter(x=>available.has(x.id)&&!excluded.has(x.id)&&inventory.get(x.id)===x.name&&familyList.some(f=>families.get(f)?.has(x.id))).map(x=>({id:x.id,name:x.name,family:familyList.find(f=>families.get(f)?.has(x.id))}));}
  // This is a capacity heuristic, not a target for working sets. Never fill
  // all time automatically or extrapolate from observed elapsed durations.
  const demoSets=foundation||returning?2:3,rest=foundation||returning?2:goal==='strength'?3:2;
  const slotMinutes=2+demoSets+(demoSets-1)*rest,slots=Math.min(6,Math.max(0,Math.floor((input.minutes-5)/slotMinutes)));
  if(slots===0)return out('time_budget_review',details);
  const days=Math.min(input.days,returning?2:foundation?3:4);
  const coverage=Object.fromEntries(patterns.map(p=>[p,0])),sessions=[];
  for(let i=0;i<days;i++){
   const allowed=days===4?(i%2===0?['push','pull','trunk']:['knee','hip','calf','trunk']):patterns;
   const ordered=patterns.filter(p=>allowed.includes(p)&&options[p].length).sort((a,b)=>coverage[a]-coverage[b]||Number(priority.includes(b))-Number(priority.includes(a))||patterns.indexOf(a)-patterns.indexOf(b));
   const selected=ordered.slice(0,Math.min(slots,foundation||returning?3:4)).map(p=>{const candidates=options[p],chosen=candidates[0];coverage[p]++;return {pattern:p,exerciseId:chosen.id,name:chosen.name,family:chosen.family,alternatives:candidates.slice(1).map(x=>x.id),requiresTechniqueConfirmation:true};});
   if(selected.length)sessions.push({slot:i+1,structure:days===4?(i%2===0?'upper':'lower'):'full_body_candidate',exercises:selected,illustrativeMinutes:5+selected.length*slotMinutes});
  }
  const gaps=patterns.filter(p=>coverage[p]===0);
  return out(!sessions.length?'equipment_pending':gaps.length?'partial_draft':'review_draft',{...details,foundation,returning,plannedDays:sessions.length,availableDays:input.days,capacity:{status:'heuristic_not_dose',slotMinutes,maxSlots:slots,sessionMinutes:input.minutes,reserveMinutes:5},sessions,coverage,gaps,requiresConfirmation:true,limits:['coverage_patterns_not_anatomical_completeness','no_automatic_dose','equipment_and_technique_confirmation_required','duration_not_active_time','not_clinically_validated']});
 }
 const api=Object.freeze({plan,durationContext,goalIds:Object.freeze(Object.keys(GOALS))});root.ForjaConsultivePlanner=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
