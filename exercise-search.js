/* FORJA BI1+BI3+BI5: Unified exercise search & contextual ranking engine.
 * Reuses data.js, exercise-anatomy.js, muscle-body.js, catalog-recommendations.js,
 * and training-sets.js without duplicating anatomical databases or IDs. */
(function installExerciseSearch(root){
 'use strict';
 const ANATOMY=root.ForjaExerciseAnatomy||root.ForjaAnatomy||(typeof require==='function'?require('./exercise-anatomy.js'):null);
 const BODY=root.ForjaMuscleBody||(typeof require==='function'?require('./muscle-body.js'):null);
 const CRECO=root.ForjaCatalogRecommendations||(typeof require==='function'?require('./catalog-recommendations.js'):null);
 const SETS=root.ForjaTrainingSets||(typeof require==='function'?require('./training-sets.js'):null);

 const STOP=new Set(['com','na','no','nas','nos','da','de','do','das','dos','em','para','por','a','o','as','os','e']);
 const strip=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const stem=w=>{
  let s=w;
  if(s.length>=6&&s.endsWith('es')&&/(r|l|z|n)es$/.test(s))s=s.slice(0,-2);
  else if(s.length>4&&s.endsWith('s')&&!w.endsWith('ss'))s=s.slice(0,-1);
  if(s.length>=6&&/(ad|id)[oa]$/.test(s))s=s.slice(0,-1);
  if(s.startsWith('extens'))s='extens';
  return s;
 };
 const norm=s=>strip(s).replace(/[^a-z0-9\s/-]+/g,' ').replace(/\s+/g,' ').trim();
 const tokens=s=>norm(s).split(/\s+/).filter(w=>w&&!STOP.has(w)).map(stem);

 const REGION_ALIASES={
  chest:['peito','peitoral','peitoral maior','chest','pec'],
  frontDelts:['ombro','deltoide anterior','ombro anterior','frente do ombro','front delt','shoulder'],
  sideDelts:['ombro','deltoide lateral','ombro lateral','lateral delt','side delt','shoulder'],
  rearDelts:['ombro','deltoide posterior','ombro posterior','posterior de ombro','rear delt','shoulder'],
  upperTraps:['trapezio','trapezio superior','traps','ombro','pescoco'],
  midTraps:['trapezio','trapezio medio','meio das costas','traps'],
  rhomboids:['romboide','meio das costas','costas','escapula'],
  lats:['costas','dorsal','latissimo','latissimo do dorso','asa','back','lats'],
  biceps:['biceps','braco','bicep'],
  triceps:['triceps','braco','tricep'],
  forearms:['antebraco','pegada','punho','forearm'],
  abs:['abdomen','abdome','abdominal','reto do abdomen','barriga','core','abs','abd'],
  obliques:['obliquo','obliquos','lateral do abdomen','core','cintura'],
  quadriceps:['quadriceps','coxa','frente da coxa','perna','quads','quad'],
  hamstrings:['posterior da coxa','parte de tras da coxa','tras da coxa','isquiotibiais','hamstring'],
  glutes:['gluteo','gluteos','gluteo maximo','bumbum','quadril','glute'],
  hipAbductors:['abdutora','abdutor','abducao','abdutores do quadril','gluteo medio','cadeira abdutora'],
  adductors:['adutora','adutor','aducao','parte interna da coxa','cadeira adutora'],
  calves:['panturrilha','panturrilhas','batata da perna','gemeos','soleo','calf','calves'],
  lumbar:['lombar','parte baixa das costas','eretores','eretor da espinha','lower back','hiperextensao']
 };

 const TOKEN_SYNONYMS={
  graviton:['graviton','assistid','barra','paralela'],
  maquina:['maquina','aparelho','smith'],
  aparelho:['maquina','aparelho'],
  halter:['halter','dumbbell'],
  dumbbell:['halter','dumbbell'],
  barra:['barra','barbell'],
  polia:['polia','cabo','cross'],
  cabo:['polia','cabo'],
  abdutora:['abdutora','abducao'],
  adutora:['adutora','aducao'],
  db:['halter'],
  bb:['barra'],
  kb:['kettlebell']
 };

 const PHRASE_SYNONYMS=[
  ['parte de tras da coxa',['hamstrings']],
  ['tras da coxa',['hamstrings']],
  ['posterior da coxa',['hamstrings']],
  ['deltoide posterior',['rearDelts']],
  ['frente da coxa',['quadriceps']],
  ['meio das costas',['midTraps','rhomboids']],
  ['parte baixa das costas',['lumbar']]
 ];

 function regionLabel(id){
  if(id==='lumbar')return 'Região lombar';
  return BODY?.regions?.find(r=>r.id===id)?.label||id;
 }

 const hasPhrase=(text,phrase)=>{
  const p=norm(phrase);if(!p)return false;
  return (' '+text+' ').includes(' '+p+' ');
 };

 function expandQuery(query){
  const q=norm(query);
  if(!q)return {raw:'',tokens:[],phraseRegions:[],pureRegionHints:[]};
  const phraseRegions=[];
  let remainder=' '+q+' ';
  for(const [phrase,rids] of PHRASE_SYNONYMS){
   if(hasPhrase(q,phrase)){
    phraseRegions.push(...rids);
    remainder=remainder.replace(' '+norm(phrase)+' ',' ');
   }
  }
  const pureRegionHints=[];
  let regionOnly=false;
  for(const [rid,aliases] of Object.entries(REGION_ALIASES)){
   if(aliases.some(a=>norm(a)===q)){pureRegionHints.push(rid);regionOnly=true;}
  }
  const remTokens=tokens(remainder);
  return {
   raw:q,
   tokens:tokens(q),
   remTokens,
   phraseRegions:[...new Set(phraseRegions)],
   pureRegionHints:regionOnly?[...new Set(pureRegionHints)]:[]
  };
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
  const nameTokens=new Set(tokens(ex.name));
  const aliasNorms=(ex.aliases||[]).map(norm);
  return {ex,primary,secondary,allRegions,variant,nameNorm:norm(ex.name),aliasNorms,nameTokens,bag,bagSet};
 }

 function tokenMatches(idx,t){
  if(idx.bagSet.has(t)||idx.bag.includes(t))return true;
  const syns=TOKEN_SYNONYMS[t];
  return Boolean(syns&&syns.some(s=>idx.bagSet.has(s)||idx.bag.includes(s)));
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
    if(done?.execution==='unilateral')return {day:s.day,load:null,label:'E '+done.left.load+' kg · D '+done.right.load+' kg'};
    if(done)return {day:s.day,load:done.load,label:SETS.isTimed(exId)?done.reps+' s':
      Number(done.load)===0&&SETS.allowsZero(exId)?'Peso corporal':done.load+' kg'};
   }
  }
  return null;
 }

 // Bounded optimal string alignment: adjacent key swaps count as one edit.
 function spellingDistance(a,b){
  let prev=Array.from({length:b.length+1},(_,i)=>i),older;
  for(let i=1;i<=a.length;i++){
   const row=[i];
   for(let j=1;j<=b.length;j++){
    row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1);
   }
   older=prev;prev=row;
  }
  return prev[b.length];
 }
 function correctQuery(query,exercises){
  const raw=norm(query);
  if(raw.length>96)return raw;
  const words=new Set(norm(exercises.flatMap(e=>[e.name,e.muscle,e.equipment,...(e.aliases||[])]).concat(Object.values(REGION_ALIASES).flat()).join(' ')).split(/[\s/-]+/));
  return raw.replace(/[a-z]+/g,word=>{
   if(word.length<4||word.length>24||words.has(word))return word;
   const limit=word.length>=8?2:1;
   let best=limit+1,choice=word;
   for(const candidate of words){
    if(candidate.length<4||Math.abs(word.length-candidate.length)>limit||candidate.startsWith(word))continue;
    const dist=spellingDistance(word,candidate);
    if(dist<best){best=dist;choice=candidate;}
    else if(dist===best)choice=word;
   }
   return choice;
  });
 }
 function search(params={}){
  const exact=rank(params);
  if(exact.length||!params.query)return exact;
  const corrected=correctQuery(params.query,params.exercises||[]);
  if(corrected===norm(params.query))return exact;
  return rank({...params,query:corrected}).map(row=>({...row,corrected}));
 }
 function rank({exercises=[],query='',region=null,role='all',state=null,recommendations=null,underworkedRegions=null,cautionRegions=null}={}){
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
    const allTokensHit=q.tokens.length>0&&q.tokens.every(t=>tokenMatches(idx,t));
    const phraseHit=q.phraseRegions.length>0&&q.phraseRegions.some(r=>idx.allRegions.includes(r))&&q.remTokens.every(t=>tokenMatches(idx,t));
    const pureRegionHit=q.pureRegionHints.some(r=>idx.allRegions.includes(r));
    if(!allTokensHit&&!phraseHit&&!pureRegionHit)continue;
    if(idx.nameNorm===q.raw||idx.aliasNorms.includes(q.raw))textScore+=200;
    else if(idx.nameNorm.startsWith(q.raw))textScore+=150;
    else if(idx.nameNorm.includes(q.raw)||idx.aliasNorms.some(a=>a.includes(q.raw)))textScore+=120;
    else if(q.tokens.length>0&&q.tokens.every(t=>idx.nameTokens.has(t)))textScore+=110;
    else if(allTokensHit)textScore+=70;
    else if(phraseHit){
     const primaryPhrase=q.phraseRegions.some(r=>idx.primary.includes(r));
     textScore+=primaryPhrase?65:30;
    }else if(pureRegionHit){
     const primaryPure=q.pureRegionHints.some(r=>idx.primary.includes(r));
     textScore+=primaryPure?55:20;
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

   const score=textScore
    +(regionMatch==='primary'?60:regionMatch==='secondary'?20:0)
    +(q.raw&&ex.active===true?4:0)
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
