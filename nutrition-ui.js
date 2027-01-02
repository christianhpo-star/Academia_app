/* Local meal diary. No personal profile or meals shipped in this file. */
(function(root){
  'use strict';
  const N=root.ForjaNutrition,CAT=root.ForjaNutritionCatalog;
  const G=root.ForjaNutritionGoals||(typeof require==='function'?require('./nutrition-goals.js'):null);
  const B=root.ForjaEnergyBalance||(typeof require==='function'?require('./nutrition-balance.js'):null);
  const PRESETS=root.ForjaMealPresets||(typeof require==='function'?require('./nutrition-presets.js'):null);
  const BODY=root.ForjaBodyMeasures||(typeof require==='function'?require('./body-measures.js'):null);
  const ACT=root.ForjaActivity||(typeof require==='function'?require('./activity.js'):null);
  const HEALTH=root.ForjaHealthImport||(typeof require==='function'?require('./health-import.js'):null);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=v=>v==null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(v);
  // Local hours, end exclusive. A late entry belongs to a period, not an invented minute.
  const mealWindows={breakfast:[5,11],lunch:[11,15],dinner:[18,22],supper:[21,24]};
  const minuteOfDay=now=>now.getHours()*60+now.getMinutes();
  const formatMinute=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const weekend=date=>[0,6].includes(new Date(date+'T12:00:00Z').getUTCDay());
  // Use local observations, never the midpoint of an estimated period. One vote per day.
  function mealHabit(entries,type,date){
    if(type==='other')return null;
    const since=B.shift(date,-56),days=new Map();
    for(const e of entries){
      if(e.mealType!==type||e.date>=date||e.date<since)continue;
      const clock=e.observedLocalTime||(!e.estimatedPeriod&&e.time);
      if(typeof clock!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))continue;
      const minute=Number(clock.slice(0,2))*60+Number(clock.slice(3));
      if(!days.has(e.date))days.set(e.date,new Set());
      days.get(e.date).add(minute);
    }
    // Multiple separate meals of one kind on the same day are ambiguous.
    const dates=[...days.keys()].filter(d=>days.get(d).size===1).sort().reverse();
    const isWeekend=weekend(date),similar=dates.filter(d=>weekend(d)===isWeekend);
    const sample=(similar.length>=4?similar:dates).slice(0,9).map(d=>[...days.get(d)][0]).sort((a,b)=>a-b);
    if(sample.length<4)return null;
    const mid=Math.floor(sample.length/2);
    const center=Math.round((sample[mid]+sample[sample.length-1-mid])/30)*15;
    if(sample.filter(m=>Math.abs(m-center)<=60).length<Math.ceil(sample.length*.75))return null;
    return {center,start:Math.max(0,center-60),end:Math.min(1440,center+60)};
  }
  function nextMealType(entries,daily,date,now=new Date()){
    const pending=Object.keys(labels).filter(type=>type!=='other'&&!daily.some(e=>e.mealType===type));
    const minute=minuteOfDay(now);
    let best=null,distance=Infinity;
    for(const type of pending){
      const habit=mealHabit(entries,type,date);
      if(!habit||minute<habit.start||minute>=habit.end)continue;
      const delta=Math.abs(minute-habit.center);
      if(delta<distance){best=type;distance=delta;}
    }
    return best||pending[0];
  }
  function mealTiming(entry,today,now=new Date(),retrospective=false,entries=[]){
    const window=mealWindows[entry.mealType],minute=minuteOfDay(now);
    const habit=mealHabit(entries,entry.mealType,entry.date);
    const range=habit?[habit.start,habit.end]:window?.map(h=>h*60);
    const live=!retrospective&&entry.date===today;
    const current=live&&(!range||(minute>=range[0]&&minute<range[1]));
    // Keep a bounded signal for routine changes without learning a breakfast logged at night.
    const plausible=live&&(!window||minute>=(window[0]-2)*60&&minute<(window[1]+2)*60);
    return {recordedAt:now.toISOString(),observedLocalTime:plausible?formatMinute(minute):null,
      time:current?formatMinute(minute):null,
      estimatedPeriod:!current&&range?range.map(formatMinute).join('–'):null};
  }
  const labels={breakfast:'Café da manhã',lunch:'Almoço',snack:'Lanche',dinner:'Jantar',supper:'Ceia',other:'Outros registros'};
  const nutrients={energyKcal:'Energia',proteinG:'Proteínas',carbsG:'Carboidratos',fatG:'Gorduras',fiberG:'Fibras'};
  const units={g:'g',ml:'ml',unit:'unidade(s)',spoon:'colher(es)',ladle:'concha(s)',portion:'porção(ões)'};
  const clone=v=>JSON.parse(JSON.stringify(v));
  const id=p=>p+'-'+(root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  const button=(action,text,attrs='',cls='secondary')=>`<button type="button" class="${cls}" data-nd="${action}" ${attrs}>${text}</button>`;
  const EXPAND_CHEVRON='<span class="nd-chevron fold-local" aria-hidden="true"></span>';
  const uiPair=(slug,sz=26)=>`<span class="ui-pair-ico" style="--ui-ico-sz:${sz}px" aria-hidden="true"><img class="ui-ico-dark" src="./assets/brand/ui-${slug}-dark.webp" alt="" width="${sz}" height="${sz}" loading="lazy" decoding="async"><img class="ui-ico-light" src="./assets/brand/ui-${slug}-light.webp" alt="" width="${sz}" height="${sz}" loading="lazy" decoding="async"></span>`;
  const MACRO_ICONS=Object.freeze({
    proteinG:'<svg class="fi fi-sm nd-macro-svg is-protein" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 13C7 9 9 5 13 3.3A6 6 0 0 1 20.7 11C19 15 15 17 11 17Z" fill="currentColor" fill-opacity="0.28"/><path d="M8 14 5.4 16.6A2 2 0 1 0 4.8 20A2 2 0 1 0 8.2 19.1L11 16.5M13 7.5Q14.3 6 16 6.5"/></svg>',
    carbsG:'<svg class="fi fi-sm nd-macro-svg is-carbs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 15C2 9 6 6 12 6S22 9 22 15Q22 18 19 18H5Q2 18 2 15Z" fill="currentColor" fill-opacity="0.28"/><path d="M6 7.5 8 11M11 6 13 10M16 6.7 18 10"/></svg>',
    fatG:'<svg class="fi fi-sm nd-macro-svg is-fat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2C10 5.6 4.8 10.5 4.8 14.6A7.2 7.2 0 0 0 19.2 14.6C19.2 10.5 14 5.6 12 2Z" fill="currentColor" fill-opacity="0.28"/><path d="M8.5 14.5Q8.5 17 11 18"/></svg>',
    fiberG:'<svg class="fi fi-sm nd-macro-svg is-fiber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 18C1.5 8 8.5 4.5 21 3C21 15 17.5 22 5 18Z" fill="currentColor" fill-opacity="0.28"/><path d="M2.5 21 16 8M9 14.7V10M12 12H16"/></svg>'
  });
  const options=(obj,current)=>Object.entries(obj).map(([v,l])=>`<option value="${esc(v)}" ${v===String(current)?'selected':''}>${esc(l)}</option>`).join('');
  const field=(name,label,value='',extra='')=>`<div class="field"><label for="nd-${name}">${label}</label><input id="nd-${name}" name="${name}" value="${esc(value??'')}" ${extra}></div>`;
  const select=(name,label,obj,value)=>`<div class="field"><label for="nd-${name}">${label}</label><select id="nd-${name}" name="${name}">${options(obj,value)}</select></div>`;
  const dateBR=d=>d.split('-').reverse().join('/');
  // One step editor, mounted in the active context. The nutrition form uses
  // the same fields/validation as Home; history and destructive actions live in Evolution.
  // Body intent and nutrition intent remain separate contracts. Align new
  // profiles only when the mapping is unambiguous; never mutate an existing goal.
  function observedWeight(state,day){
    return (state.weights||[]).filter(w=>!w.initial&&N.dateOk(w.date)&&w.date<=day&&Number.isFinite(w.weight)&&w.weight>=30&&w.weight<=350)
      .slice().sort((a,b)=>b.date.localeCompare(a.date))[0]||null;
  }
  const goalLabels={recomposition:'Recomposição corporal',loss:'Redução de gordura',maintain:'Manutenção',gain:'Ganho gradual'};
  function bodyNutritionGoal(state,day){
    const mode=state.settings?.goalMode;
    const direct={recomposition:'recomposition',fat_loss:'loss',muscle_gain:'gain',maintenance:'maintain'};
    if(Object.hasOwn(direct,mode))return direct[mode];
    if(mode!=='weight')return null;
    const current=observedWeight(state,day),target=state.settings?.targetWeight;
    if(!current||typeof target!=='number'||!Number.isFinite(target)||target<30||target>350||Math.abs(target-current.weight)<.2)return null;
    return target<current.weight?'loss':'gain';
  }
  function stepEditor(rows,date,prefix='home'){
    if(!['home','nd'].includes(prefix))throw Error('Invalid steps context');
    const current=(rows||[]).find(row=>row.date===date);
    const quick=prefix==='home',fieldId=prefix+'-step-count',dateId=prefix+'-step-date';
    const dateField='<div class="field"><label for="'+dateId+'">Data do registro</label><input id="'+dateId+'" name="date" type="date" max="'+esc(date)+'" value="'+esc(date)+'" required></div>';
    return '<form id="'+prefix+'-steps-form" class="home-steps-form shared-steps-form">'+
      '<div class="field home-steps-count"><label for="'+fieldId+'" class="home-step-label">Número de passos</label>'+
      '<input id="'+fieldId+'" name="steps" type="number" inputmode="numeric" min="0" max="100000" step="1" value="'+(current?current.steps:'')+'" placeholder="Nº de passos (ex.: 8500)" required></div>'+
      '<button type="submit" class="primary">'+(current?'Atualizar':'Salvar')+'</button>'+
      (quick?'<details class="home-steps-advanced"><summary>Registrar outra data</summary>'+dateField+'</details>':'<div class="shared-steps-date">'+dateField+'</div>')+'</form>';
  }
  function updateStepForm(form,rows,date){
    const row=(rows||[]).find(x=>x.date===date),count=form?.elements.namedItem('steps');
    if(count)count.value=row?String(row.steps):'';
    const submit=form?.querySelector('button[type="submit"]');if(submit)submit.textContent=row?'Atualizar':'Salvar';
  }
  function stepResult(rows,date,count,today){
    if(typeof date!=='string'||date>today)return {error:'Não é possível registrar passos de um dia futuro.'};
    return ACT.upsertSteps(rows||[],date,count);
  }
  function stepHistory(rows,limit=10){
    return (rows||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit).map(row=>
      '<div class="nd-step-history-row"><span>'+dateBR(row.date)+' · '+fmt(row.steps)+' passos'+(row.source==='health-connect'?' · Health Connect'+(row.closedWindow?'':' (parcial)'):' · Manual')+'</span>'+
      '<button type="button" class="button-inline" data-action="steps-edit" data-date="'+esc(row.date)+'">Editar</button>'+
      '<button type="button" class="button-inline" data-action="steps-remove" data-date="'+esc(row.date)+'">Excluir</button></div>').join('');
  }
  // Explicitly scoped to locally verified product art. No unverified branded picture is rendered.
  // SVG category illustrations are offline, deterministic and available for saved legacy items.
  // Bold Phosphor-style duotone inline SVGs (MIT aesthetic, offline-safe, 24x24 grid).
  // Soft tinted fill layer (.30 opacity) + crisp 1.9 stroke contour for clear recognition at small sizes.
  const FOOD_ICONS={
    yogurt:'<path d="M5 9h14l-1.4 10.2A2 2 0 0 1 15.6 21H8.4a2 2 0 0 1-2-1.8L5 9Z" fill="currentColor" fill-opacity=".22" stroke="none"/><path d="M4 9h16l-1.4 10.2A2 2 0 0 1 16.6 21H7.4a2 2 0 0 1-2-1.8L4 9Z"/><path d="M6.5 5h11a1 1 0 0 1 .9.55L20 9H4l1.6-3.45A1 1 0 0 1 6.5 5Z"/><circle cx="12" cy="14.5" r="2.2" fill="currentColor" fill-opacity=".45" stroke="none"/><path d="M12 12.2v1.2"/>',
    drink:'<path d="M6.5 8h11l-1 12a2 2 0 0 1-2 1.8h-5a2 2 0 0 1-2-1.8L6.5 8Z" fill="currentColor" fill-opacity=".24" stroke="none"/><path d="M6 8h12l-1.1 11.9A2 2 0 0 1 14.9 21.7H9.1a2 2 0 0 1-2-1.8L6 8Z"/><path d="M5 8h14"/><path d="M12 8V4l4-1.5"/><path d="M7.2 13h9.6"/>',
    whey:'<rect x="6" y="7" width="12" height="14" rx="2.5" fill="currentColor" fill-opacity=".24" stroke="none"/><rect x="6" y="7" width="12" height="14" rx="2.5"/><path d="M8 3h8a1 1 0 0 1 1 1v3H7V4a1 1 0 0 1 1-1Z" fill="currentColor" fill-opacity=".35"/><path d="M10.5 14l1.5-2.5 1.5 2.5-1.5 3-1.5-3Z" fill="currentColor" stroke="none"/>',
    rice:'<path d="M3 13h18a9 9 0 0 1-18 0Z" fill="currentColor" fill-opacity=".26" stroke="none"/><path d="M3 13h18a9 9 0 0 1-18 0Z"/><path d="M5 13c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M8.5 10.5h.01M12 9.5h.01M15.5 10.5h.01" stroke-width="2.6"/>',
    beans:'<path d="M3 13h18a9 9 0 0 1-18 0Z" fill="currentColor" fill-opacity=".24" stroke="none"/><path d="M3 13h18a9 9 0 0 1-18 0Z"/><ellipse cx="8.5" cy="10.2" rx="2.1" ry="1.4" transform="rotate(-18 8.5 10.2)" fill="currentColor" fill-opacity=".5"/><ellipse cx="13.2" cy="9.4" rx="2.1" ry="1.4" transform="rotate(14 13.2 9.4)" fill="currentColor" fill-opacity=".5"/><ellipse cx="16.4" cy="11.2" rx="1.9" ry="1.3" transform="rotate(-12 16.4 11.2)" fill="currentColor" fill-opacity=".4"/>',
    chicken:'<path d="M15.5 4.5a5.5 5.5 0 0 1 4 9.3c-1.8 1.9-5.3 2.7-7.7 1.7l-3.3 3.3a1.8 1.8 0 0 1-2.5 0l-.8-.8a1.8 1.8 0 0 1 0-2.5l3.3-3.3c-1-2.4-.2-5.9 1.7-7.7a5.5 5.5 0 0 1 5.3 0Z" fill="currentColor" fill-opacity=".24" stroke="none"/><path d="M15.5 4.5a5.5 5.5 0 0 1 4 9.3c-1.8 1.9-5.3 2.7-7.7 1.7l-3.3 3.3a1.8 1.8 0 0 1-2.5 0 1.8 1.8 0 0 1-1.3-3.1l3.3-3.3c-1-2.4-.2-5.9 1.7-7.7a5.5 5.5 0 0 1 5.3 0Z"/><circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none"/>',
    egg:'<path d="M12 3C8.2 3 5.5 8.5 5.5 13.2a6.5 6.5 0 0 0 13 0C18.5 8.5 15.8 3 12 3Z" fill="currentColor" fill-opacity=".2" stroke="none"/><path d="M12 3C8.2 3 5.5 8.5 5.5 13.2a6.5 6.5 0 0 0 13 0C18.5 8.5 15.8 3 12 3Z"/><circle cx="12" cy="14" r="3" fill="currentColor" fill-opacity=".55" stroke="none"/>',
    banana:'<path d="M6.5 4C5 10.5 8.2 18.2 15.5 20c2.2.5 4.5-.5 4.5-2.5-3.2 1-6.5-.8-9-4.5-1.6-2.4-2.2-5.8-1.5-8.5L6.5 4Z" fill="currentColor" fill-opacity=".28" stroke="none"/><path d="M6.5 4C5 10.5 8.2 18.2 15.5 20c2.2.5 4.5-.5 4.5-2.5-3.2 1-6.5-.8-9-4.5-1.6-2.4-2.2-5.8-1.5-8.5L6.5 4Z"/><path d="M6.5 4 9.5 4.5"/>',
    oats:'<path d="M4 13h16a8 8 0 0 1-16 0Z" fill="currentColor" fill-opacity=".24" stroke="none"/><path d="M4 13h16a8 8 0 0 1-16 0Z"/><path d="M12 13V4"/><path d="M12 9c-2-1-3-3-2-4.5 1.5.5 2.5 2 2 4.5Z" fill="currentColor" fill-opacity=".4"/><path d="M12 9c2-1 3-3 2-4.5-1.5.5-2.5 2-2 4.5Z" fill="currentColor" fill-opacity=".4"/>',
    milk:'<path d="M6.5 8.5 9 4h6l2.5 4.5V20a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V8.5Z" fill="currentColor" fill-opacity=".22" stroke="none"/><path d="M6.5 8.5 9 4h6l2.5 4.5V20a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V8.5Z"/><path d="M6.5 8.5h11"/><rect x="9.5" y="12.5" width="5" height="5" rx="1" fill="currentColor" fill-opacity=".4"/>',
    dessert:'<path d="M6 12h12l-1.5 8a1.5 1.5 0 0 1-1.5 1.2H9A1.5 1.5 0 0 1 7.5 20L6 12Z" fill="currentColor" fill-opacity=".26" stroke="none"/><path d="M6 12h12l-1.5 8a1.5 1.5 0 0 1-1.5 1.2H9A1.5 1.5 0 0 1 7.5 20L6 12Z"/><path d="M5.5 12a3.5 3.5 0 0 1 3-4.6 4 4 0 0 1 7 0 3.5 3.5 0 0 1 3 4.6"/><circle cx="12" cy="5.5" r="1.4" fill="currentColor" stroke="none"/>',
    burger:'<path d="M4 11c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5H4Z" fill="currentColor" fill-opacity=".28" stroke="none"/><path d="M4 11c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5H4Z"/><path d="M3.5 14h17" stroke-width="2.6"/><path d="M4.5 17h15a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17Z" fill="currentColor" fill-opacity=".28"/><path d="M9 8h.01M12 7h.01M15 8h.01" stroke-width="2.2"/>',
    topping:'<path d="M12 3a6 6 0 0 1 6 6c0 4-3 6-6 6s-6-2-6-6a6 6 0 0 1 6-6Z" fill="currentColor" fill-opacity=".26" stroke="none"/><path d="M12 3a6 6 0 0 1 6 6c0 4-3 6-6 6s-6-2-6-6a6 6 0 0 1 6-6Z"/><path d="M12 15v6M9.5 21h5"/>',
    fruit:'<path d="M12 8.5c-2.5-3-7-2.2-7.5 3-.4 4.5 2.8 9.5 6 9.5 1 0 1.2-.6 1.5-.6s.5.6 1.5.6c3.2 0 6.4-5 6-9.5-.5-5.2-5-6-7.5-3Z" fill="currentColor" fill-opacity=".26" stroke="none"/><path d="M12 8.5c-2.5-3-7-2.2-7.5 3-.4 4.5 2.8 9.5 6 9.5 1 0 1.2-.6 1.5-.6s.5.6 1.5.6c3.2 0 6.4-5 6-9.5-.5-5.2-5-6-7.5-3Z"/><path d="M12 8.2C12 5.5 13.8 3.5 16 3"/>',
    food:'<circle cx="12" cy="12" r="7" fill="currentColor" fill-opacity=".2" stroke="none"/><circle cx="12" cy="12" r="7"/><path d="M12 8.5a3.5 3.5 0 1 1-3.5 3.5"/><path d="M3 4v6M5.5 4v6M4.2 10v10M20.5 4v16"/>'
  };
  const FOOD_KINDS={
    'photo:itambe-zero-morango-200g':'yogurt',
    'photo:piracanjuba-proforce-banoffee-250ml':'drink',
    'growth:whey-unknown':'whey',
    'ref:generic-169757':'rice',
    'ref:generic-173735':'beans',
    'ref:generic-171477':'chicken',
    'ref:generic-173424':'egg',
    'ref:generic-173944':'banana',
    'ref:generic-169705':'oats',
    'ref:generic-171265':'milk',
    'recipe:hamburgao-assado-carne-presunto-2026':'burger'
  };
  const normalizedLabel=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function foodKind(item){
    const food=CAT.find(item.foodId||item.id)||item;
    const id=food.id||item.foodId;
    if(FOOD_KINDS[id])return FOOD_KINDS[id];
    if(String(id||'').includes('doce-cascao-adicional'))return 'topping';
    if(String(id||'').includes('doce-cascao'))return 'dessert';
    const label=normalizedLabel(food.name||item.label||'');
    if(/iogurte|yogurt/.test(label))return 'yogurt';
    if(/proforce|pro force|bebida proteica|shake/.test(label))return 'drink';
    if(/whey|suplemento/.test(label))return 'whey';
    if(/monster|energetico|energético|cafe|café/.test(label))return 'drink';
    if(/arroz/.test(label))return 'rice';
    if(/feijao/.test(label))return 'beans';
    if(/hamburgao|hamburg[aã]o|hamburguer|hamb[uú]rguer/.test(label))return 'burger';
    if(/frango/.test(label))return 'chicken';
    if(/ovo/.test(label))return 'egg';
    if(/banana/.test(label))return 'banana';
    if(food.category==='Frutas')return 'fruit';
    if(/aveia/.test(label))return 'oats';
    if(/leite/.test(label))return 'milk';
    if(/acai|sobremesa|sorvete/.test(label))return 'dessert';
    if(/creme|adicional/.test(label))return 'topping';
    return 'food';
  }
  const FOOD_CATEGORY_IMAGES={
    'Bebidas e leite':'cat-bebidas.webp',
    'Bebidas proteicas':'cat-bebidas.webp',
    'Cereais':'cat-carboidratos.webp',
    'Doces e bolos':'cat-doces.webp',
    'Sobremesas':'cat-doces.webp',
    'Adicionais':'cat-doces.webp',
    'Frutas':'cat-frutas.webp',
    'Laticínios':'cat-laticinios.webp',
    'Pães':'cat-paes-massas.webp',
    'Proteínas':'cat-proteinas.webp',
    'Frango e aves':'cat-proteinas.webp',
    'Refeição':'cat-refeicoes.webp',
    'Salgados e lanches':'cat-refeicoes.webp',
    'Suplementos':'cat-suplementos.webp'
  };
  function foodCategoryImage(item,kind){
    const food=CAT.find(item.foodId||item.id)||item;
    const label=normalizedLabel(food.name||item.label||'');
    if(/peixe|salmao|tilapia|atum|sardinha|camarao|bacalhau/.test(label))return './assets/foods/cat-peixes.webp';
    if(/azeite|oleo|manteiga|castanha|amendoim|amendoa|nozes|gordura|pasta de amendoim/.test(label))return './assets/foods/cat-gorduras.webp';
    if(/salada|brocolis|legume|verdura|vegeta|alface|tomate|espinafre|couve|cenoura|abobrinha|rucula/.test(label))return './assets/foods/cat-vegetais.webp';
    if(food.category&&FOOD_CATEGORY_IMAGES[food.category])return './assets/foods/'+FOOD_CATEGORY_IMAGES[food.category];
    const byKind={yogurt:'cat-laticinios.webp',milk:'cat-laticinios.webp',drink:'cat-bebidas.webp',whey:'cat-suplementos.webp',
      rice:'cat-carboidratos.webp',beans:'cat-carboidratos.webp',oats:'cat-carboidratos.webp',
      chicken:'cat-proteinas.webp',egg:'cat-proteinas.webp',banana:'cat-frutas.webp',fruit:'cat-frutas.webp',
      dessert:'cat-doces.webp',topping:'cat-doces.webp',burger:'cat-refeicoes.webp',food:'cat-refeicoes.webp'};
    return byKind[kind]?'./assets/foods/'+byKind[kind]:null;
  }
  function foodVisual(item){
    const kind=foodKind(item),food=CAT.find(item.foodId||item.id)||item;
    // Future packaging thumbnails must be bundled and manually verified, never guessed from names.
    const image=typeof food.image==='string'&&/^\.\/assets\/foods\/[a-z0-9-]+\.(png|webp|jpe?g|svg)$/.test(food.image)?food.image:null;
    if(image)return '<span class="nd-food-thumb nd-food-thumb-image"><img src="'+esc(image)+'" alt="" loading="lazy" decoding="async"></span>';
    const catImg=foodCategoryImage(item,kind);
    if(catImg)return '<span class="nd-food-thumb nd-food-thumb-image" data-food-icon="'+kind+'" aria-hidden="true"><img src="'+esc(catImg)+'" alt="" width="40" height="40" loading="lazy" decoding="async"></span>';
    return '<span class="nd-food-thumb" data-food-icon="'+kind+'" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+FOOD_ICONS[kind]+'</svg></span>';
  }
  const portionLabel=i=>fmt(i.quantity)+' '+(units[i.unit]||i.unit)+(i.grams!=null&&i.unit!=='g'?' · '+fmt(i.grams)+' g':'');

  function shortFoodLabel(label){
    const name=String(label||'');
    if(/^Itamb[eé]/i.test(name)&&/morango/i.test(name))return 'Itambé morango';
    if(/^Piracanjuba/i.test(name)&&/banoffee/i.test(name))return 'PRO FORCE Banoffee';
    if(/^Doce Casc[aã]o/i.test(name))return name.replace(/^Doce Casc[aã]o\s*[—-]\s*/i,'');
    return name.split(/[,()]/)[0].trim();
  }
  function entryHTML(e,index=0){
    const breakdown=N.recordedBreakdown([e],e.date);
    const total=breakdown.totals.energyKcal;
    const energyMeta=breakdown.counts.energyKcal;
    const entryNote=energyMeta.estimated>0&&energyMeta.unknown>0?'estimativa e parcial':energyMeta.unknown>0?'parcial':energyMeta.estimated>0?'estimativa':'';
    const estimate=N.estimatedTotals([e],e.date);
    return '<section class="nd-entry" aria-label="Registro '+(index+1)+'">'+
      '<div class="nd-entry-caption"><span>'+fmt(total)+' kcal'+(total!=null&&entryNote?' · '+entryNote:'')+' · '+e.items.length+' alimento(s)</span></div>'+
      '<div class="nd-food-list">'+e.items.map((item,itemIndex)=>{
        const itemTotal=N.recordedBreakdown([{...e,items:[item]}],e.date);
        const energy=itemTotal.totals.energyKcal;
        const itemApprox=itemTotal.counts.energyKcal.estimated>0;
        const itemUnknown=itemTotal.counts.energyKcal.unknown>0;
        const itemTag=itemApprox?' <span class="nd-item-tag">estimado</span>':itemUnknown?' <span class="nd-item-tag is-partial">parcial</span>':'';
        return button('edit',
          '<span class="nd-food-id">'+foodVisual(item)+'<span class="nd-food-copy"><span class="nd-food-short">'+esc(shortFoodLabel(item.label))+
          '</span><small>'+esc(portionLabel(item))+itemTag+'</small></span></span>'+
          '<span class="nd-food-energy">'+fmt(energy)+'<small>kcal</small></span>',
          'data-id="'+esc(e.id)+'" data-item-index="'+itemIndex+'" aria-label="Editar '+esc(foodTitle(item.label))+', '+esc(portionLabel(item))+(itemApprox?', estimativa':itemUnknown?', parcial':'')+'"',
          'nd-food-line');
      }).join('')+'</div>'+
      (estimate.estimatedItems?'<details class="nd-estimate-detail"><summary>Sobre as estimativas</summary><p class="small">Estimativa de confiança baixa: '+
        (estimate.totals.central.energyKcal==null?'calorias incompletas':fmt(estimate.totals.central.energyKcal)+' kcal')+
        (estimate.totals.low.energyKcal!=null&&estimate.totals.high.energyKcal!=null?
          ' (faixa '+fmt(estimate.totals.low.energyKcal)+'–'+fmt(estimate.totals.high.energyKcal)+')':' (sem faixa completa confiável)')+
        '. Valores disponíveis incluídos no total registrado como estimativa.</p>'+
        e.items.filter(i=>i.estimate).map(i=>'<p class="small">'+esc(i.estimate.assumptions)+'</p>').join('')+'</details>':'')+
      '<details class="nd-entry-actions"><summary><span>Mais ações</span>'+EXPAND_CHEVRON+'</summary><div class="btnrow">'+button('edit','Editar refeição','data-id="'+esc(e.id)+'"')+
      button('repeat','Repetir nesta data','data-id="'+esc(e.id)+'"')+
      button('favorite','Salvar favorito','data-id="'+esc(e.id)+'"')+
      button('delete','Excluir','data-id="'+esc(e.id)+'"','ghost')+'</div></details></section>';
  }

  // Official Google AI Studio Padrão B Duotone meal symbols (Home quick tiles & Alimentação cards).
  const MEAL_SYMBOLS={
    breakfast:'<path d="M4 11.75H15.25V15.5C15.25 18.05 13.3 20 10.65 20H8.6C5.95 20 4 18.05 4 15.5V11.75Z" fill="currentColor" fill-opacity="0.28"/><path d="M15.25 13H17.25C18.5 13 19.4 13.9 19.4 15.15C19.4 16.4 18.5 17.3 17.25 17.3H14.9"/><path d="M3 20H16.25"/><path d="M7 8.85C6.55 7.8 7.45 6.8 7 5.75"/><path d="M10.75 8.85C10.3 7.8 11.2 6.8 10.75 5.75"/><path d="M15.1 9A2.15 2.15 0 0 1 19.4 9H15.1Z" fill="currentColor" fill-opacity="0.32"/><path d="M14.25 9H20.25"/><path d="M17.25 4.1V3.5"/><path d="M14.2 5.95L13.75 5.5"/><path d="M20.3 5.95L20.75 5.5"/>',
    lunch:'<path d="M2.5 15.75H21.5C20.7 18.65 17.5 20 12 20C6.5 20 3.3 18.65 2.5 15.75Z" fill="currentColor" fill-opacity="0.28"/><path d="M4.75 15.75C5 12.1 7.65 10.1 11.2 10.1C14.15 10.1 16.4 11.75 17 15.75H4.75Z" fill="currentColor" fill-opacity="0.32"/><path d="M8 13.15C9.2 12.35 10.8 12.3 12.2 12.9"/><circle cx="17.75" cy="13.85" r="1.85" fill="currentColor" fill-opacity="0.24"/><circle cx="12" cy="5.75" r="1.95" fill="currentColor" fill-opacity="0.32"/><path d="M6.4 5.75H7.2"/><path d="M16.8 5.75H17.6"/><path d="M7.2 3.15L7.9 3.6"/><path d="M16.8 3.15L16.1 3.6"/>',
    snack:'<path d="M12 7.75C9.75 6 5.5 6.85 4.8 11C4.05 15.1 6.85 20.1 9.75 20.35C10.8 20.45 11.4 19.75 12 19.75C12.6 19.75 13.2 20.45 14.25 20.35C17.15 20.1 19.95 15.1 19.2 11C18.5 6.85 14.25 6 12 7.75Z" fill="currentColor" fill-opacity="0.28"/><path d="M12 7.75C11.8 5.75 11.2 4.35 10.25 3.5"/><path d="M12.2 6.5C13.6 3.9 16.25 3.35 18.35 4.15C18 6.35 15.75 7.5 12.2 6.5Z" fill="currentColor" fill-opacity="0.32"/><path d="M8 11C7.65 12.45 7.95 14.1 8.75 15.35"/>',
    dinner:'<path d="M4.25 16.5C4.25 12 7.7 8.5 12 8.5C16.3 8.5 19.75 12 19.75 16.5H4.25Z" fill="currentColor" fill-opacity="0.28"/><circle cx="12" cy="6.85" r="1.45" fill="currentColor" fill-opacity="0.32"/><path d="M2.75 16.5H21.25L19.85 19.5H4.15L2.75 16.5Z" fill="currentColor" fill-opacity="0.24"/><path d="M7.75 13.65C8.25 12 9.6 10.95 11.2 10.75"/><path d="M18.75 3.5V7.25"/><path d="M16.9 5.35H20.6"/>',
    supper:'<path d="M3.5 13.75H16.5C16.2 17.55 13.5 20 10 20C6.5 20 3.8 17.55 3.5 13.75Z" fill="currentColor" fill-opacity="0.28"/><path d="M6.75 20H13.25"/><path d="M7 13.75L5.25 9.25C4.95 8.5 4.25 8.1 3.5 8.35"/><path d="M20.8 8.1A4.1 4.1 0 0 1 15.7 3A4.1 4.1 0 1 0 20.8 8.1Z" fill="currentColor" fill-opacity="0.32"/><circle cx="10.25" cy="7.5" r="0.85" fill="currentColor" stroke="none"/>',
    other:'<circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity=".22" stroke="none"/><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/>'
  };
  function mealSymbol(type){
    return '<span class="nd-meal-symbol" data-meal-kind="'+esc(type)+'" aria-hidden="true">'+
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+
      (MEAL_SYMBOLS[type]||MEAL_SYMBOLS.other)+'</svg></span>';
  }
  // External totals are per record. They are never converted to a portion or per-100g value.
  function diaryTotals(rows,date,external=[]){
    const b=N.recordedBreakdown(rows,date);
    for(const r of external){
      if(r.date!==date)continue;
      b.mealsRecorded++;b.itemsRecorded++;
      for(const k of Object.keys(b.totals)){
        const value=r.nutrients[k],count=b.counts[k],range=b.ranges[k];
        if(value==null){count.unknown++;if(range)range.low=range.high=null;continue;}
        const add=n=>Math.round(((n??0)+value)*100)/100;
        count.confirmed++;b.confirmedTotals[k]=add(b.confirmedTotals[k]);b.totals[k]=add(b.totals[k]);
        const bound=n=>count.unknown||range&&n==null?null:add(n);
        b.ranges[k]={low:bound(range?.low),central:b.totals[k],high:bound(range?.high)};
      }
    }
    return b;
  }
  function importedMatches(archive,query){
    const term=foodSearchKey(query);
    if(!term)return [];
    const p=root.ForjaHealthSessionUI?.get?.()?.diaryProjection?.(archive.entries);
    return (p?.external||[]).filter(r=>r.name&&foodSearchKey(r.name).includes(term)).sort((a,b)=>b.date.localeCompare(a.date));
  }
  function diaryView(archive,date){
    const p=root.ForjaHealthSessionUI?.get?.()?.diaryProjection?.(archive.entries);
    const rows=p?.localEntries||archive.entries,external=p?.external||[];
    return {rows,external,pending:p?.pending||0,totals:diaryTotals(rows,date,external)};
  }
  const mealFlame='<svg class="fi fi-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>';
  function mealMetrics(detail,hasImport){
    return '<span class="meal-metrics"'+(hasImport?' data-hc3-private':'')+'>'+['proteinG','energyKcal','carbsG'].map(key=>{
      const amount=detail.totals[key],quality=detail.counts[key];
      const unit=key==='energyKcal'?'kcal':'g';
      const note=quality.unknown?'parcial':quality.estimated?'estimativa':'';
      const value=amount==null?'—':fmt(amount)+' '+unit;
      const description=nutrients[key]+' '+(amount==null?'sem informação':value+(note?', '+note:''));
      return '<span class="meal-metric'+(note?' is-approx':'')+'" data-meal-nutrient="'+key+'"'+(note?' data-approx="'+(quality.unknown?'partial':'estimated')+'"':'')+' role="img" aria-label="'+esc(description)+'" title="'+esc(description)+'">'+
        (MACRO_ICONS[key]||mealFlame)+'<span>'+esc(value)+'</span></span>';
    }).join('')+'</span>';
  }
  function mealCardHTML(type,label,rows,date,external=[],next=false,extraHTML=''){
    const detail=diaryTotals(rows,date,external);
    const populated=rows.length+external.length;
    const mealEstimated=['energyKcal','proteinG','carbsG'].some(k=>detail.counts[k].estimated>0);
    const mealUnknown=['energyKcal','proteinG','carbsG'].some(k=>detail.counts[k].unknown>0);
    const partial=['energyKcal','proteinG','carbsG'].some(k=>detail.counts[k].unknown&&detail.totals[k]!=null);
    const qualityChip=(mealEstimated||mealUnknown)?'<span class="nd-quality-chip'+(mealUnknown?' is-partial':' is-estimated')+'">'+(mealUnknown&&mealEstimated?'Estimado · parcial':mealUnknown?'Parcial':'Estimado')+'</span>':'';
    const foodCount=rows.reduce((n,row)=>n+row.items.length,external.length);
    const kcal=populated?'':'Sem registros';
    const preview=populated?rows.flatMap(e=>e.items.map(i=>shortFoodLabel(i.label))).concat(external.map(r=>r.name||'Samsung Health')).slice(0,2).join(' · '):'';
    const main='<div class="nd-meal-top">'+mealSymbol(type)+
      '<div class="nd-meal-info"><h2 class="section-title">'+esc(label)+'</h2>'+
      '<span class="nd-meal-calories">'+kcal+(foodCount?foodCount+' '+(foodCount===1?'item':'itens'):'')+'</span>'+
      (preview?'<small class="nd-meal-preview">'+esc(preview)+'</small>':'')+'</div>'+
      (root.ForjaMealPhotoUI?button('photo-start',root.ForjaMealPhotoUI.camera,'data-meal="'+esc(type)+'" aria-label="Foto de '+esc(label)+'" title="Registrar por foto"','nd-photo-card-button'):'')+
      button('add','+','data-meal="'+esc(type)+'" aria-label="Adicionar ao '+esc(label)+'"','nd-add')+'</div>';
    if(populated){
      const entries=rows.map((e,index)=>entryHTML(e,index)).join('')+external.map(r=>'<article class="nd-entry" data-hc3-private><strong>'+esc(r.name||label)+'</strong><p class="small">Samsung Health · '+(r.nutrients.energyKcal==null?'Energia não informada':fmt(r.nutrients.energyKcal)+' kcal')+'</p></article>').join('');
      return '<section data-slot="'+type+'" class="card nd-meal" data-recorded><details class="nd-meal-details"><summary>'+mealSymbol(type)+'<span class="nd-meal-title-wrap"><h2>'+esc(label)+'</h2>'+qualityChip+'</span>'+mealMetrics(detail,external.length>0)+'<span class="meal-edit" aria-label="Ver '+foodCount+' '+(foodCount===1?'alimento':'alimentos')+' e editar">Editar</span></summary>'+(partial?'<p class="small muted">Total parcial. Faltam dados de algum alimento.</p>':'')+
        '<div class="meal-reopen">'+main+entries+'</div></details>'+extraHTML+'</section>';
    }
    return '<section data-slot="'+type+'" class="card nd-meal"'+(next?' data-next-meal':'')+'>'+(next?'<small class="meal-next-label">Próxima refeição</small>':'')+main+extraHTML+'</section>';
  }

  function recipeSuggestionsHTML(type,rows,presets=PRESETS){
    if(!presets || rows.length || !Object.hasOwn(labels,type))return '';
    const ideas=presets.forMeal(type);
    if(!ideas.length)return '';
    const optionCard=recipe=>{
      const groups=recipe.groups.map((group,i)=>{
        const choices=group.choices.map((choice,j)=>'<option value="'+j+'"'+(j===0?' selected':'')+'>'+esc(choice.name)+(choice.qty==null?' · informar quantidade':choice.qty===0?'':(' · '+choice.qty+' '+choice.unit))+'</option>').join('');
        const first=group.choices[0];
        return '<div class="nd-plan-choice-row"><label class="nd-plan-choice-label">'+esc(group.label)+
          '<select data-plan-choice data-group="'+i+'" aria-label="'+esc(recipe.title+' — '+group.label)+'">'+choices+'</select></label>'+
          '<label class="nd-plan-qty-label">Qtd. <input type="text" inputmode="decimal" data-plan-qty data-group="'+i+'" aria-label="'+esc(group.label+' quantidade')+'" value="'+esc(first.qty??'')+'" placeholder="informar"></label>'+
          '<small class="nd-plan-unit" data-plan-unit data-group="'+i+'">'+esc(first.unit)+'</small></div>';
      }).join('');
      return '<details class="nd-plan-option" data-recipe-card="'+esc(recipe.id)+'">'+
        '<summary class="nd-plan-option-head"><strong>'+esc(recipe.title)+'</strong><small>'+(recipe.page==null?'Plano alimentar':'PDF p. '+esc(recipe.page))+'</small></summary>'+
        '<div class="nd-plan-choice-list">'+groups+'</div>'+
        (recipe.notes.length?'<details class="nd-plan-notes"><summary>Orientações da opção</summary>'+recipe.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</details>':'')+
        '<div class="nd-plan-actions">'+button('plan-adjust','Usar esta opção','data-recipe="'+esc(recipe.id)+'"','secondary nd-plan-adjust')+'</div></details>';
    };
    return '<section class="nd-plan-section" aria-label="Dieta · '+esc(labels[type])+'">'+
      '<h3>'+esc(labels[type])+'</h3>'+ideas.map(optionCard).join('')+'</section>';
  }

  function balanceHTML(archive,state,currentDay){
    const report=B.assessment(archive,state,currentDay);
    const active=report.activePlan;
    const status={
      blocked:'Aguardando dados suficientes',
      ready:'Sugestão opcional disponível',
      steady:'Sem ajuste sugerido',
      paused:'Metas normais mantidas',
      plan:active?'Ajuste temporário aprovado':'Ajuste suspenso'
    }[report.status]||'Em análise';
    const approved=report.status==='plan'&&!!active;
    const days=report.days.map(d=>
      '<div class="nd-balance-day"><div><strong>'+esc(dateBR(d.date))+'</strong><span>'+
      (d.checked?'Revisado · '+fmt(d.energyKcal)+' kcal'+
        (d.deltaKcal===null?' · sem meta compatível':(d.deltaKcal>=0?' · +':' · −')+fmt(Math.abs(d.deltaKcal))+' kcal frente à meta'):
       d.quality?'Registrado, ainda não confirmado como completo':
       'Dados insuficientes para conferir')+'</span></div>'+
      (d.checked?button('balance-unreview','Reabrir', 'data-date="'+esc(d.date)+'"','ghost'):
       d.quality?button('balance-review','Conferir', 'data-date="'+esc(d.date)+'"','secondary'):
       button('balance-day','Abrir dia', 'data-date="'+esc(d.date)+'"','ghost'))+
      '</div>').join('');
    const actions= report.status==='ready'?button('balance-plan','Ver sugestão de ajuste','','secondary full'):
      report.status==='plan'?button('balance-cancel',active?'Cancelar ajuste':'Descartar plano suspenso','','ghost full'):
      report.status==='paused'?button('balance-unpause','Voltar a avaliar sugestões','','ghost full'):'';
    return '<details class="card nd-balance" id="nd-balance"><summary>'+
      '<span class="nd-goal-sum-head">'+uiPair('equilibrio-muscular',22)+'<span class="nd-balance-head"><strong>Equilíbrio calórico · 7 dias</strong><small>'+esc(status)+'</small></span></span>'+
      EXPAND_CHEVRON+'</summary>'+
      '<div class="nd-balance-body"><p class="small">'+esc(report.reason||'Conferir o histórico e as metas.')+'</p>'+
      '<div class="nd-balance-kpis"><div><small>Dias conferidos / 7</small><strong>'+report.reviewedCount+' / 7</strong></div>'+
      '<div><small>Saldo parcial de '+report.usableCount+' dia(s)</small><strong>'+
      (report.usableCount?(report.balanceKcal>0?'+':'')+fmt(report.balanceKcal)+' kcal':'—')+'</strong></div></div>'+
      '<p class="small muted">O saldo soma somente dias conferidos e não equivale ao balanço energético real. Uma meta ultrapassada não significa necessariamente superávit. Nenhum alimento ausente vira zero.</p>'+
      (approved?'<p class="nd-balance-note">Plano aceito em '+dateBR(active.acceptedAt)+
        '. Ajustes apenas nas datas escolhidas e sem treino registrado. Proteínas, gorduras e fibras mantidas.</p>':'')+
      actions+
      (report.status==='ready'?button('balance-keep','Continuar metas normais por 7 dias','','ghost full'):'')+
      '<details class="nd-balance-history"><summary>Conferir os últimos sete dias</summary>'+
      '<p class="small muted">Marque um dia somente depois de registrar todas as refeições, bebidas e quantidades. Os registros incertos precisam ser corrigidos antes.</p>'+
      days+'</details></div></details>';
  }

  function metabolismCardHTML(state,archive,date,target){
    const rest=G.restingFromState({...state,nutrition:archive},date);
    const professional=target?.source==='professional';
    const reference=G.professionalReference(archive.settings,date);
    const difference=target?G.difference(target.values):null;
    const present=rest.valueKcal!=null;
    return '<section class="nd-metabolism" aria-label="Referência profissional e metabolismo de repouso">'+
      '<div class="nd-metabolism-kpis"><div><span>Meta '+(professional?'da prescrição':'ajustada')+'</span><strong>'+fmt(target?.values.energyKcal)+' <small>kcal/dia</small></strong></div>'+
      '<div><span>Repouso estimado</span><strong>'+(present?fmt(rest.valueKcal):'—')+' <small>'+(present?'kcal/dia':'a calcular')+'</small></strong></div></div>'+
      (present&&target?.values.energyKcal?'<div class="nd-metabolism-track" role="img" aria-label="Repouso estimado '+fmt(rest.valueKcal)+' kcal e meta diária '+fmt(target.values.energyKcal)+' kcal"><span style="width:'+Math.min(100,Math.max(0,rest.valueKcal/target.values.energyKcal*100)).toFixed(1)+'%"></span></div>':'')+
      (reference?'<p class="nd-metabolism-caption">Referência profissional salva em '+esc(dateBR(reference.from))+(reference.values.energyKcal!=null?': '+fmt(reference.values.energyKcal)+' kcal/dia':': sem meta energética informada')+'. A meta vigente é independente dessa referência.</p>':'<p class="nd-metabolism-caption">Nenhuma referência profissional salva para esta data. Você pode registrar metas informadas por um profissional.</p>')+
      '<p class="nd-metabolism-caption">'+(present?'Estimativa Mifflin–St Jeor, não medida nem gasto diário total. Peso usado: '+fmt(rest.weightKg)+' kg'+(rest.weightDate?' ('+esc(dateBR(rest.weightDate))+')':'')+'.':'Para calcular, informe '+esc(rest.missing.join(', '))+' em Minhas metas.')+'</p>'+
      (difference!=null&&Math.abs(difference)>20?'<p class="nd-prescription-diff">Meta energética e macros informados não coincidem pelo cálculo 4/4/9 (diferença: '+fmt(difference)+' kcal). Valores mantidos sem correção.</p>':'')+
      '<div class="nd-metabolism-actions">'+button('goals',present?'Ver cálculo':'Completar perfil','','button-inline')+'</div></section>';
  }
  const macroStarts={energyKcal:[242,121,125],proteinG:[242,121,125],carbsG:[122,189,252],fatG:[247,184,61],fiberG:[205,149,92]};
  function macroColor(p,start){
    const mid=[224,206,112],hit=[52,211,153];
    const from=p<.5?start:mid,to=p<.5?mid:hit,t=p<.5?p*2:p*2-1;
    return 'rgb('+from.map((v,i)=>Math.round(v+(to[i]-v)*t)).join(',')+')';
  }
  function macroTile(k,totals,target){
    const value=totals.totals[k],goal=target?.values[k],count=totals.counts[k];
    const energy=k==='energyKcal',name=energy?'Calorias':nutrients[k],unit=energy?' kcal':' g';
    const isApprox=value!=null&&(count.estimated>0||count.unknown>0);
    const isUnknown=value!=null&&count.unknown>0;
    const approxKind=isUnknown&&count.estimated>0?'mixed':isUnknown?'partial':isApprox?'estimated':'';
    const approxLabel=isUnknown&&count.estimated>0?'inclui estimativa e dados parciais':isUnknown?'subtotal parcial':isApprox?'inclui estimativa':'';
    const ratio=value!=null&&goal>0?value/goal:null;
    const p=Math.max(0,Math.min(1,ratio??0)),length=2*Math.PI*46;
    const amount=value==null?'—':fmt(value)+unit;
    const label=goal>0?'Meta '+fmt(goal)+unit:'Sem meta';
    const delta=goal-value;
    const balance=ratio==null?'':delta===0?(isApprox?'Aprox. meta':'Meta atingida'):
      (delta>0?'Faltam ':'+')+fmt(Math.abs(delta))+unit;
    const a11y=approxLabel?' aria-label="'+esc(name+' '+amount+', '+label+', '+approxLabel)+'"':'';
    const toggle=value==null?'disabled':ratio==null?'data-nd="macro-no-goal" aria-pressed="false"':'data-nd="macro-toggle" aria-pressed="false" data-amount="'+amount+'" data-label="'+label+
      '" data-percent="'+Math.floor(ratio*100)+'%" data-balance="'+balance+'"';
    return '<button type="button" class="'+(energy?'nd-energy-tile':k==='fiberG'?'nd-fiber-tile':'nd-quick-macro')+(isApprox?' is-approx':'')+'" '+toggle+
      ' data-nutrient="'+k+'"'+(approxKind?' data-approx="'+approxKind+'"':'')+a11y+'><span>'+name+'</span><strong>'+amount+'</strong><small class="nd-quick-goal">'+label+'</small>'+
      '<span class="nd-meter" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke-width="8">'+
      '<circle class="nd-meter-track" cx="50" cy="50" r="46" stroke="currentColor" opacity=".14"/>'+
      '<circle class="nd-meter-fill" cx="50" cy="50" r="46" stroke="'+macroColor(p,macroStarts[k])+
      '" stroke-linecap="'+(p>0?'round':'butt')+'" stroke-dasharray="'+length+'" stroke-dashoffset="'+length*(1-p)+'"/></svg>'+
      (energy?mealFlame:MACRO_ICONS[k])+'</span></button>';
  }
  function render({archive,date,limit=3,state={},balanceDate=date,copies=new Map(),undoMeals=new Map(),usualEdits=new Map()}){
    const {rows:effective,external,pending,totals}=diaryView(archive,date);
    const baseTarget=G.active(archive.settings,date);
    const dailyAdjustment=B.planForDay(archive,state,date);
    const target=dailyAdjustment&&baseTarget?{...baseTarget,values:dailyAdjustment.values}:baseTarget;
    const energyMeta=totals.counts.energyKcal;
    const hasEstimated=Object.values(totals.counts).some(v=>v.estimated>0);
    const hasUnknown=Object.values(totals.counts).some(v=>v.unknown>0);
    const mainHasUnknown=['energyKcal','proteinG','carbsG','fatG'].some(k=>totals.counts[k].unknown>0);
    const combined=effective.concat(external),daily=combined.filter(e=>e.date===date);
    const days=[...new Set(combined.filter(e=>e.date!==date).map(e=>e.date))].sort().reverse();

    const goal=target?.values.energyKcal;
    const todayDate=balanceDate;
    const isToday=date===todayDate;
    const dayName=dateBR(date);
    const weekday=new Date(date+'T12:00:00Z').toLocaleDateString('pt-BR',{weekday:'long',timeZone:'UTC'});
    const dayContext=isToday?'Hoje · '+weekday:date===B.shift(todayDate,-1)?'Ontem · '+weekday:weekday;
    const macroSummary=Object.keys(macroStarts).map(k=>macroTile(k,totals,target)).join('');
    const qualityLabel=hasEstimated&&mainHasUnknown?'Estimado e parcial':mainHasUnknown?'Subtotal parcial':hasEstimated?'Inclui estimativa':'Detalhes dos registros';
    const nutrientsSummary=(hasEstimated||mainHasUnknown)
      ?'<span class="nd-quality-chip'+(mainHasUnknown?' is-partial':' is-estimated')+'"><span class="nd-approx-icon" aria-hidden="true"><svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6.5"/><path d="M8 7.2v3.6M8 4.8h.01"/></svg></span>'+qualityLabel+'</span><span class="sr-only"> — detalhes dos registros</span>'
      :'<span class="nd-nutrients-hint">'+qualityLabel+'</span>';
    const usual=isToday?usualMeals(archive,date,{rows:effective,external}):[];
    const nextMeal=isToday?nextMealType(effective,daily,date):null;
    return `<div class="nutrition-screen nd-simple" ${external.length||pending?'data-hc5-diary':''}>
      <div class="nd-page-heading"><h1>Alimentação</h1>${button('goals',target?'Metas':'Configurar metas','','ghost nd-head-goals')}</div>
      <div class="nd-date-stick" id="nd-date-stick">
      ${!isToday?'<div class="nd-date-context"><span>Histórico alimentar</span>'+button('today','Voltar para hoje','aria-label="Voltar para hoje"','nd-go-today')+'</div>':''}
      <div class="nd-date">
        ${button('previous','‹','aria-label="Dia anterior"')}
        <div class="nd-date-center${isToday?' nd-date-current':''}"><label for="nd-date"${isToday?' aria-current="date"':''}><strong>${esc(dayName)}</strong><span>${esc(dayContext)}</span></label>
        <input id="nd-date" type="date" value="${date}" max="${todayDate}" aria-label="Escolher dia do diário"></div>
        ${button('next','›','aria-label="Próximo dia" '+(date>=todayDate?'disabled':''))}
      </div></div>
      <section class="nd-daily-summary${daily.length?'':' is-empty'}" id="nd-overview" aria-label="Resumo dos registros do dia">
        ${daily.length?'':'<div class="nd-daily-energy nd-daily-empty"><div class="forja-empty-inline">'+(globalThis.ForjaHero?.badge('alimentacao','home-nutrition-mascot',44)??'<img class="home-nutrition-mascot" src="./assets/brand/forja-mascote-alimentacao.webp" alt="" width="44" height="44" loading="lazy" decoding="async">')+'<div><strong>'+(isToday?'Comeu algo?':'Sem registros neste dia')+'</strong><span>'+(goal>0?'Meta: '+fmt(goal)+' kcal':'Toque em uma refeição abaixo')+'</span></div></div></div>'}
        <div class="nd-quick-macros" aria-label="Calorias registradas e macronutrientes">${macroSummary}</div>
        <details class="nd-nutrients"><summary>${nutrientsSummary}${EXPAND_CHEVRON}</summary>
          <p class="nd-summary-note">Totais dos alimentos registrados. Não representa o consumo total do dia. — indica ausência de dados, não zero.</p>
          ${(hasEstimated||hasUnknown)?'<div class="nd-data-quality"><strong>Detalhes e incerteza</strong><p>Valores aproximados ou incompletos. Energia com composição informada: '+fmt(totals.confirmedTotals.energyKcal)+' kcal. '+(energyMeta.unknown?energyMeta.unknown+' alimento(s) sem calorias disponíveis. ':'')+'Os selos “Estimado” ou “Parcial” indicam valores aproximados ou incompletos.</p></div>':''}
        </details>
        ${dailyAdjustment?'<p class="nd-balance-active">Meta temporária aceita · '+fmt(dailyAdjustment.values.energyKcal)+' kcal</p>':''}
      </section>
      ${archive.draft?`<div class="nd-draft-notice"><span>Refeição em rascunho</span>${button('resume','Continuar rascunho','','button-inline')}</div>`:''}
      ${pending?'<p class="small muted">'+pending+' registro(s) para revisar em Configurações → Health Connect. Mantivemos os lançamentos locais.</p>':''}
      <div class="nd-diary-heading"><h2>Refeições</h2>${button('diet','Minha dieta','','button-inline')}</div>
      <div class="nd-meals" data-day="${esc(date)}">${Object.entries(labels)
        .sort(([a],[b])=>Number(b===nextMeal)-Number(a===nextMeal))
        .filter(([type])=>type!=='other'||daily.some(e=>e.mealType==='other')).map(([type,label])=>{
        const rows=effective.filter(e=>e.date===date&&e.mealType===type),extra=external.filter(e=>e.date===date&&e.mealType===type);
        const row=usual.find(r=>r.mealType===type);
        const undo=isToday&&!archive.draft&&rows.find(e=>undoMeals.get(e.id)===JSON.stringify(e));
        const shortcut=row?usualHTML(row,date,usualEdits):undo?usualHTML(undo,date,usualEdits,true)+button('undo-usual','Desfazer registro','data-id="'+esc(undo.id)+'"','ghost nd-undo-usual'):'';
        const copy=!archive.draft&&rows.slice().reverse().find(e=>copies.get(e.id)===JSON.stringify(e));
        const undoCopy=copy?button('undo-copy','Desfazer última cópia','data-id="'+esc(copy.id)+'"','ghost nd-undo-usual'):'';
        return mealCardHTML(type,label,rows,date,extra,type===nextMeal,undoCopy+shortcut);
      }).join('')}</div>
      <details class="nd-more-options"><summary>Mais opções${EXPAND_CHEVRON}</summary><div class="btnrow">${button('add','Adicionar outra refeição','data-meal="other"')}${button('goals','Configurar metas')}</div></details>
      <details class="nd-history" id="nd-history"><summary><span>Histórico alimentar · ${days.length} outros dias</span>${EXPAND_CHEVRON}</summary><div class="nd-day-list">${days.slice(0,limit).map(d=>button('day',dateBR(d)+' · '+combined.filter(e=>e.date===d).length+' registro(s) <span aria-hidden="true">›</span>',`data-date="${d}" aria-label="Abrir diário de ${dateBR(d)}"`,'button-inline nd-day-link')).join('')}${days.length>limit?button('more','Ver mais dias'):''}</div></details>
      </div>`;
  }
  // Personal history only, never diet suggestions or unsaved drafts. Count distinct
  // recorded days to avoid giving extra weight to split entries on a single day.
  // The modal portion is an exact previously used amount + unit (+ equivalent
  // weight for household measures). On ties, use the most recent occurrence.
  function historicalPortionKey(i){
    return JSON.stringify([i.unit,i.quantity,['g','ml'].includes(i.unit)?null:i.grams??null]);
  }
  function recentFoodChoices(entries,day,mealType){
    const groups=new Map();
    const ordered=entries.slice().filter(e=>e.date<=day).reverse().sort((a,b)=>b.date.localeCompare(a.date));
    for(const e of ordered){
      for(const i of e.items.slice().reverse()){
        const key=i.foodId||'manual:'+normalizedLabel(i.label);
        let row=groups.get(key);
        if(!row){row={i,e,all:new Set(),same:new Set(),sameItem:null,portions:new Map()};groups.set(key,row);}
        row.all.add(e.date);
        if(e.mealType!==mealType)continue;
        row.same.add(e.date);
        if(!row.sameItem)row.sameItem={i,e};
        const portion=historicalPortionKey(i);
        let candidate=row.portions.get(portion);
        if(!candidate){candidate={i,e,days:new Set()};row.portions.set(portion,candidate);}
        candidate.days.add(e.date);
      }
    }
    return [...groups.values()].sort((a,b)=>b.same.size-a.same.size||b.all.size-a.all.size||
      (b.sameItem?.e.date||b.e.date).localeCompare(a.sameItem?.e.date||a.e.date)).map(row=>{
        const latest=row.sameItem||{i:row.i,e:row.e};
        const usual=[...row.portions.values()].sort((a,b)=>b.days.size-a.days.size||
          b.e.date.localeCompare(a.e.date))[0];
        const habitual=Boolean(usual&&usual.days.size>=2);
        const selected=habitual?usual:latest;
        return {i:selected.i,e:selected.e,mealCount:row.same.size,totalCount:row.all.size,
          habitual,portionDays:habitual?usual.days.size:0,latest};
      });
  }
  // Search is exhaustive within the local catalogue; history changes the order,
  // never the set of catalogue matches. Include matching manual/legacy foods too.
  const foodSearchKey=value=>normalizedLabel(value).trim().replace(/esfirra/g,'esfiha').replace(/hamburger/g,'hamburguer').replace(/\s+/g,' ');
  function matchesFood(label,term){
    const name=foodSearchKey(label);
    return name.includes(term)||term.split(' ').every(word=>name.includes(word));
  }
  function rankFoodSearch(found,recent,query){
    const term=foodSearchKey(query);
    if(!term)return found.map(food=>({food,history:null}));
    const byId=new Map(found.map(food=>[food.id,food]));
    const seen=new Set(),rows=[];
    for(const history of recent){
      const food=byId.get(history.i.foodId)||null;
      if(!food&&!matchesFood(history.i.label,term))continue;
      if(food){if(seen.has(food.id))continue;seen.add(food.id);}
      rows.push({food,history});
    }
    for(const food of found){
      if(!seen.has(food.id)){rows.push({food,history:null});seen.add(food.id);}
    }
    return rows;
  }
  // Search all saved personal foods, not only entries before the chosen meal date.
  // Reuse actual snapshots/portions; never supply invented nutrition for a missing food.
  function personalFoodChoices(archive,query,recent=[]){
    const term=foodSearchKey(query);
    if(!term)return [];
    const seen=new Set(recent.map(row=>row.i.foodId).filter(Boolean));
    return (archive.foods||[]).filter(f=>N.validFood(f)&&!seen.has(f.id)&&matchesFood(f.name,term)).map(food=>{
      let item=null;
      const favorite=(archive.mealTemplates||[]).find(f=>f.items.some(i=>i.foodId===food.id));
      if(favorite){
        let next=0;const saved=CAT.fromFavorite(favorite,'2026-01-01',archive,p=>p+'-preview-'+(++next));
        item=saved?.items.find(i=>i.foodId===food.id)||null;
      }
      if(!item&&!favorite&&!food.estimate&&!food.nutrientsPerServing){
        const liquid=!!food.nutrientsPerMl;
        item={id:'personal-preview',foodId:food.id,label:food.name,quantity:100,unit:liquid?'ml':'g',grams:null,
          nutrientsPer100g:clone(food.nutrientsPer100g),...(liquid?{nutrientsPerMl:clone(food.nutrientsPerMl)}:{}),source:clone(food.source)};
      }
      if(item&&!N.validEntry({id:'personal-preview',date:'2026-01-01',mealType:'other',items:[item]}))item=null;
      return {food,item};
    });
  }
  function mealFoodSearch(archive,day,mealType,query){
    const alternate=foodSearchKey(query),found=[...new Map([...CAT.search(query),...CAT.search(alternate),...CAT.search(alternate.replace(/esfiha/g,'esfirra'))].map(f=>[f.id,f])).values()];
    const ids=new Set(found.map(f=>f.id));
    const entries=(archive.entries||[]).map(e=>({...e,items:e.items.filter(i=>ids.has(i.foodId)||matchesFood(i.label,alternate))}));
    const recent=recentFoodChoices(entries,day,mealType);
    return {ranked:rankFoodSearch(found,recent,query),personal:personalFoodChoices(archive,query,recent)};
  }
  // Optional retrospective suggestions. Only real past diary snapshots qualify.
  // Same weekday/weekend is preferred when >=2 distinct dates are available.
  // Recent 30 days receive double weight within a bounded 90-day window.
  function closeDayHour(settings){
    const hour=settings?.closeDayHour;
    return hour===null?null:Number.isInteger(hour)&&hour>=0&&hour<=23?hour:20;
  }
  function dayCloseSuggestions(archive,day){
    if(!N.dateOk(day)||archive?.draft||archive?.balance?.reviewedDays?.some(r=>r.date===day))return [];
    const at=Date.parse(day+'T12:00:00Z'),from=new Date(at-90*86400000).toISOString().slice(0,10);
    const recentFrom=new Date(at-30*86400000).toISOString().slice(0,10);
    const weekend=d=>[0,6].includes(new Date(d+'T12:00:00Z').getUTCDay());
    const entries=archive?.entries||[],present=new Set(entries.filter(e=>e.date===day).map(e=>e.mealType));
    const types=Object.keys(labels).filter(type=>type!=='other'&&!present.has(type));
    const foodKey=i=>i.foodId||'manual:'+normalizedLabel(i.label);
    const weight=d=>d>=recentFrom?2:1;
    function topPattern(rows,key){
      const buckets=new Map();
      for(const row of rows){
        const signature=key(row),bucket=buckets.get(signature)||{rows:[],score:0,latest:''};
        bucket.rows.push(row);bucket.score+=weight(row.date);if(row.date>bucket.latest)bucket.latest=row.date;
        buckets.set(signature,bucket);
      }
      return [...buckets.values()].sort((a,b)=>b.score-a.score||b.rows.length-a.rows.length||b.latest.localeCompare(a.latest))[0];
    }
    return types.flatMap(type=>{
      const grouped=new Map();
      for(const e of entries){
        if(e.mealType!==type||e.date<from||e.date>=day||!N.validEntry(e))continue;
        const items=grouped.get(e.date)||[];items.push(...e.items);grouped.set(e.date,items);
      }
      const all=[...grouped].map(([date,items])=>({date,items})).filter(r=>r.items.length>0&&r.items.length<=30);
      const matching=all.filter(r=>weekend(r.date)===weekend(day));
      const sameKind=matching.length>=2,rows=sameKind?matching:all;
      if(!rows.length)return [];
      const combo=topPattern(rows,r=>JSON.stringify(r.items.map(foodKey).sort()));
      const portions=topPattern(combo.rows,r=>JSON.stringify(r.items.map(i=>JSON.stringify([foodKey(i),historicalPortionKey(i)])).sort()));
      const sample=portions.rows.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
      return [{mealType:type,referenceDate:sample.date,days:combo.rows.length,portionDays:portions.rows.length,
        sameKind,items:clone(sample.items)}];
    });
  }
  function usualMeals(archive,date,view=diaryView(archive,date)){
    const since=B.shift(date,-56);
    const entries=view.rows.filter(e=>e.date>=since);
    return dayCloseSuggestions({...archive,entries},date).filter(row=>
      row.portionDays>=3&&row.portionDays*2>row.days&&
      !archive.entries.some(e=>e.date===date&&e.mealType===row.mealType)&&
      !view.external.some(e=>e.date===date&&e.mealType===row.mealType));
  }
  const exact=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(v);
  const amount=item=>{
    const words={unit:['unidade','unidades'],spoon:['colher','colheres'],ladle:['concha','conchas'],portion:['porção','porções']};
    return exact(item.quantity)+' '+(words[item.unit]?.[item.quantity===1?0:1]||units[item.unit]||item.unit)+
      (item.grams!=null&&!['g','ml'].includes(item.unit)?' · '+exact(item.grams)+' g':'');
  };
  function foodTitle(name){
    return String(name).replace(/\s*\(refer[eê]ncia (?:TACO|brasileira)\)/gi,'').trim()||name;
  }
  function adjustUsual(items,changes){
    const result=[];
    for(const [index,item] of items.entries()){
      const change=changes[index];
      if(change?.removed)continue;
      const value=change?.value.trim().replace(',','.');
      if(change&&!/^(?:\d+\.?\d*|\.\d+)$/.test(value))return {invalid:index};
      const quantity=change?Number(value):item.quantity;
      const grams=item.grams==null?item.grams:item.unit==='g'?quantity:item.grams*(quantity/item.quantity);
      if(!Number.isFinite(quantity)||quantity<.001||quantity>10000||
        (grams!=null&&(!Number.isFinite(grams)||grams<.001||grams>10000)))return {invalid:index};
      result.push({...item,quantity,...(grams==null?{}:{grams})});
    }
    return {items:result};
  }
  function usualHTML(row,date,edits,saved=false){
    const key=date+':'+row.mealType;
    const signature=JSON.stringify(row.items);
    let draft=edits.get(key);
    if(!draft||draft.signature!==signature){
      draft={signature,changes:{}};
      edits.set(key,draft);
    }
    const items=row.items.map((i,index)=>{
      const name=esc(foodTitle(i.label)),unit=esc(({unit:'un.',portion:'porção',spoon:'colher',ladle:'concha'})[i.unit]||i.unit);
      const change=draft.changes[index],removed=!!change?.removed;
      const value=change?.value??String(i.quantity).replace('.',',');
      return `<div class="nd-usual-row" data-pos="${index}">
        <span>${name}${i.estimate&&!/estimativa/i.test(i.label)?' (estimativa)':''}<small></small></span>
        <label><input type="text" inputmode="decimal" maxlength="12" value="${esc(value)}" aria-label="Quantidade de ${name} em ${unit}" ${removed?'disabled':''}>${unit}</label>
        ${button('toggle-usual','×','data-name="'+name+'"','ghost')}</div>`;
    }).join('');
    const action=saved?'Salvar alterações':'Registrar habitual';
    return '<div class="nd-usual" data-key="'+key+'">'+items+
      button(saved?'update-usual':'save-usual',action,'data-meal="'+row.mealType+'" data-day="'+date+'" data-id="'+esc(row.id||'')+'" aria-label="'+action+' · '+labels[row.mealType]+'"','primary')+'</div>';
  }
  function loadPanel(load,fi,compact=false){
    const {total,paired,units,minutes,byKind,effort,fatigue,recoveryDays,lowEnergy,highFatigue}=load;
    if(compact&&!total&&!recoveryDays)return '';
    const gauge=(icon,label,metric)=>metric.count?`<div class="workload-gauge">
      <span>${fi(icon)}${label}</span><strong>${fmt(metric.value)}<small>/10</small></strong>
      <span class="workload-track" aria-hidden="true"><i style="width:${metric.value*10}%"></i></span>
      <small>${metric.count} ${metric.count===1?'resposta':'respostas'}</small></div>`:'';
    const modes=[['strength','dumbbell','Musculação'],['muay','glove','Muay Thai'],['cardio','activity','Cardio avulso']];
    const split=modes.filter(([k])=>byKind[k]!=null).map(([k,icon,name])=>
      `<span aria-label="${name} · ${fmt(byKind[k])} UA">${fi(icon)} ${fmt(byKind[k])}</span>`).join('');
    const coverage=total?`${paired} de ${total} ${total===1?'sessão':'sessões'}${paired?' · '+fmt(minutes)+' min':''}`:'Sem sessões no período';
    const missing=total-paired;
    const gaps=[load.missingDuration?'duração':'',effort.count<total?'esforço':''].filter(Boolean).join(' ou ');
    const alerts=[lowEnergy?lowEnergy+' com energia baixa':'',highFatigue?highFatigue+' com fadiga alta':''].filter(Boolean);
    const recoveryText=recoveryDays?recoveryDays+(recoveryDays===1?' dia registrado':' dias registrados')+
      ' · '+(alerts.join(' · ')||'Sem relatos de energia baixa ou fadiga alta'):'Sem registros no período';
    const content=`<div class="workload-head">${fi('activity')}<div><strong>Carga percebida</strong>
      <small>${coverage}</small></div><b>${units==null?'—':fmt(units)+' <small>UA</small>'}</b></div>`;
    const detail=`${paired?'<div class="workload-split">'+split+'</div>':''}
      ${missing?'<p>Falta '+gaps+' em '+missing+(missing===1?' sessão.':' sessões.')+'</p>':''}
      <div class="workload-metrics">${gauge('activity','Esforço',effort)}${gauge('fadigaPernas','Fadiga nas pernas',fatigue)}</div>
      <div class="workload-recovery">${fi('calendar')}<div><strong>Recuperação</strong>
      <small>${recoveryText}</small></div></div>`;
    const notes=`<p>UA são unidades arbitrárias. Somamos o esforço de cada sessão (0–10) multiplicado pelos minutos. Uma sessão de 40 min com esforço 6 vale 240 UA. O cardio integrado conta dentro do treino.</p>
      <p>As médias usam as respostas disponíveis. Fadiga e recuperação dão contexto e não alteram a carga nem as calorias. Compare períodos de mesma duração e cobertura semelhante.</p>
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5673663/" target="_blank" rel="noopener noreferrer">Método sRPE</a>
      <a href="https://pubmed.ncbi.nlm.nih.gov/26423706/" target="_blank" rel="noopener noreferrer">Recuperação</a>`;
    return compact?`<details class="workload"><summary>${content}</summary>${detail}${notes}</details>`:
      `<div class="workload">${content}${detail}<details><summary>${fi('info')} Como calculamos</summary>${notes}</details></div>`;
  }
  function controller({fi=()=>'',get,commit,commitSteps,notify,today,refresh,download,weightEditor,commitWeight}){
    let day=today(),limit=3,dialog=null,returnFocus=null,draft=null,picked=null,sharedPicked=null,search='',searchFilter='all',mode='search',all=false,profileDraft=null,suggestion=null,saving=false;
    const copies=new Map();
    const undoMeals=new Map(),usualEdits=new Map();
    let closingReview=null,dismissedClosingDay=null,planPending=null,planEpoch=0;
    const photoReview=root.ForjaMealPhotoUI?.create({onApply:applyPhotoItems,onClose:leavePhoto,remaining:()=>Math.max(0,30-(draft?.entry.items.length||0))});
    function photoView(active){
      const normal=dialog?.querySelector('#nd-normal-editor'),footer=dialog?.querySelector('.nd-save-sticky');
      if(normal)normal.hidden=active;if(footer)footer.hidden=active;
    }
    function openPhoto(){
      if(!photoReview||!draft)return;
      if(picked||sharedPicked)return error('Conclua ou cancele a porção em edição antes de abrir a foto.');
      if(!validEditor(true))return;
      photoView(true);photoReview.open();error('');
    }
    function leavePhoto(){photoView(false);error('');preview();dialog?.querySelector('[data-nd="photo-open"]')?.focus({preventScroll:true});}
    function applyPhotoItems(items){
      if(!draft||picked||sharedPicked||!validEditor(true)||!items.length||draft.entry.items.length+items.length>30)return false;
      const next=clone(draft);next.entry.items.push(...items);
      if(!N.validDraft(next))return error('Estimativas incompatíveis com a refeição.'),false;
      if(!transact(a=>{a.draft=clone(next);}))return error('Não foi possível adicionar. A revisão foi preservada.'),false;
      draft=next;photoReview.reset();mealBody();error('');return true;
    }
    const archive=()=>get().nutrition;
    const selectedPlan=()=>PRESETS.forArchive(archive());
    const transact=change=>{const next=clone(archive());change(next);return commit(next);};
    function saveDraft(){if(!N.validDraft(draft)){error('Revise as quantidades e os dados da refeição antes de continuar.');return false;}const ok=transact(a=>{a.draft=clone(draft);});if(!ok)error('Rascunho não salvo. Mantenha esta janela aberta e tente novamente.');return ok;}
    function error(message){const el=dialog?.querySelector('[role="alert"]');if(el)el.textContent=message;else notify(message);}
    function openModal(title){
      // Replace the content of the current surface rather than stacking dialogs.
      if(dialog){dialog.className='nd-dialog';dialog.querySelector('#nd-dialog-title').textContent=title;dialog.querySelector('#nd-dialog-body').innerHTML='';error('');dialog.querySelector('#nd-dialog-title').focus();return;}
      returnFocus=document.activeElement;
      dialog=document.createElement('dialog');dialog.className='nd-dialog';dialog.setAttribute('aria-labelledby','nd-dialog-title');
      dialog.innerHTML=`<div class="row-between"><h2 id="nd-dialog-title" tabindex="-1">${title}</h2>${button('close','Fechar','','ghost')}</div><p role="alert" class="nd-error"></p><div id="nd-dialog-body"></div>`;
      document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('click',modalClick);dialog.addEventListener('submit',submit);dialog.addEventListener('input',input);dialog.addEventListener('change',change);dialog.addEventListener('toggle',event=>{
        const panel=event.target;
        if(panel.id==='nd-steps-panel'&&panel.open&&!panel.querySelector('#nd-steps-form'))panel.outerHTML=activityPanel(true);
      },true);dialog.showModal();dialog.querySelector('h2').focus();
    }
    function close(force=false){
      const hadDraft=!!draft;
      if(!force&&photoReview?.hasWork())return error('Adicione as estimativas ou volte para descartar a foto antes de fechar.');
      if(!force&&draft&&(picked||sharedPicked))return error('Adicione o alimento em edição ou cancele a seleção antes de fechar.');
      if(!force&&draft&&!validEditor(true))return;
      if(!force&&draft){
        const empty=!draft.editId&&!draft.entry.items.length&&!draft.pending&&!draft.entry.time&&!String(draft.entry.notes||'').trim();
        if(empty){if(!transact(a=>{delete a.draft;}))return error('Não foi possível fechar. Tente novamente.');}
        else if(!saveDraft())return;
      }
      if(!force&&!draft&&goalsChanged()&&!confirm('Fechar? Alterações ainda não salvas serão descartadas.'))return;
      planEpoch++;planPending=null;
      photoReview?.reset();dialog?.close();dialog?.remove();dialog=null;draft=null;suggestion=null;closingReview=null;saving=false;
      if(!force&&hadDraft)refresh();
      if(returnFocus?.isConnected)returnFocus.focus();else document.querySelector('[data-nd="goals"]')?.focus();
    }
    function homeClosing(){
      const date=today(),hour=closeDayHour(archive().settings);
      if(hour===null||new Date().getHours()<hour||dismissedClosingDay===date)return '';
      const suggestions=dayCloseSuggestions(archive(),date);
      if(!suggestions.length)return '';
      return '<section class="card home-day-close-card" aria-labelledby="home-day-close-title"><h3 id="home-day-close-title">Revisar alimentação?</h3>'+
        '<p class="small muted">'+suggestions.length+' '+(suggestions.length===1?'refeição sem registro':'refeições sem registro')+'. Confirme só o que consumiu.</p>'+
        '<button type="button" class="primary full" data-action="nutrition-close-day">Revisar sugestões</button>'+
        '<button type="button" class="button-inline" data-action="nutrition-close-dismiss">Agora não</button></section>';
    }
    function dismissClosing(){dismissedClosingDay=today();}
    function openClosing(){
      if(archive().draft)return notify('Conclua ou descarte o rascunho alimentar antes de revisar sugestões.');
      const date=today(),rows=dayCloseSuggestions(archive(),date);
      if(!rows.length)return notify('Sem refeições pendentes com referência recente para sugerir.');
      closingReview={date,rows};openModal('Completar alimentação de hoje');
      dialog.classList.add('nd-diary-dialog','nd-close-day-dialog');
      dialog.querySelector('#nd-dialog-body').innerHTML='<form id="nd-close-day" novalidate>'+
        '<p class="small muted">São referências do histórico, não registros de consumo. Marque somente as refeições e os alimentos que realmente consumiu. Ajuste as quantidades.</p>'+
        rows.map(row=>'<fieldset class="nd-close-meal"><legend>'+esc(labels[row.mealType])+'</legend>'+
          '<label class="nd-close-check"><input type="checkbox" name="meal-'+row.mealType+'" value="yes"> Confirmo esta refeição</label>'+
          '<p class="small muted">Referência de '+dateBR(row.referenceDate)+' · '+row.days+' '+(row.days===1?'dia com combinação':'dias com combinação')+
          (row.sameKind?' · mesmo tipo de dia':'')+'</p>'+
          row.items.map((i,j)=>{
            const key=row.mealType+'-'+j;
            return '<div class="nd-close-item"><label class="nd-close-food"><input type="checkbox" name="item-'+key+'" value="yes" checked><span>'+esc(foodTitle(i.label))+'</span></label>'+
              '<div class="field"><label for="nd-close-qty-'+key+'">'+esc(units[i.unit]||i.unit)+'</label>'+
              '<input id="nd-close-qty-'+key+'" name="qty-'+key+'" value="'+esc(String(i.quantity).replace('.',','))+'" type="text" inputmode="decimal" maxlength="12" aria-label="Quantidade de '+esc(foodTitle(i.label))+'"></div></div>';
          }).join('')+'</fieldset>').join('')+
        '<p class="small muted" id="nd-close-preview" role="status">Nenhuma refeição selecionada.</p>'+
        '<div class="nd-close-save"><button class="primary full" type="submit" disabled>Registrar refeições confirmadas</button></div></form>';
    }
    // Construct new entries only from the checked historical snapshots. All edits
    // are kept in the review form until an atomic, validated save.
    function closingEntries(form,makeId){
      if(!closingReview)return {error:'Abra as sugestões novamente.'};
      const f=new FormData(form),entries=[];
      for(const row of closingReview.rows){
        if(f.get('meal-'+row.mealType)!=='yes')continue;
        const items=[];
        for(let j=0;j<row.items.length;j++){
          const key=row.mealType+'-'+j;
          if(f.get('item-'+key)!=='yes')continue;
          const item=clone(row.items[j]),q=num(f.get('qty-'+key));
          if(!Number.isFinite(q)||q<.001||q>10000)return {error:'Revise a quantidade de '+item.label+'.'};
          if(item.grams!=null)item.grams=item.unit==='g'?q:item.grams*q/item.quantity;
          item.quantity=q;item.id=makeId('item');items.push(item);
        }
        if(!items.length)return {error:'Selecione pelo menos um alimento em '+labels[row.mealType]+'.'};
        const entry={id:makeId('meal'),date:closingReview.date,mealType:row.mealType,time:null,
          notes:'Registro retrospectivo confirmado pelo usuário, a partir de referência do histórico.',items};
        if(!N.validEntry(entry))return {error:'Revise os alimentos e as quantidades de '+labels[row.mealType]+'.'};
        entries.push(entry);
      }
      return {entries};
    }
    function previewClosing(form){
      let n=0;
      const result=closingEntries(form,p=>'preview-'+p+'-'+(++n)),node=form.querySelector('#nd-close-preview');
      const save=form.querySelector('button[type="submit"]');
      if(result.error){node.textContent=result.error;save.disabled=true;return;}
      const rows=result.entries;
      save.disabled=!rows.length;
      if(!rows.length){node.textContent='Nenhuma refeição selecionada.';return;}
      const info=N.recordedBreakdown(rows,closingReview.date),kcal=info.totals.energyKcal,quality=info.counts.energyKcal;
      node.textContent=rows.length+' '+(rows.length===1?'refeição selecionada':'refeições selecionadas')+
        (kcal==null?' · calorias não informadas':' · '+(quality.estimated||quality.unknown?'≈ ':'')+fmt(kcal)+' kcal'+(quality.unknown?' (subtotal parcial)':''));
    }
    function closingSettings(){
      const hour=closeDayHour(archive().settings);
      openModal('Fechamento diário');
      const choices={'off':'Desativado',...Object.fromEntries(Array.from({length:24},(_,h)=>[String(h),String(h).padStart(2,'0')+':00']))};
      dialog.querySelector('#nd-dialog-body').innerHTML='<form id="nd-close-settings"><p class="small muted">Mostra sugestões na tela inicial a partir do horário escolhido, quando o aplicativo é aberto ou retomado. Nenhum consumo é registrado automaticamente.</p>'+
        select('closingHour','Horário das sugestões',choices,hour===null?'off':String(hour))+
        '<button class="primary full" type="submit">Salvar preferência</button></form>';
    }
    function blank(meal){return {editId:null,entry:{id:id('meal'),date:day,mealType:meal,time:null,notes:'',items:[]}};}
    function start(meal,entry=null,repeat=false){
      if(archive().draft&&!confirm('Substituir o rascunho anterior por esta refeição?'))return false;
      photoReview?.reset();draft=entry?{editId:repeat?null:entry.id,entry:clone(entry)}:blank(meal);
      if(repeat){draft.entry.time=null;delete draft.entry.recordedAt;delete draft.entry.observedLocalTime;delete draft.entry.estimatedPeriod;draft.entry.id=id('meal');draft.entry.date=day;draft.entry.items.forEach(i=>i.id=id('item'));}
      if(repeat)copies.set(draft.entry.id,null);
      picked=null;sharedPicked=null;search='';searchFilter='all';all=false;mode=archive().entries.length?'recent':'search';saving=false;openModal(entry&&!repeat?'Editar refeição':'Registrar refeição');mealBody();saveDraft();return true;
    }
    function resumeDraft(){
      draft=clone(archive().draft);if(!draft)return false;
      picked=null;sharedPicked=null;search='';searchFilter='all';all=false;mode=archive().entries.length?'recent':'search';
      openModal('Continuar refeição');mealBody();return true;
    }
    function openTodayMeal(meal){
      day=today();
      if(archive().draft)return resumeDraft();
      if(!Object.hasOwn(labels,meal))return false;
      return start(meal);
    }
    function previousMeal(){
      if(!draft)return null;
      const rows=archive().entries.filter(e=>e.mealType===draft.entry.mealType&&e.date<draft.entry.date).sort((a,b)=>b.date.localeCompare(a.date));
      if(!rows.length)return null;
      const date=rows[0].date,items=rows.filter(e=>e.date===date).flatMap(e=>e.items);
      return items.length&&items.length<=30?{date,items}:null;
    }
    function validEditor(show=false){
      const form=dialog?.querySelector('#nd-meal');if(!form)return true;
      const invalid=[...form.querySelectorAll('input[data-index]:not([data-nutrient])')].find(el=>{
        const value=num(el.value),ok=Number.isFinite(value)&&value>=.001&&value<=10000;
        el.setCustomValidity(ok?'':'Informe uma quantidade entre 0,001 e 10.000.');return !ok;
      });
      const ok=!invalid&&form.checkValidity();
      if(!ok&&show){const field=invalid||form.querySelector(':invalid');const details=field?.closest('details');if(details){details.hidden=false;details.open=true;}field?.reportValidity();error('Revise a quantidade ou o campo destacado antes de continuar.');}
      return ok;
    }
    function editorContext(){
      const node=dialog?.querySelector('.nd-editor-context strong');if(node&&draft)node.textContent=labels[draft.entry.mealType]+' · '+(draft.entry.date===today()?'Hoje':dateBR(draft.entry.date));
    }
    function itemEditor(i,index){
      return `<div class="nd-item"><div class="nd-item-main"><div class="nd-item-head">${foodVisual(i)}<strong>${esc(foodTitle(i.label))}</strong></div><div class="field nd-item-quantity"><label for="nd-qty-${index}">${esc(units[i.unit])}</label><input id="nd-qty-${index}" name="qty-${index}" value="${esc(String(i.quantity).replace('.',','))}" type="text" inputmode="decimal" maxlength="12" data-index="${index}" required aria-label="Quantidade de ${esc(foodTitle(i.label))} em ${esc(units[i.unit])}"></div>${button('remove','×',`data-index="${index}" aria-label="Retirar ${esc(foodTitle(i.label))}"`,'ghost nd-item-remove')}</div><details class="nd-item-source"><summary>Composição e fonte</summary><p class="small">${esc(i.source?.name||'Sem composição conhecida')} · ${esc(i.source?.reference||'Valores não informados')}${i.grams!=null&&i.unit!=='g'?' · '+fmt(i.grams)+' g':''}${i.estimate?' · confiança baixa · '+esc(i.estimate.assumptions):''}</p><div class="field-row">${!i.estimate?G.KEYS.map(k=>field('item-'+index+'-'+k,nutrients[k]+' / '+(i.nutrientsPerServing?'porção':i.nutrientsPerMl?'ml':'100 g'),(i.nutrientsPerServing||i.nutrientsPerMl||i.nutrientsPer100g)[k],`type="number" min="0" max="${k==='energyKcal'?1200:100}" step="any" data-nutrient="${k}" data-index="${index}"`)).join(''):'Estimativa preservada. Ajuste a quantidade ou substitua o alimento.'}</div></details></div>`;
    }
    // Link a quick pick to its draft item only. Never persist UI state in the diary.
    const quickSources=new WeakMap();
    function restoreQuickRow(button,top){
      const row=[...dialog.querySelectorAll('[data-nd="recent"]')].find(el=>el.dataset.entry===button.dataset.entry&&el.dataset.id===button.dataset.id);
      if(!row)return;
      row.focus({preventScroll:true});
      dialog.querySelector('.nd-editor-scroll').scrollTop+=row.getBoundingClientRect().top-top;
    }
    function mealBody(){
      const e=draft.entry;
      const quick=e.items.some(item=>quickSources.has(item));
      const previous=!e.items.length&&!draft.editId?previousMeal():null;
      dialog.classList.add('nd-editor','nd-diary-dialog');
      dialog.querySelector('#nd-dialog-body').innerHTML=`<div class="nd-editor-scroll"><div class="nd-editor-context"><strong>${esc(labels[e.mealType])} · ${e.date===today()?'Hoje':dateBR(e.date)}</strong>${button('edit-context','Alterar','','button-inline')}</div>
      <section id="nd-photo-panel" class="nd-photo-panel" hidden aria-labelledby="nd-photo-heading"></section><div id="nd-normal-editor"><section class="nd-search-section"><div class="nd-photo-search-row"><div class="field"><label for="nd-search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></label><input id="nd-search" type="search" value="${esc(search)}" aria-label="Buscar alimento" placeholder="Buscar alimento" autocomplete="off"></div>${photoReview?button('photo-open',root.ForjaMealPhotoUI.camera,'aria-label="Registrar refeição por foto"','secondary nd-photo-trigger'):''}</div><div class="nd-search-filters" role="group" aria-label="Filtrar resultados" ${search.trim()?'':'hidden'}>${[['all','Todos'],['recent','Recentes'],['protein','Proteínas'],['estimated','Estimados']].map(([key,label])=>button('search-filter',label,`data-filter="${key}" aria-pressed="${searchFilter===key}"`,'nd-filter-chip')).join('')}</div><div class="nd-editor-tabs">${[['recent','Mais usados'],['favorites','Favoritos'],['diet','Minha dieta']].map(([key,label])=>button('mode',label,`data-mode="${key}" aria-pressed="${mode===key}"`,'secondary')).join('')}</div></section>
      ${previous?button('repeat-last','<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 4v6h6M3 10a9 9 0 1 1 2 9"/></svg>Repetir última<span>'+dateBR(previous.date).slice(0,5)+' · '+previous.items.length+' '+(previous.items.length===1?'alimento':'alimentos')+'</span>','', 'nd-repeat-last'):quick?button('review-items','Ajustar porções <span aria-hidden="true">↓</span>','', 'nd-repeat-last'):''}
      <form id="nd-meal"><details class="nd-editor-meta" hidden><summary>Data e refeição</summary><div class="field-row">${field('mealDate','Data',e.date,`type="date" max="${today()}" required`)}${select('mealType','Refeição',labels,e.mealType)}</div></details><div class="nd-selected-heading" ${e.items.length?'':'hidden'}><h3 tabindex="-1">Selecionados <span>${e.items.length}</span></h3></div><div id="nd-items">${e.items.map(itemEditor).join('')}</div></form>
      <section class="nd-food-choices"><div id="nd-portion-panel"></div><div id="nd-results"></div></section><div class="nd-tools"><details class="nd-editor-more nd-entry-options"><summary>Mais opções</summary><div class="btnrow">${button('mode','Catálogo','data-mode="search"')}${button('mode','Frutas','data-mode="fruits"')}${button('mode','Dividir porção','data-mode="portions"')}</div>${field('notes','Observações',e.notes,'maxlength="500" form="nd-meal"')}${button('discard','Descartar rascunho','','ghost full')}</details>
      <details class="nd-manual-details"><summary>Manual ou rótulo</summary><form id="nd-manual">${field('label','Alimento ou preparação','','maxlength="120" required')}<div class="field-row">${field('quantity','Quantidade',1,'type="text" inputmode="decimal" maxlength="12" required')}${select('unit','Unidade',units,'portion')}</div>${field('grams','Peso total equivalente em g (opcional)','','type="text" inputmode="decimal" maxlength="12"')}<details><summary>Informações nutricionais do rótulo</summary>${select('basis','Valores informados por',{'100g':'100 g',serving:'uma porção'},'100g')}<p class="small muted">Por porção: use unidade porção; não converta ml em g. Campos vazios ficam desconhecidos.</p><div class="field-row">${G.KEYS.map(k=>field(k,nutrients[k]+(k==='energyKcal'?' (kcal)':' (g)'),' ',`type="number" min="0" max="${k==='energyKcal'?1200:100}" step="any"`)).join('')}</div></details><button type="submit" class="secondary full mt-12">Adicionar à refeição</button></form></details></div></div></div><div class="nd-save nd-save-sticky"><a data-nd="review-items" id="nd-preview" aria-live="polite"></a><button type="submit" form="nd-meal" class="primary full" ${e.items.length?'':'disabled'}>Salvar refeição</button></div>`;
      portion();preview();
      photoReview?.mount(dialog.querySelector('#nd-photo-panel'));photoView(!!photoReview?.isActive());
      for(const [name,value] of Object.entries(draft.pending||{})){const input=dialog.querySelector('#nd-manual')?.elements.namedItem(name);if(input)input.value=value;}
    }
    function preview(){
      if(!draft)return;
      const e=draft.entry,el=dialog.querySelector('#nd-preview'),valid=validEditor();
      if(el){
        const total=N.validEntry(e)?N.recordedBreakdown([e],e.date):null;
        const count=e.items.length,unknown=total?.counts.energyKcal.unknown;
        const kcal=total&&unknown<count?((unknown||total.counts.energyKcal.estimated?'≈':'')+fmt(total.totals.energyKcal)+' kcal'+(unknown?' parcial':'')):'Sem kcal informadas';
        if(count)el.href='#nd-items';else el.removeAttribute('href');
        el.textContent=!valid?'Revisar quantidade ou campo':count?count+(count===1?' alimento':' alimentos')+' · Editar':'';
        if(count&&valid){const detail=document.createElement('small');detail.textContent=kcal;el.append(detail);}
      }
      const b=dialog.querySelector('.nd-save-sticky button');if(b){b.disabled=!e.items.length||saving||!valid;b.textContent=saving?'Salvando…':'Salvar refeição';}}
    function dietBody(){
      planEpoch++;planPending=null;
      openModal('Minha dieta');dialog.classList.add('nd-diet-dialog');
      const presets=selectedPlan(),local=archive().localMealPlan!==undefined;
      const library=Object.keys(labels).filter(type=>presets.forMeal(type).length).map(type=>recipeSuggestionsHTML(type,[],presets)).join('');
      dialog.querySelector('#nd-dialog-body').innerHTML='<div class="nd-diet-library">'+
        '<div class="row-between"><strong>'+(local?'Plano local':library?'Plano disponível':'Plano alimentar')+'</strong>'+button('plan-file','Importar plano','','button-inline')+'</div>'+
        '<input type="file" id="nd-local-plan-file" accept=".json,application/json" hidden>'+
        '<p id="nd-local-plan-status" class="small muted" role="status" aria-live="polite"></p>'+
        '<div id="nd-local-plan-preview" hidden><p id="nd-local-plan-summary" class="small"></p><div class="btnrow">'+button('plan-use','Usar plano','','primary')+button('plan-cancel','Cancelar','','ghost')+'</div></div>'+
        (library?'<p class="small muted">Escolha uma opção para revisar no registro. Nada é lançado automaticamente.</p>'+library:'<p class="small muted">Nenhum plano disponível. Você pode registrar manualmente.</p>')+
        (presets.recipes.length?button('plan-export','Exportar plano completo','','secondary full'):'')+'</div>';
    }
    function clearPlanPreview(message=''){
      planEpoch++;planPending=null;
      const panel=dialog?.querySelector('#nd-local-plan-preview');
      if(panel)panel.hidden=true;
      const status=dialog?.querySelector('#nd-local-plan-status');if(status)status.textContent=message;
    }
    async function readLocalPlan(input){
      const file=input.files?.[0];input.value='';
      if(!file)return;
      clearPlanPreview('Conferindo arquivo…');error('');
      const epoch=planEpoch;
      try{
        if(file.size<1||file.size>2*1024*1024)throw Error('Arquivo inválido.');
        const raw=await file.text(),parsed=PRESETS.fromLocalPlan(raw);
        if(epoch!==planEpoch||!input.isConnected)return;
        planPending={raw};
        const panel=dialog.querySelector('#nd-local-plan-preview');
        panel.hidden=false;
        dialog.querySelector('#nd-local-plan-summary').textContent=parsed.recipes.length+' opções de refeições encontradas. Usar este plano não altera metas, refeições registradas ou rascunhos.';
        dialog.querySelector('#nd-local-plan-status').textContent='Arquivo pronto para revisão.';
        panel.querySelector('[data-nd="plan-use"]')?.focus({preventScroll:true});
      }catch(_){
        if(epoch!==planEpoch||!input.isConnected)return;
        clearPlanPreview();error('Plano incompatível. Nenhum registro ou plano foi alterado.');
      }
    }
    function applyLocalPlan(){
      if(!planPending)return;
      const raw=planPending.raw;
      if(!transact(a=>{a.localMealPlan=raw;}))return error('Não foi possível salvar. O plano anterior foi mantido.');
      dietBody();refresh();notify('Plano local salvo. Metas e histórico preservados.');
    }
    function exportLocalPlan(){
      try{
        const raw=PRESETS.documentForArchive(archive());
        if(raw===null||typeof download!=='function')return error('Nenhum plano disponível para exportar.');
        download('forja-plano-alimentar-'+today()+'.json',raw,'application/json;charset=utf-8');
        notify('Plano completo exportado. Guarde em local privado.');
      }catch(_){error('Não foi possível exportar. Preserve o arquivo original.');}
    }
    function itemKcalValue(item){
      if(!item)return null;
      const b=N.recordedBreakdown([{id:'prev',date:today(),mealType:'other',items:[item]}],today());
      return b.counts.energyKcal.unknown&&b.totals.energyKcal==null?null:b.totals.energyKcal;
    }
    function catalogPreview(food){
      const photoSnack=food?.id==='recipe:joelho-frango-assado-2026'||food?.id==='recipe:hamburgao-assado-carne-presunto-2026';
      const portionId=photoSnack?'one':food?.nutrientsPerMl?'customMl':food?.servingPortionId||(!food?.nutrientsPerServing&&(!food?.estimate||food?.estimateGramsBase)?'custom':food?.portions?.[0]?.id);
      const qty=photoSnack?1:food?.nutrientsPerMl?200:food?.servingPortionId?1:!food?.nutrientsPerServing&&(!food?.estimate||food?.estimateGramsBase)?100:1;
      const item=portionId?CAT.makeItem(food.id,portionId,qty,p=>'prev-'+p):null;
      if(!item)return {kcal:null,unitLabel:''};
      const unitLabel=food.nutrientsPerMl?fmt(qty)+' ml':portionId==='custom'?fmt(qty)+' g':(food.portions?.find(p=>p.id===portionId)?.label||'1 porção');
      return {kcal:itemKcalValue(item),unitLabel};
    }
    function recentButton(row,searchMatch=false,catalogFood=null){
      const {i,e,habitual,mealCount,portionDays,latest}=row;
      const days=n=>n+' '+(n===1?'dia':'dias');
      const value=amount(i);
      const description=habitual?'Habitual: '+value+' · '+days(portionDays):
        (mealCount?'Última: ':'Última em outra refeição: ')+value;
      // Habit frequency and frequency within the meal are not always equal.
      // Omit only the duplicate count; retain differences and the latest portion.
      const different=habitual&&historicalPortionKey(i)!==historicalPortionKey(latest.i);
      const context=[mealCount?(habitual&&portionDays===mealCount?'':days(mealCount)+' nesta refeição'):'Sem histórico nesta refeição',
        different?'Última: '+amount(latest.i):''].filter(Boolean).join(' · ');
      const selected=draft.entry.items.find(item=>quickSources.get(item)===i.id+'|'+e.id);
      const activeItem=selected||i;
      const kcal=itemKcalValue(activeItem);
      const tags=(searchMatch?' <span class="nd-result-badge">'+(habitual?'Habitual':'Recente')+'</span>':'')+(activeItem.estimate?' <span class="nd-item-tag">estimado</span>':'');
      const kcalHTML=kcal!=null?'<span class="nd-result-kcal">'+fmt(kcal)+'<small>kcal</small></span>':'';
      return button('recent',foodVisual(i)+'<span class="nd-result-copy"><strong>'+esc(foodTitle(catalogFood?.name||i.label))+'</strong><small>'+esc(amount(activeItem))+tags+'</small></span>'+kcalHTML+'<span class="nd-recent-add" aria-hidden="true">'+(selected?'✓':'+')+'</span>',
        `data-entry="${esc(e.id)}" data-id="${esc(i.id)}" aria-pressed="${!!selected}" aria-label="${esc(selected?'Retirar '+i.label+' — '+amount(activeItem):'Adicionar '+i.label+' — '+description+(kcal!=null?' · '+fmt(kcal)+' kcal':'')+(context?' · '+context:''))}"`,'nd-result nd-food-result'+(searchMatch?' nd-recent-search':''));
    }
    function catalogButton(f){
      const preview=catalogPreview(f);
      const meta=[f.category,preview.unitLabel].filter(Boolean).join(' · ');
      const tags=(f.estimate?' <span class="nd-item-tag">estimado</span>':'')+
        (f.nutrientsPerServing?' · rótulo':'')+
        (f.source?.name==='Growth Supplements — tabela nutricional oficial'?' · oficial':'');
      const kcalHTML=preview.kcal!=null?'<span class="nd-result-kcal">'+fmt(preview.kcal)+'<small>kcal</small></span>':'';
      return button('pick',foodVisual(f)+'<span class="nd-result-copy"><strong>'+esc(foodTitle(f.name))+'</strong><small>'+esc(meta)+tags+'</small></span>'+kcalHTML+'<span class="nd-result-chev" aria-hidden="true">›</span>',`data-id="${esc(f.id)}"`,'nd-result nd-food-result');
    }
    function isHighProtein(food,item){
      const src=item?.estimate?.central||item?.nutrientsPerServing||item?.nutrientsPerMl||item?.nutrientsPer100g||
        food?.estimate?.central||food?.nutrientsPerServing||food?.nutrientsPerMl||food?.nutrientsPer100g;
      if(!src)return false;
      const p=src.proteinG,kcal=src.energyKcal;
      if(!Number.isFinite(p)||p<=0)return false;
      const scale=item?.nutrientsPerMl||(!item&&food?.nutrientsPerMl)?200:1;
      return p*scale>=10||(Number.isFinite(kcal)&&kcal>0&&(p*4)/kcal>=0.25);
    }
    function results(){
      let rows=[],prefix='';
      const searching=Boolean(search.trim());
      const recent=recentFoodChoices(archive().entries,draft.entry.date,draft.entry.mealType);
      const target=dialog.querySelector('#nd-results');
      // While querying, keep results and portion editor directly after the search.
      // Move existing nodes; do not rebuild the active input or the selected items.
      const choices=target.closest('.nd-food-choices'), form=dialog.querySelector('#nd-meal');
      const searchSection=dialog.querySelector('.nd-search-section'), tabs=dialog.querySelector('.nd-editor-tabs');
      const filterBar=dialog.querySelector('.nd-search-filters');
      tabs.hidden=searching;
      if(filterBar){
        filterBar.hidden=!searching;
        filterBar.querySelectorAll('[data-nd="search-filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===searchFilter)));
      }
      if(searching){
        if(searchSection.nextElementSibling!==choices)searchSection.after(choices);
        if(choices.nextElementSibling!==tabs)choices.after(tabs);
      }else{
        if(tabs.parentElement!==searchSection)searchSection.append(tabs);
        if(mode==='recent'&&draft.entry.items.some(item=>quickSources.has(item))){
          if(choices.nextElementSibling!==form)form.before(choices);
        }else if(form.nextElementSibling!==choices)form.after(choices);
      }
      dialog.classList.toggle('nd-query-active',searching);
      dialog.querySelectorAll('.nd-editor-tabs [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(!searching&&b.dataset.mode===mode)));
      if(picked||sharedPicked){target.innerHTML='';return;}
      if(mode==='diet'&&!searching){target.innerHTML='<div class="nd-diet-library">'+(recipeSuggestionsHTML(draft.entry.mealType,[],selectedPlan())||'<p class="small muted">Sem opções da dieta para esta refeição. Use a busca para registrar seus alimentos.</p>')+'</div>';return;}
      if(searching){
        const raw=mealFoodSearch(archive(),today(),draft.entry.mealType,search);
        const importedAll=importedMatches(archive(),search);
        const keepRanked=({food,history})=>{
          if(searchFilter==='recent')return !!history;
          if(searchFilter==='protein')return isHighProtein(food,history?.i);
          if(searchFilter==='estimated')return Boolean(food?.estimate||history?.i?.estimate);
          return true;
        };
        const keepPersonal=({food,item})=>{
          if(searchFilter==='recent')return true;
          if(searchFilter==='protein')return isHighProtein(food,item);
          if(searchFilter==='estimated')return Boolean(food?.estimate||item?.estimate);
          return true;
        };
        const ranked=raw.ranked.filter(keepRanked);
        const personal=raw.personal.filter(keepPersonal);
        const imported=searchFilter==='all'?importedAll:searchFilter==='recent'?importedAll:importedAll.filter(r=>searchFilter==='protein'&&Number.isFinite(r.nutrients?.proteinG)&&r.nutrients.proteinG>=10);
        const filterNames={all:'',recent:' · Recentes',protein:' · Proteínas',estimated:' · Estimados'};
        const total=ranked.length+personal.length+imported.length;
        prefix='<h3 class="nd-results-heading" role="status">'+total+' '+(total===1?'resultado':'resultados')+(filterNames[searchFilter]||'')+'</h3>';
        // One result per catalogue food. Its usual portion and alternate measure
        // are separate actions in the same row, with no nested buttons.
        rows=ranked.map(({food,history})=>{
          if(!history)return catalogButton(food);
          if(!food)return recentButton(history,true);
          return '<div class="nd-search-ranked">'+recentButton(history,true,food)+
            button('pick','Ajustar',`data-id="${esc(food.id)}" aria-label="${esc('Escolher outra medida de '+food.name)}"`,'secondary nd-search-measure')+'</div>';
        });
        rows.unshift(...personal.map(({food,item})=>item?button('personal',foodVisual(food)+'<span class="nd-result-copy"><strong>'+esc(foodTitle(food.name))+'</strong><small>Personalizado · '+esc(fmt(item.quantity)+' '+units[item.unit])+' · quantidade editável</small></span><span class="nd-recent-add" aria-hidden="true">+</span>',`data-id="${esc(food.id)}"`,'nd-result nd-food-result'):'<div class="nd-result"><strong>'+esc(foodTitle(food.name))+'</strong><small>Personalizado · sem porção compatível. Consulte o registro original.</small></div>'));
        rows.push(...imported.map(r=>'<div class="nd-result nd-food-result" data-hc3-private><span class="nd-result-copy"><strong>'+esc(r.name)+'</strong><small>Samsung Health · '+esc(dateBR(r.date))+' · registro sem porção individual</small></span></div>'));
      }else if(mode==='favorites')rows=archive().mealTemplates.map(f=>button('use-favorite',foodVisual({label:f.name})+'<span class="nd-result-copy"><strong>'+esc(f.name)+'</strong><small>'+f.items.length+' alimentos · revisar quantidades</small></span>',`data-id="${esc(f.id)}"`,'nd-result nd-food-result'));
      else if(mode==='portions'){
        rows=CAT.SHARED_PRESETS.map(preset=>button('pick-shared',foodVisual({label:preset.name})+'<span class="nd-result-copy"><strong>'+esc(preset.name)+'</strong><small>Montar e dividir · composição aproximada, pesos editáveis</small></span>',`data-id="${esc(preset.id)}"`,'nd-result nd-food-result'));
      }else if(mode==='recent'&&recent.length){
        rows=recent.map(row=>recentButton(row));
        if(!recent.some(row=>row.mealCount))prefix='<h3 class="nd-results-heading">Outras refeições</h3>';
      }else{
        const found=mode==='fruits'?CAT.foods.filter(food=>food.category==='Frutas'):CAT.orderedForMeal(draft.entry.mealType);
        rows=found.map(catalogButton);
      }
      const empty=!searching&&mode==='favorites'?'Sem favoritos ainda. Busque um alimento para começar.':
        searching&&searchFilter!=='all'?'Nenhum item encontrado neste filtro.':
        'Nenhum item encontrado. Confira o nome ou adicione manualmente.';
      const resultHTML=(searching||all?rows:rows.slice(0,6)).join('');
      target.innerHTML=prefix+(resultHTML||'<p class="small muted">'+empty+'</p>');
      if(searching&&!rows.length&&searchFilter!=='all')target.innerHTML+=button('search-filter','Mostrar todos','data-filter="all"','secondary');
      else if(searching&&!rows.length)target.innerHTML+=button('manual-search',draft.pending?'Continuar preenchendo o rótulo':'Adicionar pelo nome digitado');
      if(!searching&&!all&&rows.length>6)target.innerHTML+=button('all','Ver mais alimentos');
    }
    function portion(){
      const food=CAT.find(picked),el=dialog.querySelector('#nd-portion-panel');
      const photoJoelho=food?.id==='recipe:joelho-frango-assado-2026';
      const photoHamburgao=food?.id==='recipe:hamburgao-assado-carne-presunto-2026';
      const photoSnack=photoJoelho||photoHamburgao;
      if(sharedPicked){el.innerHTML=sharedPortionHTML();updateSharedPreview();results();return;}
      el.innerHTML=food?`<form id="nd-catalog" class="nd-inline-food"><div class="nd-item-head">${foodVisual(food)}<strong>${esc(foodTitle(food.name))}</strong>${button('cancel-pick','Alterar','','ghost nd-cancel-pick')}</div><div class="field-row">${select('portion','Medida',Object.fromEntries([...(food.nutrientsPerMl?[['customMl','ml']]:[]),...((!food.nutrientsPerServing||food.servingPortionId)&&!food.nutrientsPerMl&&(!food.estimate||food.estimateGramsBase)?[['custom','g']]:[]),...food.portions.map(p=>[p.id,p.label])]),photoSnack?'one':food.nutrientsPerMl?'customMl':food.servingPortionId||(!food.nutrientsPerServing&&(!food.estimate||food.estimateGramsBase)?'custom':food.portions[0].id))}${field('count','Quantidade',photoSnack?1:food.nutrientsPerMl?200:food.servingPortionId?1:!food.nutrientsPerServing&&(!food.estimate||food.estimateGramsBase)?100:1,'type="text" inputmode="decimal" maxlength="12" required')}</div>${food.id.startsWith('growth:')?`<div class="nd-milk-picker">${select('milk','Misturar com',{none:'Água / sem leite',skim:'Leite desnatado Itambé',whole:'Leite integral Itambé'},'none')}<div id="nd-milk-fields" hidden>${field('milkMl','Quantidade de leite em ml',200,'type="text" inputmode="decimal" maxlength="12" required')}</div></div>`:''}<p id="nd-food-preview" class="small" role="status" aria-live="polite"></p><details><summary>Sobre este alimento${food.estimate?' · estimativa':''}</summary><p class="small">${esc(food.note)}</p>${food.estimate?`<p class="small">Faixa aproximada ${food.estimateGramsBase===100?'por 100 g':''}: ${fmt(food.estimate.low.energyKcal)}–${fmt(food.estimate.high.energyKcal)} kcal; confiança baixa.</p>`:''}<p class="small muted">${photoSnack?'O peso da unidade é uma hipótese pela foto. Para maior precisão, escolha g e informe o peso consumido.':'Informe a quantidade consumida. Porções domésticas são aproximações.'}</p></details><button class="primary full mt-12" type="submit">Adicionar à refeição</button></form>`:'';
      const count=el.querySelector('#nd-count');
      if(count){
        const steps=document.createElement('div');
        steps.className='nd-steps';count.before(steps);
        steps.innerHTML=button('portion-step','−','data-step="-1" aria-label="Diminuir quantidade"')+button('portion-step','+','data-step="1" aria-label="Aumentar quantidade"');
        steps.firstElementChild.after(count);
      }
      updatePortionPreview();results();
    }

    // A shared purchase is not a serving size. Only the person's actual share enters this diary.
    function sharedPortionHTML(){
      const preset=CAT.SHARED_PRESETS.find(p=>p.id===sharedPicked);
      if(!preset)return '';
      const rows=preset.components.map((part,i)=>
        '<div class="nd-share-ingredient"><strong>'+esc(part.label)+'</strong><div class="field-row">'+
        field('total-'+i,'Na bandeja (g)',part.wholeGrams,'type="number" inputmode="decimal" min="0" max="10000" step="any" required')+
        field('share-'+i,'Minha parte (%)',50,'type="number" inputmode="decimal" min="0" max="100" step="any" required')+
        '</div><p class="small muted" id="nd-share-my-'+i+'">Minha parte: '+fmt(part.wholeGrams/2)+' g (exemplo)</p></div>'
      ).join('');
      return '<form id="nd-shared" class="nd-inline-food"><div class="nd-item-head"><strong>'+esc(preset.name)+
        '</strong>'+button('cancel-shared','Alterar','','ghost nd-cancel-pick')+'</div>'+
        '<p class="small">'+esc(preset.note)+'</p>'+
        '<p class="small">Compartilhada por <strong>2 pessoas</strong> (você e outra pessoa). O registro será somente da sua parte; o número anunciado de porções não entra no cálculo.</p>'+
        '<div class="field-row">'+field('share-global','Aplicar minha participação (%)',50,'type="number" inputmode="decimal" min="0" max="100" step="any"')+
        '<div class="field nd-share-apply">'+button('apply-share','Aplicar aos ingredientes','','secondary full')+'</div></div>'+
        '<p class="small muted">Exemplo: metade = 50%; se você comeu mais nuggets que sua esposa, altere somente o percentual dos nuggets. Os pesos iniciais são hipóteses, não valores medidos.</p>'+
        rows+'<div id="nd-shared-preview" class="nd-share-preview" role="status" aria-live="polite"></div>'+
        '<button class="primary full mt-12" type="submit">Adicionar minha parte à refeição</button></form>';
    }
    function proposedShared(form,makeId){
      const preset=CAT.SHARED_PRESETS.find(p=>p.id===sharedPicked);
      if(!preset)return null;
      const rows=preset.components.map((part,i)=>{
        const total=num(form.elements.namedItem('total-'+i)?.value);
        const pct=num(form.elements.namedItem('share-'+i)?.value);
        if(total===null||pct===null||pct<0||pct>100||total<0)return null;
        return {foodId:part.foodId,totalGrams:total,myGrams:Math.round(total*pct*1000)/100000};
      });
      if(rows.some(row=>row===null))return null;
      return CAT.makeSharedPortion(sharedPicked,rows,makeId);
    }
    function updateSharedPreview(){
      const form=dialog?.querySelector('#nd-shared');if(!form)return;
      const preset=CAT.SHARED_PRESETS.find(p=>p.id===sharedPicked);
      if(!preset)return;
      preset.components.forEach((part,i)=>{
        const total=num(form.elements.namedItem('total-'+i)?.value);
        const share=num(form.elements.namedItem('share-'+i)?.value);
        const el=dialog.querySelector('#nd-share-my-'+i);
        if(el)el.textContent=(total!==null&&share!==null&&share>=0&&share<=100&&total>=0)?
          'Minha parte: '+fmt(total*share/100)+' g':'Confira o peso e a porcentagem.';
      });
      const out=proposedShared(form,()=> 'preview-item-'+Math.random().toString(36).slice(2));
      const el=dialog.querySelector('#nd-shared-preview'),submit=form.querySelector('button[type="submit"]');
      if(submit)submit.disabled=!out||draft.entry.items.length+out.items.length>30;
      if(!out){el.textContent='Revise os pesos e percentuais. Não é possível registrar uma porção vazia.';return;}
      const detail=N.recordedBreakdown([{id:'preview-shared',date:day,mealType:'other',items:out.items}],day);
      const t=detail.totals,range=detail.ranges.energyKcal;
      el.textContent='Você: '+fmt(out.consumedGrams)+' g do total estimado de '+fmt(out.wholeGrams)+
        ' g · ≈'+fmt(t.energyKcal)+' kcal'+(range?.low!=null&&range?.high!=null?' (faixa ilustrativa '+fmt(range.low)+'–'+fmt(range.high)+')':'')+
        ' · Proteínas ≈'+fmt(t.proteinG)+' g · Carboidratos ≈'+fmt(t.carbsG)+
        ' g · Gorduras ≈'+fmt(t.fatG)+' g. Estimativa de baixa confiança.';
    }

    function proposedItems(form,makeId){
      const item=CAT.makeItem(picked,form.elements.namedItem('portion').value,num(form.elements.namedItem('count').value),makeId);
      if(!item)return null;
      const milk=form.elements.namedItem('milk')?.value||'none';
      const milkId=milk==='skim'?'drink:itambe-uht-desnatado':milk==='whole'?'drink:itambe-uht-integral':null;
      if(!milkId)return [item];
      const ml=num(form.elements.namedItem('milkMl')?.value);
      const drink=CAT.makeItem(milkId,'customMl',ml,makeId);
      return drink?[item,drink]:null;
    }
    function updatePortionPreview(){
      const form=dialog?.querySelector('#nd-catalog');if(!form)return;
      const chosen=form.elements.namedItem('portion').value;
      const countLabel=form.querySelector('label[for="nd-count"]');
      if(countLabel)countLabel.textContent=chosen==='customMl'?'Volume exato (ml)':chosen==='custom'?'Peso exato (g)':'Quantidade de porções';
      const step=['custom','customMl'].includes(chosen)?10:.5;
      form.dataset.increment=step;
      for(const button of form.querySelectorAll('[data-step]')){
        const next=(num(form.elements.namedItem('count').value)||0)+Number(button.dataset.step)*step;
        button.disabled=next<=0||next>10000;
      }
      const milkFields=form.querySelector('#nd-milk-fields');
      if(milkFields)milkFields.hidden=form.elements.namedItem('milk').value==='none';
      const items=proposedItems(form,p=>'preview-'+p+'-'+Math.random().toString(36).slice(2));
      const node=form.querySelector('#nd-food-preview'),submit=form.querySelector('button[type="submit"]');
      if(submit)submit.disabled=!items;
      if(!items){node.textContent='Revise o peso, o volume ou a dose.';return;}
      const totals=N.recordedBreakdown([{id:'preview-meal',date:day,mealType:'snack',items}],day);
      const t=totals.totals;
      node.textContent=(totals.counts.energyKcal.estimated?'≈':'')+fmt(t.energyKcal)+' kcal · Proteínas '+fmt(t.proteinG)+' g · Carboidratos '+fmt(t.carbsG)+' g · Gorduras '+fmt(t.fatG)+' g'+
        (items.length===2?' · Whey + '+fmt(items[1].quantity)+' ml leite':'')+
        (totals.counts.energyKcal.unknown?' · calorias parciais':'');
      if(submit)submit.textContent='Adicionar '+items.length+(items.length===1?' alimento':' alimentos')+' à refeição';
    }
    function addItems(items,clearPending=false,consumeSelection=false){
      // Re-rendering would reset a portion still being entered. Only its own form may consume it.
      if((picked||sharedPicked)&&!consumeSelection){error('Adicione a porção em edição ou cancele a seleção antes de continuar.');return false;}
      if(!validEditor(true))return false;
      if(draft.entry.items.length+items.length>30){error('Limite de 30 alimentos por refeição.');return false;}
      if(clearPending)delete draft.pending;
      if(consumeSelection&&picked){search='';all=false;if(archive().entries.length)mode='recent';}
      draft.entry.items.push(...items);const saved=saveDraft();picked=null;sharedPicked=null;if(saved)error('');mealBody();
      const selected=dialog.querySelector('.nd-selected-heading h3');
      selected?.focus({preventScroll:true});selected?.scrollIntoView({block:'nearest'});
      return saved;
    }

    let routinePeriod=28;
    function routineMetrics(w){
      const metric=(icon,n,label)=>n==null||n===0&&icon!=='footprints'?'':`<span>${fi(icon)}<b>${fmt(n)}</b> ${label}</span>`;
      const row=(icon,label,n,details,unit='')=>`<div class="nd-routine-row">
        ${fi(icon)}<div><strong>${label}</strong><div class="nd-routine-values">${details}</div></div>
        <b>${fmt(n)}${unit}</b></div>`;
      return `<div class="nd-routine-count">${fi('calendar')} ${w.workoutDays?fmt(w.workoutDays)+(w.workoutDays===1?' dia com treino':' dias com treino'):'Sem treino registrado'}</div>`+
        (w.strength?row('dumbbell','Musculação',w.strength,
          metric('layers',w.exercises,'exerc.')+metric('seriesFeitas',w.sets,w.sets===1?'série':'séries')+
          metric('clock',w.strengthMinutes,'min')+
          (w.exercisesPerDay?'<small>'+fmt(w.exercisesPerDay)+' exerc./dia</small>':'')):'')+
        (w.muay?row('glove','Muay Thai',w.muay,metric('layers',w.muayExercises,'exerc.')+metric('clock',w.muayMinutes,'min')):'')+
        (w.cardioMinutes?row('activity','Cardio',w.cardioMinutes,w.cardio?metric('calendar',w.cardio,w.cardio===1?'avulso':'avulsos'):'Integrado ao treino',' min'):'')+
        (w.stepDays?row('footprints','Passos/dia',w.avgSteps,fmt(w.stepDays)+(w.stepDays===1?' dia registrado':' dias registrados')):'')+loadPanel(w.load,fi,true);
    }
    function routineHTML({routine:{observedDays,weeklyDays},windows}){
      if(!observedDays)return '';
      const frequency=weeklyDays==null?'Atividade registrada':
        (weeklyDays===0?'Menos de 0,1':fmt(weeklyDays))+' '+(weeklyDays===1?'dia':'dias')+' de treino/sem.';
      return `<section class="nd-routine" aria-label="Rotina observada">
        <div class="nd-routine-heading">${fi('activity')}<div><strong>${frequency}</strong>
        <small>${observedDays} ${observedDays===1?'dia observado':'dias observados'}</small></div></div>
        <div class="nd-routine-period" role="group" aria-label="Período da atividade">${[7,28,90].map(n=>
          button('routine-period',n+' dias','data-period="'+n+'" aria-pressed="'+(routinePeriod===n)+'"','nd-period')).join('')}</div>
        <div class="nd-routine-body" aria-live="polite">${routineMetrics(windows['last'+routinePeriod])}</div>
        <details><summary>${fi('info')} Como calculamos</summary>
          <p>A frequência semanal usa até 90 dias desde o primeiro registro. Cada dia conta uma vez. Os números à direita mostram sessões, minutos de cardio ou média de passos.</p>
          <p>Exercícios por dia considera dias de musculação com séries realizadas, sem aquecimento. Cada par unilateral conta uma série. O cardio integrado pode coincidir com o tempo de treino.</p>
          <p>Minutos e passos usam apenas registros disponíveis. O fator considera 28 dias, independentemente do filtro. Não somamos calorias por exercício.</p>
          <a href="https://www.who.int/publications/i/item/9789240015128" target="_blank" rel="noopener noreferrer">OMS</a>
          <a href="https://pubmed.ncbi.nlm.nih.gov/30063555/" target="_blank" rel="noopener noreferrer">Séries e volume</a>
        </details></section>`;
    }
    function activityAdvice(){
      const a=ACT.assess(get(),today());
      const monthly=HEALTH?.averages(get().healthMonthly||[])||[];
      const latestMonthly=monthly.slice(-3);
      const factorTxt=a.suggestedFactor==null?null:String(a.suggestedFactor).replace('.',',');
      const head=factorTxt
        ?`<div class="nd-act-kpi-row"><span class="nd-act-factor">${esc(factorTxt)}</span><span class="nd-act-meta"><strong>Fator sugerido</strong><small>28 dias · faixa ${esc(a.range.map(v=>String(v).replace('.',',')).join('–'))}</small></span></div>`
        :`<div class="nd-act-kpi-row"><span class="nd-act-meta"><strong>Sem sugestão numérica ainda</strong><small>Registre passos por pelo menos 7 dias, incluindo dias sem treino</small></span></div>`;
      const actions=`<div class="nd-act-actions">${factorTxt?button('apply-activity','Usar '+factorTxt,'data-factor="'+a.suggestedFactor+'"'+(profileDraft?.activity===a.suggestedFactor?' hidden':''),'secondary small-button'):''}${
        button('show-steps','Registrar passos / consultar histórico','','button-inline')+
      ''}</div>`;
      const samsung=latestMonthly.length?'<details class="nd-health-context"><summary>Samsung Health mensal ('+latestMonthly.length+')</summary>'+latestMonthly.map(m=>
          '<p class="tiny muted">'+esc(m.month)+' · '+fmt(m.stepsPerCalendarDay)+' passos/dia ('+(m.complete?'completo':'parcial')+')</p>').join('')+
          '<p class="tiny muted">Médias mensais não alteram o fator automaticamente.</p></details>':'';
      return '<section class="nd-activity-advice" aria-label="Atividade observada">'+routineHTML(a)+head+actions+samsung+'</section>';
    }
    function activityPanel(open=false){
      const rows=get().activitySteps||[];
      return '<details id="nd-steps-panel" class="nd-steps-panel nd-goal-card-fold" '+(open?'open':'')+'><summary><span class="nd-goal-sum-head">'+uiPair('movimento-diario',22)+'<span>Registrar passos <small class="muted">('+rows.length+'d)</small></span></span>'+EXPAND_CHEVRON+'</summary>'+
        '<p class="tiny muted mt-8">Mesmo registro do Início. A meta não muda automaticamente.</p>'+
        (open?stepEditor(rows,today(),'nd'):'<div class="nd-steps-editor-slot"></div>')+'</details>';
    }
    let originalGoals='';
    function goalFields(){
      return JSON.stringify([...dialog.querySelectorAll('#nd-profile :is(input,select,textarea),#nd-target :is(input,select,textarea)')]
        .map(el=>[el.name,el.value,el.checked]));
    }
    function goalsChanged(){
      return dialog?.querySelector('#nd-profile')&&originalGoals!==goalFields();
    }
    function goals(){
      routinePeriod=28;
      draft=null;
      const bodyGoal=bodyNutritionGoal(get(),today()),latest=observedWeight(get(),today());
      const saved=archive().settings.profile||G.active(archive().settings,today())?.profile;
      const training=get().settings?.trainingProfile;
      const linkedGoal=training?.version===1?[null,null,'loss','recomposition',null,'maintain'][training.goal]:null;
      profileDraft=clone(saved||{heightCm:null,age:null,weightKg:null,activity:null,sex:'',goal:bodyGoal||linkedGoal||'recomposition',adultScope:false,confirmedAt:today()});
      // Preview only. Neither a profile nor a target is persisted on opening.
      if(profileDraft.activity==null)profileDraft.activity=ACT.assess(get(),today()).suggestedFactor;
      if(latest)profileDraft.weightKg=latest.weight;
      openModal('Minhas metas');goalsBody();
    }
    function currentGoalHero(current){
      const srcLabel={manual:'Manual',professional:'Profissional',suggested:'Estimada'}[current?.source]||'Não definida';
      const kcal=current?.values?.energyKcal;
      const macroChips=current?`<div class="nd-goal-macro-chips">${[
        ['proteinG','P'],
        ['carbsG','C'],
        ['fatG','G'],
        ['fiberG','F']
      ].map(([k,short])=>`<span class="nd-goal-chip">${MACRO_ICONS[k]}<span><b>${current.values[k]==null?'—':fmt(current.values[k])}</b><small> g ${short}</small></span></span>`).join('')}</div>`:'';
      return `<section class="nd-goal-hero" aria-label="Meta diária vigente">
        <div class="nd-goal-hero-top">${uiPair('calorias-metas',32)}
          <div class="nd-goal-hero-main">
            <span class="nd-goal-hero-lbl">Meta vigente</span>
            <strong>${kcal!=null?`${fmt(kcal)}<span class="val-unit"> kcal/dia</span>`:'Sem meta definida'}</strong>
          </div>
          <span class="pill${current?' green':''}">${esc(srcLabel)}</span>
        </div>
        ${macroChips}
      </section>`;
    }
    function goalsBody(){
      const p=profileDraft,current=G.active(archive().settings,day);
      const reference=G.professionalReference(archive().settings,today());
      const latest=observedWeight(get(),today()),bodyGoal=bodyNutritionGoal(get(),today());
      const fmtWeight=v=>v!=null&&Number.isFinite(Number(v))?String(Math.round(Number(v)*10)/10).replace('.',','):'';
      const circumference=BODY?.recent(get().bodyMeasurements||[])[0];
      const wearable=BODY?.recentBio(get().bioimpedance||[])[0];
      const targetCount=(archive().settings.targets||[]).length;
      dialog.querySelector('#nd-dialog-body').innerHTML=`${currentGoalHero(current)}
      <section class="nd-goal-block" aria-label="Perfil corporal e atividade">
        <div class="nd-goal-sec-head">${uiPair('perfil-nutricional',26)}<strong>Perfil e atividade</strong></div>
        <form id="nd-profile">
          <div class="field-row">${field('heightCm','Altura (cm)',p.heightCm,'inputmode="decimal" placeholder="Ex.: 175,5"')}${field('age','Idade',p.age,'type="number" min="18" max="100" step="1"')}${field('weightKg',latest?'Peso atual (kg)':'Peso de cálculo (kg)',latest?fmtWeight(latest.weight):fmtWeight(p.weightKg),latest?'readonly inputmode="decimal"':'inputmode="decimal"')}${select('sex','Fórmula',{'':'Não informado',male:'Masculino (+5)',female:'Feminino (−161)'},p.sex)}</div>
          <div class="nd-goal-weight-bar"><span id="nd-weight-source" class="tiny muted">${latest?'Pesagem de '+dateBR(latest.date)+' · histórico':'Sem pesagem registrada'}</span>${weightEditor?button('open-weight-editor',latest?'Corrigir pesagem':'Registrar peso','','button-inline'):''}</div>
          ${reference?`<div class="nd-professional-recipe"><div class="nd-goal-sec-head">${uiPair('referencia-profissional',22)}<strong>Referência profissional salva · ${esc(dateBR(reference.from))}</strong></div>
          <p class="tiny">${G.KEYS.map(k=>esc(nutrients[k])+': '+(reference.values[k]==null?'—':fmt(reference.values[k])+(k==='energyKcal'?' kcal':' g'))).join(' · ')}</p>
          ${button('apply-professional','Usar referência salva','','secondary full')}</div>`:''}
          ${bodyGoal?`<details class="nd-body-goal" ${p.goal!==bodyGoal?'open':''}><summary id="nd-body-goal-summary">${p.goal===bodyGoal?'Objetivo compartilhado: ':'Objetivo separado: '}${esc(goalLabels[p.goal])}</summary>${select('goal','Objetivo do cálculo nutricional',goalLabels,p.goal)}${button('use-body-goal','Usar objetivo corporal','','button-inline')}</details>`:select('goal','Objetivo',goalLabels,p.goal)}
          <div id="nd-activity-advice">${activityAdvice()}</div>
          ${select('activity','Atividade habitual',{'':'Selecione','1.2':'Pouca atividade (1,2)','1.375':'Leve (1,375)','1.55':'Moderada (1,55)','1.725':'Alta (1,725)','1.9':'Muito alta (1,9)'},p.activity??'')}
          <label class="nd-check nd-goal-check"><input type="checkbox" name="adultScope" ${p.adultScope?'checked':''}> <span>Sou adulto sem restrição clínica que exija plano individual.</span></label>
          <div class="btnrow nd-goal-actions"><button type="submit" class="primary">Salvar perfil e calcular</button>${button('suggest','Prévia','','secondary')}</div>
          <details class="nd-goal-fold"><summary>Notas do cálculo e última confirmação</summary>
            <p class="tiny muted">Última confirmação: ${dateBR(p.confirmedAt)}. Fatores são aproximações e não somamos calorias de exercícios novamente. A idade não avança automaticamente.</p>
            ${(circumference||wearable)?`<p class="tiny muted">${circumference?'Circunferências: '+dateBR(circumference.date)+'. ':''}${wearable?'Galaxy Watch: '+dateBR(wearable.date)+'. ':''}Usados apenas como tendência, sem ajuste automático.</p>`:''}
            ${reference?'':'<p class="tiny muted">Para salvar orientação profissional, abra Editar metas manualmente abaixo e escolha a origem correspondente.</p>'}
          </details>
        </form>
        <details id="nd-weight-editor" class="nd-weight-editor" hidden><summary>Registrar ou corrigir pesagem</summary><div class="nd-weight-editor-slot"></div></details>
      </section>
      <section id="nd-suggestion" aria-live="polite" class="nd-suggestion-slot"></section>
      <div class="nd-goal-folds-stack">
        <details class="nd-goals-manual nd-goal-card-fold"><summary><span class="nd-goal-sum-head">${uiPair('ajuste-manual',22)}<span>Editar metas manualmente</span></span>${EXPAND_CHEVRON}</summary>
          <p class="tiny muted mt-8">Substitui a estimativa e fica protegida até nova confirmação.</p>
          <form id="nd-target"><div class="field-row">${G.KEYS.map(k=>field('target-'+k,nutrients[k]+(k==='energyKcal'?' (kcal/dia)':' (g/dia)'),current?.values[k],`type="number" min="1" max="${k==='energyKcal'?10000:1000}" step="any"`)).join('')}</div>
          ${select('source','Origem',{manual:'Ajustada por você',professional:'Informada por profissional'},current?.source==='professional'?'professional':'manual')}${field('from','Válida a partir de',today(),`type="date" min="${today()}" required`)}
          <p id="nd-macro-diff" class="tiny muted" aria-live="polite"></p>
          <div class="btnrow nd-goal-actions">${button('balance','Recalcular carbo','','secondary')}<button class="primary" type="submit">Salvar metas manuais</button></div></form></details>
        ${activityPanel()}
        <details class="nd-goal-card-fold nd-goal-reference"><summary><span class="nd-goal-sum-head">${uiPair('referencia-profissional',22)}<span>Origem da meta e repouso</span></span>${EXPAND_CHEVRON}</summary>${metabolismCardHTML(get(),archive(),day,current)}</details>
        <details class="nd-goal-card-fold"><summary><span class="nd-goal-sum-head">${uiPair('meta-peso',22)}<span>Histórico de metas <small class="muted">(${targetCount})</small></span></span>${EXPAND_CHEVRON}</summary>${(archive().settings.targets||[]).slice().sort((a,b)=>b.from.localeCompare(a.from)).map(t=>`<p class="tiny">${dateBR(t.from)} · <strong>${esc(t.source)}</strong> · ${fmt(t.values.energyKcal)} kcal · ${esc(t.formula)}</p>`).join('')||'<p class="tiny muted">Nenhuma meta salva.</p>'}</details>
        <details class="nd-goal-card-fold"><summary><span class="nd-goal-sum-head">${uiPair('base-cientifica',22)}<span>Como calculamos e fontes</span></span>${EXPAND_CHEVRON}</summary>
          <p class="tiny muted mt-8">Mifflin–St Jeor (repouso × atividade). Recomposição/manutenção: 0%; redução: −10%; ganho: +5%. Proteína inicial: 1,8 g/kg; gordura: 25% das kcal; carboidratos: saldo; fibras: mín. 25 g/dia.</p>
          <ul class="tiny"><li><a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin et al., 1990</a></li><li><a href="https://pubmed.ncbi.nlm.nih.gov/42867412/" target="_blank" rel="noopener">ISSN, 2026</a></li><li><a href="https://pubmed.ncbi.nlm.nih.gov/28698222/" target="_blank" rel="noopener">Morton et al., 2018</a></li><li><a href="https://pubmed.ncbi.nlm.nih.gov/26920240/" target="_blank" rel="noopener">AND/DC/ACSM, 2016</a></li><li><a href="https://www.who.int/publications/b/69157" target="_blank" rel="noopener">OMS: carboidratos e fibras</a></li></ul></details>
        ${balanceHTML(archive(),get(),today())}
      </div>`;
      macroDiff();
      previewSuggestion(false);
      originalGoals=goalFields();
    }
    function previewSuggestion(scroll=false){
      const node=dialog?.querySelector('#nd-suggestion');
      if(!node)return;
      const profile=readProfile(),bodyGoal=bodyNutritionGoal(get(),today());
      const summary=dialog.querySelector('#nd-body-goal-summary');
      if(summary)summary.textContent=(profile.goal===bodyGoal?'Objetivo corporal compartilhado: ':'Objetivo nutricional separado: ')+(goalLabels[profile.goal]||'Não informado');
      suggestion=G.estimate(profile);
      if(suggestion.error){
        node.innerHTML='<p class="small muted">Preencha e confirme os dados acima para visualizar uma recomendação. Você também pode configurar metas manuais.</p>';
        if(scroll)error(suggestion.error);
        return;
      }
      profileDraft=profile;
      const current=G.active(archive().settings,day);
      const wearable=BODY?.recentBio(get().bioimpedance||[])[0];
      const caution=profile.activity>=1.725?'O fator de atividade selecionado é alto; pode superestimar as necessidades se a rotina fora do treino for pouco ativa. Valide por tendências ao longo de 2–4 semanas.':'';
      node.innerHTML='<section class="nd-goal-recommendation" aria-label="Sugestão nutricional calculada">'+
        '<div class="nd-goal-sec-head">'+uiPair('calorias-metas',24)+'<div><p class="eyebrow" style="margin:0">SUGESTÃO · NÃO APLICADA</p><h3>Metas estimadas</h3></div></div>'+
        '<div class="nd-goal-energy"><strong>'+fmt(suggestion.values.energyKcal)+'<span class="val-unit"> kcal/dia</span></strong>'+
        '<span>Manutenção '+fmt(suggestion.maintenance)+' kcal · repouso '+fmt(suggestion.resting)+' kcal</span></div>'+
        '<div class="nd-goal-macro-grid">'+G.KEYS.slice(1).map(k=>
          '<div><span class="nd-goal-macro-lbl">'+MACRO_ICONS[k]+'<span>'+nutrients[k]+'</span></span><strong>'+fmt(suggestion.values[k])+'<span class="val-unit"> g</span></strong></div>').join('')+'</div>'+
        (caution?'<p class="tiny nd-goal-caution">'+esc(caution)+'</p>':'')+
        (wearable?'<p class="tiny muted">Galaxy Watch ('+dateBR(wearable.date)+') mantido apenas como tendência.</p>':'')+
        '<button type="button" class="primary full" data-nd="accept">Aceitar estas metas a partir de hoje</button>'+
        '</section>';
      if(scroll)node.scrollIntoView({block:'nearest'});
    }
    const num=v=>String(v??'').trim()===''?null:Number(String(v).replace(',','.'));
    function readProfile(){const f=new FormData(dialog.querySelector('#nd-profile'));return {heightCm:num(f.get('heightCm')),age:num(f.get('age')),weightKg:observedWeight(get(),today())?.weight??num(f.get('weightKg')),activity:num(f.get('activity')),sex:f.get('sex'),goal:f.get('goal'),adultScope:f.get('adultScope')==='on',confirmedAt:today()};}
    function values(){const f=new FormData(dialog.querySelector('#nd-target'));return Object.fromEntries(G.KEYS.map(k=>[k,num(f.get('target-'+k))]));}
    function macroDiff(){const v=values(),delta=G.difference(v);dialog.querySelector('#nd-macro-diff').textContent=delta==null?'Preencha energia e macros para conferir o saldo.':`Diferença aproximada entre energia e macros (4/4/9): ${delta} kcal. Você pode manter ou recalcular carboidratos.`;}
    function saveTarget(t){
      if(!G.validTarget(t)||!G.KEYS.some(k=>t.values[k]!=null))return error('Informe ao menos uma meta positiva e revise os campos.');
      if(t.from<today())return error('Escolha hoje ou uma data futura; metas passadas são preservadas.');
      if((archive().settings.targets||[]).some(x=>x.from===t.from)&&!confirm('Substituir a meta com esta mesma data de início?'))return;
      if(transact(a=>{
        if(t.source==='suggested')a.settings.profile=clone(t.profile);
        const before=a.settings.targets||[];
        const next=[...before.filter(x=>x.from!==t.from),t];
        a.settings.targets=next;
        const tombstones=G.recordTargetDeletions?G.recordTargetDeletions(before,next,a.settings.targetTombstones||[]):[];
        if(tombstones.length)a.settings.targetTombstones=tombstones;
        else delete a.settings.targetTombstones;
      })){close(true);refresh();notify('Metas salvas. Suas escolhas serão preservadas.');}else error('Não foi possível salvar as metas. Tente novamente.');
    }

    function reviewBalanceDay(date){
      const quality=B.quality(archive(),date);
      if(!quality.complete)return notify(quality.reason);
      openModal('Conferir dia alimentar');
      dialog.querySelector('#nd-dialog-body').innerHTML=
        '<form id="nd-balance-review" class="nd-balance-form">'+
        '<p>Dia '+dateBR(date)+' · '+fmt(quality.energyKcal)+' kcal registradas · '+fmt(quality.proteinG)+' g de proteína.</p>'+
        '<p class="small muted">A conferência não comprova que toda alimentação foi anotada. Faça esta confirmação somente depois de registrar todas as refeições, lanches e bebidas consumidos nesse dia. Alterar qualquer registro invalida a confirmação.</p>'+
        '<input type="hidden" name="date" value="'+esc(date)+'">'+
        '<label class="nd-balance-check"><input name="complete" type="checkbox" value="yes" required>'+
        '<span>Conferi todas as refeições, bebidas e quantidades que consumi neste dia.</span></label>'+
        '<button type="submit" class="primary full">Confirmar dia completo</button></form>';
    }
    function openBalancePlan(){
      const report=B.assessment(archive(),get(),today());
      if(report.status!=='ready')return notify(report.reason);
      openModal('Equilíbrio calórico opcional');
      const dates=report.candidates.map(date=>
        '<label class="nd-balance-check"><input type="checkbox" name="dates" value="'+esc(date)+'">'+
        '<span>'+dateBR(date)+' · Declaro que será dia leve / descanso (sem treino planejado)</span></label>').join('');
      dialog.querySelector('#nd-dialog-body').innerHTML=
        '<form id="nd-balance-plan" class="nd-balance-form">'+
        '<p><strong>Saldo parcial: +'+fmt(report.balanceKcal)+' kcal</strong> em '+report.usableCount+' dias conferidos. Não é o balanço energético total.</p>'+
        '<p class="small muted">Escolha até cinco dias nos próximos sete. Ausência de treino no aplicativo não prova descanso. Marque apenas dias de menor demanda. Não é necessário recuperar todo o excesso.</p>'+
        '<div class="nd-balance-kpis"><div><small>Limite ilustrativo por dia</small><strong>'+fmt(report.maxDailyReductionKcal)+' kcal</strong></div>'+
        '<div><small>Proteína original</small><strong>'+fmt(report.base.values.proteinG)+' g</strong></div></div>'+
        '<fieldset class="nd-balance-choices"><legend>Dias em que você prefere um ajuste leve</legend>'+
        dates+'</fieldset>'+
        '<p class="nd-balance-preview" id="nd-balance-preview" role="status" aria-live="polite">Selecione os dias para visualizar a proposta.</p>'+
        '<label class="nd-balance-check"><input name="accept" type="checkbox" value="yes" required>'+
        '<span>Quero aceitar a sugestão temporária; sei que é opcional e que as metas originais ficarão preservadas.</span></label>'+
        '<button type="submit" class="primary full">Aplicar ajuste nos dias selecionados</button></form>';
    }
    function updateBalancePreview(){
      const form=dialog?.querySelector('#nd-balance-plan');if(!form)return;
      const days=[...new FormData(form).getAll('dates')];
      const note=form.querySelector('#nd-balance-preview');
      if(!days.length){note.textContent='Selecione até cinco dias para visualizar a proposta.';return;}
      const suggestion=B.makePlan(archive(),get(),today(),days,id);
      if(suggestion.error){note.textContent=suggestion.error;return;}
      const day=suggestion.plan.days[0],base=G.active(archive().settings,today());
      note.textContent='Proposta: '+fmt(base.values.energyKcal-day.reductionKcal)+
        ' kcal nos dias escolhidos (−'+fmt(day.reductionKcal)+' kcal/dia). Proteína '+fmt(base.values.proteinG)+
        ' g, gordura '+fmt(base.values.fatG)+' g e fibras '+fmt(base.values.fiberG)+
        ' g mantidas; carboidrato −'+fmt(day.reductionKcal/4)+' g/dia. Distribuição total: '+
        fmt(suggestion.totalReductionKcal)+' kcal. Saldo não compensado: ≈'+
        fmt(suggestion.outstandingKcal)+' kcal, sem obrigação de recuperação.';
    }

    function submit(event){event.preventDefault();const form=event.target,f=new FormData(form);
      if(form.id==='nd-close-day'){
        if(saving)return;
        if(!closingReview||closingReview.date!==today()||archive().draft)return error('O dia ou rascunho mudou. Feche e revise novamente.');
        const result=closingEntries(form,id);
        if(result.error||!result.entries?.length)return error(result.error||'Confirme ao menos uma refeição.');
        if(archive().entries.some(e=>e.date===closingReview.date&&result.entries.some(row=>row.mealType===e.mealType)))
          return error('Uma refeição já foi registrada. Feche e revise novamente para evitar duplicidade.');
        saving=true;
        if(transact(a=>{const now=new Date();a.entries.push(...result.entries.map(e=>({...e,...mealTiming(e,today(),now,true,a.entries)})));})){const count=result.entries.length;close(true);refresh();notify(count+' refeição(ões) confirmada(s) salva(s).');}
        else {saving=false;error('Não foi possível salvar. A revisão foi preservada.');}
      }else if(form.id==='nd-close-settings'){
        const value=String(f.get('closingHour')),hour=value==='off'?null:Number(value);
        if(value!=='off'&&(!Number.isInteger(hour)||hour<0||hour>23))return error('Escolha um horário válido.');
        if(transact(a=>{a.settings.closeDayHour=hour;})){dismissedClosingDay=null;close(true);refresh();notify('Preferência salva.');}
        else error('Não foi possível salvar a preferência.');
      }else if(form.id==='nd-balance-review'){
        if(f.get('complete')!=='yes')return error('Confirme a conferência de todas as refeições e bebidas.');
        const review=B.markReviewed(archive(),String(f.get('date')),today());
        if(review.error)return error(review.error);
        if(transact(a=>{a.balance=review.balance;})){close(true);refresh();notify('Dia conferido. Suas metas não foram alteradas.');}
        else error('Não foi possível salvar a conferência.');
      }else if(form.id==='nd-balance-plan'){
        if(f.get('accept')!=='yes')return error('Confirme que deseja aceitar o ajuste temporário.');
        const suggestion=B.makePlan(archive(),get(),today(),f.getAll('dates'),id);
        if(suggestion.error)return error(suggestion.error);
        if(transact(a=>{a.balance={...(a.balance||{reviewedDays:[]}),plan:suggestion.plan,ignoredUntil:null};})){
          close(true);refresh();notify('Ajuste temporário aceito. Proteína e metas originais preservadas.');
        }else error('Não foi possível salvar o ajuste.');
      }else if(form.id==='nd-meal'){
        if(!draft||saving)return;
        if(photoReview?.isActive())return error('Conclua ou volte da revisão da foto antes de salvar.');
        if(!validEditor(true))return;
        if(picked||sharedPicked)return error('Adicione o alimento em edição à seleção ou toque em Alterar antes de salvar.');
        if(draft.pending&&Object.values(draft.pending).some(v=>String(v).trim()))return error('Há um alimento manual em preenchimento. Adicione-o à refeição antes de salvar ou limpe os campos preenchidos.');
        draft.entry.date=f.get('mealDate');draft.entry.mealType=f.get('mealType');draft.entry.notes=f.get('notes')||'';
        if(!N.validEntry(draft.entry)||draft.entry.date>today())return error('Revise a data, as quantidades e adicione pelo menos um alimento.');
        if(draft.editId&&!archive().entries.some(e=>e.id===draft.editId))return error('Registro original não encontrado.');
        if(!draft.editId&&archive().entries.some(e=>e.id===draft.entry.id))return error('Esta refeição já foi salva. Feche o editor para conferir.');
        saving=true;preview();
        const saved=clone(draft.entry);
        const original=draft.editId&&archive().entries.find(e=>e.id===draft.editId);
        if(!original&&!saved.time)Object.assign(saved,mealTiming(saved,today(),new Date(),false,archive().entries));
        else if(original&&original.recordedAt&&(original.date!==saved.date||original.mealType!==saved.mealType)){
          saved.time=null;delete saved.observedLocalTime;
          saved.estimatedPeriod=mealTiming(saved,today(),new Date(),true,archive().entries.filter(e=>e.id!==saved.id)).estimatedPeriod;
        }
        if(transact(a=>{a.entries=draft.editId?a.entries.map(e=>e.id===draft.editId?saved:e):[...a.entries,saved];delete a.draft;})){if(!draft.editId&&copies.has(saved.id))copies.set(saved.id,JSON.stringify(saved));day=draft.entry.date;close(true);refresh();notify('Refeição salva.');}else {saving=false;preview();error('Não foi possível salvar. O formulário foi preservado.');}
      }else if(form.id==='nd-catalog'){const items=proposedItems(form,id);if(!items)return error('Revise o peso e a quantidade de leite.');addItems(items,false,true);
      }else if(form.id==='nd-shared'){
        const out=proposedShared(form,id);
        if(!out)return error('Revise as quantidades consumidas antes de registrar.');
        if(draft.entry.items.length+out.items.length>30)return error('Limite de 30 alimentos por refeição.');
        addItems(out.items,false,true);

      }else if(form.id==='nd-manual'){
        const n=Object.fromEntries(G.KEYS.map(k=>[k,num(f.get(k))]));const serving=f.get('basis')==='serving';
        if(serving&&f.get('unit')!=='portion')return error('Para valores por porção, selecione a unidade porção.');
        const item={id:id('item'),foodId:null,label:String(f.get('label')).trim(),quantity:num(f.get('quantity')),unit:f.get('unit'),grams:num(f.get('grams')),nutrientsPer100g:serving?Object.fromEntries(G.KEYS.map(k=>[k,null])):n,source:G.KEYS.some(k=>n[k]!=null)?{name:'Rótulo informado manualmente',reference:'Valores conferidos pelo usuário'}:null,...(serving?{nutrientsPerServing:n}:{})};
        if(!N.validEntry({...draft.entry,items:[item]}))return error('Revise quantidade e composição.');addItems([item],true);
      }else if(form.id==='nd-steps-form'){
        const date=String(f.get('date')||''),count=String(f.get('steps')||'');
        if((get().activitySteps||[]).some(row=>row.date===date&&row.source==='health-connect')&&!confirm('Substituir o registro do Health Connect por um total manual nesta data?'))return;
        const result=stepResult(get().activitySteps,date,count,today());
        if(result.error)return error(result.error);
        if(!commitSteps(result.items))return error('Não foi possível salvar os passos. Registros anteriores preservados.');
        const panel=dialog.querySelector('#nd-steps-panel');
        if(panel)panel.outerHTML=activityPanel(true);
        const advice=dialog.querySelector('#nd-activity-advice');
        if(advice)advice.innerHTML=activityAdvice();
        previewSuggestion(false);
        notify('Passos salvos. O fator manual não foi alterado.');
      }else if(form.id==='nd-weight-form'){
        if(!commitWeight)return error('Editor de pesagem indisponível.');
        const result=commitWeight(form);
        if(result.error)return error(result.error);
        const latest=observedWeight(get(),today()),input=dialog.querySelector('#nd-weightKg');
        if(latest&&input){
          input.value=Number.isFinite(Number(latest.weight))?String(Math.round(Number(latest.weight)*10)/10).replace('.',','):'';input.readOnly=true;
          dialog.querySelector('label[for="nd-weightKg"]').textContent='Peso da última pesagem (kg)';
          dialog.querySelector('#nd-weight-source').textContent='Pesagem de '+dateBR(latest.date)+' · reaproveitada do histórico.';
        }
        const editor=dialog.querySelector('#nd-weight-editor');if(editor){editor.open=false;editor.hidden=true;editor.querySelector('.nd-weight-editor-slot').replaceChildren();}
        previewSuggestion(false);refresh();error('');notify('Pesagem salva. Sua meta alimentar permanece igual.');
        dialog.querySelector('[data-nd="open-weight-editor"]')?.focus({preventScroll:true});
      }else if(form.id==='nd-profile'){
        const p=readProfile();if(!G.validProfile(p))return error('Revise altura (100–250 cm), idade adulta inteira (18–100), peso (30–350 kg) e atividade. Campos podem ficar vazios para metas manuais.');
        if(transact(a=>{a.settings.profile=p;})){profileDraft=p;previewSuggestion(true);notify('Perfil salvo. Confira a sugestão e aceite se desejar.');}else error('Perfil não salvo. Tente novamente.');
      }else if(form.id==='nd-target'){saveTarget({id:id('target'),from:f.get('from'),source:f.get('source'),values:values(),profile:archive().settings.profile||null,formula:'manual-v1'});}
    }
    function input(event){const el=event.target;
      if(el.id==='nd-activity'){
        const apply=dialog.querySelector('[data-nd="apply-activity"]');
        if(apply)apply.hidden=apply.dataset.factor===el.value;
      }
      if(draft&&el.closest('#nd-manual')){draft.pending=draft.pending||{};draft.pending[el.name]=el.value;if(Object.values(draft.pending).every(v=>!String(v).trim()))delete draft.pending;saveDraft();}
      if(el.closest('#nd-close-day')){previewClosing(el.closest('form'));return;}
      if(el.id==='nd-search'){search=el.value;all=false;picked=null;sharedPicked=null;portion();return;}
      if(el.closest('#nd-catalog')){updatePortionPreview();return;}
      if(el.closest('#nd-shared')){updateSharedPreview();return;}
      if(el.closest('#nd-balance-plan')){updateBalancePreview();return;}
      if(el.closest('#nd-profile'))previewSuggestion(false);
      if(el.closest('#nd-target'))macroDiff();
      if(!draft)return;
      if(el.dataset.index!==undefined){const i=draft.entry.items[Number(el.dataset.index)];if(!i)return;
        if(el.dataset.nutrient){const n=i.nutrientsPerServing||i.nutrientsPerMl||i.nutrientsPer100g;n[el.dataset.nutrient]=num(el.value);i.source={name:'Rótulo informado manualmente',reference:'Composição revisada pelo usuário'};}
        else {const q=num(el.value);if(q>=.001&&q<=10000&&Number.isFinite(q)){if(i.grams!=null&&i.unit!=='g')i.grams=i.grams*q/i.quantity;if(i.unit==='g'&&i.grams!=null)i.grams=q;i.quantity=q;el.setCustomValidity('');}else {el.setCustomValidity('Informe uma quantidade entre 0,001 e 10.000.');preview();return;}}
      }
      if(el.name==='mealDate')draft.entry.date=el.value;
      if(el.name==='mealType')draft.entry.mealType=el.value;
      if(el.name==='notes')draft.entry.notes=el.value;
      if(el.closest('#nd-meal')||el.form?.id==='nd-meal'){editorContext();preview();if(validEditor()&&N.validDraft(draft))saveDraft();if(el.name==='mealType'||el.dataset.index!==undefined&&quickSources.has(draft.entry.items[Number(el.dataset.index)]))results();}
    }
    function change(e){
      if(e.target.id==='nd-local-plan-file'){readLocalPlan(e.target);return;}
      if(e.target.closest('#nd-close-day')){previewClosing(e.target.closest('form'));return;}
      if(e.target.matches('[data-plan-choice]')){
        const card=e.target.closest('[data-recipe-card]'),recipe=selectedPlan().find(card?.dataset.recipeCard),idx=Number(e.target.dataset.group),choice=recipe?.groups[idx]?.choices[Number(e.target.value)];
        if(choice){const input=card.querySelector('[data-plan-qty][data-group="'+idx+'"]'),unit=card.querySelector('[data-plan-unit][data-group="'+idx+'"]');if(input)input.value=choice.qty??'';if(unit)unit.textContent=choice.unit;}
        return;
      }
      if(e.target.id==='nd-step-date'){
        updateStepForm(e.target.form,get().activitySteps,e.target.value);
        return;
      }
      if(e.target.closest('#nd-balance-plan')){updateBalancePreview();return;}
      if(e.target.closest('#nd-catalog')){if(e.target.name==='portion')e.target.form.elements.namedItem('count').value=e.target.value==='custom'?'100':e.target.value==='customMl'?'200':'1';updatePortionPreview();return;}
      if(e.target.tagName==='SELECT'||e.target.type==='date')input(e);
    }
    function removeMealItem(index){
        if(picked||sharedPicked)return error('Adicione a porção em edição ou cancele a seleção antes de continuar.');
        if(!draft.entry.items[index])return;
        // Permit removing the invalid item itself without silently replacing another invalid field.
        const invalid=[...dialog.querySelectorAll('#nd-items input[data-index]:not([data-nutrient])')].some(el=>Number(el.dataset.index)!==index&&!(num(el.value)>=.001&&num(el.value)<=10000));
        if(invalid)return error('Revise as outras quantidades antes de retirar este alimento.');
        draft.entry.items.splice(index,1);saveDraft();mealBody();const focusTarget=draft.entry.items.length?dialog.querySelector('.nd-selected-heading h3'):dialog.querySelector('#nd-dialog-title');focusTarget?.focus({preventScroll:true});
    }
    function modalClick(event){const b=event.target.closest('[data-nd]');if(!b)return;const a=b.dataset.nd;
      if(a==='routine-period'){
        const n=Number(b.dataset.period);
        if(![7,28,90].includes(n))return;
        routinePeriod=n;
        const panel=b.closest('.nd-routine');
        for(const btn of panel.querySelectorAll('[data-period]'))btn.setAttribute('aria-pressed',String(btn===b));
        panel.querySelector('.nd-routine-body').innerHTML=routineMetrics(ACT.assess(get(),today()).windows['last'+n]);
        return;
      }
      if(a==='manual-search'){
        const form=dialog.querySelector('#nd-manual'),label=form.elements.namedItem('label');
        form.closest('details').open=true;
        if(!draft.pending&&!label.value&&search.trim().length<=label.maxLength){
          label.value=search.trim();
          label.dispatchEvent(new Event('input',{bubbles:true}));
        }
        const field=label.value&&!draft.pending?.quantity?form.elements.namedItem('quantity'):label;
        field.focus({preventScroll:true});field.scrollIntoView({block:'center'});
        return;
      }
      if(a==='close')return close();
      if(a==='plan-file'){dialog.querySelector('#nd-local-plan-file')?.click();return;}
      if(a==='plan-cancel'){clearPlanPreview();error('');dialog.querySelector('[data-nd="plan-file"]')?.focus();return;}
      if(a==='plan-use')return applyLocalPlan();
      if(a==='plan-export')return exportLocalPlan();
      if(a==='photo-open')return openPhoto();
      if(a==='portion-step'){
        const form=b.form,count=form.elements.namedItem('count');
        const step=Number(form.dataset.increment);
        const next=Math.round(((num(count.value)||0)+Number(b.dataset.step)*step)*1000)/1000;
        if(next>0&&next<=10000){count.value=String(next).replace('.',',');count.dispatchEvent(new Event('input',{bubbles:true}));}
        return;
      }
      if(a==='review-items'){
        event.preventDefault();
        const heading=dialog.querySelector('.nd-selected-heading h3');
        if(!validEditor(true)||!draft.entry.items.length)return;
        heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});return;
      }
      if(a==='edit-context'){const context=dialog.querySelector('.nd-editor-meta');context.hidden=false;context.open=!context.open;if(context.open)context.scrollIntoView({block:'nearest'});return;}
      if(a==='plan-adjust'||a==='plan-confirm')return action(b);
      if(a==='goals'||a==='apply-professional'||a.startsWith('balance-')){
        const leaving=['goals','balance-review','balance-plan','balance-day'].includes(a);
        if(leaving&&goalsChanged()&&!confirm('Sair desta edição de metas? Alterações ainda não salvas serão descartadas.'))return;
        if(a==='balance-day')close(true);
        action(b);if(dialog?.querySelector('#nd-profile')&&!leaving){const balance=dialog.querySelector('#nd-balance');if(balance)balance.outerHTML=balanceHTML(archive(),get(),today());}return;
      }
      if(a==='repeat-last'){
        const previous=previousMeal();if(!previous||draft.entry.items.length)return;
        mode='recent';if(addItems(previous.items.map(i=>({...clone(i),id:id('item')}))))notify('Refeição de '+dateBR(previous.date)+' pronta para revisar.');return;
      }
      if(a==='search-filter'){searchFilter=b.dataset.filter||'all';results();return;}
      if(a==='mode'){mode=b.dataset.mode;search='';searchFilter='all';all=false;picked=null;sharedPicked=null;dialog.querySelector('#nd-search').value='';portion();}
      if(a==='all'){all=true;results();}
      if(a==='pick'){sharedPicked=null;picked=b.dataset.id;portion();dialog.querySelector('#nd-portion-panel').scrollIntoView({block:'nearest'});dialog.querySelector('#nd-count')?.focus({preventScroll:true});dialog.querySelector('#nd-count')?.select();}
      if(a==='cancel-pick'){picked=null;portion();dialog.querySelector('#nd-search')?.focus({preventScroll:true});}
      if(a==='pick-shared'){picked=null;sharedPicked=b.dataset.id;mode='portions';portion();dialog.querySelector('#nd-total-0')?.focus({preventScroll:true});}
      if(a==='cancel-shared'){sharedPicked=null;portion();}
      if(a==='apply-share'){
        const form=dialog.querySelector('#nd-shared'),pct=num(form?.elements.namedItem('share-global')?.value);
        if(!form||pct===null||pct<0||pct>100)return error('Informe uma porcentagem entre 0 e 100.');
        CAT.SHARED_PRESETS.find(p=>p.id===sharedPicked)?.components.forEach((part,i)=>{form.elements.namedItem('share-'+i).value=String(pct);});
        updateSharedPreview();
      }
      if(a==='remove')return removeMealItem(Number(b.dataset.index));
      if(a==='personal'){
        const chosen=mealFoodSearch(archive(),today(),draft.entry.mealType,search).personal.find(r=>r.food.id===b.dataset.id);
        if(chosen?.item)addItems([{...clone(chosen.item),id:id('item')}]);else error('Alimento sem porção compatível.');
      }
      if(a==='recent'){const item=archive().entries.find(e=>e.id===b.dataset.entry)?.items.find(i=>i.id===b.dataset.id);if(!item)return;
        const key=item.id+'|'+b.dataset.entry,top=b.getBoundingClientRect().top;
        const index=draft.entry.items.findIndex(i=>quickSources.get(i)===key);
        if(index>=0){
          removeMealItem(index);
        }else{
          const extra={...clone(item),id:id('item')};
          quickSources.set(extra,key);
          addItems([extra]);
        }
        if(!b.isConnected)restoreQuickRow(b,top);}
      if(a==='use-favorite'){const f=archive().mealTemplates.find(f=>f.id===b.dataset.id),e=f&&CAT.fromFavorite(f,draft.entry.date,archive(),id);if(e)addItems(e.items);else error('Favorito incompatível.');}
      if(a==='discard'&&confirm('Descartar este rascunho? O registro original não será alterado.')){if(transact(a=>{delete a.draft;})){close(true);refresh();}else error('Não foi possível descartar.');}
      if(a==='show-steps'){
        const panel=dialog.querySelector('#nd-steps-panel');
        if(panel){
          if(!panel.querySelector('#nd-steps-form'))panel.outerHTML=activityPanel(true);
          const editor=dialog.querySelector('#nd-steps-panel');editor.open=true;editor.scrollIntoView({block:'start'});editor.querySelector('#nd-step-count')?.focus({preventScroll:true});
        }
        return;
      }
      if(a==='apply-activity'){
        const factor=Number(b.dataset.factor);
        const current=ACT.assess(get(),today()).suggestedFactor;
        if(!current||current!==factor)return error('Histórico insuficiente para essa sugestão. Revise os passos.');
        const el=dialog.querySelector('#nd-activity');
        if(!el)return;
        el.value=String(factor);b.hidden=true;
        profileDraft=readProfile();previewSuggestion(false);
        error('Fator selecionado como prévia. Salve o perfil e aceite as metas para confirmar.');
        return;
      }
      if(a==='open-weight-editor'){
        const editor=dialog.querySelector('#nd-weight-editor');
        if(editor&&weightEditor){
          const slot=editor.querySelector('.nd-weight-editor-slot');if(!slot.querySelector('form'))slot.innerHTML=weightEditor();
          editor.hidden=false;editor.open=true;editor.scrollIntoView({block:'nearest'});editor.querySelector('input[name="weight"]')?.focus({preventScroll:true});
        }
        return;
      }
      if(a==='use-body-goal'){
        const goal=bodyNutritionGoal(get(),today()),field=dialog.querySelector('#nd-goal');
        if(goal&&field){field.value=goal;previewSuggestion(false);error('Objetivo corporal usado na prévia. Salve o perfil para confirmar.');}
        return;
      }
      if(a==='suggest'){profileDraft=readProfile();previewSuggestion(true);}
      if(a==='accept'&&suggestion?.values){saveTarget({id:id('target'),from:today(),source:'suggested',values:suggestion.values,profile:profileDraft,formula:suggestion.formula});}
      if(a==='balance'){const v=values();if([v.energyKcal,v.proteinG,v.fatG].some(x=>x==null||!Number.isFinite(x)))return error('Preencha energia, proteína e gordura.');const carbs=Math.round((v.energyKcal-4*v.proteinG-9*v.fatG)/4);if(carbs<=0)return error('Energia insuficiente para esses macros. Revise as metas.');dialog.querySelector('#nd-target-carbsG').value=carbs;macroDiff();}
    }
    function syncUsual(card,changed){
      const state=usualEdits.get(card.dataset.key);
      if(!state)return;
      const rows=[...card.querySelectorAll('.nd-usual-row')],source=JSON.parse(state.signature);
      if(changed){
        const row=changed.closest('.nd-usual-row'),input=row.querySelector('input');
        if(changed.tagName==='BUTTON')input.disabled=!input.disabled;
        state.changes[row.dataset.pos]={removed:input.disabled,value:input.value};
      }
      const result=adjustUsual(source,state.changes);
      rows.forEach((row,index)=>{
        const input=row.querySelector('input'),toggle=row.querySelector('button'),i=source[index];
        row.classList.toggle('is-removed',input.disabled);
        toggle.textContent=input.disabled?'↶':'×';
        toggle.setAttribute('aria-label',(input.disabled?'Restaurar ':'Retirar ')+toggle.dataset.name);
        input.setAttribute('aria-invalid',String(index===result.invalid));
        const hint=row.querySelector('small');
        const grams=i.grams*Number(input.value.replace(',','.'))/i.quantity;
        hint.textContent=index===result.invalid?'Revise a quantidade':
          !input.disabled&&i.grams!=null&&!['g','ml'].includes(i.unit)&&Number.isFinite(grams)?exact(grams)+' g':'';
      });
      const save=card.querySelector('.primary');
      save.disabled=!result.items?.length;
      const dirty=Object.keys(state.changes).length>0;
      if(save.dataset.nd==='update-usual')save.hidden=!dirty;
      else {
        save.textContent=dirty?'Registrar refeição':'Registrar habitual';
        save.setAttribute('aria-label',save.textContent+' · '+labels[save.dataset.meal]);
      }
      return result.items;
    }
    function action(b){const a=b.dataset.nd;
      if(a==='macro-toggle'){
        const show=b.getAttribute('aria-pressed')!=='true';
        b.setAttribute('aria-pressed',String(show));
        b.querySelector('strong').textContent=show?b.dataset.percent:b.dataset.amount;
        b.querySelector('small').textContent=show?b.dataset.balance:b.dataset.label;
        return true;
      }
      if(a==='macro-no-goal'){
        notify('Defina suas metas em "Configurar metas" para alternar entre valor e porcentagem.');
        return true;
      }
      if(a==='toggle-usual'){syncUsual(b.closest('.nd-usual'),b);return;}
      if(a==='save-usual'||a==='update-usual'){
        if(saving||dialog||day!==today()||b.dataset.day!==day||!b.isConnected)return;
        const current=archive(),card=b.closest('.nd-usual'),editing=a==='update-usual';
        const row=editing?current.entries.find(e=>e.id===b.dataset.id&&e.date===day&&undoMeals.get(e.id)===JSON.stringify(e)):
          usualMeals(current,day).find(r=>r.mealType===b.dataset.meal);
        if(current.draft||!row||JSON.stringify(row.items)!==usualEdits.get(card.dataset.key)?.signature)return refresh();
        const items=syncUsual(card);
        if(!items?.length)return;
        const entry=editing?{...row,items}:{id:id('meal'),date:day,mealType:row.mealType,notes:'',
          items:items.map(i=>({...i,id:id('item')}))};
        if(!editing)Object.assign(entry,mealTiming(entry,day,new Date(),false,current.entries));
        if(!N.validEntry(entry)||!transact(next=>{
          if(editing)next.entries=next.entries.map(e=>e.id===entry.id?entry:e);
          else next.entries.push(entry);
        }))return notify('Não foi possível salvar a refeição.');
        usualEdits.delete(card.dataset.key);
        undoMeals.set(entry.id,JSON.stringify(entry));
        refresh();return notify('Refeição salva.');
      }
      if(a==='undo-copy'){
        const entry=archive().entries.find(e=>e.id===b.dataset.id);
        if(!entry||archive().draft||entry.date!==day||copies.get(entry.id)!==JSON.stringify(entry))return refresh();
        if(!transact(next=>{next.entries=next.entries.filter(e=>e.id!==entry.id);}))return notify('Não foi possível desfazer.');
        copies.delete(entry.id);refresh();return notify('Cópia desfeita.');
      }
      if(a==='undo-usual'){
        const entry=archive().entries.find(e=>e.id===b.dataset.id);
        if(!entry||archive().draft||entry.date!==today()||undoMeals.get(entry.id)!==JSON.stringify(entry))return refresh();
        if(!transact(next=>{next.entries=next.entries.filter(e=>e.id!==entry.id);}))return notify('Não foi possível desfazer.');
        usualEdits.delete(day+':'+entry.mealType);undoMeals.delete(entry.id);refresh();return notify('Registro desfeito.');
      }
      if(a==='close-day')return openClosing();
      if(a==='close-day-settings')return closingSettings();
      if(a==='goals')return goals();
      if(a==='diet'){dietBody();return;}
      if(a==='apply-professional'){
        const target=G.professionalTarget(today(),G.professionalReference(archive().settings,today()));
        if(!target)return notify('Nenhuma referência profissional disponível para reaplicar.');
        const current=G.active(archive().settings,today());
        if(current?.source==='professional'&&G.difference(current.values)===G.difference(target.values)&&
            JSON.stringify(current.values)===JSON.stringify(target.values))return notify('A prescrição já está vigente.');
        if(!confirm('Tornar a referência profissional salva a meta vigente a partir de hoje? O histórico anterior será preservado.'))return;
        if((archive().settings.targets||[]).some(x=>x.from===today()))
          target.id=id('target');
        return saveTarget(target);
      }

      if(a==='balance-review')return reviewBalanceDay(b.dataset.date);
      if(a==='balance-plan')return openBalancePlan();
      if(a==='balance-day'){day=b.dataset.date;refresh();window.scrollTo(0,0);return;}
      if(a==='balance-unreview'){
        const next=B.unmarkReviewed(archive(),b.dataset.date);
        if(transact(a=>{a.balance=next.balance;})){refresh();notify('Conferência reaberta. Sugestões baseadas nesse dia ficam suspensas.');}
        return;
      }
      if(a==='balance-keep'){
        if(!confirm('Manter as metas normais e pausar as sugestões por sete dias?'))return;
        if(transact(a=>{a.balance={...(a.balance||{reviewedDays:[]}),ignoredUntil:B.shift(today(),7)};})){
          refresh();notify('Metas normais mantidas. Sugestões pausadas por sete dias.');
        }
        return;
      }
      if(a==='balance-cancel'){
        if(!confirm('Cancelar o ajuste temporário? Nenhum alimento ou meta original será alterado.'))return;
        if(transact(a=>{a.balance={...(a.balance||{reviewedDays:[]}),plan:null,ignoredUntil:B.shift(today(),7)};})){
          refresh();notify('Ajuste cancelado. Metas normais retomadas.');
        }
        return;
      }
      if(a==='balance-unpause'){
        if(transact(a=>{a.balance={...(a.balance||{reviewedDays:[]}),plan:null,ignoredUntil:null};})){
          refresh();notify('Sugestões opcionais habilitadas novamente.');
        }
        return;
      }
      if(a==='plan-confirm'||a==='plan-adjust'){
        const recipe=selectedPlan().find(b.dataset.recipe);
        if(!recipe)return error('Opção de refeição não encontrada.');
        const card=b.closest('[data-recipe-card]');
        const selections=recipe.groups.map((g,i)=>Number(card?.querySelector('[data-plan-choice][data-group="'+i+'"]')?.value??0));
        const quantities=recipe.groups.map((g,i)=>card?.querySelector('[data-plan-qty][data-group="'+i+'"]')?.value);
        if(recipe.groups.some((g,i)=>quantities[i]==null||String(quantities[i]).trim()===''||!Number.isFinite(num(quantities[i]))||num(quantities[i])<0))
          return error('Informe a quantidade dos alimentos escolhidos antes de registrar.');
        const entry=selectedPlan().makeEntry(recipe.id,draft?.entry.date||day,id,selections,quantities);
        if(!entry)return error('Confira as quantidades e seleções. Nenhum alimento foi registrado.');
        // Prescription choices only prepare editable items; they never count as consumption here.
        if(draft){mode=archive().entries.length?'recent':'search';search='';return addItems(entry.items);}
        return start(recipe.mealType,entry,true);
      }
      if(a==='photo-start'){if(start(b.dataset.meal||'lunch'))openPhoto();return;}
      if(a==='add')return start(b.dataset.meal||'lunch');

      if(a==='resume')return resumeDraft();
      if(a==='previous'||a==='next'){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+(a==='next'?1:-1));const next=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');day=next>today()?today():next;}
      if(a==='today')day=today();if(a==='day')day=b.dataset.date;
      if(a==='more')limit+=5;
      const e=archive().entries.find(e=>e.id===b.dataset.id);
      if(a==='edit'&&e){if(start(e.mealType,e)&&b.dataset.itemIndex!==undefined){const field=dialog.querySelector('#nd-qty-'+Number(b.dataset.itemIndex));field?.focus({preventScroll:true});field?.scrollIntoView({block:'nearest'});}return;}
      if(a==='repeat'&&e)return start(e.mealType,e,true);
      if(a==='delete'&&e&&confirm('Excluir '+labels[e.mealType]+' de '+dateBR(e.date)+'?')){if(!transact(x=>{x.entries=x.entries.filter(v=>v.id!==e.id);}))return;}
      if(a==='favorite'&&e){const f=CAT.makeFavorite(e,archive(),'',id);if(!f)return notify('Não foi possível criar favorito.');if(!transact(x=>{x.foods.push(...f.foodsToAdd);x.mealTemplates.push(f.favorite);} ))return;notify('Favorito salvo.');}
      const scroll=window.scrollY;refresh();if(a==='day'||a==='today')window.scrollTo(0,0);else window.scrollTo(0,scroll);if(a==='more')document.querySelector('#nd-history').open=true;
    }
    let scrollQueued=false,scrollBound=false;
    function syncScroll(){
      const view=document.querySelector('.nutrition-screen');
      if(!view)return;
      const collapse=view.querySelector('.nd-collapse');
      if(!collapse)return;
      // Capture the expanded content height only after mount. Subsequent scrolling
      // changes its clipped viewport, not its natural (scrollHeight) content.
      const expanded=collapse.scrollHeight;
      if(!Number.isFinite(expanded)||expanded<=0)return;
      const startY=view.getBoundingClientRect().top+root.scrollY;
      const distance=Math.max(180,Math.min(400,expanded*.75));
      const progress=Math.min(1,Math.max(0,(root.scrollY-startY)/distance));
      const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      view.style.setProperty('--nd-scroll-progress',String(progress));
      // Visual scaling avoids scroll-anchoring feedback: layout space scrolls
      // offscreen naturally while the date remains independently sticky.
      collapse.style.transform=reduced?'none':'scale('+(1-progress)+')';
      collapse.classList.toggle('nd-collapsed',progress>=.999);
      collapse.style.setProperty('--nd-content-scale',String(reduced?1:1-.18*progress));
      const nav=view.querySelector('.nd-date-stick');
      if(nav)nav.classList.toggle('nd-is-stuck',nav.getBoundingClientRect().top<=3&&progress>.7);
    }
    function onScroll(){
      if(scrollQueued)return;
      scrollQueued=true;
      root.requestAnimationFrame(()=>{scrollQueued=false;syncScroll();});
    }
    let lastDay,meters=new Map();
    return {render:()=>render({archive:archive(),date:day,limit,state:get(),balanceDate:today(),copies,undoMeals,usualEdits}),goals,
      selectToday(){day=today();},homeClosing,openClosing,dismissClosing,openTodayMeal,resumeDraft,
      mount(){const screen=document.querySelector('.nutrition-screen');if(!screen)return;
        if(lastDay!==day)meters.clear();
        lastDay=day;
        const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        for(const arc of screen.querySelectorAll('.nd-meter-fill')){
          const key=arc.closest('[data-nutrient]').dataset.nutrient;
          const end={strokeDashoffset:arc.getAttribute('stroke-dashoffset'),stroke:arc.getAttribute('stroke')};
          const start=meters.get(key)||{strokeDashoffset:arc.getAttribute('stroke-dasharray'),stroke:macroColor(0,macroStarts[key])};
          if(!reduced&&start.strokeDashoffset!==end.strokeDashoffset){
            for(const prop of ['strokeDashoffset','stroke'])arc.animate?.([{[prop]:start[prop]},{[prop]:end[prop]}],
              {duration:prop==='stroke'?300:280,easing:'ease'});
          }
          meters.set(key,end);
        }
        screen.querySelectorAll('.nd-usual').forEach(card=>syncUsual(card));
        screen.addEventListener('input',e=>{
          if(e.target.matches('.nd-usual input'))syncUsual(e.target.closest('.nd-usual'),e.target);
        });
        screen.addEventListener('focusin',e=>{if(e.target.matches('.nd-usual input'))e.target.select();});
        screen.addEventListener('click',e=>{const b=e.target.closest('[data-nd]');if(b){e.stopPropagation();action(b);}});
        screen.addEventListener('change',e=>{
          const select=e.target.closest('[data-plan-choice]');
          if(!select)return;
          const card=select.closest('[data-recipe-card]'),recipe=selectedPlan().find(card?.dataset.recipeCard);
          const idx=Number(select.dataset.group),choice=recipe?.groups[idx]?.choices[Number(select.value)];
          if(!choice)return;
          const input=card.querySelector('[data-plan-qty][data-group="'+idx+'"]');
          const unit=card.querySelector('[data-plan-unit][data-group="'+idx+'"]');
          if(input)input.value=choice.qty??'';
          if(unit)unit.textContent=choice.unit;
        });
        screen.querySelector('#nd-date').addEventListener('change',e=>{
          if(N.dateOk(e.target.value)&&e.target.value<=today()){day=e.target.value;refresh();}
        });
        if(!scrollBound){
          root.addEventListener('scroll',onScroll,{passive:true});
          root.addEventListener('resize',onScroll,{passive:true});
          scrollBound=true;
        }
        syncScroll();
      }};
  }
  function homeMealActions(archive){
    if(archive.draft)return '<button type="button" class="secondary full home-meal-resume" data-action="home-meal-resume">Continuar refeição em rascunho</button>';
    return '<div class="home-meal-actions" role="group" aria-label="Registrar refeição de hoje">'+
      [['breakfast','Café'],['lunch','Almoço'],['snack','Lanche'],['dinner','Jantar']].map(([type,label])=>
        '<button type="button" class="secondary home-meal-action" data-action="home-meal-open" data-meal="'+type+'" aria-label="Registrar '+esc(labels[type])+'">'+mealSymbol(type)+'<span>'+label+'</span></button>').join('')+'</div>';
  }
  const api={loadPanel,adjustUsual,foodTitle,usualMeals,mealHabit,nextMealType,mealTiming,importedMatches,diaryView,diaryTotals,render,controller,newId:id,recentFoodChoices,rankFoodSearch,mealFoodSearch,dayCloseSuggestions,closeDayHour,stepEditor,updateStepForm,stepResult,stepHistory,homeMealActions,bodyNutritionGoal,observedWeight};root.ForjaNutritionUI=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
