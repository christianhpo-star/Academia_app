/* CP2A: adaptive questionnaire and confirmed HC3 context, no storage or UI. */
(function(root){
 'use strict';
 const P=root.ForjaConsultivePlanner||(typeof require==='function'?require('./consultive-planner.js'):null);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const own=(o,k)=>obj(o)&&Object.hasOwn(o,k);
 const choices=(v,a)=>typeof v==='string'&&a.includes(v);
 const ids=(v,max=200)=>Array.isArray(v)&&v.length<=max&&v.every(x=>typeof x==='string'&&x.length>0&&x.length<=400)&&new Set(v).size===v.length;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const goalAlias=v=>v==='recomp'?'recomposition':v==='muscle_gain'?'hypertrophy':v==='weight'?'undecided':v;
 const allowedGoals=[...(P?.goalIds||[]),'undecided'];
 const floorIds=new Set(['abdominal-solo','abdominal-inverso','abdominal-bicicleta','dead-bug','prancha-frontal','prancha-joelhos','prancha-lateral']);
 const activities=['martial_arts','running','cycling','sport','other','none','unknown'];
 const contexts=['cycle_symptoms','menopause','pregnancy_postpartum','hormonal_change','underfueling_concern','none_reported','unknown'];
 const reusable=['adult','goal','secondary','experience','continuity','technique','days','minutes','location','activities','effortByActivity','excludeIds','priorityPatterns','access'];
 function safetyValue(value,context){
  if(Array.isArray(value)&&value.includes('urgent_symptoms'))return 'urgent';
  if(Array.isArray(value)&&value.some(x=>x==='medical_review'||x==='movement_pain'))return 'review';
  if(Array.isArray(context)&&context.some(x=>x==='pregnancy_postpartum'||x==='underfueling_concern'))return 'review';
  if(context!==undefined&&(!ids(context,7)||context.some(x=>!contexts.includes(x))||(context.includes('none_reported')&&context.length!==1)||(context.includes('unknown')&&context.length!==1)))return 'unknown';
  return Array.isArray(value)&&value.length===1&&value[0]==='none_reported'?'clear':'unknown';
 }
 function activityValue(value,effort){
  if(!ids(value,7)||!value.length||value.some(x=>!activities.includes(x))||value.includes('unknown')||value.includes('none')&&value.length!==1)return 'unknown';
  if(value[0]==='none')return 'none';
  if(!obj(effort)||value.some(x=>!choices(effort[x],['low','moderate','hard'])))return 'unknown';
  return value.some(x=>effort[x]==='hard')?'hard':'none';
 }
 // An access profile is a batch of exercise identities confirmed for a site;
 // broad labels such as "gym" never imply equipment availability.
 function available(location,access,catalog){
  if(!choices(location,['gym','home_equipment','home_none','mixed'])||!obj(access)||!Array.isArray(catalog)||catalog.length>200||catalog.some(x=>!obj(x)||typeof x.id!=='string')||new Set(catalog.map(x=>x.id)).size!==catalog.length)return null;
  const known=new Set(catalog.map(x=>x.id));
  const read=site=>{const p=access[site];if(!obj(p)||p.confirmed!==true||!ids(p.exerciseIds)||p.exerciseIds.some(id=>!known.has(id)))return null;return p.exerciseIds;};
  if(location==='home_none'){
   const home=access.home;
   if(!obj(home)||home.confirmed!==true||home.floor!==true)return null;
   return catalog.filter(x=>floorIds.has(x.id)).map(x=>x.id);
  }
  if(location==='mixed'){
   const a=read('gym'),b=read('home');return a&&b?a.filter(id=>b.includes(id)):null;
  }
  return read(location==='gym'?'gym':'home');
 }
 // Current answers win, including explicit unknown; never resurrect a rejected
 // answer from saved data. Saved values are suggestions until re-confirmed.
 function prepare(payload,catalog){
  const raw=obj(payload?.answers)?payload.answers:{},saved=obj(payload?.saved)?payload.saved:{},reuse=ids(payload?.reuse??[],reusable.length)?payload.reuse??[]:[];
  const provenance={},prefill={},questions=new Map();
  function ask(block,field,required){const q=questions.get(block)||{block,fields:[],required:false};q.fields.push(field);q.required||=required;questions.set(block,q);}
  function read(k){
   if(own(raw,k)){provenance[k]='current_answer';return raw[k];}
   if(reusable.includes(k)&&own(saved,k)&&saved[k]!==undefined){
    if(reuse.includes(k)){provenance[k]='reconfirmed_saved';return saved[k];}
    prefill[k]=clone(saved[k]);
   }
   provenance[k]='missing';return undefined;
  }
  const adult=read('adult'),safety=safetyValue(raw.safety,raw.relevantContext);
  const input={adult:choices(adult,['adult','minor','unknown'])?adult:'unknown',safety};
  if(input.adult==='unknown')ask('Q07','adult',true);
  if(safety==='unknown')ask('Q07','safety',true);
  // Stop/review precedes even goal and availability questions.
  const readiness=raw.readiness,trend=raw.trend;
  input.readiness=choices(readiness,['ready','unknown','fatigued','underfueling'])?readiness:'unknown';
  input.trend=choices(trend,['consistent','unknown','declining'])?trend:'unknown';
  if(safety==='urgent'||safety==='review'||input.adult==='minor'||input.readiness==='underfueling'||input.readiness==='fatigued'||input.trend==='declining')return {input,provenance,prefill,questions:[],status:'review_first'};
  const goal=goalAlias(read('goal')),secondary=goalAlias(read('secondary'));
  input.goal=choices(goal,allowedGoals)?goal:undefined;
  input.secondary=secondary===undefined?'none':secondary;
  if(input.goal==='undecided')return {input,provenance,prefill,questions:[...questions.values()],status:'explore_goal'};
  if(!input.goal)ask('Q01','goal',true);
  if(input.secondary!=='none'&&(!choices(input.secondary,allowedGoals)||input.secondary==='undecided'||input.secondary===input.goal))ask('Q01','secondary',true);
  for(const [k,opts] of [['experience',['starting','months','years','unknown']],['continuity',['regular','returning','unknown']],['technique',['adequate','learning','unknown']]]){
   const v=read(k);input[k]=choices(v,opts)?v:'unknown';if(v===undefined||!choices(v,opts))ask('Q02',k,false);
  }
  if(readiness===undefined)ask('Q02','readiness',false);
  const days=read('days'),minutes=read('minutes');input.days=days;input.minutes=minutes;
  if(!Number.isInteger(days)||days<1||days>7)ask('Q03','days',true);
  if(!Number.isFinite(minutes)||minutes<=0||minutes>180)ask('Q03','minutes',true);
  const location=read('location'),access=read('access');
  if(!choices(location,['gym','home_equipment','home_none','mixed']))ask('Q04','location',true);
  const options=available(location,access,catalog);if(options===null||options.length===0)ask('Q04','access',true);
  if(options!==null)input.availableIds=options;
  const activity=read('activities'),effort=read('effortByActivity');input.concurrent=activityValue(activity,effort);
  if(input.concurrent==='unknown')ask('Q05','activities_effort',true);
  const exclude=read('excludeIds'),priority=read('priorityPatterns');
  if(exclude!==undefined)input.excludeIds=exclude;
  if(priority!==undefined)input.priorityPatterns=priority;
  // Do not require optional preferences or duplicate a skipped optional answer.
  if(exclude!==undefined&&!ids(exclude))ask('Q06','excludeIds',true);
  if(priority!==undefined&&(!ids(priority,6)||priority.some(x=>!['push','pull','knee','hip','trunk','calf'].includes(x))))ask('Q06','priorityPatterns',true);
  return {input,provenance,prefill,questions:[...questions.values()],status:'prepared',location:choices(location,['gym','home_equipment','home_none','mixed'])?location:null};
 }
 const key=x=>JSON.stringify([x.origin,x.recordId]);
 const overlaps=(a,b)=>Number.isSafeInteger(b.start)&&Number.isSafeInteger(b.end)&&a.start<b.end&&b.start<a.end;
 // HC3 review is recalculated from the actual archive and locals. A scope
 // confirmation must match the linked source revision AND local snapshot.
 // A gym session with embedded cardio is not a strength-only timing sample.
 function healthContext(ctx,R){
  if(ctx==null||ctx.useForPlanning!==true)return {samples:undefined,status:'unavailable',excluded:0};
  const {archive,locals,window,asOf,scopes}=ctx;
  if(!obj(archive)||archive.version!==1||!Array.isArray(archive.items)||!Array.isArray(locals)||!Array.isArray(scopes)||scopes.length>500||!obj(window)||!Number.isSafeInteger(window.start)||!Number.isSafeInteger(window.end)||!Number.isSafeInteger(asOf)||window.start<0||window.end<=window.start||window.end-window.start>29*86400000||window.end>asOf||!R||typeof R.review!=='function')return {samples:[],status:'invalid',excluded:0};
  let r;try{r=R.review(archive.items,locals,archive.review);}catch(_){return {samples:[],status:'invalid',excluded:0};}
  if(!obj(r)||r.error||!Array.isArray(r.decisions))return {samples:[],status:'invalid',excluded:0};
  const bySource=new Map(archive.items.map(a=>[key(a),a])),byLocal=new Map(locals.map(a=>[a.id,a]));
  const samples=[];let excluded=0;
  for(const d of r.decisions){
   if(d.action!=='linked')continue;
   const a=bySource.get(d.key),b=byLocal.get(d.linkedLocalId);
   if(a?.kind!=='strength'||b?.kind!=='strength')continue;
   const matches=scopes.filter(s=>obj(s)&&s.localId===b.id&&s.sourceKey===d.key);
   const s=matches[0];
   if(a.status!=='live'||a.start<window.start||a.end>window.end||a.end-a.start>6*3600000||matches.length!==1||s.scope!=='strength_only'||s.start!==a.start||s.end!==a.end||s.modifiedAt!==a.modifiedAt||s.localDay!==b.day||s.localStart!==b.start||s.localEnd!==b.end||locals.some(x=>x.id!==b.id&&overlaps(a,x))){excluded++;continue;}
   samples.push({id:b.id,kind:'strength',scope:'strength_only',source:'health-connect',status:'confirmed',comparable:true,elapsedMs:a.end-a.start});
  }
  return {samples,status:'reviewed_intervals_only',excluded};
 }
 function recommend(payload,catalog,register,health,R){
  const prepared=prepare(payload,catalog);
  const context=prepared.status!=='prepared'||prepared.input.adult!=='adult'||prepared.input.safety!=='clear'?{samples:undefined,status:'unavailable',excluded:0}:healthContext(health,R);
  const {input}=prepared;input.durationSamples=context.samples;
  const result=P.plan(input,catalog,register);
  // Never present a draft while a required unresolved question remains.
  const blocked=prepared.questions.some(q=>q.required);
  const recommendation=blocked&&result.sessions?{status:'context_pending',consultiveOnly:true,autoApply:false,calorieTarget:null,loadTarget:null,setTarget:null}:result;
  return {...prepared,health:{status:context.status,excluded:context.excluded},recommendation};
 }
 const api=Object.freeze({prepare,available,healthContext,recommend});root.ForjaConsultiveOnboarding=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
