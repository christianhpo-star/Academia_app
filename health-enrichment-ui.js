/* HC5 candidate controller. Explicit foreground reads; sidecar only. */
(function(root){
'use strict';
const E=root.ForjaHealthEnrichment||(typeof require==='function'?require('./health-enrichment.js'):null);
const R=root.ForjaHealthSessionReview||(typeof require==='function'?require('./health-session-review.js'):null);
const KEY='forja_hc5_observations_v1',MAX_BYTES=5*1024*1024,SAMSUNG='com.sec.android.app.shealth';
const types=['nutrition','heartRate','activeCalories','distance','speed'];
const labels={nutrition:'Alimentação',heartRate:'Batimentos',activeCalories:'Calorias ativas',distance:'Distância',speed:'Velocidade'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=x=>JSON.stringify([x.origin,x.recordId]),clone=x=>JSON.parse(JSON.stringify(x));
const fail=status=>({ok:false,status});
const blank=()=>({version:1,meals:[],choices:[],workouts:[]});
const fmt=x=>Number.isFinite(x)?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(x):'—';
const pace=x=>Number.isFinite(x)?Math.floor(Math.round(x)/60)+':'+String(Math.round(x)%60).padStart(2,'0')+' /km':'—';
const mealNames={breakfast:'Café da manhã',lunch:'Almoço',snack:'Lanche',dinner:'Jantar',supper:'Ceia',other:'Refeição'};
const known=x=>x===null||typeof x==='number'&&Number.isFinite(x)&&x>=0;
function validWorkout(w){
  return w&&typeof w.key==='string'&&w.key.length<=500&&Number.isSafeInteger(w.modifiedAt)&&typeof w.localId==='string'&&w.localId.length<=200&&Number.isSafeInteger(w.savedAt)&&w.summary&&['elapsedMs','activeCaloriesKcal','distanceMeters','elapsedPaceSecondsPerKm','elapsedSpeedKmh'].every(k=>known(w.summary[k]))&&
    ['recorded_only','session_interval','unknown'].includes(w.summary.distanceCoverage)&&['recorded_only','unknown'].includes(w.summary.activeCaloriesCoverage)&&
    (w.summary.heartRate===null||['minBpm','maxBpm','meanSampleBpm','sampleCount'].every(k=>known(w.summary.heartRate?.[k])))&&
    (w.summary.speed===null||['meanSampleKmh','maxKmh','sampleCount'].every(k=>known(w.summary.speed?.[k])));
}
function parse(raw){
  if(raw===null||raw===undefined)return blank();
  if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('archive_unavailable');
  const a=JSON.parse(raw);
  if(a?.version!==1||!Array.isArray(a.workouts)||a.workouts.length>5000||!a.workouts.every(validWorkout)||new Set(a.workouts.map(w=>JSON.stringify([w.key,w.modifiedAt,w.localId]))).size!==a.workouts.length||E.reviewMeals(a.meals,[],a.choices).error)throw Error('archive_unavailable');
  return a;
}
function create({plugin,host,storage,exclusive,allowed,today,getState,render,confirmAction,now=Date.now}){
  if(!E||!R||!plugin||!host||typeof host.getEnrichmentContext!=='function'||!storage||typeof exclusive!=='function')throw Error('enrichment_dependencies');
  let busy=false,epoch=0,version=0,snapshot=null,status='',grants=null,mealPage=0,workoutPage=0;
  const live=()=>allowed()===true;
  const entries=()=>getState()?.nutrition?.entries||[];
  const current=(token,day)=>token===epoch&&live()&&today()===day;
  function invalidate(){epoch++;version++;snapshot=null;status='';grants=null;mealPage=0;workoutPage=0;}
  async function lease(work){return exclusive(async()=>{const raw=storage.get(KEY),archive=parse(raw);return work(archive,raw);});}
  function commit(next,raw){
    const text=JSON.stringify(next);parse(text);
    if(text.length>MAX_BYTES||storage.get(KEY)!==raw)return fail('archive_conflict');
    if(text!==raw){storage.set(KEY,text);if(storage.get(KEY)!==text)throw Error('readback_failed');}
    return {ok:true};
  }
  async function permissions(token,day){
    let p;try{p=await plugin.status();}catch(_){grants=null;snapshot=null;return null;}
    if(!current(token,day))return null;
    grants=p?.status==='available'?p:null;return grants;
  }
  function linked(context){
    if(!context?.ok)return [];
    const review=R.review(context.items,context.locals,context.review);
    if(review.error)return [];
    return review.decisions.filter(d=>d.action==='linked').map(d=>({source:context.items.find(x=>key(x)===d.key),local:context.locals.find(x=>x.id===d.linkedLocalId)})).filter(x=>x.source?.origin===SAMSUNG&&x.local);
  }
  async function show(token,day){
    const p=await permissions(token,day);if(!p)return fail('unavailable');
    const context=p.exercise===true?await host.getEnrichmentContext(day):null;
    if(!current(token,day))return fail('interrupted');
    const latest=await permissions(token,day);if(!latest)return fail('interrupted');
    const res=await lease((a)=>{
      if(!current(token,day))return fail('interrupted');
      const nutrition=latest.nutrition===true?E.reviewMeals(a.meals,entries(),a.choices):null;
      if(nutrition?.error)return fail('archive_unavailable');
      const workouts=latest.exercise===true?linked(context).map(x=>{
        const saved=a.workouts.find(w=>w.key===key(x.source)&&w.modifiedAt===x.source.modifiedAt&&w.localId===x.local.id);
        return {...x,saved};
      }):[];
      snapshot={day,nutrition,choices:latest.nutrition===true?a.choices:[],meals:latest.nutrition===true?a.meals:[],workouts};version++;return {ok:true};
    });return res;
  }
  async function syncNutrition(token=epoch,day=today()){
    const p=await permissions(token,day);if(!p||p.nutrition!==true)return fail(p?'denied':'unavailable');
    const batch=await plugin.read({kind:'nutrition'});
    if(!current(token,day))return fail('interrupted');
    if(batch?.status!=='ok')return fail(batch?.status||'error');
    if(batch.items?.some(x=>x.origin!==SAMSUNG))return fail('invalid_batch');
    const after=await permissions(token,day);if(!after?.nutrition)return fail('denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day)||getState()?.nutrition?.draft)return fail('blocked');
      const next=E.stageMeals(a.meals,batch);if(next.error)return fail(next.error);
      return commit({...a,meals:next.items},raw);
    });
    if(result?.ok&&current(token,day))await show(token,day);
    return result;
  }
  async function choose(index,keep,v,token,day){
    if(!snapshot||version!==v||!snapshot.nutrition)return fail('stale_review');
    const d=snapshot.nutrition.decisions[index];if(!d)return fail('stale_review');
    const p=await permissions(token,day);if(!p?.nutrition)return fail('denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day)||getState()?.nutrition?.draft)return fail('blocked');
      const next=E.chooseMeal(a.meals,entries(),a.choices,{key:d.key,token:d.token,keep,confirmed:true});
      return next.error?fail(next.error):commit({...a,choices:next.choices},raw);
    });
    if(result?.ok&&current(token,day))await show(token,day);
    return result;
  }
  async function syncWorkout(index,v,token,day){
    const x=snapshot?.workouts[index];if(!x||version!==v)return fail('stale_review');
    const context=await host.getEnrichmentContext(day);
    const match=linked(context).find(k=>key(k.source)===key(x.source)&&k.source.modifiedAt===x.source.modifiedAt&&k.local.id===x.local.id);
    if(!current(token,day)||!match)return fail('stale_review');
    const p=await permissions(token,day);if(!p?.exercise)return fail('denied');
    const batches=[];let incomplete=false;const s=match.source;
    for(const kind of types.slice(1)){
      if(p[kind]!==true)continue;
      try{const b=await plugin.read({kind,origin:s.origin,start:s.start,end:s.end,sessionKey:key(s),sessionModifiedAt:s.modifiedAt});if(b?.status==='ok'&&b.kind===kind)batches.push(b);else incomplete=true;}catch(_){incomplete=true;}
      if(!current(token,day))return fail('interrupted');
    }
    const fresh=await host.getEnrichmentContext(day),after=await permissions(token,day);
    if(!after?.exercise||!current(token,day))return fail('interrupted');
    if(!linked(fresh).some(k=>key(k.source)===key(s)&&k.source.modifiedAt===s.modifiedAt&&k.local.id===match.local.id))return fail('stale_review');
    const out=E.workoutEnrichment(fresh.items,fresh.locals,fresh.review,batches,after).workouts?.find(w=>w.localId===match.local.id);
    if(!out)return fail('stale_review');
    if(!batches.length)return fail(incomplete?'partial':'denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day))return fail('interrupted');
      const old=a.workouts.find(w=>w.key===key(s)&&w.modifiedAt===s.modifiedAt&&w.localId===match.local.id)?.summary;
      // Missing, partial or ungranted sources do not erase saved metrics.
      const summary={...out};
      if(old){
        for(const k of ['heartRate','activeCaloriesKcal','distanceMeters','speed','elapsedPaceSecondsPerKm','elapsedSpeedKmh'])if(summary[k]===null)summary[k]=old[k];
        if(out.activeCaloriesKcal===null)summary.activeCaloriesCoverage=old.activeCaloriesCoverage;
        if(out.distanceMeters===null)summary.distanceCoverage=old.distanceCoverage;
        else if(out.elapsedPaceSecondsPerKm===null){summary.elapsedPaceSecondsPerKm=null;summary.elapsedSpeedKmh=null;}
      }
      const row={key:key(s),modifiedAt:s.modifiedAt,localId:match.local.id,savedAt:now(),summary};
      return commit({...a,workouts:[...a.workouts.filter(w=>!(w.key===row.key&&w.modifiedAt===row.modifiedAt&&w.localId===row.localId)),row]},raw);
    });
    if(result?.ok&&current(token,day))await show(token,day);
    return result?.ok&&incomplete?fail('partial'):result;
  }
  const button=(action,label,attrs='')=>'<button type="button" class="secondary small-button" style="min-height:44px;white-space:normal" data-cp4-action="hc5-'+action+'" '+attrs+(busy?' disabled':'')+'>'+esc(label)+'</button>';
  const statuses={denied:'Permissão necessária.',unavailable:'Integração indisponível.',blocked:'Conclua a edição primeiro.',partial:'Leitura incompleta; registros anteriores preservados.',stale_review:'Os registros mudaram. Consulte novamente.',archive_unavailable:'Arquivo não pôde ser lido. Nenhum registro substituído.',archive_conflict:'O arquivo mudou; tente novamente.'};
  async function run(work){
    if(busy||!live())return;
    busy=true;status='';const token=epoch,day=today();render();
    try{const r=await work(token,day);if(current(token,day))status=r?.ok?'Registros consultados. Cobertura integral não confirmada.':statuses[r?.status]||'Operação não concluída; dados anteriores preservados.';}
    catch(_){if(current(token,day))status='Não foi possível concluir. Dados anteriores preservados.';}
    finally{busy=false;if(live())render();}
  }
  function renderSettings(parentUnified=true){
    let content='';
    if(live()&&snapshot?.day===today()){
      const s=snapshot;
      if(s.nutrition&&grants?.nutrition){
        const list=s.nutrition.decisions.map((d,i)=>({d,i}));mealPage=Math.min(mealPage,Math.max(0,Math.ceil(list.length/5)-1));
        content+='<details data-hc3-private><summary>Alimentação do Samsung Health ('+list.length+')</summary>'+list.slice(mealPage*5,mealPage*5+5).map(({d,i})=>{
          const item=s.meals.find(x=>key(x)===d.key);const attrs='data-hc5-index="'+i+'" data-hc5-version="'+version+'"';
          const local=entries().find(e=>e.id===d.localIds[0]);
          const kcal=local?root.ForjaNutrition.recordedBreakdown([local],local.date).totals.energyKcal:null;
          const label=d.action==='import_observation'||d.action==='prefer_external'?'Samsung Health no diário':d.action==='prefer_local'?'FORJA selecionado':d.action==='review_conflict'?'Confira a versão':'Revisão necessária';
          return '<div class="callout"><strong>'+esc(item.name||mealNames[item.mealType]||'Refeição')+'</strong><p class="small">'+esc(d.day||'Data não confirmada')+' · '+(item.nutrients.energyKcal===null?'Energia não informada':fmt(item.nutrients.energyKcal)+' kcal')+'</p><p class="small muted">'+esc(label)+'</p>'+(local&&d.localIds.length===1&&['review_conflict','prefer_external','prefer_local'].includes(d.action)?'<p class="small">FORJA: '+esc(local.items.map(i=>i.label).join(', '))+(kcal==null?' · Energia não informada':' · '+fmt(kcal)+' kcal')+'</p>'+button('keep-local','Usar FORJA',attrs)+button('keep-external','Usar Samsung Health',attrs):'')+'</div>';
        }).join('')+(mealPage>0?button('meal-prev','Anteriores'):'')+(list.length>(mealPage+1)*5?button('meal-next','Próximas'):'')+'</details>';
      }
      if(grants?.exercise){workoutPage=Math.min(workoutPage,Math.max(0,Math.ceil(s.workouts.length/5)-1));content+='<details data-hc3-private><summary>Treinos vinculados ('+s.workouts.length+')</summary>'+s.workouts.slice(workoutPage*5,workoutPage*5+5).map((x,i)=>{i+=workoutPage*5;
        const q=x.saved?.summary,attrs='data-hc5-index="'+i+'" data-hc5-version="'+version+'"';
        return '<div class="callout"><strong>'+esc(x.local.day)+' · '+esc(x.local.kind==='strength'?'Musculação':x.local.kind==='martial_arts'?'Artes marciais':'Cardio')+'</strong><p class="small">'+fmt((x.source.end-x.source.start)/60000)+' min registrados</p>'+(q?'<p class="small muted">Métricas salvas · cobertura não confirmada</p><ul class="mini-list">'+(grants.heartRate&&q.heartRate?'<li>FC média das amostras: '+fmt(q.heartRate.meanSampleBpm)+' bpm · máxima '+fmt(q.heartRate.maxBpm)+' bpm</li>':'')+(grants.activeCalories&&q.activeCaloriesKcal!==null?'<li>Calorias ativas registradas: '+fmt(q.activeCaloriesKcal)+' kcal</li>':'')+(grants.distance&&q.distanceMeters!==null?'<li>Distância registrada: '+fmt(q.distanceMeters/1000)+' km</li>':'')+(grants.distance&&q.elapsedPaceSecondsPerKm!==null?'<li>Ritmo decorrido: '+pace(q.elapsedPaceSecondsPerKm)+' · '+fmt(q.elapsedSpeedKmh)+' km/h</li>':'')+(grants.speed&&q.speed?'<li>Velocidade média das amostras: '+fmt(q.speed.meanSampleKmh)+' km/h</li>':'')+'</ul>':'')+button('workout','Atualizar métricas deste treino',attrs)+'</div>';
      }).join('')+(workoutPage>0?button('workout-prev','Anteriores'):'')+(s.workouts.length>(workoutPage+1)*5?button('workout-next','Próximas'):'')+'</details>';}
    }
    return '<div class="callout"><strong>Alimentação e métricas de treino</strong><p class="small muted">Registros externos e escolhas preservados separadamente.</p>'+(!parentUnified?button('nutrition-sync','Sincronizar alimentação'):'')+button('consult','Consultar saúde salva')+'<p class="small" role="status">'+esc(busy?'Consultando…':status)+'</p>'+content+'<details><summary>Permissões adicionais</summary>'+types.map(k=>button('connect','Autorizar '+labels[k],'data-hc5-kind="'+k+'"')).join('')+'</details></div>';
  }
  function handleAction(btn){
    const a=btn.dataset.cp4Action||'';if(!a.startsWith('hc5-'))return false;
    if(busy||!live())return true;
    const index=Number(btn.dataset.hc5Index),v=Number(btn.dataset.hc5Version),kind=btn.dataset.hc5Kind;
    if(a==='hc5-consult')void run(show);
    else if(a==='hc5-nutrition-sync')void run(syncNutrition);
    else if(['hc5-meal-prev','hc5-meal-next','hc5-workout-prev','hc5-workout-next'].includes(a)){if(a.includes('meal'))mealPage=Math.max(0,mealPage+(a.endsWith('next')?1:-1));else workoutPage=Math.max(0,workoutPage+(a.endsWith('next')?1:-1));version++;render();}
    else if(a==='hc5-connect'&&types.includes(kind)&&confirmAction('Permitir somente leitura de '+labels[kind]+'?'))void run(async(t,d)=>{await plugin.connect({kind});return current(t,d)?{ok:true}:fail('interrupted');});
    else if(a==='hc5-workout')void run((t,d)=>syncWorkout(index,v,t,d));
    else if(['hc5-keep-local','hc5-keep-external'].includes(a)&&confirmAction('Usar esta versão? Os registros originais serão preservados.'))void run((t,d)=>choose(index,a==='hc5-keep-local'?'local':'external',v,t,d));
    return true;
  }
  function diaryProjection(rows){
    if(!grants?.nutrition||snapshot?.day!==today()||!snapshot.nutrition||root.document?.visibilityState==='hidden')return null;
    const p=E.reviewMeals(snapshot.meals,rows,snapshot.choices);
    if(p.error)return null;
    return {localEntries:p.localEntries,external:p.external.map(({day,record:r})=>({date:day,mealType:r.mealType,name:r.name,nutrients:r.nutrients})),pending:p.decisions.filter(d=>d.action.startsWith('review_')).length};
  }
  function historyMetrics(id,day){
    if(!grants?.exercise||snapshot?.day!==today()||root.document?.visibilityState==='hidden')return '';
    const x=snapshot.workouts.find(w=>w.local.id===id&&w.local.day===day);
    if(!x)return '';
    const q=x.saved?.summary,parts=[fmt((x.source.end-x.source.start)/60000)+' min'];
    if(grants.heartRate&&q?.heartRate)parts.push('FC média das amostras '+fmt(q.heartRate.meanSampleBpm)+' bpm', 'Máxima '+fmt(q.heartRate.maxBpm)+' bpm');
    if(grants.activeCalories&&q?.activeCaloriesKcal!=null)parts.push(fmt(q.activeCaloriesKcal)+' kcal ativas');
    if(grants.distance&&q?.distanceMeters!=null)parts.push(fmt(q.distanceMeters/1000)+' km registrados');
    if(grants.distance&&q?.elapsedPaceSecondsPerKm!=null)parts.push('Ritmo decorrido '+pace(q.elapsedPaceSecondsPerKm),fmt(q.elapsedSpeedKmh)+' km/h no intervalo');
    if(grants.speed&&q?.speed)parts.push(fmt(q.speed.meanSampleKmh)+' km/h nas amostras');
    return '<section data-hc3-private class="callout"><strong>Samsung Health</strong><p class="small">'+esc(parts.join(' · '))+'</p></section>';
  }
  return Object.freeze({diaryProjection,historyMetrics,renderSettings,handleAction,invalidate,syncNutrition:()=>run(syncNutrition),syncFromParent:async()=>{if(busy||!live())return fail('busy');busy=true;try{return await syncNutrition(epoch,today());}finally{busy=false;}},isBusy:()=>busy});
}
root.ForjaHealthEnrichmentUI={create,KEY};
if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaHealthEnrichmentUI;
})(typeof globalThis!=='undefined'?globalThis:this);
