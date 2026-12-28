/* FORJA evolution: body, training and nutrition dashboards, based solely on
 * the local archive. Never import reference-image data into a user's diary.
 */
(function installForjaEvolution(root){
  'use strict';
  const N=root.ForjaNutrition||(typeof require==='function'?require('./nutrition.js'):null);
  const G=root.ForjaNutritionGoals||(typeof require==='function'?require('./nutrition-goals.js'):null);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const EVO_DUO=Object.freeze({
    clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    distRota:'<path d="M2 17.5A3 3 0 1 0 8 17.5A3 3 0 1 0 2 17.5ZM13 6.5A4.3 4.3 0 1 1 21.6 6.5Q21.6 9 17.3 13Q13 9 13 6.5Z" fill="currentColor" fill-opacity="0.28"/><path d="M17.2 6.5H17.4M8 17.5H14Q17.3 17.5 17.3 13"/>',
    velPace:'<path d="M3.4 19A10 10 0 1 1 20.6 19Z" fill="currentColor" fill-opacity="0.28"/><path d="M12 15 17 9M12 5V7M5.5 10 7 11M11.3 15A.7.7 0 1 0 12.7 15A.7.7 0 1 0 11.3 15Z"/>',
    pesoMeta:'<path d="M5 3H19Q21 3 21 5L20 19Q20 21 18 21H6Q4 21 4 19L3 5Q3 3 5 3Z" fill="currentColor" fill-opacity="0.28"/><path d="M7 8Q12 5 17 8M12 11 14 7M9 15.5 11.5 18 16 13.5"/>',
    proteinG:'<path d="M7 13C7 9 9 5 13 3.3A6 6 0 0 1 20.7 11C19 15 15 17 11 17Z" fill="currentColor" fill-opacity="0.28"/><path d="M8 14 5.4 16.6A2 2 0 1 0 4.8 20A2 2 0 1 0 8.2 19.1L11 16.5M13 7.5Q14.3 6 16 6.5"/>',
    carbsG:'<path d="M2 15C2 9 6 6 12 6S22 9 22 15Q22 18 19 18H5Q2 18 2 15Z" fill="currentColor" fill-opacity="0.28"/><path d="M6 7.5 8 11M11 6 13 10M16 6.7 18 10"/>',
    fatG:'<path d="M12 2C10 5.6 4.8 10.5 4.8 14.6A7.2 7.2 0 0 0 19.2 14.6C19.2 10.5 14 5.6 12 2Z" fill="currentColor" fill-opacity="0.28"/><path d="M8.5 14.5Q8.5 17 11 18"/>',
    fiberG:'<path d="M5 18C1.5 8 8.5 4.5 21 3C21 15 17.5 22 5 18Z" fill="currentColor" fill-opacity="0.28"/><path d="M2.5 21 16 8M9 14.7V10M12 12H16"/>',
    variacaoDelta:'<path d="M2.5 17 9 10.5 13 14.5 21 6.5V20H2.5Z" fill="currentColor" fill-opacity="0.28" stroke="none"/><path d="M2.5 17 9 10.5 13 14.5 21 6.5M14 6.5H21V13.5"/>'
  });
  const evoIco=(k,cls='')=>EVO_DUO[k]?'<svg class="fi fi-sm'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+EVO_DUO[k]+'</svg>':'';
  const evoPairIco=(slug,sz=24)=>'<span class="ui-pair-ico ui-ico-img" style="--ui-ico-sz:'+sz+'px" aria-hidden="true"><img class="ui-ico-dark" src="./assets/brand/ui-'+slug+'-dark.webp" alt="" width="'+sz+'" height="'+sz+'" loading="lazy" decoding="async"><img class="ui-ico-light" src="./assets/brand/ui-'+slug+'-light.webp" alt="" width="'+sz+'" height="'+sz+'" loading="lazy" decoding="async"></span>';
  const EVO_EMBLEMS=Object.freeze({
    inicioCardio:'<path fill="var(--emblem-ink,#F3EDE3)" d="M11 46 20 22 33 29 41 20 64 44 83 50Q92 52 91 61H61L44 54 20 53Z M9 50 17 58 43 59 60 66H91Q90 72 82 72H58L42 66H18L6 58Z"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" d="M44 27 37 35M52 35 46 42M60 43 55 49"/><path fill="var(--emblem-accent,#C92A2F)" d="M6 82Q26 66 53 78T95 76Q82 93 50 84T6 82"/><path fill="var(--emblem-hi,#F2797D)" d="M22 78Q37 72 55 80L37 77Z"/>',
    tendenciaNutri:'<path fill="var(--emblem-ink,#F3EDE3)" d="M9 48H90Q87 72 64 78V84H34V78Q12 71 9 48ZM13 44Q10 32 19 28 17 16 30 17 39 9 45 22 55 24 49 36L43 44Z"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" d="M24 28 35 44M34 38 39 29"/><path fill="var(--emblem-accent,#C92A2F)" d="M54 30H62V44H54ZM66 21H74V44H66ZM78 11H86V44H78Z"/><path fill="var(--emblem-hi,#F2797D)" d="M78 11H86V15H78Z"/><path fill="var(--emblem-cut,#181717)" d="M17 54H83Q82 58 80 60H20Z"/>'
  });
  const evoEmblem=(k,size=46)=>EVO_EMBLEMS[k]?'<svg class="forja-emblem forja-empty-emblem" viewBox="0 0 100 100" width="'+size+'" height="'+size+'" aria-hidden="true" focusable="false">'+EVO_EMBLEMS[k]+'</svg>':'';
  const fmt=(value,digits=1)=>value==null||!Number.isFinite(value)?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:digits}).format(value);
  const stamp=day=>day&&N.dateOk(day)?day.slice(8,10)+'/'+day.slice(5,7):'—';
  const toUTC=day=>Date.parse(day+'T12:00:00Z');
  function moveDate(day,delta){
    if(!N.dateOk(day))return null;
    const d=new Date(toUTC(day));d.setUTCDate(d.getUTCDate()+delta);
    return d.toISOString().slice(0,10);
  }
  function periodDays(days){return [7,30,90].includes(Number(days))?Number(days):7;}
  function periodButtons(kind,selected){
    return '<div class="evo-periods" role="group" aria-label="Período do gráfico">'+
      [7,30,90].map(days=>'<button type="button" data-action="evo-period" data-kind="'+kind+
      '" data-days="'+days+'" class="'+(selected===days?'is-selected':'')+
      '" aria-pressed="'+(selected===days?'true':'false')+'">'+days+' dias</button>').join('')+'</div>';
  }
  function cleanWeights(state,endDay){
    const weightEntries=(state?.weights||[]).filter(r=>r&&N.dateOk(r.date)&&r.date<=endDay&&
      Number.isFinite(Number(r.weight))&&Number(r.weight)>=30&&Number(r.weight)<=350);
    const map=new Map();
    for(const row of weightEntries.slice().sort((a,b)=>a.date.localeCompare(b.date))){
      if(!map.has(row.date)||(!row.initial))map.set(row.date,{date:row.date,weight:Number(row.weight),initial:!!row.initial});
    }
    return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));
  }
  function weightModel(state,endDay,limit=8){
    const all=cleanWeights(state,endDay);
    const known=all.filter(x=>!x.initial),latest=known.at(-1)||all.at(-1)||null;
    const initial=Number(state?.settings?.startWeight);
    const desired=Number(state?.settings?.targetWeight);
    return {all,latest,initial:Number.isFinite(initial)&&initial>=30?initial:null,
      desired:Number.isFinite(desired)&&desired>=30?desired:null,
      history:all.slice().reverse().slice(0,Math.min(100,Math.max(1,limit))),
      hasUserWeighing:known.length>0};
  }
  // Only measured endpoints inside the selected civil-date window count.
  // Initial reference values remain visible, but are not measured changes.
  function bodyPeriod(rows,endDay,days=30,valueKey='weight'){
    const limit=periodDays(days),from=moveDate(endDay,1-limit);
    const series=rows.filter(r=>N.dateOk(r.date)&&r.date>=from&&r.date<=endDay&&Number.isFinite(r[valueKey]))
      .slice().sort((a,b)=>a.date.localeCompare(b.date));
    const recorded=series.filter(r=>!r.initial);
    const first=recorded[0]||null,last=recorded.at(-1)||null;
    const change=recorded.length>=2?Math.round((last[valueKey]-first[valueKey])*1000)/1000:null;
    return {days:limit,from,endDay,series,first,last,count:recorded.length,change};
  }
  // Keep the latest overall record distinct from the selected window.
  // Do not show two equal endpoint cards for a single observation.
  function renderBodyComparison(period,key,unit,latest,initial,desired){
    const val=r=>r?fmt(r[key])+' '+unit:'—';
    const change=period.change==null?'—':(period.change>0?'+':'')+fmt(period.change,2)+' '+unit;
    const isWeight=key==='weight';
    const label=isWeight?(latest?.initial?'Referência inicial':'Peso atual'):'Última medida';
    const outside=latest&&latest.date<period.from;
    const explanation=period.count>=2?period.count+' registros · '+stamp(period.first.date)+' ('+val(period.first)+') → '+stamp(period.last.date)+' ('+val(period.last)+').':
      period.count===1?'Somente uma aferição no período · '+stamp(period.last.date)+'. Sem variação calculável.':'Nenhuma aferição real neste período.';
    return '<div class="evo-body-overview" aria-label="Resumo corporal">'+
      '<div class="evo-body-latest"><span>'+label+'</span><strong>'+val(latest)+'</strong><small>'+
      (latest?stamp(latest.date)+(outside?' · fora do período':''):'Sem registro')+'</small></div>'+
      '<div class="evo-body-change"><span class="evo-kpi-lbl">'+evoIco('variacaoDelta','evo-kpi-ico'+(period.change!=null&&period.change<0?' is-down':''))+'Variação no período</span><strong>'+change+'</strong><small>'+period.days+' dias</small></div></div>'+
      (isWeight?'<div class="evo-body-goals"><span>Peso inicial: '+fmt(initial)+' kg</span><span class="evo-goal-chip">'+evoIco('pesoMeta','evo-goal-ico')+'Peso desejado: '+fmt(desired)+' kg</span></div>':'')+
      '<p class="evo-body-coverage">'+esc(explanation)+'</p>';
  }
  function weightSVG(model,periodInfo){
    const period=periodInfo.series,reference=model.desired;
    if(!period.length)return '<p class="evo-empty">Nenhuma pesagem disponível neste período. Escolha outro período ou registre seu peso.</p>';
    const values=period.map(x=>x.weight).concat(reference!=null?[reference]:[]);
    const realMin=Math.min(...values),realMax=Math.max(...values);
    const middle=(realMin+realMax)/2;
    const spread=Math.max(7,realMax-realMin+2);
    const bottom=middle-spread/2,top=middle+spread/2;
    const y=v=>Number((187-(v-bottom)/spread*148).toFixed(2));
    const first=toUTC(periodInfo.from),span=Math.max(86400000,toUTC(periodInfo.endDay)-first);
    const x=d=>Number((43+(toUTC(d)-first)/span*305).toFixed(2));
    const coords=period.map(r=>({x:x(r.date),y:y(r.weight),r}));
    const path=coords.length>1?'M '+coords.map(p=>p.x+' '+p.y).join(' L '):'';
    const ticks=[0,1,2,3,4].map(i=>{const value=bottom+spread*i/4;return '<g><line class="evo-svg-grid" x1="39" x2="351" y1="'+y(value)+'" y2="'+y(value)+'" stroke="var(--evo-grid,#344658)" stroke-width="1"/>'+
      '<text class="evo-svg-axis" x="34" y="'+(y(value)+4)+'" fill="var(--evo-axis,#B0C0D0)" font-size="10" text-anchor="end">'+esc(fmt(value,0))+'</text></g>';}).join('');
    const goal=reference!=null&&y(reference)>=20&&y(reference)<=188?'<line class="evo-svg-target" x1="43" x2="351" y1="'+y(reference)+'" y2="'+y(reference)+'" stroke="var(--evo-target,#9DAFC0)" stroke-width="1.4" stroke-dasharray="5 4"/>'+
      '<text class="evo-svg-target-text" x="351" y="'+(y(reference)-7)+'" font-size="10" text-anchor="end" fill="var(--evo-target-text,#C0D1E0)">'+esc(fmt(reference))+' kg</text>':'';
    const labels=[periodInfo.from,moveDate(periodInfo.from,Math.floor((periodInfo.days-1)/2)),periodInfo.endDay].map((day,index)=>'<text class="evo-svg-axis" x="'+x(day)+
      '" y="216" font-size="10" fill="var(--evo-axis,#B0C0D0)" text-anchor="'+(index===0?'start':index===2?'end':'middle')+'">'+stamp(day)+'</text>').join('');
    const dots=coords.map(p=>{
      const dot='<circle class="evo-svg-dot'+(p.r.initial?' is-initial':'')+'" cx="'+p.x+'" cy="'+p.y+'" r="4.6" stroke="'+(p.r.initial?'var(--evo-target,#9DAFC0)':'var(--evo-dot-stroke,#142334)')+'" stroke-width="1.6" fill="'+(p.r.initial?'var(--evo-dot-stroke,#142334)':'var(--evo-line,#C5F56B)')+'"><title>'+stamp(p.r.date)+' · '+fmt(p.r.weight)+' kg'+(p.r.initial?' · referência inicial':'')+'</title></circle>';
      return p.r.initial?dot:'<g role="button" tabindex="0" class="body-history-point" data-action="body-explore-history" data-date="'+p.r.date+'" aria-label="Ver corpo em '+stamp(p.r.date)+', '+fmt(p.r.weight)+' kg"><circle cx="'+p.x+'" cy="'+p.y+'" r="12" fill="transparent"/>'+dot+'</g>';
    }).join('');
    return '<div class="evo-chart"><svg class="evo-plot" viewBox="0 0 372 230" role="group" aria-label="Linha de '+period.length+' pontos no período, '+periodInfo.count+' pesagens reais, última pesagem no período '+fmt(periodInfo.last?.weight)+' quilos, objetivo '+fmt(reference)+' quilos">'+
      ticks+goal+(path?'<path class="evo-svg-line" d="'+path+'" fill="none" stroke="var(--evo-line,#C5F56B)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>':'')+
      dots+labels+'</svg></div>';
  }
  const BODY=root.ForjaBodyMeasures||(typeof require==='function'?require('./body-measures.js'):null);
  const E=root.AcademiaEngine||(typeof require==='function'?require('./engine.js'):null);
  const measureDefault='abdomen';
  function measuresModel(state,endDay,measureKey=measureDefault){
    const field=BODY.FIELDS.find(x=>x.id===measureKey)||BODY.FIELDS.find(x=>x.id===measureDefault);
    const all=BODY.recent(state?.bodyMeasurements||[]).filter(r=>r.date<=endDay&&Number.isFinite(r.values?.[field.id]))
      .map(r=>({date:r.date, value:r.values[field.id]})).reverse();
    return {field,all,latest:all.at(-1)||null,previous:all.length>1?all[all.length-2]:null};
  }
  function measureSVG(model,periodInfo){
    const series=periodInfo.series,unit=model.field.unit||'cm';
    if(!series.length)return '<p class="evo-empty">Sem registros comparáveis de '+esc(model.field.label.toLowerCase())+' neste período.</p>';
    const vals=series.map(x=>x.value),min=Math.min(...vals),max=Math.max(...vals);
    const spread=Math.max(4,max-min+2),bottom=(max+min-spread)/2;
    const y=v=>Number((187-(v-bottom)/spread*148).toFixed(2));
    const first=toUTC(periodInfo.from),range=Math.max(86400000,toUTC(periodInfo.endDay)-first);
    const x=d=>Number((43+(toUTC(d)-first)/range*305).toFixed(2));
    const coordinates=series.map(r=>[x(r.date),y(r.value)]);
    const axes=[0,1,2,3,4].map(i=>{const v=bottom+spread*i/4;return '<g><line x1="39" y1="'+y(v)+'" x2="351" y2="'+y(v)+'" stroke="var(--evo-grid,#344658)"/><text x="34" y="'+(y(v)+4)+'" text-anchor="end" font-size="10" fill="var(--evo-axis,#B0C0D0)">'+fmt(v,1)+'</text></g>';}).join('');
    const path=series.length>1?'<polyline fill="none" stroke="var(--evo-line,#C5F56B)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="'+
      coordinates.map(p=>p.join(',')).join(' ')+'"/>':'';
    const dots=coordinates.map((p,i)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="var(--evo-line,#C5F56B)" stroke="var(--evo-dot-stroke,#182636)" stroke-width="2"><title>'+
      stamp(series[i].date)+' · '+fmt(series[i].value)+' '+esc(unit)+'</title></circle>').join('');
    return '<div class="evo-chart"><svg class="evo-plot" viewBox="0 0 372 230" role="img" aria-label="Evolução de '+esc(model.field.label)+
      '. '+series.length+' registros. Último valor: '+fmt(periodInfo.last?.value)+' '+esc(unit)+'.">'+axes+path+dots+
      '<text x="43" y="215" font-size="10" fill="var(--evo-axis,#B0C0D0)">'+stamp(periodInfo.from)+'</text>'+
      '<text x="348" y="215" font-size="10" text-anchor="end" fill="var(--evo-axis,#B0C0D0)">'+stamp(periodInfo.endDay)+'</text></svg></div>';
  }
  function groupVolume(state,endDay,days=30){
    const limit=periodDays(days),from=moveDate(endDay,1-limit);
    const plans=(root.AcademiaData?.plans||[]);
    const titles={A:'Costas e bíceps',B:'Peito e tríceps',C:'Quadríceps',D:'Posteriores e glúteos'};
    const groups=['A','B','C','D'].map(id=>({id,title:plans.find(p=>p.id===id)?.title||titles[id],sets:0,sessions:new Set()}));
    const byId=new Map(groups.map(g=>[g.id,g]));
    const exMap=new Map((state?.exercises||[]).map(e=>[e.id,e.group]));
    for(const session of state?.sessions||[]){
      if(!session?.day||session.day<from||session.day>endDay)continue;
      for(const entry of session.entries||[]){
        const id=exMap.get(entry.id),group=byId.get(id);
        if(!group)continue;
        const count=E.workSets(entry).length;
        if(count){group.sets+=count;group.sessions.add(session.id);}
      }
    }
    return groups.map(g=>({id:g.id,title:g.title,sets:g.sets,sessionCount:g.sessions.size}));
  }
  function renderGroupVolume(state,endDay,days=30){
    const groups=groupVolume(state,endDay,days),max=Math.max(1,...groups.map(g=>g.sets));
    const totals=groups.reduce((sum,g)=>sum+g.sets,0);
    return '<section class="evo-section evo-volume-card" aria-labelledby="evo-volume-title">'+
      '<div class="evo-card-heading"><div><h2 id="evo-volume-title">Treino por grupo</h2><p>Séries efetivas registradas</p></div></div>'+
      '<div class="evo-periods evo-volume-periods" role="group" aria-label="Período do treino">'+
      [7,30,90].map(n=>'<button type="button" data-action="evo-volume-days" data-days="'+n+'" aria-pressed="'+(n===days)+
        '" class="'+(n===days?'is-selected':'')+'">'+n+' dias</button>').join('')+'</div>'+
      '<div class="evo-volume-bars">'+groups.map(g=>
        '<div class="evo-volume-row"><div class="evo-volume-label"><strong>'+esc(g.title)+'</strong><span>'+g.sets+' séries</span></div>'+
        '<div class="evo-volume-track" role="img" aria-label="'+esc(g.title)+': '+g.sets+' séries efetivas em '+days+' dias">'+
        (g.sets?'<span style="width:'+Math.max(2,100*g.sets/max).toFixed(1)+'%"></span>':'')+
        '</div></div>').join('')+'</div>'+
      (!totals?'<p class="evo-empty">Ainda não há séries efetivas registradas nesses '+days+' dias.</p>':'')+
      '<p class="evo-footnote">Agrupamento pela ficha A/B/C/D. Cada barra conta séries com carga e repetições efetivamente registradas; aquecimentos são excluídos. Não representa volume individual de cada músculo nem inclui Muay Thai.</p>'+
      '</section>';
  }
  const CARDIO=root.ForjaCardio||(typeof require==='function'?require('./cardio.js'):null);
  function treadmillPlot(model,metric,title,unit){
    const rows=model.rows.filter(row=>Number.isFinite(row[metric]));
    if(!rows.length)return '';
    const maximum=Math.max(1,...rows.map(row=>row[metric]))*1.1;
    const start=toUTC(model.from),end=toUTC(model.endDay),span=Math.max(86400000,end-start);
    const x=day=>40+(toUTC(day)-start)/span*310;
    const y=value=>146-value/maximum*120;
    const grid=[0,0.5,1].map(f=>'<line x1="40" x2="350" y1="'+y(maximum*f)+'" y2="'+y(maximum*f)+'" stroke="var(--evo-grid,#344658)"/>'+
      '<text x="34" y="'+(y(maximum*f)+4)+'" text-anchor="end" font-size="10" fill="var(--evo-axis,#b0c0d0)">'+fmt(maximum*f,1)+'</text>').join('');
    const dots=rows.map(row=>{
      const description=stamp(row.day)+' · '+fmt(row[metric],2)+' '+unit;
      if(metric==='distanceKm'){
        const width=Math.max(3,Math.min(18,300/model.days));
        return '<rect x="'+(x(row.day)-width/2)+'" y="'+y(row[metric])+'" width="'+width+'" height="'+(146-y(row[metric]))+'" rx="2" fill="var(--evo-bar-blue,#87bff4)"><title>'+esc(description)+'</title></rect>';
      }
      return '<circle cx="'+x(row.day)+'" cy="'+y(row[metric])+'" r="4" fill="var(--evo-line,#c5f56b)" stroke="var(--evo-dot-stroke,#142334)"><title>'+esc(description)+'</title></circle>';
    }).join('');
    const line=metric==='speedKmh'&&rows.length>1?'<polyline points="'+rows.map(row=>x(row.day)+','+y(row[metric])).join(' ')+'" fill="none" stroke="var(--evo-line,#c5f56b)" stroke-width="2" stroke-linejoin="round"/>':'';
    return '<div class="evo-treadmill-chart" data-treadmill-metric="'+metric+'"><h3>'+title+' ('+unit+')</h3>'+
      '<svg class="evo-plot" viewBox="0 0 372 175" role="img" aria-label="'+title+' em '+rows.length+' dia(s) com distância informada">'+grid+line+dots+
      '<text x="40" y="166" font-size="10" fill="var(--evo-axis,#b0c0d0)">'+stamp(model.from)+'</text>'+
      '<text x="350" y="166" text-anchor="end" font-size="10" fill="var(--evo-axis,#b0c0d0)">'+stamp(model.endDay)+'</text></svg></div>';
  }
  function renderTreadmill(state,day,days=30){
    const api=CARDIO||root.ForjaCardio;
    if(!api?.treadmillHistory)return '';
    const model=api.treadmillHistory(state?.sessions,day,days);
    const kpi=(value,unit,label,iconKey,digits=2)=>'<div><strong>'+fmt(value,digits)+(value!=null?' <small>'+unit+'</small>':'')+'</strong><span class="evo-kpi-lbl">'+evoIco(iconKey,'evo-kpi-ico')+label+'</span></div>';
    return '<section id="evo-treadmill" class="evo-section evo-treadmill-card" aria-labelledby="evo-treadmill-title">'+
      '<div class="evo-card-heading"><div><h2 id="evo-treadmill-title">Evolução na esteira</h2></div></div>'+
      periodButtons('cardio',model.days)+
      '<div class="evo-weight-kpis">'+kpi(model.sessionCount?model.totalMinutes:null,'min','Tempo','clock',1)+
      kpi(model.distanceKm,'km','Distância','distRota',3)+kpi(model.speedKmh,'km/h','Vel. média','velPace')+'</div>'+
      (model.sessionCount?'<p class="evo-footnote">'+model.knownSessions+' de '+model.sessionCount+' sessões com distância informada.</p>':'')+
      (model.knownSessions?'<div class="evo-treadmill-charts">'+treadmillPlot(model,'distanceKm','Distância por dia','km')+treadmillPlot(model,'speedKmh','Velocidade média por dia','km/h')+'</div>':
      '<div class="forja-empty-emblem-row">'+evoEmblem('inicioCardio',46)+'<p class="evo-empty">'+(model.sessionCount?'Sessões sem distância informada.':'Nenhuma sessão de esteira neste período.')+'</p></div>')+
      (model.rows.length?'<details class="evo-treadmill-history"><summary>Registros por dia ('+model.rows.length+')</summary><ul>'+model.rows.slice().reverse().map(row=>
        '<li><strong>'+stamp(row.day)+' · '+fmt(row.minutes)+' min</strong><span>'+(row.distanceKm!=null?fmt(row.distanceKm,3)+' km · '+fmt(row.speedKmh)+' km/h'+(row.knownSessions<row.sessionCount?' (parcial)':''):'Distância não informada')+'</span></li>').join('')+'</ul></details>':'')+
      '</section>';
  }
  function renderHeader(state,endDay,view){
    const views=[['weight','Corpo'],['training','Treinos'],['nutrition','Nutrição']];
    return '<header class="evo-header">'+
      '<h1 class="page-title">Sua evolução.</h1>'+
      '<div class="evo-tabs" role="tablist" aria-label="Acompanhamento de evolução">'+
      views.map(([v,label])=>'<button id="evo-tab-'+v+'" type="button" role="tab" aria-selected="'+(v===view?'true':'false')+'" tabindex="'+(v===view?'0':'-1')+
        '" aria-controls="evo-panel-'+v+'" data-action="evo-view" data-view="'+v+'" class="'+(v===view?'is-selected':'')+'">'+
        label+'</button>').join('')+'</div></header>';
  }

  // Read-only map; reuse the canonical archive, graph, and editors.
  function renderBodyExplorer(state,day,options={}){
    if(!BODY?.overview||!root.ForjaMuscleBody?.measurementFigure)return '';
    const mode=['measures','composition','compare'].includes(options.mode)?options.mode:'measures';
    const view=options.view==='back'?'back':'front';
    const dates=BODY.evaluationDates(state,day),historical=dates.includes(options.date)&&options.date!==day;
    const selectedDay=historical?options.date:day;
    const model=BODY.overview(state,selectedDay,options.days??30);
    const hasMeasureDelta=model.measures.some(r=>r.delta!=null);
    const hasCompDelta=model.composition.some(r=>r.delta!=null);
    const compareKind=options.compareKind==='composition'?'composition':options.compareKind==='measures'?'measures':(!hasMeasureDelta&&hasCompDelta?'composition':'measures');
    const isComposition=mode==='composition'||(mode==='compare'&&compareKind==='composition');
    const simOpen=!!options.simOpen&&!historical&&mode!=='compare',sim=simOpen?(options.simulation||{}):{};
    const compSimulation=simOpen&&isComposition?{bodyFatPercent:model.metrics.bodyFatPercent?.value??25,skeletalMuscleKg:model.metrics.skeletalMuscleKg?.value??35,...sim}:null;
    const visual=isComposition?BODY.compositionVisual(model,compSimulation):null;
    const shape=BODY.silhouette(state,selectedDay,options.days??30,sim);
    if(historical&&(!model.height?.date||model.height.date>selectedDay))model.height=null;
    const chosen=model.measures.find(r=>r.id===options.selected)||model.measures.find(r=>r.latest)||model.measures[0];
    const compChosen=model.composition.find(r=>r.id===options.compSelected)||model.composition.find(r=>r.latest)||model.composition[0];
    const dateText=d=>d&&N.dateOk(d)?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
    const sourceText=r=>r?[dateText(r.date),r.source].filter(Boolean).join(' · '):'Sem registro';
    const number=(v,unit)=>v==null?'—':fmt(v)+' '+unit;
    const signed=(v,unit)=>v==null?'—':(v>0?'+':'')+fmt(v)+' '+unit;
    // Keep provenance visible, but avoid wrapping the date and source into a
    // tall metadata block on phones. The accessible name retains full details.
    const compactSource=r=>r?.source==='Galaxy Watch · manual'?'Watch manual':r?.source==='Health Connect'?'Health Connect':r?.source==='Histórico importado'?'Importado':r?.source||'';
    const kpi=(label,r,unit)=>'<div><span>'+label+'</span><strong>'+number(r?.value,unit)+'</strong><small aria-label="'+esc(sourceText(r))+'" title="'+esc(sourceText(r))+'">'+(r?(r.date?'<span class="body-kpi-date">'+esc(dateText(r.date))+'</span>':'')+'<span class="body-kpi-source">'+esc(compactSource(r))+'</span>':'Sem registro')+'</small></div>';
    const controls=(action,items,active,key,label)=>'<div class="body-explore-controls" role="group" aria-label="'+label+'">'+items.map(([id,name])=>'<button type="button" data-action="'+action+'" data-'+key+'="'+id+'" aria-pressed="'+(active===id)+'">'+name+'</button>').join('')+'</div>';
    const modeControls=controls('body-explore-mode',[['measures','Medidas'],['composition','Composição'],['compare','Comparar']],mode,'mode','Visualização corporal');
    const viewControls=controls('body-explore-view',[['front','Frente'],['back','Costas']],view,'view','Vista anatômica');
    const draw=(markers=[],callouts=false,globalCallouts=[])=>'<div class="body-explore-anatomy">'+root.ForjaMuscleBody.measurementFigure({view,markers,callouts,globalCallouts,shape:shape.changed?shape.now:null,composition:visual,baseline:mode==='compare'&&!isComposition&&shape.comparable?shape.before:null})+(model.height&&!isComposition?'<div class="body-explore-height" aria-label="Altura informada: '+number(model.height.value,'cm')+'"><span>'+number(model.height.value,'cm')+'</span></div>':'')+'</div>';
    const byId=new Map(model.measures.map(r=>[r.id,r]));
    const rightSide=['neck','armRight','forearmRight','hip','thighRight','calfRight'];
    const leftSide=['chest','armLeft','abdomen','forearmLeft','thighLeft','calfLeft'];
    const groups=view==='front'?[rightSide,leftSide]:[leftSide,rightSide];
    const short={neck:'Pescoço',chest:'Peitoral',armRight:'Braço D',armLeft:'Braço E',forearmRight:'Antebraço D',forearmLeft:'Antebraço E',abdomen:'Abdômen',hip:'Quadril',thighRight:'Coxa D',thighLeft:'Coxa E',calfRight:'Panturrilha D',calfLeft:'Panturrilha E'};
    const slots=groups.flatMap((ids,i)=>ids.map((id,j)=>({id,side:i?'right':'left',labelY:48+j*93})));
    const pin=slot=>{
      const {id,side,labelY}=slot,r=byId.get(id);
      const isFallback=mode==='compare'&&r.delta==null&&!!r.latest;
      const value=mode==='compare'?(r.delta!=null?signed(r.delta,'cm'):r.latest?number(r.latest.value,'cm'):'—'):number(r.latest&&Number.isFinite(sim[id])?sim[id]:r.latest?.value,'cm');
      const ariaVal=isFallback?'última registrada '+value+' em '+dateText(r.latest.date):(value==='—'?'sem dados comparáveis':value);
      return '<button type="button" class="body-explore-pin body-float-'+side+(isFallback?' is-latest-fallback':'')+'" style="--pin-top:'+labelY/564*100+'%" data-action="body-explore-select" data-field="'+id+'" aria-pressed="'+(id===chosen.id)+'" aria-label="'+esc(r.label+': '+ariaVal)+'"><span>'+esc(short[id])+'</span><strong>'+value+'</strong></button>';
    };
    const markers=slots.map(slot=>({...BODY.anchor(slot.id,view),side:slot.side,labelY:slot.labelY,selected:slot.id===chosen.id,known:mode==='compare'?(byId.get(slot.id).delta!=null||!!byId.get(slot.id).latest):!!byId.get(slot.id).latest}));
    // Single contextual history and graph. Composition lines use only the
    // current indicator's comparable source/method, not a mixture of origins.
    const indicatorHistory=(field,rows,historyHTML)=>{
      const period=bodyPeriod(rows,selectedDay,model.period,'value');
      return '<details class="body-indicator-history" data-body-disclosure="history"><summary>Histórico e gráfico</summary>'+
        (mode==='compare'?'':controls('body-explore-period',[[7,'7 dias'],[30,'30 dias'],[90,'90 dias']],model.period,'days','Período do indicador'))+
        measureSVG({field},period)+historyHTML+'</details>';
    };
    const measureDetail='<section class="body-explore-detail" aria-live="polite" aria-labelledby="body-explore-field-heading">'+
      '<div class="row-between"><h3 id="body-explore-field-heading">'+esc(chosen.label)+'</h3><strong>'+number(chosen.latest?.value,'cm')+'</strong></div>'+
      '<p class="small muted">'+(chosen.latest?'Aferição manual · '+dateText(chosen.latest.date):'Ainda sem aferição desta região.')+'</p>'+
      (mode==='compare'?'<p class="body-explore-delta">Variação em '+model.period+' dias: <strong>'+signed(chosen.delta,'cm')+'</strong>'+(chosen.delta!=null?' · '+dateText(chosen.first.date)+' a '+dateText(chosen.last.date):' · são necessárias duas aferições no período')+'</p>':'')+
      indicatorHistory({...chosen,unit:'cm'},chosen.history,chosen.history.slice(0,5).map(r=>'<div class="row-between"><span>'+dateText(r.date)+'</span><strong>'+number(r.value,'cm')+'</strong></div>').join(''))+
      '<div class="body-explore-actions"><button type="button" class="primary" data-action="body-explore-edit" data-field="'+chosen.id+'">Registrar medida</button>'+
      (chosen.latest?'<button type="button" class="button-inline" data-action="body-explore-edit" data-field="'+chosen.id+'" data-date="'+esc(chosen.latest.date)+'">Editar aferição</button>':'')+
      '</div></section>';
    // Simulation uses only the user's existing reference values; edits here
    // are ephemeral and explicitly distinguished from the actual data above.
    const slider=(id,label,record,unit)=>{
      if(!record)return '';
      const value=Number.isFinite(sim[id])?sim[id]:record.value,lo=Math.max(id==='weight'?30:.1,Math.floor(record.value*.8*10)/10),hi=Math.min(id==='weight'?350:300,Math.ceil(record.value*1.2*10)/10);
      return '<label class="body-sim-slider"><span>'+esc(label)+' <output data-body-sim-output="'+id+'">'+number(value,unit)+'</output></span><input type="range" data-body-sim-field="'+id+'" aria-label="Simular '+esc(label)+'" min="'+lo+'" max="'+hi+'" step="0.1" value="'+value+'"></label>';
    };
    const simulationControls=mode==='measures'&&!historical&&(model.weight||chosen.latest)?'<div class="body-sim-controls">'+
      '<button type="button" class="button-inline" data-action="body-explore-sim" aria-pressed="'+simOpen+'">'+(simOpen?'Encerrar simulação':'Simular mudanças')+'</button>'+
      (simOpen?'<p class="small muted">Simulação ilustrativa · não altera registros, metas ou composição medida.</p>'+slider('weight','Peso',model.weight,'kg')+slider(chosen.id,chosen.label,chosen.latest,'cm')+'<button type="button" class="button-inline" data-action="body-explore-sim-reset">Restaurar valores registrados</button>':'')+'</div>':'';
    const compareFallbackHint=mode==='compare'&&((isComposition?model.composition:model.measures).some(r=>r.delta==null&&r.latest))?'<p class="tiny muted body-compare-hint">Sem 2 leituras nos últimos '+model.period+' dias em alguns itens — exibindo a última registrada.</p>':'';
    const compareControls=mode==='compare'?'<div class="body-compare-toolbar">'+(isComposition?'':viewControls)+controls('body-explore-kind',[['measures','Medidas'],['composition','Composição']],compareKind,'kind','O que comparar')+controls('body-explore-period',[[7,'7 dias'],[30,'30 dias'],[90,'90 dias']],model.period,'days','Período da comparação')+'</div>'+compareFallbackHint:'';
    const measures=
      '<div class="body-explore-stage"><div class="body-explore-stage-main"><div class="body-explore-map body-floating-map">'+(simOpen?'<span class="body-sim-badge">Simulação</span>':'')+draw(markers,true)+slots.map(pin).join('')+'</div>'+simulationControls+
      '<p class="tiny muted">Silhueta ilustrativa'+(shape.changed?' · variação relativa à primeira aferição de cada medida':' · sem variação visual registrada')+'.'+(mode==='compare'&&shape.comparable?' Tracejado: referência por medida no período.':'')+'</p></div>'+measureDetail+'</div>';
    // Composition shares the anatomical stage and interaction with Medidas.
    // Its connectors attach to the body as a whole, not a regional deposit.
    const compSlots=model.composition.map((r,i)=>({r,side:i<3?'left':'right',labelY:100+(i%3)*170}));
    const compMarkers=compSlots.map(({r,side,labelY})=>({side,labelY,selected:r.id===compChosen.id,known:mode==='compare'?(r.delta!=null||!!r.latest):!!r.latest}));
    const compPins=compSlots.map(({r,side,labelY})=>{
      const compactUnit=r.unit==='kcal/dia'?'kcal':r.unit,deltaUnit=r.deltaUnit==='kcal/dia'?'kcal':r.deltaUnit;
      const value=compSimulation?(Object.hasOwn(compSimulation,r.id)?compSimulation[r.id]:null):r.latest?.value;
      const isFallback=mode==='compare'&&r.delta==null&&value!=null;
      const text=mode==='compare'?(r.delta!=null?signed(r.delta,deltaUnit):value!=null?number(value,compactUnit):'—'):number(value,compactUnit);
      const ariaVal=isFallback?'última registrada '+number(value,r.unit)+(r.latest?.date?' em '+dateText(r.latest.date):''):(mode==='compare'?signed(r.delta,r.deltaUnit):number(value,r.unit));
      return '<button type="button" class="body-explore-pin body-float-'+side+(isFallback?' is-latest-fallback':'')+'" style="--pin-top:'+labelY/564*100+'%" data-action="body-explore-select" data-field="'+r.id+'" aria-pressed="'+(r.id===compChosen.id)+'" aria-label="'+esc(r.label+': '+ariaVal)+'"><span>'+esc(r.short)+'</span><strong>'+text+'</strong></button>';
    }).join('');
    const p=model.partition,c=compChosen,latest=c.latest;
    const matchingPartition=p&&latest&&['bodyFatPercent','fatMassKg','leanMassKg'].includes(c.id)&&p.date===latest.date&&p.source===latest.source&&(p.origin||null)===(latest.origin||null);
    const partition=matchingPartition&&mode!=='compare'?'<details class="body-explore-partition" data-body-disclosure="partition"><summary>Distribuição da massa desta leitura</summary><p class="small muted">'+esc(sourceText(p))+' · '+number(p.weight,'kg')+'</p>'+
      '<div class="body-explore-massbar" role="img" aria-label="'+esc('Gordura '+number(p.fat,'kg')+'; massa livre de gordura '+number(p.lean,'kg'))+'"><span style="width:'+Math.max(0,Math.min(100,p.percent))+'%"></span></div>'+
      '<div class="body-explore-masskey"><span>Gordura <strong>'+number(p.fat,'kg')+'</strong></span><span>Massa livre de gordura <strong>'+number(p.lean,'kg')+'</strong></span></div>'+
      '<p class="tiny muted">Massa livre de gordura calculada por diferença'+(p.derivedFat?'; gordura calculada a partir de peso e percentual da mesma leitura':'')+'.</p></details>':'';
    const compDetail='<section class="body-explore-detail" aria-live="polite" aria-labelledby="body-explore-field-heading">'+
      '<div class="row-between"><h3 id="body-explore-field-heading">'+(compSimulation?'Registro · ':'')+esc(c.label)+'</h3><strong>'+number(latest?.value,c.unit)+'</strong></div>'+
      '<p class="small muted">'+esc(sourceText(latest))+(latest?' · '+esc(latest.method)+(latest.origin?' · '+esc(latest.origin):''):'')+'</p>'+
      (c.alternatives.length?'<p class="small muted">'+c.alternatives.map(r=>'Outra leitura na data: '+number(r.value,c.unit)+' · '+esc(r.source)+(r.origin?' · '+esc(r.origin):'')).join('<br>')+'</p>':'')+
      (mode==='compare'?'<p class="body-explore-delta">Variação em '+model.period+' dias: <strong>'+signed(c.delta,c.deltaUnit)+'</strong>'+(c.delta!=null?' · '+dateText(c.first.date)+' ('+number(c.first.value,c.unit)+') → '+dateText(c.last.date)+' ('+number(c.last.value,c.unit)+')':' · são necessárias duas leituras comparáveis no período')+'</p>':'')+
      indicatorHistory(c,c.comparableHistory,c.history.slice(0,12).map(r=>'<div class="body-comp-history-row"><span>'+dateText(r.date)+'<small>'+esc(r.source)+' · '+esc(r.method)+(r.origin?' · '+esc(r.origin):'')+'</small></span><strong>'+number(r.value,c.unit)+'</strong></div>').join(''))+partition+
      '<div class="body-explore-actions"><button type="button" class="primary" data-action="body-explore-bio" data-field="'+c.id+'">Registrar leitura manual</button>'+
      (latest?.source==='Galaxy Watch · manual'?'<button type="button" class="button-inline" data-action="body-explore-bio" data-field="'+c.id+'" data-date="'+esc(latest.date)+'">Editar leitura</button>':'')+'</div></section>';
    const compSlider=(id,label,unit,min,max)=>{
      const value=compSimulation[id];
      return '<label class="body-sim-slider"><span>'+label+' <output>'+number(value,unit)+'</output></span><input type="range" data-body-sim-field="'+id+'" aria-label="Simular '+label+'" min="'+Math.min(min,value)+'" max="'+Math.max(max,value)+'" step="0.1" value="'+value+'"></label>';
    };
    const compositionSim=mode==='composition'&&!historical?'<div class="body-sim-controls"><button type="button" class="button-inline" data-action="body-explore-sim" aria-pressed="'+simOpen+'">'+(simOpen?'Encerrar simulação':'Simular composição')+'</button>'+(simOpen?'<p class="small muted">Exemplo ilustrativo, sem gravação. Outros indicadores não são simulados.</p>'+compSlider('bodyFatPercent','Gordura corporal','%',5,50)+compSlider('skeletalMuscleKg','Músculo esquelético','kg',15,60)+'<button type="button" class="button-inline" data-action="body-explore-sim-reset">Restaurar referências</button>':'')+'</div>':'';
    const visualDates=!compSimulation&&isComposition?'<p class="tiny muted body-tissue-dates">Gordura: '+esc(sourceText(model.metrics.bodyFatPercent))+' · Músculo: '+esc(sourceText(model.metrics.skeletalMuscleKg))+(visual.fat.date&&visual.muscle.date&&visual.fat.date!==visual.muscle.date?' · leituras em datas distintas':'')+'</p>':'';
    const pair=mode==='compare'&&isComposition?BODY.compositionPair(state,selectedDay,model.period):null;
    const comparisonFigure=(item,label)=>'<figure class="body-pair-figure"><figcaption><strong>'+label+'</strong><span>'+dateText(item.date)+'</span></figcaption>'+root.ForjaMuscleBody.measurementFigure({view,composition:item.visual})+'<div class="body-pair-values"><span>Gordura <strong>'+number(item.visual.fat.value,'%')+'</strong></span><span>Músculo <strong>'+number(item.visual.muscle.value,'kg')+'</strong></span></div></figure>';
    const visualCompare=mode==='compare'&&isComposition?'<details class="body-visual-compare" data-body-disclosure="pair"'+(pair?' open':'')+'><summary>Comparar silhuetas</summary>'+(pair?'<p class="tiny muted">Duas leituras manuais completas no período, na mesma escala ilustrativa. As datas podem diferir das do indicador selecionado.</p><div class="body-pair-grid">'+comparisonFigure(pair.first,'Anterior')+comparisonFigure(pair.last,'Recente')+'</div>':'<p class="small muted">São necessárias duas leituras manuais completas de gordura e músculo no período. Não combinamos avaliações de datas diferentes.</p>')+'</details>':'';
    const composition='<div class="body-explore-stage"><div class="body-explore-stage-main"><div class="body-explore-map body-floating-map body-composition-map">'+(simOpen?'<span class="body-sim-badge">Simulação</span>':'')+draw([],true,compMarkers)+compPins+'</div>'+compositionSim+
      '<div class="body-tissue-key"><span><i></i> Músculo</span><span><i></i> Gordura</span></div>'+visualDates+'<p class="tiny muted">Forma ilustrativa em escala fixa; não representa distribuição anatômica medida. '+(visual?.fat.level===null?'Gordura sem leitura. ':'')+(visual?.muscle.level===null?'Músculo sem leitura. ':'')+'Indicadores do corpo inteiro. A bioimpedância é uma estimativa; músculos e água não são parcelas adicionais da massa livre de gordura.</p>'+visualCompare+'</div>'+compDetail+'</div>';
    return '<section class="evo-section body-explorer" id="body-explorer" aria-labelledby="body-explorer-heading">'+
      '<div class="body-explore-heading"><h2 id="body-explorer-heading" class="ui-head-with-ico">'+evoPairIco('meu-corpo',24)+'<span>Meu corpo</span></h2>'+
      (dates.length?'<div class="body-explore-date"><label for="body-explore-date">Avaliação</label><select id="body-explore-date" data-body-history><option value=""'+(!historical?' selected':'')+'>Atual</option>'+dates.filter(d=>d!==day).map(d=>'<option value="'+esc(d)+'"'+(historical&&d===selectedDay?' selected':'')+'>'+dateText(d)+'</option>').join('')+'</select></div>':'<small class="muted">Dados locais</small>')+'</div>'+
      (historical?'<p class="tiny muted body-explore-history-note">Histórico · últimos registros até a avaliação selecionada.</p>':'')+
      '<div class="body-explore-kpis">'+'<div class="body-weight-kpi"><button type="button" data-action="body-explore-weight" aria-controls="evo-weight-history" aria-label="Ver histórico de peso">'+kpi('Peso',model.weight,'kg')+'</button></div>'+kpi('Altura',model.height,'cm')+(isComposition?'':kpi('Gordura',model.metrics.bodyFatPercent,'%'))+'</div>'+
      '<div class="body-explore-toolbar">'+modeControls+(mode==='compare'?'':viewControls)+'</div>'+compareControls+(isComposition?composition:measures)+'</section>';
  }

  function renderWeight(state,day,limit,opts={}){
    const model=weightModel(state,day,limit),days=periodDays(opts.bodyDays??30);
    const period=bodyPeriod(model.all,day,days,'weight');
    return '<section id="evo-panel-weight" class="evo-pane" role="tabpanel" aria-labelledby="evo-tab-weight">'+
      (opts.bodyExplorerHTML||'')+
      '<details class="evo-section evo-body-chart" id="evo-weight-history" '+(opts.weightOpen?'open':'')+'><summary id="evo-weight-heading">Histórico de peso</summary>'+
      periodButtons('body',days)+renderBodyComparison(period,'weight','kg',model.latest,model.initial,model.desired)+weightSVG(model,period)+
      '<button type="button" class="evo-cta evo-body-register" data-action="evo-add-weight">Adicionar uma pesagem</button>'+
      '<p class="evo-footnote">Toque em um ponto para ver o corpo na data · pontilhado = meta.</p>'+
      '<details class="evo-history-fold" '+(opts.weightListOpen?'open':'')+'><summary>Pesagens registradas <span>'+model.all.length+'</span></summary>'+
      '<div class="evo-history-list">'+(model.history.length?model.history.map(row=>
        '<div class="evo-history-row"><strong>'+fmt(row.weight)+' kg</strong><span>'+new Date(toUTC(row.date)).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})+(row.initial?' · referência':'')+'</span></div>').join(''):'<p class="evo-empty">Ainda não há pesagens.</p>')+'</div>'+
      (model.all.length>model.history.length?'<button class="evo-more-button" type="button" data-action="evo-weight-more">Ver mais pesagens ('+(model.all.length-model.history.length)+')</button>':'')+'</details></details>'+(opts.bodyToolsHTML||'')+'</section>';
  }
  function indexedEntries(nutrition){
    const map=new Map();
    for(const e of nutrition?.entries||[]){
      if(!map.has(e.date))map.set(e.date,[]);
      map.get(e.date).push(e);
    }
    return map;
  }
  function nutritionWindow(nutrition,endDay,days){
    const byDate=indexedEntries(nutrition);
    const series=[];
    for(let i=days-1;i>=0;i--){
      const date=moveDate(endDay,-i),entries=byDate.get(date)||[];
      const info=entries.length?N.recordedBreakdown(entries,date):null;
      const tgt=G.active(nutrition?.settings||{},date);
      series.push({date,recorded:entries.length>0,totals:info?.totals||null,
        counts:info?.counts||null, target:tgt?.values||null});
    }
    return series;
  }
  function drawEnergy(series,nowTarget){
    const known=series.filter(r=>r.totals?.energyKcal!=null);
    const target=Number.isFinite(nowTarget)?nowTarget:null;
    const max=Math.max(1200,...known.map(r=>r.totals.energyKcal),target||0)*1.13;
    const scaleY=n=>177-n/max*152;
    const width=352,left=37,right=width-9;
    const scaleX=i=>left+(right-left)*i/Math.max(1,series.length-1);
    const tickCount=4;
    const grid=Array.from({length:tickCount+1},(_,i)=>{
      const n=max*i/tickCount;
      return '<g><line x1="'+left+'" x2="'+right+'" y1="'+scaleY(n)+'" y2="'+scaleY(n)+
        '" stroke="var(--evo-grid,#344658)"/><text x="32" y="'+(scaleY(n)+3)+'" fill="var(--evo-axis,#B0C0D0)" text-anchor="end" font-size="9">'+fmt(n,0)+'</text></g>';
    }).join('');
    const targetLine=target!=null?'<line x1="'+left+'" x2="'+right+'" y1="'+scaleY(target)+'" y2="'+scaleY(target)+'" stroke="var(--evo-target,#929AA5)" stroke-dasharray="5 4" stroke-width="1.3"/>'+
      '<text x="'+right+'" y="'+Math.max(12,scaleY(target)-7)+'" fill="var(--evo-target-text,#B8C9D8)" font-size="10" text-anchor="end">'+fmt(target,0)+' kcal</text>':'';
    // Only connect consecutive days with recorded values. Missing diary days are gaps, never zero.
    const paths=[];
    let current=[];
    for(let i=0;i<series.length;i++){
      if(series[i].totals?.energyKcal!=null)current.push([scaleX(i),scaleY(series[i].totals.energyKcal)]);
      else if(current.length){if(current.length>1)paths.push(current);current=[];}
    }
    if(current.length>1)paths.push(current);
    const lines=paths.map(points=>'<path d="M '+points.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L ')+
      '" fill="none" stroke="var(--evo-line,#C5F56B)" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>').join('');
    const points=series.map((r,i)=>r.totals?.energyKcal==null?'':'<circle cx="'+scaleX(i)+'" cy="'+scaleY(r.totals.energyKcal)+'" r="4.2"'+
      ' stroke="'+(r.counts?.energyKcal?.estimated||r.counts?.energyKcal?.unknown?'#E6A055':'var(--evo-dot-stroke,#142334)')+
      '" stroke-width="2" fill="var(--evo-line,#C5F56B)"><title>'+stamp(r.date)+' · '+fmt(r.totals.energyKcal)+' kcal registradas'+
      (r.counts?.energyKcal?.estimated?' · estimadas':'')+'</title></circle>').join('');
    const labelDates=[series[0],series[Math.floor((series.length-1)/2)],series.at(-1)];
    const labels=labelDates.map((r,i)=>'<text x="'+scaleX(i===0?0:i===1?Math.floor((series.length-1)/2):series.length-1)+
      '" y="207" font-size="10" fill="var(--evo-axis,#B0C0D0)" text-anchor="'+(i===0?'start':i===2?'end':'middle')+'">'+stamp(r.date)+'</text>').join('');
    return '<div class="evo-chart"><svg class="evo-plot" viewBox="0 0 352 216" role="img" aria-label="Consumo calórico registrado em '+known.length+
      ' de '+series.length+' dias. Dias sem registro estão em branco">'+grid+targetLine+lines+points+labels+'</svg></div>';
  }
  function macroSummary(series){
    const keys=['fatG','proteinG','carbsG'];
    const complete=series.filter(row=>row.recorded&&keys.every(k=>row.totals?.[k]!=null));
    const average=Object.fromEntries(['fatG','proteinG','carbsG','fiberG'].map(k=>{
      const withValues=complete.filter(r=>Number.isFinite(r.totals?.[k]));
      return [k,withValues.length?withValues.reduce((sum,row)=>sum+row.totals[k],0)/withValues.length:null];
    }));
    const anyEstimate=complete.some(r=>keys.some(k=>(r.counts?.[k]?.estimated||0)>0));
    const anyUnknown=complete.some(r=>keys.some(k=>(r.counts?.[k]?.unknown||0)>0));
    return {average,used:complete.length,days:series.length,anyEstimate,anyUnknown};
  }
  const macroLabels=[['fatG','Lipídios','#FFE66C'],['proteinG','Proteínas','#FA989E'],
    ['carbsG','Carboidratos','#A7D9F0']];
  function donutSegments(values,r,width){
    const safe=values.map(v=>Math.max(0,Number(v)||0));
    const total=safe.reduce((sum,v)=>sum+v,0),circ=2*Math.PI*r;
    if(total<=0)return '<circle cx="175" cy="146" r="'+r+'" stroke="var(--evo-grid,#33495B)" stroke-width="'+width+'" fill="none"/>';
    let offset=0;
    return safe.map((value,i)=>{
      const len=circ*(value/total),markup='<circle cx="175" cy="146" r="'+r+'" fill="none" stroke="'+macroLabels[i][2]+
        '" stroke-width="'+width+'" stroke-dasharray="'+len+' '+(circ-len)+'" stroke-dashoffset="'+(-offset)+
        '" transform="rotate(-90 175 146)"/>';
      offset+=len;return markup;
    }).join('');
  }
  function renderMacroRing(summary,goal){
    const energyFactor={fatG:9,proteinG:4,carbsG:4};
    const values=macroLabels.map(([key])=>(summary.average[key]||0)*energyFactor[key]),total=values.reduce((a,b)=>a+b,0);
    const targets=macroLabels.map(([key])=>(goal?.[key]||0)*energyFactor[key]),targetTotal=targets.reduce((a,b)=>a+b,0);
    const names=macroLabels.map(([key,label,color],i)=>{
      const share=total>0?fmt(values[i]/total*100,0)+'%':'—';
      return '<span class="evo-macro-legend"><i style="background:'+color+'"></i><span>'+label+'</span><strong>'+share+'</strong></span>';
    }).join('');
    const innerText=targetTotal?'Meu objetivo':'Sem meta';
    return '<div class="evo-ring-wrap"><svg viewBox="0 0 350 292" role="img" aria-label="Anel externo: proporção energética aproximada dos macronutrientes registrados, com 9 kcal por grama de gordura e 4 kcal por grama de proteína e carboidrato. Anel interno: metas. Fibras à parte.">'+
      donutSegments(values,100,35)+donutSegments(targets,65,28)+
      '<circle cx="175" cy="146" r="46" fill="var(--evo-donut-center,#142334)"/>'+
      '<text x="175" y="147" text-anchor="middle" font-size="13" font-weight="700" fill="var(--evo-donut-text,#C0D1E0)">'+innerText+'</text>'+
      '<text x="175" y="166" text-anchor="middle" font-size="10" fill="var(--evo-axis,#B0C0D0)">'+(targetTotal?'Anel interno':'Configure metas')+'</text>'+
      '<text x="175" y="282" text-anchor="middle" font-size="12" font-weight="700" fill="var(--evo-donut-text,#C2D0DB)">Minha ingestão · anel externo</text>'+
      '</svg></div><div class="evo-legend">'+names+'</div>';
  }
  function renderAverages(summary,goal){
    const keys=[...macroLabels,['fiberG','Fibras','#B89169']];
    const all=keys.flatMap(([k])=>[summary.average[k],goal?.[k]]).filter(Number.isFinite);
    const maximum=Math.max(1,...all)*1.15,baseline=181,usable=133;
    const y=n=>baseline-(n/maximum)*usable;
    const bars=keys.map(([k,label,color],i)=>{
      const value=summary.average[k],target=goal?.[k];
      const center=56+i*77,h=value==null?0:baseline-y(value),isPresent=value!=null;
      return '<g><rect x="'+(center-19)+'" y="'+(isPresent?y(value):baseline)+'" width="38" height="'+h+
        '" rx="3" fill="'+color+'" opacity=".9"/>'+
        (Number.isFinite(target)?'<line x1="'+(center-25)+'" x2="'+(center+25)+'" y1="'+y(target)+'" y2="'+y(target)+
          '" stroke="'+color+'" stroke-width="2" stroke-dasharray="4 3"/>':'')+
        '<text x="'+center+'" y="'+Math.max(19,isPresent?y(value)-9:28)+'" text-anchor="middle" fill="var(--evo-value,#F3F6FB)" font-size="12" font-weight="700">'+
        (isPresent?fmt(value,0)+' g':'—')+'</text>'+
        '<text x="'+center+'" y="200" text-anchor="middle" fill="var(--evo-donut-text,#C5D4E3)" font-size="11">'+label+'</text>'+
        '<text x="'+center+'" y="218" text-anchor="middle" fill="var(--evo-axis,#B6C8D8)" font-size="9">'+
        (Number.isFinite(target)?'Meta '+fmt(target,0)+'g':'Sem meta')+'</text></g>';
    }).join('');
    return '<div class="evo-chart"><svg viewBox="0 0 350 231" class="evo-plot" role="img" aria-label="Média dos macronutrientes registrados, em gramas, comparada com metas indicadas por linhas tracejadas">'+
      '<line x1="19" x2="335" y1="'+baseline+'" y2="'+baseline+'" stroke="var(--evo-grid,#496071)"/>'+bars+'</svg></div>';
  }
  function renderNutrition(nutrition,day,periods){
    const target=G.active(nutrition?.settings||{},day)?.values||null;
    const energyDays=periodDays(periods.energy),macroDays=periodDays(periods.macros),averageDays=periodDays(periods.average);
    const seriesEnergy=nutritionWindow(nutrition,day,energyDays),knownEnergy=seriesEnergy.filter(r=>r.totals?.energyKcal!=null);
    const summaries={macros:macroSummary(nutritionWindow(nutrition,day,macroDays)),
      average:macroSummary(nutritionWindow(nutrition,day,averageDays))};
    const macros=summaries.macros,avg=summaries.average;
    const energyNoData=knownEnergy.length===0;
    const fiber=macros.average.fiberG;
    return '<section id="evo-panel-nutrition" class="evo-pane" role="tabpanel" aria-labelledby="evo-tab-nutrition">'+
      '<section class="evo-section" aria-labelledby="evo-energy-title"><h2 id="evo-energy-title">Objetivo (kcal)</h2>'+
      periodButtons('energy',energyDays)+
      '<div class="evo-section-description">Consumo registrado × meta diária'+(knownEnergy.length?' · '+knownEnergy.length+'/'+energyDays+' dias com dados':'')+'</div>'+
      (energyNoData?'<p class="evo-empty">Nenhuma caloria registrada neste período. O gráfico não transforma dias vazios em consumo zero.</p>':drawEnergy(seriesEnergy,target?.energyKcal))+
      '<p class="evo-footnote">A linha mostra somente os alimentos lançados. ≈ estimativas e composições parciais não representam a ingestão total do dia.</p></section>'+
      '<section class="evo-section" aria-labelledby="evo-macro-title"><h2 id="evo-macro-title">Distribuição de macros (%)</h2>'+
      periodButtons('macros',macroDays)+
      '<div class="evo-section-description">Anel externo: ingestão registrada · interno: objetivo</div>'+
      (macros.used?renderMacroRing(macros,target):'<p class="evo-empty">Registre lipídios, proteínas e carboidratos para comparar a distribuição.</p>')+
      '<div class="evo-fiber"><i></i><span>Fibras (acompanhadas à parte)</span><strong>'+fmt(fiber,0)+' g'+
      (Number.isFinite(target?.fiberG)?' / '+fmt(target.fiberG,0)+' g':'')+'</strong></div>'+
      '<p class="evo-footnote">'+macros.used+' dia(s) com macros disponíveis; porcentagens energéticas aproximadas pelos fatores 9/4/4 kcal por grama de gordura/proteína/carboidrato. Não recalculamos a energia declarada nos rótulos. Fibras não entram no anel para evitar dupla contagem.'+
      (macros.anyEstimate||macros.anyUnknown?' Inclui subtotais estimados ou incompletos.':'')+'</p></section>'+
      '<section class="evo-section" aria-labelledby="evo-averages-title"><h2 id="evo-averages-title">Média de macronutrientes (g)</h2>'+
      periodButtons('average',averageDays)+
      (avg.used?renderAverages(avg,target):'<p class="evo-empty">Não há dados nutricionais suficientes para a média deste período.</p>')+
      '<div class="evo-bar-legend">Barras = médias registradas <span aria-hidden="true">·</span> Traços = metas atuais</div>'+
      '<p class="evo-footnote">Média calculada somente nos '+avg.used+' dia(s) com lipídios, proteínas e carboidratos informados, não sobre todos os dias do calendário.'+
      (avg.anyEstimate||avg.anyUnknown?' Há estimativas ou nutrientes faltantes, que reduzem a precisão.':'')+'</p></section>'+
      '<button type="button" class="evo-link" data-action="nutrition-open">Registrar ou revisar refeições <span aria-hidden="true">›</span></button>'+
      '</section>';
  }
  function renderNutritionUnified(nutrition,day,days=7){
    const span=periodDays(days);
    const target=G.active(nutrition?.settings||{},day)?.values||null;
    const series=nutritionWindow(nutrition,day,span);
    const knownEnergy=series.filter(r=>r.totals?.energyKcal!=null);
    const summary=macroSummary(series);
    const energyFactor={fatG:9,proteinG:4,carbsG:4};
    const shareVals=macroLabels.map(([k])=>(summary.average[k]||0)*energyFactor[k]);
    const shareTotal=shareVals.reduce((a,b)=>a+b,0);
    const shareBar=shareTotal>0?'<div class="evo-macro-share-bar" role="img" aria-label="Divisão energética aproximada dos macros">'+
      macroLabels.map(([,label,color],i)=>'<span style="width:'+(shareVals[i]/shareTotal*100).toFixed(1)+'%;background:'+color+'" title="'+label+': '+fmt(shareVals[i]/shareTotal*100,0)+'%"></span>').join('')+'</div>':'';
    const shareLegend=macroLabels.map(([k,label,color],i)=>'<span class="evo-macro-legend" data-macro="'+k+'"><span class="evo-macro-ico" style="color:'+color+'">'+evoIco(k)+'</span><span>'+label+'</span><strong>'+(shareTotal>0?fmt(shareVals[i]/shareTotal*100,0)+'%':'—')+'</strong></span>').join('');
    const fiber=summary.average.fiberG;
    return '<section id="evo-panel-nutrition" class="evo-pane evo-pane-nutrition-unified" role="tabpanel" aria-labelledby="evo-tab-nutrition">'+
      '<div class="evo-unified-period-bar"><span class="evo-unified-period-lbl">Período</span>'+periodButtons('nutrition',span)+'</div>'+
      '<section class="evo-section" aria-labelledby="evo-energy-title"><h2 id="evo-energy-title" class="ui-head-with-ico">'+evoPairIco('calorias-metas',24)+'<span>Calorias vs. meta (kcal)</span></h2>'+
      '<div class="evo-section-description">'+(knownEnergy.length?knownEnergy.length+'/'+span+' dias registrados':'Sem registros no período')+'</div>'+
      (!knownEnergy.length?'<div class="forja-empty-emblem-row">'+evoEmblem('tendenciaNutri',46)+'<p class="evo-empty">Sem calorias registradas neste período.</p></div>':drawEnergy(series,target?.energyKcal))+
      '</section>'+
      '<section class="evo-section" aria-labelledby="evo-averages-title"><h2 id="evo-averages-title">Macros · média (g) e divisão (%)</h2>'+
      (summary.used?renderAverages(summary,target)+'<div class="evo-bar-legend">Média de '+summary.used+' dia(s) · traço = meta</div>'+
        '<div class="evo-macro-share-wrap"><small class="evo-macro-share-title">Divisão calórica</small>'+shareBar+'<div class="evo-legend">'+shareLegend+'</div></div>':
        '<div class="forja-empty-emblem-row">'+evoEmblem('tendenciaNutri',44)+'<p class="evo-empty">Sem macros registrados neste período.</p></div>')+
      '<div class="evo-fiber"><span class="evo-fiber-lbl"><span class="evo-fiber-ico">'+evoIco('fiberG')+'</span><span>Fibras</span></span><strong>'+fmt(fiber,0)+' g'+
      (Number.isFinite(target?.fiberG)?' / '+fmt(target.fiberG,0)+' g':'')+'</strong></div>'+
      '</section>'+
      '</section>';
  }
  const api={moveDate,periodDays,weightModel,bodyPeriod,measuresModel,groupVolume,renderGroupVolume,nutritionWindow,macroSummary,renderHeader,renderWeight,renderBodyExplorer,renderNutrition,renderNutritionUnified,renderTreadmill};
  root.ForjaEvolutionDashboard=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
