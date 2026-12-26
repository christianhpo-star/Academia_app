/* FORJA: read-only presentation of recorded muscular work. */
(function installMuscleMap(root){
  'use strict';
  const H=typeof module!=='undefined'&&module.exports?require('./muscle-history.js'):root.ForjaMuscleHistory;
  const B=typeof module!=='undefined'&&module.exports?require('./muscle-body.js'):root.ForjaMuscleBody;
  const CARDIO=typeof module!=='undefined'&&module.exports?require('./cardio.js'):root.ForjaCardio;
  const MUAY=typeof module!=='undefined'&&module.exports?require('./muay.js'):root.AcademiaMuay;
  const SETS=typeof module!=='undefined'&&module.exports?require('./training-sets.js'):root.ForjaTrainingSets;
  const DOSE=typeof module!=='undefined'&&module.exports?require('./dose.js'):root.ForjaDose;
  const ANATOMY_MOD=typeof module!=='undefined'&&module.exports?require('./exercise-anatomy.js'):root.ForjaExerciseAnatomy;
  const MUAY_SHARED_EXERCISES=Object.freeze({
    plank:'prancha-frontal',
    'side-plank':'prancha-lateral',
    'dead-bug':'dead-bug',
    'bird-dog':'bird-dog',
    bridge:'ponte-gluteo',
    calf:'panturrilha-unilateral-pe',
    'reverse-lunge':'passada-reversa'
  });
  const muayDoseAdapter=()=>{
    const base=root.ForjaDose||DOSE;
    if(!base)return undefined;
    return {
      ...base,
      workSets(entry){
        const sets=Array.isArray(entry?.sets)?entry.sets:[];
        if(sets.some(s=>s?.fromMuay===true))
          return sets.filter(s=>s&&s.fromMuay===true&&!s.warmup&&Number(s.reps)>0);
        return base.workSets(entry);
      }
    };
  };
  function muayCoreSessions(state,day,days){
    const muayList=Array.isArray(state?.muay?.sessions)?state.muay.sessions:[];
    if(!muayList.length)return {sessions:[],byId:{}};
    const baseDose=root.ForjaDose||DOSE;
    const anatomy=root.ForjaExerciseAnatomy||ANATOMY_MOD;
    const strengthLogged=new Set();
    for(const s of state?.sessions||[]){
      if(typeof s?.day!=='string')continue;
      const skipped=new Set((Array.isArray(s.skipped)?s.skipped:[]).map(x=>typeof x==='string'?x:x?.id));
      for(const e of s.entries||[]){
        if(!e?.id||e.skipped===true||e.status==='skipped'||skipped.has(e.id))continue;
        if(Object.hasOwn(e,'sideSeries')||(baseDose?.workSets?baseDose.workSets(e).length>0:(e.sets||[]).some(x=>x&&!x.warmup&&Number(x.reps)>0)))
          strengthLogged.add(s.day+'|'+e.id);
      }
    }
    const sessions=[],byId={},seenIds=new Set();
    for(const [idx,s] of muayList.entries()){
      if(!s||typeof s.day!=='string')continue;
      const age=baseDose?.dayAge?baseDose.dayAge(day,s.day):NaN;
      if(!Number.isFinite(age)||age<0||age>=days)continue;
      const stable=typeof s.id==='string'&&s.id.trim()?s.id:'row:'+idx;
      if(seenIds.has(stable))continue;
      seenIds.add(stable);
      const entries=[];
      for(const a of Array.isArray(s.activities)?s.activities:[]){
        const drillId=a?.homeDrillId;
        if(!drillId||!Object.hasOwn(MUAY_SHARED_EXERCISES,drillId))continue;
        const canonicalId=MUAY_SHARED_EXERCISES[drillId];
        if(strengthLogged.has(s.day+'|'+canonicalId))continue;
        const setCount=Math.floor(Number(a.sets));
        const qty=Math.round(Number(a.quantity));
        if(!Number.isFinite(setCount)||setCount<1||!Number.isFinite(qty)||qty<=0)continue;
        const count=Math.min(30,setCount);
        const sets=Array.from({length:count},()=>({load:0,reps:qty,warmup:false,fromMuay:true}));
        entries.push({id:canonicalId,sets,fromMuay:true});
        const profile=anatomy?.describe?.(canonicalId);
        const direct=[...new Set(profile?.main||[])];
        const indirect=[...new Set(profile?.assist||[])].filter(id=>!direct.includes(id));
        for(const r of direct)byId[r]=(byId[r]||0)+count;
        for(const r of indirect)byId[r]=(byId[r]||0)+0.5*count;
      }
      if(entries.length)sessions.push({id:'muay-core:'+stable,day:s.day,entries,fromMuay:true});
    }
    return {sessions,byId};
  }
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=value=>Number(value||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
  const date=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)?day.slice(8)+'/'+day.slice(5,7):'—';
  const stairPace=pace=>pace&&CARDIO?.paceLabel?.({type:'escada',...pace})||'';
  const LEVELS=['Sem registro','Menor volume','Intermediário','Maior volume'];
  const EXPAND_CHEVRON='<span class="nd-chevron" aria-hidden="true"><svg class="fi fi-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="4.25" fill="currentColor" fill-opacity="0.22"/><path d="M8.75 9.5L12 6.25L15.25 9.5"/><path d="M8.75 14.5L12 17.75L15.25 14.5"/></svg></span>';
  const validDays=days=>[7,30,90].includes(Number(days))?Number(days):30;
  function model(state,day,days=30){
    const w=validDays(days);
    const core=muayCoreSessions(state,day,w);
    const strengthSessions=core.sessions.length?[...(state?.sessions||[]),...core.sessions]:(state?.sessions||[]);
    const strength=H.analyze({strengthSessions,today:day,days:w,dose:core.sessions.length?muayDoseAdapter():undefined});
    const muay=MUAY?.exposure?.(state?.muay?.sessions||[],day,w)||null;
    return {...strength,muay,muayCore:{sessions:core.sessions.length,byId:core.byId}};
  }
  const shiftDay=(day,offset)=>new Date(Date.parse(day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
  const median=values=>{const a=values.slice().sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
  // Do not join a scalar series across a recorded change of equipment, unit
  // or execution. Historical entries without metadata remain explicitly provisional.
  function loadReview(sessions,ids,start,end){
    const blocked=new Set(),contexts=new Map(),units=Object.create(null),unverified=new Set();
    for(const session of sessions||[]){
      const skipped=new Set((Array.isArray(session?.skipped)?session.skipped:[]).map(x=>typeof x==='string'?x:x?.id));
      for(const entry of Array.isArray(session?.entries)?session.entries:[]){
        if(!ids.has(entry?.id))continue;
        if(Object.hasOwn(entry,'sideSeries')){blocked.add(entry.id);continue;}
        if(typeof session.day!=='string'||session.day<start||session.day>end||entry.skipped===true||entry.status==='skipped'||skipped.has(entry.id)||!SETS.workSets(entry).length)continue;
        if(entry.assistance===true||entry.loadDirection==='decrease'||(entry.unit!=null&&entry.unit!==''&&!['kg','kg/halter'].includes(entry.unit))){blocked.add(entry.id);continue;}
        const unit=['kg','kg/halter'].includes(entry.unit)?entry.unit:null;
        const variant=typeof entry.variant==='string'&&entry.variant.trim()?entry.variant:null;
        const signature=JSON.stringify([unit,variant]);
        if(contexts.has(entry.id)&&contexts.get(entry.id)!==signature)blocked.add(entry.id);
        contexts.set(entry.id,signature);
        if(unit)units[entry.id]=unit;
        if(!unit||!variant)unverified.add(entry.id);
      }
    }
    return {allowed:new Set([...ids].filter(id=>!blocked.has(id))),blocked:[...blocked],units,unverified:[...unverified].filter(id=>!blocked.has(id))};
  }
  function sideCoverageMarkup(data,state,open=false){
    const observations=Array.isArray(data.sideObservations)?data.sideObservations:[];
    if(!observations.length&&!data.sideCoveragePartial)return '';
    const names=new Map((state?.exercises||[]).map(ex=>[ex.id,ex.name]));
    const groups=new Map();
    for(const x of observations){
      const key=JSON.stringify([x.exerciseId,x.sideMeaning]);
      const row=groups.get(key)||{id:x.exerciseId,meaning:x.sideMeaning,left:0,right:0,complete:0,partial:0};
      row.left+=x.workSetsBySide.left;row.right+=x.workSetsBySide.right;row.complete+=x.completePairs;row.partial+=x.partialPairs;groups.set(key,row);
    }
    const labels=meaning=>meaning==='direction'?['Direção esquerda','Direção direita']:meaning==='alternating'?['Referência esquerda','Referência direita']:['Esquerdo','Direito'];
    const note=data.sideCoveragePartial?'<p class="muscle-map-coverage" role="status"><strong>Mapa parcial.</strong> '+
      (data.partialPairs?fmt(data.partialPairs)+' par(es) parcial(is) registrados fora da escala simétrica. ':'')+
      (data.invalidSideEntries?fmt(data.invalidSideEntries)+' registro(s) por lado precisam de revisão. ':'')+
      'Sem cor de volume não significa ausência de treino.</p>':'';
    return note+(groups.size?'<details class="muscle-map-breakdown muscle-map-side-records"'+(open?' open':'')+'><summary>Registros por lado · '+groups.size+' exercício(s)</summary><ul class="muscle-map-exercises">'+
      [...groups.values()].map(row=>{const [l,r]=labels(row.meaning);return '<li><div><strong>'+escape(names.get(row.id)||row.id)+'</strong><br><small>'+escape(l)+': '+fmt(row.left)+' · '+escape(r)+': '+fmt(row.right)+'</small></div><small>'+fmt(row.complete)+' completos · '+fmt(row.partial)+' parciais</small></li>';}).join('')+
      '</ul><p class="muscle-map-last">Contagens de execução, não estimativas de força ou ativação de cada lado.</p></details>':'');
  }
  // Same exercise, same repetitions: one maximum recorded load per civil day.
  // No mixing bodyweight/timed movements or assistance with external resistance.
  function dailyLoads(sessions,start,end,ids){
    const result=new Map(),seen=new Set();
    for(const session of sessions||[]){
      if(typeof session?.day!=='string'||session.day<start||session.day>end)continue;
      if(session.id&&seen.has(session.id))continue;
      if(session.id)seen.add(session.id);
      const skipped=new Set((session.skipped||[]).map(x=>typeof x==='string'?x:x?.id));
      for(const entry of session.entries||[]){
        if(!ids.has(entry?.id)||entry.skipped===true||entry.status==='skipped'||skipped.has(entry.id)||
          SETS.allowsZero(entry)||SETS.isTimed(entry)||/^graviton(?:-|$)/i.test(entry.id))continue;
        for(const set of SETS.workSets(entry)){
          if(SETS.paired(set))continue;
        const reps=Number(set.reps),load=Number(set.load);
          if(reps>12||load<=0)continue;
          if(!result.has(entry.id))result.set(entry.id,new Map());
          const byRep=result.get(entry.id);
          if(!byRep.has(reps))byRep.set(reps,new Map());
          const dates=byRep.get(reps);dates.set(session.day,Math.max(dates.get(session.day)||0,load));
        }
      }
    }
    return result;
  }
  function regionProgress(state,day,days,id,current=null){
    const now=current||model(state,day,days),row=now.byId[id];
    if(!now.validToday||!row)return null;
    const previous=H.analyze({strengthSessions:state?.sessions||[],today:shiftDay(day,-now.days),days:now.days});
    const old=previous.byId[id];
    const ids=new Set(row.exercises.filter(e=>e.directSets>0).map(e=>e.id));
    const review=loadReview(state?.sessions,ids,previous.startDay,now.endDay);
    const before=dailyLoads(state?.sessions,previous.startDay,previous.endDay,review.allowed);
    const after=dailyLoads(state?.sessions,now.startDay,now.endDay,review.allowed);
    const comparisons=[];
    for(const [exerciseId,repMap] of before){
      const newer=after.get(exerciseId);if(!newer)continue;
      const common=[...repMap].filter(([reps,dates])=>dates.size>=2&&newer.get(reps)?.size>=2)
        .map(([reps,dates])=>({reps,prior:dates,recent:newer.get(reps)}))
        .sort((a,b)=>Math.min(b.prior.size,b.recent.size)-Math.min(a.prior.size,a.recent.size)||
          b.prior.size+b.recent.size-a.prior.size-a.recent.size||a.reps-b.reps);
      if(!common.length)continue;
      const sample=common[0],prior=median([...sample.prior.values()]),recent=median([...sample.recent.values()]);
      comparisons.push({exerciseId,reps:sample.reps,prior,recent,priorDays:sample.prior.size,recentDays:sample.recent.size});
    }
    const checkins=new Map();
    for(const r of state?.recoveryHistory||[])if(r?.day>=now.startDay&&r.day<=now.endDay&&
      ['boa','normal','baixa'].includes(r.energy)&&['normal','moderada','alta'].includes(r.fatigue))checkins.set(r.day,r);
    const recovery=[...checkins.values()];
    return {current:row,previous:old,priorStart:previous.startDay,priorEnd:previous.endDay,start:now.startDay,end:now.endDay,
      comparable:now.hasEvidence&&previous.hasEvidence,partial:now.unknownSets>0||previous.unknownSets>0||now.sideCoveragePartial||previous.sideCoveragePartial,
      comparisons,blockedLoadIds:review.blocked,unverifiedLoadIds:review.unverified,loadUnits:review.units,
      recovery:{days:recovery.length,lowEnergy:recovery.filter(r=>r.energy==='baixa').length,highFatigue:recovery.filter(r=>r.fatigue==='alta').length}};
  }
  function renderRegionProgress(state,data,row,names){
    const p=regionProgress(state,data.endDay,data.days,row.id,data);
    if(!p)return '';
    const stat=(label,old,now)=>'<div class="muscle-compare-row"><span>'+label+'</span><strong>'+fmt(old)+'</strong><strong>'+fmt(now)+'</strong></div>';
    const r=p.recovery;
    const chevron=typeof EXPAND_CHEVRON!=='undefined'?EXPAND_CHEVRON:'';
    return '<details class="muscle-map-subfold"><summary><span>Comparativo, carga e recuperação</span>'+chevron+'</summary><div class="muscle-progress-compare"><h4>Comparar períodos</h4>'+
      (p.comparable?'<div class="muscle-compare-table" role="group" aria-label="Séries e frequência nos dois períodos">'+
        '<div class="muscle-compare-row muscle-compare-head"><span>Registros</span><span>Anterior<br>'+date(p.priorStart)+'–'+date(p.priorEnd)+'</span><span>Atual<br>'+date(p.start)+'–'+date(p.end)+'</span></div>'+
        stat('Dias com participação',p.previous.days,p.current.days)+stat('Séries principais',p.previous.directSets,p.current.directSets)+
        stat('Séries auxiliares',p.previous.indirectSets,p.current.indirectSets)+'</div>'+
        (p.partial?'<p class="muscle-map-last">Há registros fora da escala · comparação parcial.</p>':''):
        '<p class="muscle-map-last">Sem séries nos dois períodos. Ausência de registro não comprova redução.</p>')+
      '<h4>Carga no mesmo exercício</h4>'+
      (p.comparisons.length?'<div class="muscle-load-list">'+p.comparisons.slice(0,3).map(c=>'<div><strong>'+escape(names.get(c.exerciseId)||c.exerciseId)+'</strong>'+
        '<span>'+fmt(c.prior)+' → '+fmt(c.recent)+' '+escape(p.loadUnits[c.exerciseId]||'unidade não confirmada')+' · '+c.reps+' reps</span><small>'+c.priorDays+' + '+c.recentDays+' dias</small>'+(p.unverifiedLoadIds.includes(c.exerciseId)?'<small>Comparação provisória (registro legado).</small>':'')+'</div>').join('')+
        '</div>'+(p.comparisons.length>3?'<p class="muscle-map-last">+'+(p.comparisons.length-3)+' exercícios no histórico.</p>':''):
        '<p class="muscle-map-last">Necessário ≥2 dias com mesmo exercício e reps em cada período.</p>')+
      (p.blockedLoadIds.length?'<p class="muscle-map-last">Comparação de carga suspensa para '+p.blockedLoadIds.length+' exercício(s).</p>':'')+
      '<h4>Recuperação geral</h4>'+
      '<p class="muscle-map-last">'+(r.days?r.days+' check-ins · '+r.lowEnergy+' baixa energia · '+r.highFatigue+' fadiga alta.':'Nenhum check-in no período.')+
        ' Autorrelato geral.</p></div></details>';
  }
  function optionsFor(options={}){
    return {days:validDays(options.days),view:options.view==='back'?'back':'front',
      selected:options.selected||null,listOpen:!!options.listOpen,methodOpen:!!options.methodOpen,sideOpen:!!options.sideOpen};
  }
  function regionButton(row,selected,kind='chip'){
    return '<button type="button" class="muscle-map-'+kind+'" data-action="muscle-region" data-muscle="'+escape(row.id)+
      '" aria-controls="muscle-map-detail" aria-pressed="'+(row.id===selected)+'"><i class="muscle-map-swatch muscle-level-'+row.level+'" aria-hidden="true"></i><span>'+escape(row.label)+
      '</span>'+(kind==='row'?'<small>'+LEVELS[row.level]+'</small>':'')+'</button>';
  }
  function detail(data,selected,state){
    const row=Object.hasOwn(data.byId,selected)?data.byId[selected]:null;
    if(!row)return '<div id="muscle-map-detail" class="muscle-map-detail muscle-map-prompt" role="status" aria-live="polite" aria-atomic="true">'+
      '<strong>Explore seu treino no corpo</strong><p>Toque em uma região ou escolha um músculo para ver os exercícios que contribuíram.</p></div>';
    const names=new Map((state?.exercises||[]).map(ex=>[ex.id,ex.name]));
    const catalog=[...(root.AcademiaData?.exercises||[]),...(root.ForjaFlex?.catalog||[])];
    catalog.forEach(ex=>{if(!names.has(ex.id))names.set(ex.id,ex.name);});
    const stair = data.stair;
    const main = stair?.minutes>0 && stair.primaryRegions.includes(row.id);
    const supporting = stair?.minutes>0 && stair.supportingRegions.includes(row.id);
    const stairNote = main || supporting ?
      '<div class="muscle-map-stair-note"><strong>Escada · atividade complementar</strong><p>'+fmt(stair.minutes)+
      ' min em '+stair.sessions+' sessão'+(stair.sessions===1?'':'ões')+
      '. Participação '+(main?'provável':'secundária e variável')+
      ' durante a subida. Não conta como séries de musculação.</p>'+
      (stair.latestPace?'<p>Último ritmo informado: '+escape(stairPace(stair.latestPace))+'.</p>':'')+'</div>':'';
    const muay=data.muay?.byId?.[row.id];
    const muayNote=muay?'<div class="muscle-map-muay-note"><strong>Muay Thai · participação provável</strong>'+
      '<p>'+muay.sessions+' sessão'+(muay.sessions===1?'':'ões')+' relacionada'+(muay.sessions===1?'':'s')+
      ' a esta região no período. Não se converte em séries, ativação medida ou recuperação.</p></div>':'';
    const coreSets=data.muayCore?.byId?.[row.id]||0;
    const muayCoreNote=coreSets>0?'<p class="muscle-map-last">Inclui <strong>'+fmt(coreSets)+'</strong> série'+(coreSets===1?'':'s')+' via Muay em casa.</p>':'';
    const ANATOMY=root.ForjaExerciseAnatomy;
    const directAlternatives=row.directSets===0&&ANATOMY?catalog.filter((ex,idx,arr)=>ex?.id&&arr.findIndex(x=>x?.id===ex.id)===idx&&ANATOMY.describe?.(ex.id)?.main?.includes(row.id)).slice(0,2):[];
    const alternativesNote=directAlternatives.length?'<div class="muscle-map-alternatives"><strong>Sugestões diretas para esta região</strong><p>'+directAlternatives.map(ex=>escape(ex.name)).join(' · ')+'</p></div>':'';
    return '<section id="muscle-map-detail" class="muscle-map-detail" aria-label="Detalhe do músculo selecionado" role="status" aria-live="polite" aria-atomic="true" data-selected-muscle="'+escape(row.id)+'">'+
      '<div class="muscle-map-detail-heading"><strong>'+escape(row.label)+'</strong><span class="muscle-map-status muscle-level-'+row.level+'">'+LEVELS[row.level]+'</span></div>'+
      (row.total>0?'<p><b>'+fmt(row.total)+'</b> séries equivalentes · '+fmt(row.directSets)+' principais + '+fmt(row.indirectSets)+' auxiliares × 0,5.</p>'+
        '<p class="muscle-map-last">Último registro: '+date(row.lastDay)+' · '+row.days+' dia'+(row.days===1?'':'s')+' com participação.</p>'+muayCoreNote+
        '<ul class="muscle-map-exercises">'+row.exercises.slice(0,5).map(ex=>'<li><span>'+escape(names.get(ex.id)||ex.id)+'</span><span>'+fmt(ex.total)+'</span></li>').join('')+'</ul>'+
        (row.exercises.length>5?'<p class="muscle-map-last">E mais '+(row.exercises.length-5)+' exercícios neste período.</p>':''):
        '<p>Nenhuma série completa classificada para esta região nos '+data.days+' dias selecionados.</p><p class="muscle-map-last">'+(data.sideCoveragePartial?'Há registros por lado fora da escala; consulte o resumo do mapa. ':'')+'Confira o histórico e a distribuição da sua ficha antes de ajustar o treino.</p>')+alternativesNote+renderRegionProgress(state,data,row,names)+stairNote+muayNote+
      '<div class="mt-8"><button type="button" class="button-inline muscle-map-catalog-link" data-action="muscle-open-catalog" data-muscle="'+escape(row.id)+'">Ver exercícios desta região no Catálogo ›</button></div></section>';
  }
  function insight(data,ids,title,selected){
    if(!ids.length)return '';
    return '<div class="muscle-map-insight"><h3>'+title+'</h3><div class="muscle-map-chips">'+
      ids.slice(0,3).map(id=>regionButton(data.byId[id],selected)).join('')+'</div>'+
      (ids.length>3?'<p class="muscle-map-last">Mais '+(ids.length-3)+' regiões na lista abaixo.</p>':'')+'</div>';
  }
  function content(state,day,options={}){
    const opts=optionsFor(options),data=model(state,day,opts.days);
    const selected=Object.hasOwn(data.byId,opts.selected)?opts.selected:null;
    const noKnown=!data.hasEvidence||!data.regions.some(r=>r.total>0);
    const empty=noKnown?'<div class="muscle-map-empty"><strong>'+(data.sideCoveragePartial?'Sem pares completos classificados neste período':'Sem séries de musculação neste período')+'</strong><p>'+
      (data.sideCoveragePartial?'Há registros por lado fora da escala ou que precisam de revisão. Confira os detalhes acima.':data.unknownEntries?'Os exercícios registrados ainda não têm classificação muscular. As regiões permanecem neutras.':
        'As cores mostram apenas séries de musculação. A escada registrada aparece com contorno âmbar, sem se converter em séries.')+'</p></div>':'';
    const coverage=data.unknownEntries?'<p class="muscle-map-coverage">'+data.unknownEntries+' registro'+(data.unknownEntries===1?'':'s')+' de exercício sem classificação ('+data.unknownSets+' série'+(data.unknownSets===1?'':'s')+') fora do mapa. A distribuição é parcial.</p>':'';
    const figures=B.figure({view:opts.view,rows:data.regions,selected,
      cardioRegions:data.stair?.minutes>0?data.stair.primaryRegions:[],
      muayRegions:data.muay?.regions?.map(row=>row.id)||[]});
    const stairSummary=data.stair?.minutes>0?'<p class="muscle-map-stair-summary">'+
      '<span class="muscle-map-stair-key" aria-hidden="true"></span><strong>Escada:</strong> '+fmt(data.stair.minutes)+' min em '+data.stair.sessions+
      (data.stair.sessions===1?' sessão':' sessões')+'. Contorno âmbar = participação provável, não séries.'+
      (data.stair.latestPace?' Último ritmo: '+escape(stairPace(data.stair.latestPace))+'.':'')+'</p>':'';
    const muaySummary=data.muay?.mappedActivities?'<div class="muscle-map-muay-summary" role="note">'+
      '<span class="muscle-map-muay-key" aria-hidden="true"></span>'+
      '<p><strong>Muay Thai:</strong> '+data.muay.sessions+' dia'+(data.muay.sessions===1?'':'s')+
      ' com registros estruturados; '+data.muay.regions.length+
      ' regiões com participação provável. Contorno violeta pontilhado = atividade, não séries.</p></div>':'';
    // Keep the two qualitative activity keys beside the figure. Full counts,
    // cadence and explanation stay in the existing interpretation disclosure.
    const activityLegend=(stairSummary||muaySummary)?'<div class="muscle-map-activity-legend" aria-label="Contornos: atividade provável, não séries">'+
      (stairSummary?'<span><i class="muscle-map-stair-key" aria-hidden="true"></i>Escada · '+fmt(data.stair.minutes)+' min</span>':'')+
      (muaySummary?'<span><i class="muscle-map-muay-key" aria-hidden="true"></i>Muay Thai · '+data.muay.sessions+' dia'+(data.muay.sessions===1?'':'s')+'</span>':'')+
      '<small>Contornos: participação provável, não séries.</small></div>':'';
    return '<p class="muscle-map-period-label">'+date(data.startDay)+' a '+date(data.endDay)+' · '+data.completedSessions+' treino'+(data.completedSessions===1?'':'s')+' registrado'+(data.completedSessions===1?'':'s')+'</p>'+
      sideCoverageMarkup(data,state,opts.sideOpen)+empty+'<div class="muscle-map-layout"><div class="muscle-map-visual"><div class="muscle-map-canvas">'+figures+
      '<div class="muscle-map-keys"><strong class="muscle-map-key-title">Volume de séries</strong>'+
      '<div class="muscle-map-legend" aria-label="Escala relativa de volume">'+LEVELS.map((label,i)=>'<span><i class="muscle-map-swatch muscle-level-'+i+'" aria-hidden="true"></i>'+label+'</span>').join('')+'</div>'+
      '<p class="muscle-map-scale-note">Cores comparadas entre músculos dentro deste período.</p>'+activityLegend+'</div></div>'+
      '<p class="muscle-map-tap-hint">Toque no corpo para escolher um músculo.</p>'+
      '<p class="muscle-map-untracked"><i class="muscle-map-swatch is-untracked" aria-hidden="true"></i>Hachurado: região não estimada pelo catálogo.</p></div>'+
      '<div class="muscle-map-reading"><div class="muscle-map-picker"><label for="muscle-map-select">Explorar músculo</label><div class="muscle-map-select-wrap"><select id="muscle-map-select" aria-controls="muscle-map-detail"><option value="">Escolha uma região</option>'+
      data.regions.map(row=>'<option value="'+escape(row.id)+'"'+(row.id===selected?' selected':'')+'>'+escape(row.label)+' · '+LEVELS[row.level]+'</option>').join('')+'</select>'+EXPAND_CHEVRON+'</div></div>'+
      detail(data,selected,state)+(selected?'<button type="button" class="muscle-map-return" data-action="muscle-map-return">Voltar ao corpo</button>':'')+'</div></div>'+coverage+
      '<details class="muscle-map-breakdown"'+(opts.listOpen?' open':'')+'><summary><span>Ver distribuição e lacunas por região'+(data.zero?.length?' <small class="muscle-map-gap-pill">'+data.zero.length+' sem registro</small>':'')+'</span>'+EXPAND_CHEVRON+'</summary>'+
      (!noKnown?'<div class="muscle-map-insights">'+insight(data,data.most,'Mais presentes',selected)+
        insight(data,data.least,'Menor volume registrado',selected)+(data.sideCoveragePartial?'':insight(data,data.zero,'Sem registro no período',selected))+'</div>':'')+
      '<div class="muscle-map-region-list">'+
      data.regions.slice().sort((a,b)=>b.total-a.total||a.label.localeCompare(b.label,'pt-BR')).map(row=>regionButton(row,selected,'row')).join('')+'</div></details>'+
      '<details class="muscle-map-method"'+(opts.methodOpen?' open':'')+'><summary><span>Como ler o mapa</span>'+EXPAND_CHEVRON+'</summary><div>'+stairSummary+muaySummary+
      '<p>Menos registros ajudam a revisar a distribuição do treino; não indicam, por si só, falta de estímulo ou necessidade de aumentar séries.</p>'+
      '<p>O mapa usa as séries válidas dos treinos salvos: cada participação principal soma 1 e cada auxiliar soma 0,5. É a mesma convenção do quadro de volume, aplicada às regiões das ilustrações dos exercícios.</p>'+
      '<p>Menor volume: até um terço do maior valor da janela; intermediário: até dois terços; maior volume: acima disso. A escala é recalculada ao mudar o período. Um músculo pode aparecer em mais de uma vista; seu volume é o mesmo.</p>'+
      '<p>Aquecimentos, séries em branco, exercícios pulados e o treino ainda em andamento ficam fora. Repetições válidas e carga registrada são necessárias; nos abdominais de solo e inverso, 0 kg significa peso do corpo e conta como série. Nos demais exercícios, a carga precisa ser positiva. Muay Thai e atividades livres não são convertidos em séries musculares.</p>'+
      '<p>Reto do abdômen e oblíquos recebem volume dos exercícios específicos de abdômen. A participação estabilizadora em outros movimentos não é estimada automaticamente. A lombar permanece hachurada porque o catálogo ainda não quantifica sua participação; isso não significa ausência de trabalho. A escala corporal continua simétrica: pares completos contam uma vez; execuções parciais ficam no resumo por lado, sem atribuição a ambos os lados.</p>'+
      '<p>Muay Thai: blocos estruturados de exaustão, sequência e sparring permitem destacar regiões provavelmente envolvidas. O contorno violeta é qualitativo e preserva a escala de cores exclusiva das séries de musculação. Dados antigos sem golpes classificados não são inferidos por texto livre; ausência de detalhes não significa falta de treino.</p>'+
      '<p>Escada: minutos e ritmo médio (quando informados) aparecem separadamente. O contorno âmbar representa participação provável de quadríceps, glúteos e panturrilhas na subida; posteriores podem auxiliar. Nenhuma duração ou velocidade vira séries equivalentes ou muda a escala de cores. Níveis de máquinas diferentes não são diretamente comparáveis.</p>'+
      '<p>As cores mostram participação estimada no treino registrado. Não medem ativação, recuperação, força ou crescimento de cada músculo. Compare também os exercícios, a técnica e seu planejamento.</p>'+
      '<p><a href="https://pubmed.ncbi.nlm.nih.gov/41343037/" target="_blank" rel="noopener noreferrer">Referência da contagem fracionada de séries</a></p></div></details>';
  }
  function render(state,day,options={}){
    const opts=optionsFor(options);
    return '<section class="evo-section evo-volume-card muscle-map-card" aria-labelledby="muscle-map-title" data-muscle-days="'+opts.days+'" data-muscle-view="'+opts.view+'">'+
      '<div class="evo-card-heading muscle-map-heading"><h2 id="muscle-map-title" class="ui-head-with-ico"><img class="ui-ico-img" src="./assets/brand/ui-mapa-muscular.webp" alt="" width="24" height="24" loading="lazy" decoding="async"><span>Mapa muscular</span></h2>'+
      '<div class="muscle-map-view" role="group" aria-label="Vista do corpo">'+['front','back'].map(view=>'<button type="button" data-action="muscle-map-view" data-view="'+view+'" aria-pressed="'+(view===opts.view)+'">'+(view==='front'?'Frente':'Costas')+'</button>').join('')+'</div></div>'+
      '<div class="evo-periods evo-volume-periods" role="group" aria-label="Período do treino">'+[7,30,90].map(days=>'<button type="button" data-action="evo-volume-days" data-days="'+days+'" aria-pressed="'+(days===opts.days)+'" class="'+(days===opts.days?'is-selected':'')+'">'+days+' dias</button>').join('')+'</div>'+
      '<div class="muscle-map-content">'+content(state,day,opts)+'</div></section>';
  }
  const api={LEVELS,MUAY_SHARED_EXERCISES,validDays,model,regionProgress,content,render};
  root.ForjaMuscleMap=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
