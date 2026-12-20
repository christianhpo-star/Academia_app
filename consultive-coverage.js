/* CP2B: anatomical review of a consultive draft, not a prescription or a set count. */
(function(root){
 'use strict';
 const O=root.ForjaConsultiveOnboarding||(typeof require==='function'?require('./consultive-onboarding.js'):null);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const ids=(x,max=200)=>Array.isArray(x)&&x.length<=max&&x.every(v=>typeof v==='string'&&v.length>0&&v.length<=400)&&new Set(x).size===x.length;
 const refs=['currier-2026-acsm','pelland-2026-dose','kassiano-2022-variation','haugen-2023-machines'];
 const eligibleGoals=new Set(['hypertrophy','recomposition']);
 const lower=new Set(['quadriceps','hamstrings','glutes','hipAbductors','adductors','calves']);
 const trunk=new Set(['abs','obliques']);
 const status=(code,extra={})=>({status:code,consultiveOnly:true,autoApply:false,sourceIds:refs.slice(),...extra});
 function regionIndex(regions){
  if(!Array.isArray(regions)||!regions.length||regions.length>100||regions.some(r=>!obj(r)||typeof r.id!=='string'||!r.id||typeof r.label!=='string'||!r.label)||new Set(regions.map(r=>r.id)).size!==regions.length)return null;
  return new Map(regions.map(r=>[r.id,r.label]));
 }
 function catalogIndex(catalog,register,anatomy,regions,available,excluded){
  const inv=register?.exerciseReview?.inventory,families=register?.exerciseReview?.families;
  if(!Array.isArray(catalog)||catalog.length>200||!Array.isArray(inv)||inv.length>1000||!Array.isArray(families)||families.length>100||!anatomy||typeof anatomy.describe!=='function'||!Array.isArray(register.entries))return null;
  if(catalog.some(x=>!obj(x)||typeof x.id!=='string'||typeof x.name!=='string')||new Set(catalog.map(x=>x.id)).size!==catalog.length||inv.some(x=>!obj(x)||typeof x.id!=='string'||typeof x.name!=='string')||new Set(inv.map(x=>x.id)).size!==inv.length||families.some(f=>!obj(f)||typeof f.id!=='string'||!ids(f.exerciseIds,1000))||new Set(families.map(f=>f.id)).size!==families.length)return null;
  const inventory=new Map(inv.map(x=>[x.id,x.name])),byFamily=new Map();
  for(const f of families)for(const id of f.exerciseIds){if(byFamily.has(id)||!inventory.has(id))return null;byFamily.set(id,f.id);}
  const candidates=new Map(),unmapped=[];let reviewed=0,availableReviewed=0,unknownIdentity=0;
  for(const exercise of catalog){
   if(inventory.get(exercise.id)!==exercise.name||!byFamily.has(exercise.id)){unknownIdentity++;continue;}
   reviewed++;
   if(!available.has(exercise.id)||excluded.has(exercise.id))continue;
   availableReviewed++;
   let a;try{a=anatomy.describe(exercise.id);}catch(_){a=null;}
   if(!obj(a)||a.id!==exercise.id||!ids(a.main,100)||!ids(a.assist,100)||!a.main.length||[...a.main,...a.assist].some(r=>!regions.has(r))){unmapped.push(exercise.id);continue;}
   const main=a.main.slice(),assist=a.assist.filter(r=>!main.includes(r));
   const variant={mode:typeof exercise.mode==='string'?exercise.mode:null,unit:typeof exercise.unit==='string'?exercise.unit:null,assistance:exercise.assistance===true,timeBased:exercise.timeBased===true,repPerSide:exercise.repPerSide===true,bodyweight:exercise.bodyweight===true};
   candidates.set(exercise.id,{id:exercise.id,name:exercise.name,family:byFamily.get(exercise.id),main,assist,variant});
  }
  return {candidates,unmapped,reviewed,availableReviewed,unknownIdentity,familyCount:families.length};
 }
 function reviewDraft(draft,input,catalog,register,anatomy,regions,preferences={}){
  if(!obj(draft)||!['review_draft','partial_draft'].includes(draft.status)||!Array.isArray(draft.sessions)||!draft.sessions.length)return status('not_applicable');
  if(!obj(input)||input.adult!=='adult'||input.safety!=='clear'||!['ready','unknown'].includes(input.readiness)||!['consistent','unknown'].includes(input.trend)||!['none','hard'].includes(input.concurrent)||draft.autoApply!==false||draft.sessions.length>7||!ids(input.availableIds)||!ids(input.excludeIds??[])||!obj(preferences))return status('context_pending');
  const ri=regionIndex(regions),priority=preferences.priorityRegions??[],familiar=preferences.familiarIds??[];
  if(!ri||!ids(priority,ri.size)||priority.some(x=>!ri.has(x))||!ids(familiar))return status('preferences_pending');
  if(!Array.isArray(register?.entries)||!refs.every(id=>register.entries.some(x=>x?.id===id)))return status('evidence_pending');
  const index=catalogIndex(catalog,register,anatomy,ri,new Set(input.availableIds),new Set(input.excludeIds??[]));
  if(!index)return status('catalog_pending');
  const {candidates}=index,seenSlots=new Set(),selected=[];
  for(const session of draft.sessions){
   if(!obj(session)||!Number.isInteger(session.slot)||session.slot<1||seenSlots.has(session.slot)||!['upper','lower','full_body_candidate'].includes(session.structure)||!Array.isArray(session.exercises)||!session.exercises.length||session.exercises.length>30)return status('draft_pending');
   seenSlots.add(session.slot);const seenIds=new Set();
   for(const e of session.exercises){
    if(!obj(e)||typeof e.exerciseId!=='string'||seenIds.has(e.exerciseId))return status('draft_pending');
    seenIds.add(e.exerciseId);const a=candidates.get(e.exerciseId);
    selected.push({slot:session.slot,entry:e,profile:a&&a.name===e.name&&a.family===e.family?a:null});
   }
  }
  const mapped=selected.filter(x=>x.profile),unmappedSelected=selected.filter(x=>!x.profile).map(x=>({slot:x.slot,exerciseId:x.entry.exerciseId}));
  const coverage=[...ri].map(([id,label])=>{
   const main=mapped.filter(x=>x.profile.main.includes(id)),assist=mapped.filter(x=>x.profile.assist.includes(id));
   return {id,label,mainOccurrences:main.length,assistOccurrences:assist.length,mainIds:[...new Set(main.map(x=>x.profile.id))],assistIds:[...new Set(assist.map(x=>x.profile.id))],state:main.length?'main':unmappedSelected.length?'unknown':assist.length?'assist_only':'not_represented'};
  });
  const base={coverage,unmappedSelected,unmappedAvailableIds:index.unmapped,inventory:{reviewed:index.reviewed,availableReviewed:index.availableReviewed,eligibleMapped:candidates.size,unknownIdentity:index.unknownIdentity,families:index.familyCount,eligibleFamilies:new Set([...candidates.values()].map(x=>x.family)).size},basis:'planned_exercise_occurrences_not_sets',limits:['anatomical_map_not_individual_muscle_activation','planned_occurrences_not_completed_sets','no_sufficiency_or_recovery_inference','no_load_equivalence','not_clinically_validated']};
  // Incomplete/modified selection must not be used to suggest adding or swapping.
  if(unmappedSelected.length)return status('mapping_partial',{...base,suggestions:[],alternatives:[]});
  const familiarSet=new Set(familiar),usedFamilies=new Set(mapped.map(x=>x.profile.family));
  const score=(a,b)=>Number(familiarSet.has(b.id))-Number(familiarSet.has(a.id))||(a.id<b.id?-1:a.id>b.id?1:0);
  const patternAlternatives=x=>{
   const a=x.profile,ids0=Array.isArray(x.entry.alternatives)?x.entry.alternatives:[];
   const used=new Set(mapped.filter(y=>y.slot===x.slot&&y!==x).map(y=>y.profile.family));
   return [...new Set(ids0)].map(id=>candidates.get(id)).filter(b=>b&&b.id!==a.id&&!used.has(b.family)).sort((b,c)=>Number(c.family===a.family)-Number(b.family===a.family)||score(b,c));
  };
  const alternativeFor=x=>patternAlternatives(x).filter(b=>x.profile.main.some(r=>b.main.includes(r)));
  const choices=mapped.map(x=>({slot:x.slot,exerciseId:x.profile.id,options:alternativeFor(x).slice(0,3).map(b=>({exerciseId:b.id,name:b.name,family:b.family,main:b.main,assist:b.assist,variant:b.variant,losesMainRegions:x.profile.main.filter(r=>!b.main.includes(r)),requiresTechniqueAndUnitReview:true}))})).filter(x=>x.options.length);
  const suggestions=[];
  const direct=new Map(coverage.map(x=>[x.id,x.mainOccurrences]));
  const chosenRegions=new Set(),usedCandidateFamilies=new Set();
  const canComplement=eligibleGoals.has(draft.goal)&&draft.foundation===false&&draft.returning===false&&input.readiness==='ready'&&input.concurrent==='none'&&draft.status==='review_draft';
  const compatible=(session,id)=>session.structure==='full_body_candidate'||trunk.has(id)||(lower.has(id)?session.structure==='lower':session.structure==='upper');
  const budget=draft.capacity;
  for(const id of priority){
   if(suggestions.length>=3||direct.get(id)>0||chosenRegions.has(id))continue;
   let substitution;
   for(const x of canComplement?mapped:[]){
    const b=patternAlternatives(x).find(y=>y.main.includes(id)&&x.profile.main.every(r=>y.main.includes(r)||direct.get(r)>1)&&!usedCandidateFamilies.has(y.family));
    if(b){substitution={kind:'substitution_review',region:id,slot:x.slot,replaces:x.profile.id,candidate:b,reason:'priority_direct_mapping_without_losing_last_main_occurrence'};break;}
   }
   if(substitution){suggestions.push(substitution);usedCandidateFamilies.add(substitution.candidate.family);chosenRegions.add(id);continue;}
   const possible=[...candidates.values()].filter(x=>x.main.includes(id)&&!usedFamilies.has(x.family)&&!usedCandidateFamilies.has(x.family)).sort(score);
   const candidate=possible[0];
   if(!candidate){suggestions.push({kind:'priority_review',region:id,reason:'no_additional_confirmed_family'});continue;}
   const session=canComplement&&obj(budget)&&Number.isFinite(budget.slotMinutes)&&budget.slotMinutes>0&&Number.isFinite(input.minutes)?draft.sessions.find(s=>compatible(s,id)&&Number.isFinite(s.illustrativeMinutes)&&s.illustrativeMinutes+budget.slotMinutes<=input.minutes&&s.exercises.length<budget.maxSlots):null;
   if(session){suggestions.push({kind:'complement_review',region:id,slot:session.slot,candidate,reason:'explicit_priority_and_illustrative_spare_slot',requiresTimeReview:true});usedCandidateFamilies.add(candidate.family);chosenRegions.add(id);}
   else suggestions.push({kind:'priority_review',region:id,reason:canComplement?'no_demonstrated_spare_slot':'avoid_extra_volume_in_current_context',candidate});
  }
  return status('review_ready',{...base,alternatives:choices,suggestions,requiresConfirmation:true,suggestionsIndependent:true});
 }
 function recommend(payload,catalog,register,anatomy,regions,health,R,preferences){
  const result=O.recommend(payload,catalog,register,health,R);
  const analysis=result.questions.some(x=>x.required)?status('context_pending'):reviewDraft(result.recommendation,result.input,catalog,register,anatomy,regions,preferences);
  return {...result,coverageReview:analysis};
 }
 const api=Object.freeze({reviewDraft,recommend});root.ForjaConsultiveCoverage=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
