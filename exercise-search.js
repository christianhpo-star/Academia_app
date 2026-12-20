/* FORJA BI1+BI3: Unified exercise search & contextual ranking engine.
 * Reuses data.js, exercise-anatomy.js, muscle-body.js, catalog-recommendations.js,
 * and weekly-planner.js without duplicating anatomical databases or IDs. */
(function installExerciseSearch(root){
 'use strict';
 const ANATOMY=root.ForjaExerciseAnatomy||root.ForjaAnatomy||(typeof require==='function'?require('./exercise-anatomy.js'):null);
 const BODY=root.ForjaMuscleBody||(typeof require==='function'?require('./muscle-body.js'):null);
 const CRECO=root.ForjaCatalogRecommendations||(typeof require==='function'?require('./catalog-recommendations.js'):null);
 const SETS=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);

 const strip=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const stem=w=>{
  let s=w.length>4&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
  if(s.length>=6&&/[aeio]$/.test(s)&&/(ad|id)[oa]$/.test(s))s=s.slice(0,-1);
  return s;
 };
 const norm=s=>strip(s).replace(/[^a-z0-9\s/-]+/g,' ').replace(/\s+/g,' ').trim();
 const tokens=s=>norm(s).split(/\s+/).filter(Boolean).map(stem);

 const REGION_ALIASES={
  chest:['peito','peitoral','peitoral maior','chest','pec','peitoria'],
  frontDelts:['ombro','deltoide anterior','ombro anterior','frente do ombro','front delt','shoulder'],
  sideDelts:['ombro','deltoide lateral','ombro lateral','lateral delt','side delt','shoulder'],
  rearDelts:['ombro','deltoide posterior','ombro posterior','posterior de ombro','rear delt','shoulder'],
  upperTraps:['trapezio','trapezio superior','traps','ombro','pescoco'],
  midTraps:['trapezio','trapezio medio','meio das costas','traps'],
  rhomboids:['romboide','meio das costas','costas','escápula','escapula'],
  lats:['costas','dorsal','latissimo','latissimo do dorso','asa','back','lats'],
  biceps:['biceps','braco','braço','bicep'],
  triceps:['triceps','braco','braço','tricep'],
  forearms:['antebraco','antebraço','pegada','punho','forearm'],
  abs:['abdomen','abdome','abdominal','reto do abdomen','barriga','core','abs','abd'],
  obliques:['obliquo','obliquos','lateral do abdomen','core','cintura'],
  quadriceps:['quadriceps','coxa','frente da coxa','perna','quads','quad'],
  hamstrings:['posterior da coxa','parte de tras da coxa','tras da coxa','isquiotibiais','posterior','coxa','perna','hamstring'],
  glutes:['gluteo','gluteos','gluteo maximo','bumbum','quadril','glute'],
  hipAbductors:['abdutora','abdutor','abducao','abdutores do quadril','gluteo medio','cadeira abdutora'],
  adductors:['adutora','adutor','aducao','parte interna da coxa','cadeira adutora'],
  calves:['panturrilha','panturrilhas','batata da perna','gemeos','soleo','calf','calves'],
  lumbar:['lombar','parte baixa das costas','eretores','eretor da espinha','lower back','hiperextensao']
 };

 const PHRASE_SYNONYMS=[
  ['parte de tras da coxa','posterior da coxa hamstrings'],
  ['tras da coxa','posterior da coxa hamstrings'],
  ['deltoide posterior','rearDelts posterior de ombro'],
  ['graviton','graviton assistido barra fixa paralelas'],
  ['abdutora','cadeira abdutora hipAbductors'],
  ['adutora','cadeira adutora adductors'],
  ['panturrilha sentado','panturrilha sentado soleo calves'],
  ['remada na maquina','remada maquina aparelho'],
  ['supino com halteres','supino halter dumbbell'],
  ['abdominal inclinado','abdominal banco inclinado'],
  ['db','halter'],
  ['bb','barra'],
  ['kb','kettlebell']
 ];

 function regionLabel(id){
  if(id==='lumbar')return 'Região lombar';
  return BODY?.regions?.find(r=>r.id===id)?.label||id;
 }

 function expandQuery(query){
  let q=norm(query);
  if(!q)return {raw:'',tokens:[],expanded:[],regionHints:[]};
  const expanded=[];
  const hasPhrase=(text,phrase)=>{
   const p=norm(phrase);if(!p)return false;
   return (' '+text+' ').includes(' '+p+' ');
  };
  for(const [phrase,rep] of PHRASE_SYNONYMS){
   if(hasPhrase(q,phrase))expanded.push(...tokens(rep));
  }
  const regionHints=[];
  for(const [rid,aliases] of Object.entries(REGION_ALIASES)){
   if(aliases.some(a=>hasPhrase(q,a)))regionHints.push(rid);
  }
  return {raw:norm(query),tokens:[...new Set(tokens(q))],expanded:[...new Set(expanded)],regionHints};
 }

 function indexExercise(ex){
  const guide=ANATOMY?.describe?.(ex.id);
  const variant=CRECO?.variant?.(ex);
  const primary=guide?.main?[...guide.main]:[];
  const secondary=guide?.assist?[...guide.assist]:[];
  const rawMeta=norm([ex.name,ex.muscle,ex.equipment,ex.tip,variant?.tip,...(ex.aliases||[]),...(ex.reviewSearch||[])].join(' '));
  if(/lombar|hiperextens|bom dia|good morning|stiff|terra/.test(rawMeta)&&!primary.includes('lumbar'))secondary.push('lumbar');
  const allRegions=[...new Set([...primary,...secondary])];
  const synTokens=allRegions.flatMap(r=>[regionLabel(r),...(REGION_ALIASES[r]||[])]);
  const bag=norm([
   ex.name,ex.id,ex.muscle,ex.equipment,variant?.tip||'',variant?.setting||'',
   ...(ex.aliases||[]),...(ex.reviewSearch||[]),...synTokens
  ].join(' '));
  const bagSet=new Set(tokens(bag));
  return {ex,primary,secondary,allRegions,variant,nameNorm:norm(ex.name),bag,bagSet};
 }

 function lastHistory(exId,sessions){
  for(let i=(sessions?.length||0)-1;i>=0;i--){
   const s=sessions[i];
   const en=(s.entries||[]).find(e=>e.id===exId);
   if(!en)continue;
   if(Object.hasOwn(en,'sideSeries')){
    const performed=en.sideSeries.find(r=>r.left?.status==='performed'||r.right?.status==='performed');
    if(performed){
     const side=performed.left?.status==='performed'?performed.left:performed.right;
     return {day:s.day,load:side.load,label:side.load+' kg'};
    }
   }else if(Array.isArray(en.sets)){
    const done=en.sets.find(r=>!r.warmup&&SETS?.performed?.(r,exId));
    if(done)return {day:s.day,load:done.load,label:done.load+' kg'};
   }
  }
  return null;
 }

 function search({exercises=[],query='',region=null,role='all',state=null,recommendations=null,underworkedRegions=null,cautionRegions=null}={}){
  const q=expandQuery(query);
  const sessions=state?.sessions||[];
  const underworked=new Set(underworkedRegions||[]);
  const caution=new Set(cautionRegions||[]);
  const out=[];
  for(const ex of exercises){
   const idx=indexExercise(ex);
   let regionMatch=null;
   if(region){
    const inP=idx.primary.includes(region),inS=idx.secondary.includes(region);
    if(role==='primary'&&!inP)continue;
    if(role==='secondary'&&!inS)continue;
    if(!inP&&!inS)continue;
    regionMatch=inP?'primary':'secondary';
   }
   let textScore=0;
   if(q.raw){
    const rawTokens=q.tokens;
    const allRawMatch=rawTokens.every(t=>idx.bag.includes(t)||idx.bagSet.has(t));
    const synMatch=q.expanded.some(t=>idx.bag.includes(t)||idx.bagSet.has(t));
    const regionHintMatch=q.regionHints.some(r=>idx.allRegions.includes(r));
    if(!allRawMatch&&!synMatch&&!regionHintMatch)continue;
    if(idx.nameNorm===q.raw)textScore+=120;
    else if(idx.nameNorm.startsWith(q.raw))textScore+=90;
    else if(idx.nameNorm.includes(q.raw))textScore+=70;
    else if(allRawMatch)textScore+=80;
    else if(synMatch)textScore+=40;
    if(regionHintMatch){
     const primaryHit=q.regionHints.some(r=>idx.primary.includes(r));
     textScore+=primaryHit?35:15;
    }
   }
   const hist=lastHistory(ex.id,sessions);
   const reco=recommendations?.get?.(ex.id)||null;
   const isUnderworked=idx.primary.some(r=>underworked.has(r));
   const hasCaution=idx.primary.some(r=>caution.has(r));
   const signals=[];
   if(regionMatch==='primary')signals.push({kind:'primary',label:'Músculo principal'});
   else if(regionMatch==='secondary')signals.push({kind:'secondary',label:'Músculo secundário'});
   if(hist)signals.push({kind:'history',label:'Já realizado · '+hist.label});
   if(reco)signals.push({kind:'recommended',label:'Recomendado'});
   else if(isUnderworked)signals.push({kind:'underworked',label:'Grupo pouco trabalhado'});
   if(hasCaution)signals.push({kind:'caution',label:'Atenção à recuperação'});
   if(idx.variant?.difficulty==='easy')signals.push({kind:'variant',label:'Mais simples'});

   // Ranking: explicit text/region match first, then primary > secondary, then personal history & context.
   const score=textScore
    +(regionMatch==='primary'?60:regionMatch==='secondary'?20:0)
    +(hist?15:0)
    +(reco?(q.raw||region?12:Math.max(12,1000-(reco.rank??999))):isUnderworked?8:0)
    -(hasCaution?3:0);
   out.push({exercise:ex,score,regionMatch,primaryRegions:idx.primary,secondaryRegions:idx.secondary,history:hist,signals});
  }
  out.sort((a,b)=>b.score-a.score||a.exercise.name.localeCompare(b.exercise.name,'pt-BR'));
  return out;
 }

 const api=Object.freeze({norm,tokens,expandQuery,indexExercise,search,regionLabel});
 root.ForjaExerciseSearch=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
