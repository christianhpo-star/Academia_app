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
  return w&&typeof w.key==='string'&&w.key.length<=500&&Number.isSafeInteger(w.modifiedAt)&&typeof w.localId==='string'&&w.localId.length<=200&&Number.isSafeInteger(w.savedAt)&&w.modifiedAt>=0&&w.savedAt>=0&&w.localId.length>0&&w.summary?.localId===w.localId&&w.summary.elapsedMs>0&&(w.summary.totalKcal===undefined||known(w.summary.totalKcal))&&
    (w.summary.distanceMeters>0||w.summary.elapsedPaceSecondsPerKm===null&&w.summary.elapsedSpeedKmh===null)&&['elapsedMs','activeCaloriesKcal','distanceMeters','elapsedPaceSecondsPerKm','elapsedSpeedKmh'].every(k=>known(w.summary[k]))&&
    ['recorded_only','session_interval','unknown'].includes(w.summary.distanceCoverage)&&['recorded_only','unknown'].includes(w.summary.activeCaloriesCoverage)&&
    (w.summary.heartRate===null||['minBpm','maxBpm','meanSampleBpm','sampleCount'].every(k=>known(w.summary.heartRate?.[k])))&&
    (w.summary.speed===null||['meanSampleKmh','maxKmh','sampleCount'].every(k=>known(w.summary.speed?.[k])));
}
function parse(raw){
  if(raw===null||raw===undefined)return blank();
  if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('archive_unavailable');
  const a=JSON.parse(raw);
  if(a?.version!==1||!Array.isArray(a.choices)||!Array.isArray(a.meals)||a.meals.some(m=>m?.origin!==SAMSUNG)||!Array.isArray(a.workouts)||a.workouts.length>5000||!a.workouts.every(validWorkout)||new Set(a.workouts.map(w=>JSON.stringify([w.key,w.modifiedAt,w.localId]))).size!==a.workouts.length||E.reviewMeals(a.meals,[],a.choices).error)throw Error('archive_unavailable');
  const keys=new Set(a.meals.map(key));
  const ids=(rows,valid)=>new Set(rows).size===rows.length&&rows.every(x=>typeof x==='string'&&x.length>0&&valid(x));
  if(a.choices.some(c=>!keys.has(c.key)||!c.token||c.keep==='group'&&
    (!ids(c.selected,k=>keys.has(k))||!ids(c.retained,()=>true))))throw Error('archive_unavailable');
  return a;
}
function create({plugin,host,storage,exclusive,allowed,canViewEnergy=()=>false,canViewShareDuration=()=>false,today,getState,render,confirmAction,saveFile,now=Date.now}){
  if(!E||!R||!plugin||!host||typeof host.getEnrichmentContext!=='function'||!storage||typeof exclusive!=='function')throw Error('enrichment_dependencies');
  let busy=false,epoch=0,version=0,snapshot=null,dailyEnergy=null,dailyActive=null,trainingTotals=null,status='',grants=null,mealPage=0,workoutPage=0;
  const live=()=>allowed()===true;
  const entries=()=>getState()?.nutrition?.entries||[];
  const current=(token,day)=>token===epoch&&live()&&today()===day;
  function invalidate(){epoch++;version++;snapshot=null;dailyEnergy=null;dailyActive=null;trainingTotals=null;status='';grants=null;mealPage=0;workoutPage=0;}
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
  function permittedArchive(a,p){
    return p&&(!(a.meals.length||a.choices.length)||p.nutrition===true)&&a.workouts.every(w=>p.exercise===true&&(w.summary.totalKcal==null||p.totalCalories===true)&&
      (!w.summary.heartRate||p.heartRate===true)&&(w.summary.activeCaloriesKcal===null||p.activeCalories===true)&&
      (w.summary.distanceMeters===null||p.distance===true)&&(!w.summary.speed||p.speed===true));
  }
  async function backup(token,day){
    const p=await permissions(token,day);if(!p)return fail('denied');
    const data=await lease(a=>permittedArchive(a,p)?{ok:true,archive:a}:fail('denied'));
    if(!data.ok)return data;
    if(!data.archive.meals.length&&!data.archive.workouts.length)return fail('empty');
    const text=JSON.stringify({type:'forja-hc5',version:1,archive:data.archive});
    if(new TextEncoder().encode(text).length>MAX_BYTES)return fail('too_large');
    const latest=await permissions(token,day);
    if(!current(token,day)||!permittedArchive(data.archive,latest))return fail('denied');
    const ok=await saveFile('forja-hc5-'+day+'.json',text,'application/json;charset=utf-8');
    return ok===true?{ok:true,message:'Cópia de saúde salva.'}:fail('save_failed');
  }
  function mergeRows(a,b,identity){
    const rows=new Map(a.map(x=>[identity(x),x]));
    for(const x of b){
      const k=identity(x);
      if(rows.has(k)&&JSON.stringify(rows.get(k))!==JSON.stringify(x))return null;
      rows.set(k,x);
    }
    return [...rows.values()];
  }
  async function restore(file,token,day){
    if(!file||file.size>MAX_BYTES)return fail('too_large');
    let incoming;
    try{
      const payload=JSON.parse(await file.text());
      if(payload?.type!=='forja-hc5'||payload.version!==1||!payload.archive)return fail('invalid_backup');
      incoming=parse(JSON.stringify(payload.archive));
      if(!incoming.meals.length&&!incoming.workouts.length)return fail('empty');
    }catch(_){return fail('invalid_backup');}
    if(!current(token,day))return fail('interrupted');
    const p=await permissions(token,day);if(!permittedArchive(incoming,p))return fail('denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day)||getState()?.nutrition?.draft)return fail('blocked');
      const meals=mergeRows(a.meals,incoming.meals,key),choices=mergeRows(a.choices,incoming.choices,x=>x.key);
      const workouts=mergeRows(a.workouts,incoming.workouts,w=>JSON.stringify([w.key,w.modifiedAt,w.localId]));
      if(!meals||!choices||!workouts)return fail('restore_conflict');
      const existing=new Set(a.meals.map(key));
      if(incoming.choices.some(c=>existing.has(c.key)&&!a.choices.some(old=>old.key===c.key)))return fail('restore_conflict');
      return commit({version:1,meals,choices,workouts},raw);
    });
    if(result?.ok&&current(token,day))await show(token,day);
    return result?.ok?{ok:true,message:'Cópia mesclada. Registros locais preservados.'}:result;
  }
  function handleFile(input){
    const file=input.files?.[0];input.value='';
    if(!file||busy||!live())return false;
    if(confirmAction('Mesclar a cópia de saúde? Se houver versões diferentes, nada será substituído.'))void run((t,d)=>restore(file,t,d));
    return true;
  }
  async function choose(index,keep,v,token,day,selection){
    if(!snapshot||version!==v||!snapshot.nutrition)return fail('stale_review');
    const d=snapshot.nutrition.decisions[index];if(!d)return fail('stale_review');
    const p=await permissions(token,day);if(!p?.nutrition)return fail('denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day)||getState()?.nutrition?.draft)return fail('blocked');
      if(JSON.stringify(a.choices)!==JSON.stringify(snapshot.choices))return fail('stale_review');
      const next=(selection?E.chooseGroup:E.chooseMeal)(a.meals,entries(),a.choices,{key:d.key,token:d.token,keep,confirmed:true,...selection});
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
    const total=after.totalCalories&&trainingTotals?.day===day?trainingTotals.entries.find(e=>e.key===key(s)&&e.start===s.start&&e.end===s.end)?.kcal:null;
    if(!batches.length&&total==null)return fail(incomplete?'partial':'denied');
    const result=await lease((a,raw)=>{
      if(!current(token,day))return fail('interrupted');
      const old=a.workouts.find(w=>w.key===key(s)&&w.modifiedAt===s.modifiedAt&&w.localId===match.local.id)?.summary;
      // Missing, partial or ungranted sources do not erase saved metrics.
      const summary={...out};
      if(total!=null||old?.totalKcal!=null)summary.totalKcal=total??old.totalKcal;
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
  const statuses={restore_conflict:'Cópia divergente. Nada foi substituído.',invalid_backup:'Arquivo incompatível.',empty:'Nenhuma observação para copiar.',too_large:'A cópia excede 5 MB.',save_failed:'A gravação da cópia não foi confirmada.',stale_or_ambiguous_review:'Os registros mudaram. Consulte novamente.',denied:'Permissão necessária.',unavailable:'Integração indisponível.',blocked:'Conclua a edição primeiro.',partial:'Leitura incompleta; registros anteriores preservados.',stale_review:'Os registros mudaram. Consulte novamente.',archive_unavailable:'Arquivo não pôde ser lido. Nenhum registro substituído.',archive_conflict:'O arquivo mudou; tente novamente.'};
  async function run(work){
    if(busy||!live())return;
    busy=true;status='';const token=epoch,day=today();render();
    try{const r=await work(token,day);if(current(token,day))status=r?.ok?(r.message||'Registros consultados. Cobertura integral não confirmada.'):statuses[r?.status]||'Operação não concluída; dados anteriores preservados.';}
    catch(_){if(current(token,day))status='Não foi possível concluir. Dados anteriores preservados.';}
    finally{busy=false;if(live())render();}
  }

  const groups=[
    ['Dia a dia',{steps:'Passos',activeCalories:'Calorias ativas',nutrition:'Alimentação'}],
    ['Treinos',{exercise:'Sessões de exercício',totalCalories:'Gasto total do dia e dos treinos',heartRate:'Batimentos',distance:'Distância',speed:'Velocidade'}],
    ['Corpo e descanso',{weight:'Peso',bodyFat:'Gordura corporal',basal:'Metabolismo basal',sleep:'Sono'}]
  ];
  // No preselected categories. Previously granted reads are informational only.
  function permissionPicker(){
    if(typeof plugin.connectSelected!=='function')return '';
    return '<details class="hc-subfold mt-12" data-hc-picker><summary>Gerenciar permissões</summary><div class="hc-subfold-body"><p class="small">Somente leitura. Para o gasto do dia, escolha Gasto total do dia e dos treinos.</p>'+
      groups.map(([label,options])=>'<fieldset class="hc-perm-group"><legend>'+label+'</legend>'+
        Object.entries(options).map(([key,text])=>grants?.[key]===true
          ?'<div class="hc-perm-switch-row is-granted"><span>'+text+'</span><span class="hc-perm-granted-end"><small>Ativo</small><span class="hc-toggle-pill is-on" role="img" aria-label="Permitido"></span></span></div>'
          :'<label class="hc-perm-switch-row"><span>'+text+'</span><input class="switch" type="checkbox" data-health-read="'+key+'"></label>').join('')+
        '</fieldset>').join('')+'<p class="small muted">Calorias dos treinos, batimentos, distância e velocidade precisam de sessões de exercício. Para retirar acesso, use o Health Connect.</p>'+
        button('selected','Autorizar seleção')+'</div></details>';
  }
  // Recheck actual grants after the Android dialog, including partial approval.
  async function connectSelection(btn){
    const box=btn.closest('[data-hc-picker]');
    const keys=Array.from(box.querySelectorAll('[data-health-read]:checked'),el=>el.dataset.healthRead);
    if(!keys.length){const hint=box.querySelector("p");hint.setAttribute("role","status");hint.textContent=box.querySelector("input")?"Escolha pelo menos um dado.":"Todas as leituras já estão permitidas.";box.querySelector("input")?.focus();return;}
    busy=true;btn.disabled=true;
    try{
      const result=await plugin.connectSelected(Object.fromEntries(keys.map(k=>[k,true])));
      if(!live()||root.document?.visibilityState==='hidden')return;
      const p=await permissions(epoch,today());
      if(!p||result?.status!=='available'){status='Não foi possível verificar o acesso. Tente novamente.';return;}
      const count=keys.filter(k=>p[k]===true).length;
      status=count===keys.length?'Acesso permitido. Use Atualizar agora.':count+' de '+keys.length+' permitidos. Você pode continuar assim.';
    }catch(_){status='Não foi possível solicitar acesso. Verifique o Health Connect.';}
    finally{busy=false;if(live()){render();root.document?.querySelector("[data-hc-picker] > summary")?.focus();}}
  }
  function renderSettings(parentUnified=true){
    let content='';
    if(live()&&snapshot?.day===today()){
      const s=snapshot;
      if(s.nutrition&&grants?.nutrition){
        const list=s.nutrition.decisions.map((d,i)=>({d,i})).filter(({d})=>!d.groupKey||d.groupKey===d.key);mealPage=Math.min(mealPage,Math.max(0,Math.ceil(list.length/5)-1));
        content+='<details data-hc3-private><summary>Alimentação do Samsung Health ('+list.length+')</summary>'+list.slice(mealPage*5,mealPage*5+5).map(({d,i})=>{
          const item=s.meals.find(x=>key(x)===d.key);const attrs='data-hc5-index="'+i+'" data-hc5-version="'+version+'"';
          if(d.groupKey){
            const g=s.nutrition.groups.find(x=>x.key===d.key);
            const option=(type,n,on,label)=>'<label style="display:flex;min-height:44px;align-items:center;gap:8px;overflow-wrap:anywhere"><input style="width:auto" type="checkbox" data-choice="'+type+'" value="'+n+'" '+(on?'checked':'')+'>'+esc(label)+'</label>';
            const localRows=g.ids.map((id,n)=>{
              const e=entries().find(x=>x.id===id);
              return e?option('local',n,g.retained.includes(id),'FORJA · '+(e.time||mealNames[e.mealType])+' · '+e.items.map(x=>x.label).join(', ')):'';
            }).join('');
            const remote=g.keys.map((k,n)=>{
              const m=s.meals.find(x=>key(x)===k);
              const time=new Date(m.start+m.startOffset*60000).toISOString().slice(11,16);
              return option('external',n,g.selected.includes(k),'Samsung · '+time+' · '+(m.name||mealNames[m.mealType])+(m.nutrients.energyKcal===null?'':' · '+fmt(m.nutrients.energyKcal)+' kcal'));
            }).join('');
            return '<fieldset style="min-width:0"><legend>'+esc(g.day)+' · '+(g.resolved?'Escolha salva':'Conferir registros')+'</legend><p class="small">Marque o que deve entrar no diário. Cada item marcado será somado.</p>'+localRows+remote+button('group','Confirmar seleção',attrs)+'</fieldset>';
          }
          const local=entries().find(e=>e.id===d.localIds[0]);
          const kcal=local?root.ForjaNutrition.recordedBreakdown([local],local.date).totals.energyKcal:null;
          const label=d.action==='import_observation'||d.action==='prefer_external'?'Samsung Health no diário':d.action==='prefer_local'?'FORJA selecionado':d.action==='review_conflict'?'Confira a versão':'Revisão necessária';
          return '<div class="callout"><strong>'+esc(item.name||mealNames[item.mealType]||'Refeição')+'</strong><p class="small">'+esc(d.day||'Data não confirmada')+' · '+(item.nutrients.energyKcal===null?'Energia não informada':fmt(item.nutrients.energyKcal)+' kcal')+'</p><p class="small muted">'+esc(label)+'</p>'+(local&&d.localIds.length===1&&['review_conflict','prefer_external','prefer_local'].includes(d.action)?'<p class="small">FORJA: '+esc(local.items.map(i=>i.label).join(', '))+(kcal==null?' · Energia não informada':' · '+fmt(kcal)+' kcal')+'</p>'+button('keep-local','Usar FORJA',attrs)+button('keep-external','Usar Samsung Health',attrs):'')+'</div>';
        }).join('')+(mealPage>0?button('meal-prev','Anteriores'):'')+(list.length>(mealPage+1)*5?button('meal-next','Próximas'):'')+'</details>';
      }
      if(grants?.exercise){workoutPage=Math.min(workoutPage,Math.max(0,Math.ceil(s.workouts.length/5)-1));content+='<details data-hc3-private><summary>Treinos vinculados ('+s.workouts.length+')</summary>'+s.workouts.slice(workoutPage*5,workoutPage*5+5).map((x,i)=>{i+=workoutPage*5;
        const q=x.saved?.summary,attrs='data-hc5-index="'+i+'" data-hc5-version="'+version+'"';
        return '<div class="callout"><strong>'+esc(x.local.day)+' · '+esc(x.local.kind==='strength'?'Musculação':x.local.kind==='martial_arts'?'Muay Thai (Artes marciais)':'Cardio')+'</strong><p class="small">'+fmt((x.source.end-x.source.start)/60000)+' min registrados</p>'+(q?'<p class="small muted">Métricas salvas · cobertura não confirmada</p><ul class="mini-list">'+(grants.heartRate&&q.heartRate?'<li>FC média das amostras: '+fmt(q.heartRate.meanSampleBpm)+' bpm · máxima '+fmt(q.heartRate.maxBpm)+' bpm</li>':'')+(grants.activeCalories&&q.activeCaloriesKcal!==null?'<li>Calorias ativas registradas: '+fmt(q.activeCaloriesKcal)+' kcal</li>':'')+(grants.distance&&q.distanceMeters!==null?'<li>Distância registrada: '+fmt(q.distanceMeters/1000)+' km</li>':'')+(grants.distance&&q.elapsedPaceSecondsPerKm!==null?'<li>Ritmo decorrido: '+pace(q.elapsedPaceSecondsPerKm)+' · '+fmt(q.elapsedSpeedKmh)+' km/h</li>':'')+(grants.speed&&q.speed?'<li>Velocidade média das amostras: '+fmt(q.speed.meanSampleKmh)+' km/h</li>':'')+'</ul>':'')+button('workout','Atualizar métricas deste treino',attrs)+'</div>';
      }).join('')+(workoutPage>0?button('workout-prev','Anteriores'):'')+(s.workouts.length>(workoutPage+1)*5?button('workout-next','Próximas'):'')+'</details>';}
    }
    const permRows=types.map(k=>{
      const on=grants?.[k]===true;
      return '<div class="hc-toggle-row"><span>'+esc(labels[k])+'</span>'+
        (on?'<span class="pill green hc-perm-active">✓ Ativa</span>':button('connect','Ativar','data-hc5-kind="'+k+'"'))+
        '</div>';
    }).join('');
    return '<div class="hc-enrichment-group">'+(busy||status?'<p class="small hc-status-line" role="status">'+esc(busy?'Consultando…':status)+'</p>':'')+
      (typeof plugin.connectSelected==='function'?'':'<details class="hc-subfold"><summary><span>Permissões de métricas e alimentação</span></summary><div class="hc-subfold-body"><div class="hc-perm-list">'+
      permRows+
      '</div></div></details>')+
      '<details class="hc-subfold"><summary><span>Métricas e refeições do Samsung</span></summary><div class="hc-subfold-body">'+
      '<div class="hc-hub-actions mb-8">'+(!parentUnified?button('nutrition-sync','Sincronizar alimentação'):'')+button('consult','Consultar salvas')+'</div>'+content+'</div></details>'+
      '<details class="hc-subfold"><summary><span>Cópia de métricas (opcional)</span></summary><div class="hc-subfold-body"><p class="tiny muted mb-8">Arquivo local separado com dados de saúde.</p><div class="hc-hub-actions">'+button('backup','Salvar cópia')+button('restore','Mesclar cópia')+'</div><input type="file" data-hc3-file data-hc5-file hidden accept=".json,application/json"></div></details></div>';
  }
  function handleAction(btn){
    const a=btn.dataset.cp4Action||'';if(!a.startsWith('hc5-'))return false;
    if(busy||!live())return true;
    if(a==='hc5-selected'){void connectSelection(btn);return true;}
    const index=Number(btn.dataset.hc5Index),v=Number(btn.dataset.hc5Version),kind=btn.dataset.hc5Kind;
    if(a==='hc5-backup'&&confirmAction('Salvar dados de saúde e refeições comparadas em arquivo local sem criptografia?'))void run(backup);
    else if(a==='hc5-restore')btn.closest('details')?.querySelector('[data-hc5-file]')?.click();
    else if(a==='hc5-group'&&v===version){
      const d=snapshot?.nutrition?.decisions[index],g=snapshot?.nutrition?.groups.find(x=>x.key===d?.key);
      if(!g)return true;
      const selected=[],retained=[];
      for(const el of btn.closest('fieldset').querySelectorAll('input:checked')){
        if(el.dataset.choice==='local')retained.push(g.ids[Number(el.value)]);else selected.push(g.keys[Number(el.value)]);
      }
      if(!selected.length&&retained.length!==g.ids.length){status='Mantenha os registros locais ou selecione uma versão do Samsung.';render();return true;}
      if(confirmAction('Somar '+retained.length+' registro(s) do FORJA e '+selected.length+' do Samsung? Os demais ficarão fora do total.'))void run((t,day)=>choose(index,'group',v,t,day,{selected,retained}));
    }
    else if(a==='hc5-consult')void run(show);
    else if(a==='hc5-nutrition-sync')void run(syncNutrition);
    else if(['hc5-meal-prev','hc5-meal-next','hc5-workout-prev','hc5-workout-next'].includes(a)){if(a.includes('meal'))mealPage=Math.max(0,mealPage+(a.endsWith('next')?1:-1));else workoutPage=Math.max(0,workoutPage+(a.endsWith('next')?1:-1));version++;render();}
    else if(a==='hc5-connect'&&types.includes(kind)&&confirmAction('Permitir somente leitura de '+labels[kind]+'?'))void run(async(t,d)=>{await plugin.connect({kind});return current(t,d)?await show(t,d):fail('interrupted');});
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
  // Expose only metrics the current foreground view may display. The summary
  // never combines an attached cardio interval with the strength session.
  function sessionSummary(id,day){
    const full=live();
    if((!full&&canViewShareDuration(id,day)!==true)||!grants?.exercise||snapshot?.day!==today()||root.document?.visibilityState==='hidden')return null;
    const row=snapshot.workouts.find(x=>x.local.id===id&&x.local.day===day);
    if(!row)return null;
    const minutes=Math.round((row.source.end-row.source.start)/60000);
    if(!full)return {minutes};
    const q=row.saved?.summary;
    return {minutes,
      kcal:grants.totalCalories?q?.totalKcal:null,
      bpm:grants.heartRate?q?.heartRate?.meanSampleBpm:null};
  }
  function historyMetrics(id,day){
    if(!live())return '';
    return metricCard(id,day)+(id.startsWith('workout:')?metricCard('cardio:'+id.slice(8),day):'');
  }
  function metricCard(id,day){
    if(!grants?.exercise||snapshot?.day!==today()||root.document?.visibilityState==='hidden')return '';
    const x=snapshot.workouts.find(w=>w.local.id===id&&w.local.day===day);
    if(!x)return '';
    const q=x.saved?.summary,tiles=[[fmt((x.source.end-x.source.start)/60000)+' min','Duração']];
    if(grants.totalCalories&&q?.totalKcal!=null)tiles.push([fmt(q.totalKcal)+' kcal','Gasto total']);
    if(grants.activeCalories&&q?.activeCaloriesKcal!=null)tiles.push([fmt(q.activeCaloriesKcal)+' kcal','Calorias ativas']);
    if(grants.heartRate&&q?.heartRate)tiles.push([fmt(q.heartRate.meanSampleBpm)+' bpm','FC média'],[fmt(q.heartRate.maxBpm)+' bpm','FC máxima']);
    if(grants.distance&&q?.distanceMeters!=null)tiles.push([fmt(q.distanceMeters/1000)+' km','Distância']);
    if(grants.distance&&q?.elapsedPaceSecondsPerKm!=null)tiles.push([pace(q.elapsedPaceSecondsPerKm),'Ritmo decorrido'],[fmt(q.elapsedSpeedKmh)+' km/h','Velocidade no intervalo']);
    if(grants.speed&&q?.speed)tiles.push([fmt(q.speed.meanSampleKmh)+' km/h','Velocidade média']);
    return '<section data-hc3-private class="callout forja-sensor-summary"><strong>Samsung Health'+(id.startsWith('cardio:')?' · Cardio':'')+'</strong><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,118px),1fr));gap:8px;margin-top:8px">'+tiles.map(([val,lbl])=>'<div class="callout" style="padding:8px 10px;overflow-wrap:anywhere"><strong style="display:block;font-size:15px">'+esc(val)+'</strong><small class="muted">'+esc(lbl)+'</small></div>').join('')+'</div></section>';
  }

  // A watch may send total energy instead of active energy. Match only a unique
  // Samsung session for the same interval. Persist only linked totals, never add them to the day.
  async function syncTrainingTotals(token,day){
    trainingTotals=null;
    if(!grants?.exercise||!grants?.totalCalories)return;
    const midnight=new Date(day+'T00:00:00'),end=now();
    const start=midnight.setDate(midnight.getDate()-27);
    if(!Number.isFinite(start)||end<=start)return;
    try{
      const ctx=await host.getEnrichmentContext(day);
      if(!ctx?.ok||!current(token,day))return;
      const ignored=new Set((ctx.review?.ignored||[]).map(key));
      const sessions=ctx.items.filter(x=>!ignored.has(key(x))&&x.status==='live'&&x.origin===SAMSUNG&&x.start>=start&&x.end<=end);
      if(!sessions.length)return;
      const b=await plugin.read({kind:'totalCalories',sessionHistory:true,origin:SAMSUNG,start,end,sessionKey:'history:'+day,sessionModifiedAt:end});
      if(!current(token,day)||b?.status!=='ok'||b.origin!==SAMSUNG||!Array.isArray(b.rows))return;
      const same=(a,b)=>Math.abs(a.start-b.start)<1000&&Math.abs(a.end-b.end)<1000;
      const entries=[];
      for(const session of sessions){
        const hits=b.rows.filter(r=>r.origin===SAMSUNG&&same(session,r));
        if(hits.length!==1||sessions.filter(x=>same(x,hits[0])).length!==1)continue;
        const kcal=hits[0].kcal;
        if(!Number.isFinite(kcal)||kcal<=0)continue;
        const title=session.kind==='strength'?'Musculação':session.kind==='cardio'?'Cardio':session.kind==='martial_arts'?'Artes marciais':'Treino';
        entries.push({key:key(session),title,kcal,start:session.start,end:session.end});
      }
      trainingTotals={day,entries:entries.sort((a,b)=>b.start-a.start)};
    }catch(_){ /* Optional watch data must not block the active total. */ }
  }
  // Use complete, non-overlapping session intervals only. Never scale partial
  // energy to fill missing sessions, and never include resting energy for the week.
  function weeklyEnergy(week){
    if(!live()||!grants?.exercise||!grants.totalCalories||trainingTotals?.day!==today()||
       root.document?.visibilityState==='hidden'||!week?.window)return null;
    const {start,end}=week.window;
    const rows=trainingTotals.entries.filter(x=>x.start>=start&&x.end<=end);
    const unique=rows.filter(x=>!rows.some(y=>x!==y&&x.start<y.end&&x.end>y.start));
    return {count:unique.length,kcal:unique.length?Math.round(unique.reduce((a,x)=>a+x.kcal,0)):null};
  }
  function renderTrainingTotals(day,actionFor=()=>'',renderStats){
    if(!live()||!grants?.exercise||!grants?.totalCalories||trainingTotals?.day!==day||!trainingTotals.entries.length||root.document?.visibilityState==='hidden')return '';
    const clock=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    const rows=trainingTotals.entries.filter(x=>x.start>=new Date(day+'T00:00:00').getTime());
    if(!rows.length)return '';
    const minutes=Math.round(rows.reduce((n,x)=>n+x.end-x.start,0)/60000);
    const overlap=rows.some((x,i)=>i&&x.end>rows[i-1].start);
    const kcal=rows.reduce((n,x)=>n+x.kcal,0);
    const summary=overlap?'Horários sobrepostos':minutes+' min · '+fmt(kcal)+' kcal';
    const stats=x=>{
      const match=snapshot?.workouts.find(w=>key(w.source)===x.key);
      return renderStats?.({id:match?.local.id,minutes:Math.round((x.end-x.start)/60000),kcal:x.kcal,
        bpm:match?sessionSummary(match.local.id,day)?.bpm:null})||'';
    };
    const heading=renderStats&&!overlap?renderStats({sessions:rows.length,minutes,kcal}):
      '<strong>'+rows.length+(rows.length===1?' treino':' treinos')+'</strong><span>'+summary+'</span>';
    return '<details data-hc3-private class="home-energy-drawer watch-summary"><summary>'+heading+'</summary><ul class="watch-totals">'+
      rows.map(x=>'<li><span>'+x.title+' · '+clock(x.start)+'–'+clock(x.end)+'</span>'+(stats(x)||'<strong>'+esc(fmt(x.kcal))+' kcal</strong>')+actionFor(x.key)+'</li>').join('')+
      '</ul><p class="tiny muted mb-0">Samsung Health · O gasto dos treinos não é somado novamente ao total diário.</p></details>';
  }
  async function syncDailyCalories(token,day){
    if(!grants?.activeCalories&&!grants?.totalCalories)return;
    const parts=String(day||'').split('-').map(Number);
    if(parts.length!==3||parts.some(n=>!Number.isInteger(n)))return;
    const startOfDay=new Date(parts[0],parts[1]-1,parts[2],0,0,0,0).getTime();
    const endMs=Math.min(now(),startOfDay+86400000-1);
    if(!Number.isFinite(startOfDay)||endMs<=startOfDay)return;
    // Platform total is the only source for the headline. Never add active or watch energy.
    dailyEnergy=null;dailyActive=null;
    if(grants.totalCalories){
      try{
        const result=await plugin.read({kind:'totalCalories',aggregateDay:true,start:startOfDay,end:endMs,sessionKey:'daily:'+day,sessionModifiedAt:endMs});
        if(current(token,day)&&result?.status==='ok'&&Number.isFinite(result.totalKcal)&&result.totalKcal>0)
          dailyEnergy={day,totalKcal:result.totalKcal,readAt:now()};
      }catch(_){ /* Keep activity-only details available. */ }
    }
    if(!current(token,day)||!grants.activeCalories)return;
    try{
      const b=await plugin.read({kind:'activeCalories',start:startOfDay,end:endMs,sessionKey:'daily:'+day,sessionModifiedAt:endMs});
      if(!current(token,day)||b?.status!=='ok')return;
      if(Object.hasOwn(b,'totalKcal')){
        dailyActive=Number.isFinite(b.totalKcal)&&b.totalKcal>=0?{day,totalKcal:b.totalKcal,aggregate:true,readAt:now()}:null;
        return;
      }
      if(!Array.isArray(b.rows))return;
      const seen=new Set();let total=0;
      for(const r of b.rows){
        const id=r?.recordId?String(r.recordId):`${r?.start}:${r?.end}:${r?.kcal}`;
        if(seen.has(id))continue;seen.add(id);
        const kcal=Number(r?.kcal);
        if(Number.isFinite(kcal)&&kcal>0)total+=kcal;
      }
      dailyActive={day,totalKcal:Math.round(total*10)/10,readAt:now()};
    }catch(_){}
  }
  function dailyEnergySummary(day){
    if(root.document?.visibilityState==='hidden'||(!live()&&canViewEnergy()!==true))return null;
    if(grants?.totalCalories&&dailyEnergy?.day===day){
      const totalKcal=dailyEnergy.totalKcal;
      const active=grants.activeCalories&&dailyActive?.day===day?dailyActive.totalKcal:null;
      return {day,totalKcal,fullDay:true,readAt:dailyEnergy.readAt,
        activeKcal:active!=null&&active<=totalKcal?active:null,items:[{id:'total',label:'Gasto total · Health Connect',kcal:totalKcal}]};
    }
    if(!grants?.activeCalories)return null;
    const seen=new Set(),items=[];
    let workoutTotal=0;
    if(grants.exercise&&snapshot?.day===day){
      for(const x of snapshot.workouts||[]){
        if(x?.local?.day!==day)continue;
        const kcal=x.saved?.summary?.activeCaloriesKcal;
        if(!Number.isFinite(kcal)||kcal<=0)continue;
        const extKey=x.source?.origin&&x.source?.recordId?JSON.stringify([x.source.origin,x.source.recordId]):String(x.local.id);
        if(seen.has(extKey))continue;
        seen.add(extKey);
        const isCardio=String(x.local.id||'').startsWith('cardio:');
        const kindLabel=isCardio?'Cardio':x.local.kind==='martial_arts'?'Muay Thai':x.local.kind==='strength'?'Musculação':x.local.kind==='cardio'?'Cardio':'Atividade';
        const mins=Number.isFinite(x.source?.end)&&Number.isFinite(x.source?.start)&&x.source.end>x.source.start?Math.round((x.source.end-x.source.start)/60000):null;
        workoutTotal+=kcal;
        items.push({id:x.local.id,label:kindLabel,kcal,minutes:mins});
      }
    }
    const activeTotal=dailyActive?.day===day&&Number.isFinite(dailyActive.totalKcal)?dailyActive.totalKcal:0;
    // A platform total already includes activity. Never add linked sessions to it.
    const aggregated=dailyActive?.day===day&&dailyActive.aggregate;
    if(aggregated&&activeTotal<workoutTotal){items.length=0;workoutTotal=0;}
    const total=aggregated?activeTotal:Math.max(workoutTotal,activeTotal);
    const rest=Math.round((total-workoutTotal)*10)/10;
    if(rest>0)items.push({id:'daily-active',label:aggregated?'Atividade diária (Health Connect)':'Atividade diária (Samsung Health)',kcal:rest,minutes:null});
    return total>0&&items.length?{day,totalKcal:Math.round(total*10)/10,items,readAt:dailyActive?.day===day?dailyActive.readAt:null}:null;
  }
  function renderDailyEnergy(day){
    const summary=dailyEnergySummary(day);
    if(!summary)return '';
    if(summary.fullDay)return '<details class="home-energy-sessions" data-hc3-private><summary>Gasto total estimado · '+esc(fmt(summary.totalKcal))+' kcal</summary><p>Health Connect · repouso e atividade desde a meia-noite.</p></details>';
    const flame='<span class="fi-badge is-amber" aria-hidden="true"><svg class="fi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></span>';
    const rows=summary.items.map(it=>`<li><span>${esc(it.label)}${it.minutes?` · ${fmt(it.minutes)} min`:''}</span><strong>${esc(fmt(it.kcal))} kcal</strong></li>`).join('');
    return `<details class="home-energy-sessions" data-hc3-private aria-label="Calorias gastas por sessão hoje"><summary><span class="home-row-head">${flame}<span><strong>Gasto por sessão</strong><small>${esc(fmt(summary.totalKcal))} kcal ativas · ${summary.items.length} ${summary.items.length===1?'sessão':'sessões'} · Health Connect</small></span></span><span class="home-energy-chevron" aria-hidden="true">⌄</span></summary><div class="home-energy-body"><ul class="mini-list">${rows}</ul><p class="tiny muted mb-0 mt-8">Calorias ativas observadas pelo Health Connect. Não altera automaticamente a meta alimentar.</p></div></details>`;
  }
  return Object.freeze({weeklyEnergy,sessionSummary,renderTrainingTotals,permissionPicker,diaryProjection,historyMetrics,dailyEnergySummary,renderDailyEnergy,renderSettings,handleAction,handleFile,invalidate,syncNutrition:()=>run(syncNutrition),refreshEnergy:async()=>{
    const t=epoch,d=today();
    if(!busy&&live()&&await permissions(t,d))await syncDailyCalories(t,d);
  },syncFromParent:async({reuseEnergy=false}={})=>{if(busy||!live())return fail('busy');busy=true;try{const t=epoch,d=today();
    // Today's total does not depend on a successful meal or session import.
    if(await permissions(t,d)&&(!reuseEnergy||!dailyEnergySummary(d)))await syncDailyCalories(t,d);
    if(!current(t,d))return fail('interrupted');
    await syncTrainingTotals(t,d);
    if(!current(t,d))return fail('interrupted');
    const r=await syncNutrition(t,d);
    if(current(t,d)&&!snapshot)await show(t,d);
    if(current(t,d)&&grants?.exercise&&snapshot?.workouts?.length){
      // Refreshing one session rebuilds the view. Resolve the next one by
      // stable IDs, never by object identity or by the old list position.
      const targets=snapshot.workouts.filter(w=>w.local.day<=d&&(
        (!w.saved&&grants.exercise)||
        (w.local.day===d&&(
        (grants.totalCalories&&w.saved?.summary?.totalKcal==null)||
        (grants.heartRate&&!w.saved?.summary?.heartRate)||
        (grants.activeCalories&&w.saved?.summary?.activeCaloriesKcal==null)))||
        (grants.totalCalories&&w.saved?.summary?.totalKcal==null&&trainingTotals?.entries.some(x=>x.key===key(w.source)))
      )).sort((a,b)=>b.source.start-a.source.start);
      for(const w of targets){
        if(!current(t,d))break;
        const idx=snapshot?.workouts.findIndex(x=>x.local.id===w.local.id&&key(x.source)===key(w.source));
        if(idx==null||idx<0)continue;
        try{await syncWorkout(idx,version,t,d);}catch(_){ /* Retain any previous metrics. */ }
      }
    }
    return r;
  }finally{busy=false;}},isBusy:()=>busy});
}
root.ForjaHealthEnrichmentUI={create,KEY};
if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaHealthEnrichmentUI;
})(typeof globalThis!=='undefined'?globalThis:this);
