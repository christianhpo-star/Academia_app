(function installMuay(root) {
  'use strict';
  const places = { casa: 'Em casa', academia: 'Na academia', outro: 'Outro local' };
  const kinds = { individual: 'Treino individual', aula: 'Aula de Muay Thai' };
  const units = { reps: 'repetições', sec:'segundos', min: 'minutos', rounds: 'rounds' };
  const categories = { exhaustion:'Exaustão / volume de golpes', combination:'Combinação por tempo', conditioning:'Condicionamento', technique:'Técnica / outros',sparring:'Sparring técnico' };
  const sides = { total:'Total', each:'Por lado (cada perna / braço)' };
  const fatigueLabels = { '': 'Não informado', normal: 'Normal', moderada: 'Moderada', alta: 'Alta' };
  const QUICK_MODES = Object.freeze({exhaustion:'Exaustão',combination:'Sequência',sparring:'Sparring'});
  const QUICK_MOVEMENTS = Object.freeze({soco:'Socos',chute:'Chutes',agachamento:'Agachamentos',joelho:'Joelhadas',polichinelo:'Polichinelos'});
  const QUICK_LIMBS = Object.freeze({both:'Ambos os lados',left:'Esquerdo',right:'Direito',bilateral:'Bilateral'});
  const COMBO_STRIKES = Object.freeze({jab:'Jab',direto:'Direto',cruzado:'Cruzado',
    chute_d:'Chute direito',chute_e:'Chute esquerdo',joelho_d:'Joelho direito',joelho_e:'Joelho esquerdo'});
  const STRIKE_MEDIA = Object.freeze({
    polichinelo:{img:'./assets/muay/subtabs/muay-polichinelo-light.webp'},
    jab:{img:'./assets/muay/strikes/muay-jab.webp'},
    direto:{img:'./assets/muay/strikes/muay-direto.webp'},
    cruzado:{img:'./assets/muay/strikes/muay-cruzado.webp'},
    upper:{img:'./assets/muay/strikes/muay-upper.webp'},
    teep:{img:'./assets/muay/strikes/muay-teep.webp'},
    chute_d:{img:'./assets/muay/strikes/muay-chute.webp'},
    chute_e:{img:'./assets/muay/strikes/muay-chute.webp',mirror:true},
    joelho_d:{img:'./assets/muay/strikes/muay-joelho.webp'},
    joelho_e:{img:'./assets/muay/strikes/muay-joelho.webp',mirror:true},
    cotovelo:{img:'./assets/muay/strikes/muay-cotovelo.webp'},
    soco:{img:'./assets/muay/strikes/muay-soco.webp'},
    agachamento:{img:'./assets/muay/strikes/muay-agachamento.webp'},
    bloqueio:{img:'./assets/muay/strikes/muay-bloqueio.webp'},
    chute:{img:'./assets/muay/strikes/muay-chute.webp'},
    joelho:{img:'./assets/muay/strikes/muay-joelho.webp'}
  });
  const SPARRING_EXCHANGE = Object.freeze({one:'1 por 1',three:'3 golpes',free:'Livre'});
  const SPARRING_RULES = Object.freeze({boxing:'Somente boxe',kicks:'Boxe e chutes'});
  const SPARRING_CONTACT = Object.freeze({technical:'Técnico / sem contato',light:'Contato leve',controlled:'Controlado'});
  const quickDefaults = () => ({mode:'exhaustion',movement:'chute',limb:'both',preset:'custom',quantity:'50',
    ladderTo:'10',combo:[],sequenceMinutes:'5',exchange:'one',rules:'boxing',rounds:'3',
    roundMinutes:'3',contact:'light'});
  const airDrills=new Set(['jab','cross','jab-cross','hook','round-kick','teep','knees','elbow','slow-kick','punch-time','teep-time','knee-time','shadow','shadow-tech','shadow-interval'])
  const bilateral=m=>m==='agachamento'||m==='polichinelo'
  const striking=q=>q.mode==='combination'||(q.mode==='exhaustion'&&!bilateral(q.movement))
  const validKg=n=>(typeof n==='number'||typeof n==='string'&&/^\d+(?:\.\d+)?$/.test(n))&&Number.isFinite(Number(n))&&Number(n)>0&&Number(n)<=100
  const isAir=a=>a.homeDrillId?airDrills.has(a.homeDrillId)&&(!a.target||a.target==='air'):
    a.target==='air'&&((a.category==='exhaustion'&&['soco','chute','joelho'].includes(a.movement))||
    (a.category==='combination'&&Array.isArray(a.combo)&&a.combo.length>0))
  const loadText=a=>a.loadKg!=null&&a.loadKg!==''?String(a.loadKg).replace('.',',')+' kg':''
  const targetText=a=>[a.target==='pads'?'Aparador':a.target==='bag'?'Saco':a.target==='air'||loadText(a)?'No ar':'',loadText(a)].filter(Boolean).join(' · ')
  const quickMeta=q=>striking(q)?{target:q.target||'pads',...(q.target==='air'&&validKg(q.loadKg)?{loadKg:Number(q.loadKg)}:{})}:{}
  const validQuick = q => !!q && typeof q==='object' && !Array.isArray(q) &&
    (!q.target||striking(q)&&['air','bag','pads'].includes(q.target))&&
    (q.loadKg==null||q.loadKg===''||q.target==='air'&&validKg(q.loadKg))&&
    Object.hasOwn(QUICK_MODES,q.mode) && Object.hasOwn(QUICK_MOVEMENTS,q.movement) &&
    Object.hasOwn(QUICK_LIMBS,q.limb) && ['20','50','ladder','ladderDesc','ladderCumulative','custom'].includes(q.preset) &&
    optional(q.quantity,1,3000,true) && optional(q.ladderTo,2,20,true) &&
    Array.isArray(q.combo) && q.combo.length<=12 && q.combo.every(v=>Object.hasOwn(COMBO_STRIKES,v)) &&
    optional(q.sequenceMinutes,1,90,true) && Object.hasOwn(SPARRING_EXCHANGE,q.exchange) &&
    Object.hasOwn(SPARRING_RULES,q.rules) && optional(q.rounds,1,30,true) &&
    optional(q.roundMinutes,1,30,true) && Object.hasOwn(SPARRING_CONTACT,q.contact);
  const PRESETS = [
    { name: 'Polichinelos', unit: 'reps' },
    { name: 'Agachamento com salto', unit: 'reps' },
    { name: 'Afundos', unit: 'reps' },
    { name: 'Pular corda', unit: 'min' },
    { name: 'Sombra', unit: 'rounds' },
    { name: 'Técnica de golpes', unit: 'min', category:'combination' },
    { name: '50 chutes por perna', unit: 'reps', category:'exhaustion', side:'each', quantity:50 },
    { name: 'Jab + direto + chute', unit: 'min', category:'combination', quantity:3 },
    { name: 'Exaustão de socos', unit: 'reps', category:'exhaustion' },
    { name: 'Saco de pancadas', unit: 'rounds' },
    { name: 'Manoplas', unit: 'rounds' },
    { name: 'Deslocamentos', unit: 'min' },
    { name: 'Mobilidade', unit: 'min' },
  ];
  // Independent, optional home prescriptions. Dosages are conservative practical
  // starting points, not validated rankings or a mandatory weekly rotation.
  const HOME_FOCUS=Object.freeze({
    mechanics:'Golpes e técnica',posture:'Postura e guarda',
    footwork:'Deslocamento',balance:'Equilíbrio e estabilidade',
    core:'Core',endurance:'Resistência',mobility:'Mobilidade'
  });
  const HOME_DRILLS=Object.freeze([
    ['warmup','Aquecimento dinâmico','mobility','min',1,5,'total','Movimentos confortáveis e progressivos; sem impacto.'],
    ['jab','Jab isolado','mechanics','reps',3,15,'total','Extensão controlada e retorno à guarda.'],
    ['cross','Direto isolado','mechanics','reps',3,15,'total','Coordenação de tronco e quadril; não trave o cotovelo.'],
    ['jab-cross','Jab + direto','mechanics','reps',3,12,'total','Movimento fluido, com retorno à base.'],
    ['hook','Cruzado controlado','mechanics','reps',2,10,'each','Rotação confortável do tronco, sem força máxima.'],
    ['round-kick','Chute circular lento','mechanics','reps',3,8,'each','Amplitude confortável, rotação e retorno controlados.'],
    ['teep','Teep controlado','mechanics','reps',3,10,'each','Equilíbrio durante a elevação e o retorno.'],
    ['knees','Joelhadas alternadas','mechanics','reps',3,12,'each','Controle do tronco, postura e coordenação.'],
    ['elbow','Cotovelada controlada no ar','mechanics','reps',2,10,'each','Movimento lento, sem impacto nem extensão forçada.'],
    ['stance','Manutenção da base e guarda','posture','sec',3,45,'total','Mantenha base estável, ombros relaxados e respiração natural.'],
    ['footwork','Deslocamento em quatro direções','footwork','min',3,1,'total','Passos curtos; não cruze os pés nem force o joelho.'],
    ['pivot','Mudança de ângulo e pivô','footwork','reps',3,10,'each','Gire de forma confortável e mantenha a base.'],
    ['check','Bloqueio com retorno à base','posture','reps',3,10,'each','Eleve e retorne com controle, sem saltos.'],
    ['single-leg','Equilíbrio sobre uma perna','balance','sec',2,30,'each','Apoie-se em uma parede se precisar.'],
    ['knee-hold','Sustentação do joelho elevado','balance','sec',3,20,'each','Mantenha o tronco estável e a amplitude confortável.'],
    ['teep-hold','Sustentação da posição inicial do teep','balance','sec',2,20,'each','Apoio próximo e joelho elevado sem dor.'],
    ['slow-kick','Chute lento com retorno controlado','balance','reps',2,8,'each','Controle tanto a ida quanto a volta.'],
    ['calf','Elevação de panturrilha unilateral','balance','reps',2,15,'each','Suba e desça sem impulso; use apoio.'],
    ['reverse-lunge','Afundo reverso controlado','balance','reps',2,10,'each','Amplitude sem desconforto; substitua se houver dor.'],
    ['punch-time','Socos alternados contínuos','endurance','sec',3,45,'total','Ritmo sustentável, sem golpear o ar com força máxima.'],
    ['teep-time','Teeps alternados controlados','endurance','sec',3,30,'total','Preserve equilíbrio e controle ao alternar as pernas.'],
    ['knee-time','Joelhadas alternadas por tempo','endurance','sec',3,30,'total','Ritmo controlado; reduza se perder postura.'],
    ['shadow','Sombra em ritmo moderado','endurance','min',3,3,'total','Mantenha técnica e respiração; 60 s entre rounds.'],
    ['shadow-tech','Sombra técnica','mechanics','min',2,2,'total','Movimentos precisos, sem perseguir velocidade.'],
    ['shadow-interval','Sombra intervalada','endurance','sec',6,20,'total','20 s de esforço e 40 s de pausa; não é esforço máximo.'],
    ['round-sim','Simulação técnica de round','endurance','min',3,3,'total','Descanso de 60 s; mantenha qualidade.'],
    ['jumping-jacks','Polichinelos','endurance','reps',1,20,'total','Registre as repetições concluídas.'],
    ['rope-march','Corda ou marcha rápida','endurance','min',3,2,'total','Prefira marcha sem saltos se houver desconforto.'],
    ['plank','Prancha frontal','core','sec',3,30,'total','Mantenha tronco alinhado, sem prender a respiração.'],
    ['side-plank','Prancha lateral','core','sec',2,25,'each','Apoie os joelhos se precisar.'],
    ['dead-bug','Dead bug','core','reps',3,10,'each','Movimento alternado, lombar estável.'],
    ['bird-dog','Bird dog','core','reps',2,12,'each','Mantenha quadril estável sem girar o tronco.'],
    ['bridge','Ponte de glúteos','core','reps',2,15,'total','Elevação e descida controladas.'],
    ['hip-9090','Rotação de quadril 90/90','mobility','reps',2,10,'total','Não force a amplitude.'],
    ['ankle','Mobilidade de tornozelo na parede','mobility','reps',2,12,'each','Calcanhar apoiado; amplitude confortável.'],
    ['thoracic','Rotação torácica','mobility','reps',2,10,'each','Movimento confortável sem forçar a lombar.'],
    ['leg-raise','Elevação lateral controlada da perna','mobility','reps',2,10,'each','Apoio próximo, sem impulso.'],
    ['adductors','Mobilidade dinâmica dos adutores','mobility','reps',2,10,'total','Amplitude confortável, sem insistir na dor.'],
    ['bag-jab-cross','Saco · Distância e boxe','mechanics','min',2,2,'total','Bandagem e luvas; punho reto no impacto nos dois primeiros nós e retorno à guarda.'],
    ['bag-kicks','Saco · Chutes circulares técnicos','mechanics','reps',3,8,'each','Acerte com o terço distal da canela (não o pé); gire o pé de apoio para proteger o joelho.'],
    ['bag-teep','Saco · Teep e controle de distância','posture','reps',2,10,'each','Controle o balanço do saco sem empurrar para trás com o tronco.'],
    ['bag-knees','Saco · Joelhadas no saco','endurance','reps',3,10,'each','Quadril à frente e postura firme; reduza se houver desconforto lombar ou no joelho.'],
    ['bag-combos','Saco · Round de combinações','endurance','min',3,3,'total','Razão 3:1 (3 min trabalho / 1 min pausa). Ritmo sustentável preservando a técnica.'],
    ['bag-bursts','Saco · Surtos controlados (HIIT)','endurance','sec',4,20,'total','20 s forte e 40 s de pausa (razão 1:2). Encerre o surto se a forma degradar.'],
    ['cooldown','Desaceleração e respiração','mobility','min',1,3,'total','Reduza o ritmo gradualmente.']
  ].map(([id,name,focus,unit,sets,quantity,side,cue])=>Object.freeze({id,name,focus,unit,sets,quantity,side,cue})));
  const HOME_PLANS=Object.freeze([
    {id:'mechanics',title:'Mecânica',time:'25–30 min',intensity:'Leve a moderada',description:'Qualidade dos movimentos e coordenação.',rest:'30–45 s entre séries; 60 s entre rounds.',
     items:[['warmup'],['jab-cross'],['round-kick'],['teep',2],['knees',2,10],['shadow-tech']]},
    {id:'posture',title:'Postura e equilíbrio',time:'20–25 min',intensity:'Leve',description:'Guarda, base, deslocamento e estabilidade.',rest:'30–45 s entre séries; use apoio se necessário.',
     items:[['warmup',1,4],['stance'],['footwork'],['single-leg'],['check',2],['knee-hold',2],['hip-9090']]},
    {id:'endurance',title:'Resistência',time:'25–30 min',intensity:'Moderada; forte apenas se recuperado',description:'Sustentar a técnica durante esforços repetidos.',rest:'60 s entre rounds de sombra; 40 s nos intervalos de 20 s; 30–45 s nos demais.',
     items:[['warmup'],['shadow'],['punch-time'],['knee-time'],['shadow-interval',4],['cooldown']]},
    {id:'stability',title:'Estabilidade e mobilidade',time:'20–25 min',intensity:'Leve a moderada',description:'Controle do tronco, quadril e amplitude confortável.',rest:'30–45 s entre séries, conforme necessidade.',
     items:[['warmup',1,4],['plank'],['side-plank'],['dead-bug',2],['bird-dog'],['bridge'],['hip-9090']]},
    {id:'bag',title:'Saco de pancada',time:'25–30 min',intensity:'Moderada (técnica primeiro)',description:'Baseado em demandas de rounds (3:1 e 1:2) e proteção articular.',rest:'60 s entre rounds; 40 s nos surtos de 20 s. Use bandagem e luvas; interrompa se houver dor.',
     items:[['warmup'],['bag-jab-cross'],['bag-kicks'],['bag-combos'],['bag-bursts'],['cooldown']]}
  ].map(p=>Object.freeze({...p,items:Object.freeze(p.items.map(x=>Object.freeze(x)))})));
  const homeDrill=id=>HOME_DRILLS.find(x=>x.id===id);
  const homePlan=id=>HOME_PLANS.find(x=>x.id===id);
  function homePrescription(planId,drillId){
    const drill=homeDrill(drillId);if(!drill)return null;
    const target=homePlan(planId)?.items.find(x=>x[0]===drillId);
    return {...drill,sets:target?.[1]??drill.sets,quantity:target?.[2]??drill.quantity};
  }
  function homeDraft(day,planId){
    if(!dateOk(day)||!homePlan(planId))return null;
    return {...draft(day,'casa'),homePlanId:planId,homeQuality:''};
  }
  function homeActivity(d,drillId,complete=false){
    if(!d||d.place!=='casa'||!Array.isArray(d.activities)||d.activities.length>=30)return {error:'Não foi possível adicionar esta atividade.'};
    const prescription=homePrescription(d.homePlanId,drillId);
    if(!prescription)return {error:'Exercício não encontrado.'};
    if(d.activities.some(a=>a.homeDrillId===drillId))return {error:'Exercício já registrado. Ajuste o volume na atividade existente.'};
    const category=prescription.focus==='endurance'?'conditioning':'technique';
    return {activity:{...activity(prescription.name,prescription.unit,{category,side:prescription.side}),
      quantity:complete?prescription.quantity:'',sets:complete?prescription.sets:'',homeDrillId:drillId}};
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const uid = prefix => prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  const integer = (n, min, max) => Number.isInteger(Number(n)) && Number(n) >= min && Number(n) <= max;
  const decimal = (n, min, max) => n !== '' && n !== null && n !== undefined &&
    Number.isFinite(Number(n)) && Number(n) >= min && Number(n) <= max;
  const optional = (n, min, max, int = false) =>
    n === '' || n == null || (int ? integer(n, min, max) : decimal(n, min, max));
  const numeric = n => n === '' || n == null ? null : Number(n);
  const dateOk = day => {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const time = Date.parse(day + 'T12:00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day;
  };
  const textOk = (v, max) => typeof v === 'string' && v.length <= max;
  const archive = () => ({ sessions: [], draft: null });
  const activity = (name = '', unit = 'reps', opts={}) =>
    ({ id: uid('exercise'), name, quantity: opts.quantity ?? '', unit, sets: '', 
       category: opts.category || (unit==='min'?'combination':'technique'),side:opts.side||'total' });
  const draft = (day, place = 'casa') => ({
    day, place, kind: place === 'academia' ? 'aula' : 'individual',
    duration: '', intensity: '', fatigue: '', kneePain: '', notes: '',
    activities: [], editingId: null,
    ...(place==='academia'?{quick:quickDefaults()}:{}),
  });
  const STANCES = Object.freeze({ normal:'Base padrão', destra:'Destra', canhota:'Canhota', trocada:'Base trocada' });
  const FREE_BAG_STRIKES = Object.freeze([
    'Jab','Direto','Cruzado','Gancho','Upper','Low Kick','Chute circular','Teep','Joelhada','Cotovelada'
  ]);
  const validActivity = (value, complete = false) => !!value && typeof value === 'object' &&
    (value.target===undefined||['bag','pads'].includes(value.target)||value.target==='air'&&isAir(value))&&
    (value.loadKg===undefined||(value.target==null||value.target==='air')&&isAir(value)&&validKg(value.loadKg))&&
    textOk(value.id, 100) && textOk(value.name, 100) &&
    (!complete || value.name.trim().length > 0) &&
    Object.hasOwn(units, value.unit) && optional(value.quantity, 0.1, 3000, value.unit !== 'min') &&
    optional(value.sets, 1, 30, true) &&
    (value.category===undefined || Object.hasOwn(categories,value.category)) &&
    (value.side===undefined || Object.hasOwn(sides,value.side)) &&
    (value.bagStrikes===undefined||(value.target!=='air'&&value.loadKg===undefined&&Array.isArray(value.bagStrikes)&&value.bagStrikes.length<=12&&value.bagStrikes.every(k=>FREE_BAG_STRIKES.includes(k))))&&
    (value.stance===undefined || Object.hasOwn(STANCES,value.stance)) &&
    (value.orthoQty===undefined || optional(value.orthoQty, 0, 3000, value.unit !== 'min')) &&
    (value.southpawQty===undefined || optional(value.southpawQty, 0, 3000, value.unit !== 'min')) &&
    (value.side!=='each' || ['reps','sec'].includes(value.unit)) &&
    (value.homeDrillId===undefined || (textOk(value.homeDrillId,80)&&value.homeDrillId.length>0)) &&
    (value.movement===undefined || Object.hasOwn(QUICK_MOVEMENTS,value.movement)) &&
    (value.limb===undefined || Object.hasOwn(QUICK_LIMBS,value.limb)) &&
    (value.pattern===undefined || ['fixed','ladder','ladderDesc','ladderCumulative'].includes(value.pattern)) &&
    (value.ladderTo===undefined || integer(value.ladderTo,2,20)) &&
    (value.combo===undefined || (Array.isArray(value.combo) && value.combo.length<=12 &&
      value.combo.every(v=>Object.hasOwn(COMBO_STRIKES,v)) && value.category==='combination')) &&
    (value.exchange===undefined || (Object.hasOwn(SPARRING_EXCHANGE,value.exchange) && value.category==='sparring')) &&
    (value.rules===undefined || (Object.hasOwn(SPARRING_RULES,value.rules) && value.category==='sparring')) &&
    (value.contact===undefined || (Object.hasOwn(SPARRING_CONTACT,value.contact) && value.category==='sparring'));
  const validDraft = value => !!value && typeof value === 'object' &&
    dateOk(value.day) && Object.hasOwn(places, value.place) && Object.hasOwn(kinds, value.kind) &&
    optional(value.duration, 1, 360, true) && optional(value.intensity, 0, 10, true) && optional(value.fatigueScore, 0, 10, true) &&
    optional(value.kneePain, 0, 10, true) && Object.hasOwn(fatigueLabels, value.fatigue) &&
    textOk(value.notes, 2000) && Array.isArray(value.activities) && value.activities.length <= 30 &&
    value.activities.every(a => validActivity(a)) &&
    (value.quick===undefined || (value.place==='academia' && validQuick(value.quick))) &&
    (value.homePlanId===undefined || (textOk(value.homePlanId,80)&&value.homePlanId.length>0)) &&
    (value.homeQuality===undefined || optional(value.homeQuality,1,5,true)) &&
    (value.editingId === null || textOk(value.editingId, 100));
  const validSession = value => validDraft({ ...value, editingId: null }) &&
    textOk(value.id, 100) && value.id.length > 0 &&
    typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp)) &&
    value.activities.length > 0 && value.activities.every(a => validActivity(a, true)) &&
    (value.fastVersion===undefined || value.fastVersion===2);
  const validArchive = value => !!value && typeof value === 'object' &&
    Array.isArray(value.sessions) && value.sessions.length <= 10000 &&
    value.sessions.every(validSession) &&
    (value.draft === null || validDraft(value.draft));
  // Only add the new field when loading an older FORJA backup; never invent sessions.
  function ensureArchive(state) {
    if (state.muay !== undefined) return false;
    state.muay = archive();
    return true;
  }
  function finishDraft(raw, today) {
    if (!validDraft(raw)) return { error: 'Há informações inválidas no formulário.' };
    if (raw.day > today) return { error: 'A data não pode estar no futuro.' };
    if (!raw.activities.length) return { error: 'Adicione ao menos um exercício realizado.' };
    if (raw.activities.some(a => !a.name.trim())) return { error: 'Preencha os nomes dos exercícios.' };
    if(raw.activities.some(a=>a.homeDrillId&&(!decimal(a.quantity,0.1,3000)||!decimal(a.sets,1,30))))
      return {error:'Informe a quantidade e as séries realmente realizadas nas atividades guiadas, ou retire a atividade não realizada.'};
    const values = raw.activities.map(item => ({
      id: item.id, name: item.name.trim(), unit: item.unit,
      quantity: numeric(item.quantity), sets: numeric(item.sets),
      category: item.category||'technique',side:item.side||'total',
      ...(item.loadKg!=null?{loadKg:Number(item.loadKg)}:{}),
      ...Object.fromEntries(['target','movement','limb','pattern','ladderTo','combo','exchange','rules','contact','homeDrillId','bagStrikes','stance','orthoQty','southpawQty']
        .filter(key=>item[key]!==undefined&&item[key]!=='').map(key=>[key,Array.isArray(item[key])?[...item[key]]:(key==='orthoQty'||key==='southpawQty'?numeric(item[key]):item[key])])),
    }));
    const session = {
      id: raw.editingId || uid('muay'),
      timestamp: new Date().toISOString(),
      day: raw.day, place: raw.place, kind: raw.kind,
      duration: numeric(raw.duration), intensity: numeric(raw.intensity),
      fatigue: raw.fatigue, ...(raw.fatigueScore!=null?{fatigueScore:numeric(raw.fatigueScore)}:{}), kneePain: numeric(raw.kneePain),
      notes: raw.notes.trim().slice(0, 1000), activities: values,
      ...(raw.quick?{fastVersion:2}:{}),
      ...(raw.homePlanId?{homePlanId:raw.homePlanId}:{}),
      ...(raw.homeQuality!=null&&raw.homeQuality!==''?{homeQuality:numeric(raw.homeQuality)}:{}),
    };
    if (!validSession(session)) return { error: 'Revise os volumes, a duração e a intensidade informados.' };
    return { session };
  }
  function draftFromSession(session) {
    return {
      ...session, editingId: session.id,
      duration: session.duration ?? '', intensity: session.intensity ?? '',
      kneePain: session.kneePain ?? '',
      ...(session.homeQuality!=null?{homeQuality:session.homeQuality}:{}),
      ...(session.fastVersion===2&&session.place==='academia'?{quick:quickDefaults()}:{}),
      activities: session.activities.map(a => ({
        ...a, quantity: a.quantity ?? '', sets: a.sets ?? '',
      })),
    };
  }
  const dateBR = day => dateOk(day) ? day.slice(8, 10) + '/' + day.slice(5, 7) + '/' + day.slice(0, 4) : 'Sem data';
  const select = (values, current) => Object.entries(values).map(([value, label]) =>
    '<option value="' + esc(value) + '"' + (String(current) === value ? ' selected' : '') + '>' + esc(label) + '</option>'
  ).join('');
  function volumeText(a) {
    const part = a.quantity == null || a.quantity === '' ? '' : String(a.quantity) + ' ' + units[a.unit] +
      (['reps','sec'].includes(a.unit) && a.side==='each' ? ' por lado' : '');
    if(a.category==='sparring')return (a.sets||1)+' round(s) × '+(a.quantity||'—')+' min'+
      (a.contact?' · '+(SPARRING_CONTACT[a.contact]||'contato não informado'):'');
    const series = a.sets == null || a.sets === '' ? '' : String(a.sets) + (Number(a.sets) === 1 ? ' série' : ' séries');
    const pattern=a.pattern==='ladder'?' · escada 1→'+a.ladderTo:
      a.pattern==='ladderDesc'?' · escada '+a.ladderTo+'→1':
      a.pattern==='ladderCumulative'?' · escada 1, 12, 123…':'';
    const stanceTxt=a.stance==='trocada'&&a.orthoQty!=null&&a.orthoQty!==''&&a.southpawQty!=null&&a.southpawQty!==''?
      ' · '+a.orthoQty+' destra + '+a.southpawQty+' canhota':
      (a.stance==='destra'?' · base destra':(a.stance==='canhota'?' · base canhota':(a.stance==='trocada'?' · base trocada':'')));
    return ([series, part].filter(Boolean).join(' × ') || 'Volume não informado')+pattern+stanceTxt;
  }
  // Backup anterior a categorias e lateralidade: campos ausentes e unidades
  // suspeitas são qualidade limitada de registro, não sinal de recuperação.
  function legacyReview(session) {
    const items=Array.isArray(session?.activities)?session.activities:[];
    const legacy=items.filter(a=>!a.category || !a.side);
    const ambiguous=items.filter(a=>a.unit==='min' && /chute|soco|exaust/i.test(a.name||'') &&
      Number(a.quantity)>20);
    const missing=items.filter(a=>a.quantity==null||a.quantity==='');
    return {legacy:legacy.length,ambiguous:ambiguous.length,missing:missing.length};
  }
  function legacyNotice(session){
    const review=legacyReview(session);
    if(!review.legacy&&!review.ambiguous&&!review.missing)return '';
    return '<p class="muay-legacy-note">Registro da versão anterior: alguns detalhes não foram informados ou a unidade pode estar ambígua. Mantido sem correção automática; edite apenas se souber o que foi realizado.</p>';
  }

  function activityStrikeKey(a){
    return DRILL_STRIKE_KEY[a.homeDrillId]||FREE_BAG_STRIKE_KEY[a.name]||
      (Array.isArray(a.combo)&&a.combo.length?a.combo[0]:null)||
      (a.movement&&STRIKE_MEDIA[a.movement]?a.movement:null);
  }
  function activityHistoryRow(a,idx){
    const strikeKey=activityStrikeKey(a);
    const lead=strikeKey&&STRIKE_MEDIA[strikeKey]
      ?'<span class="muay-hist-act-ico">'+strikeBadgeHtml(strikeKey,26,false,'is-hist')+'</span>'
      :'<span class="muay-hist-act-ico is-badge">'+activityBadge(idx)+'</span>';
    const isTrocada=a.stance==='trocada'&&a.orthoQty!=null&&a.orthoQty!==''&&a.southpawQty!=null&&a.southpawQty!=='';
    const stanceChip=isTrocada
      ?'<span class="muay-hist-chip is-stance"><img class="muay-stance-png" src="./assets/muay/subtabs/muay-base-trocada.webp" alt="" width="14" height="14" loading="lazy" decoding="async"><span>'+esc(a.orthoQty)+'D + '+esc(a.southpawQty)+'C</span></span>'
      :'';
    return '<li class="muay-hist-item">'+lead+'<div class="muay-hist-item-body"><strong>'+esc(a.name)+'</strong>'+
      '<div class="muay-hist-chips">'+doseChips(a)+stanceChip+(targetText(a)?'<span class="muay-hist-chip">'+esc(targetText(a))+'</span>':'')+'</div></div></li>';
  }
  function sessionCard(s,showControls=false,expanded=false,summary=null){
    const items=(s.activities||[]);
    const title=s.homePlanId?homePlan(s.homePlanId)?.title||'Treino em casa':kinds[s.kind]||'Treino de Muay Thai';
    const placeLabel=places[s.place]||s.place;
    const fatClass=s.fatigue==='alta'?'is-high':s.fatigue==='moderada'?'is-mod':'is-low';
    const hc=root.ForjaHealthSessionUI?.get?.()?.sessionSummary?.('muay:'+s.id,s.day)||null;
    const mins=s.duration!=null?s.duration:(hc?.minutes!=null?hc.minutes:null);
    const metaChips=[];
    if(mins!=null)metaChips.push('<span class="muay-hist-metric">'+muayIcon('clock')+'<span>'+esc(mins)+' min</span></span>');
    if(hc?.kcal!=null)metaChips.push('<span class="muay-hist-metric is-kcal">'+muayIcon('flame')+'<span>'+esc(Math.round(hc.kcal))+' kcal</span></span>');
    if(hc?.bpm!=null)metaChips.push('<span class="muay-hist-metric is-bpm">'+muayIcon('heartPulse')+'<span>'+esc(Math.round(hc.bpm))+' bpm</span></span>');
    const workoutChips=[];
    workoutChips.push('<span class="muay-hist-metric">'+muayIcon('list')+'<span>'+items.length+' exerc.</span></span>');
    if(s.intensity!=null)workoutChips.push('<span class="muay-hist-metric is-effort"><span>RPE '+esc(s.intensity)+'</span></span>');
    const previewKeys=[];
    for(const a of items){
      const k=activityStrikeKey(a);
      if(k&&STRIKE_MEDIA[k]&&!previewKeys.includes(k))previewKeys.push(k);
    }
    const iconStrip=previewKeys.length
      ?'<div class="muay-hist-icons-preview" aria-hidden="true">'+
        previewKeys.slice(0,6).map(k=>strikeBadgeHtml(k,22,false,'is-mini')).join('')+
        (items.length>previewKeys.slice(0,6).length?'<span class="muay-hist-more-ico">+'+(items.length-previewKeys.slice(0,6).length)+'</span>':'')+
        '</div>':'';
    const stateChips=[];
    if(s.fatigue)stateChips.push('<span class="muay-hist-dot is-fatigue '+fatClass+'">'+muayIcon('fadigaPernas')+'<span>Fadiga '+esc(s.fatigueScore!=null?s.fatigueScore+'/10':fatigueLabels[s.fatigue])+'</span></span>');
    if(s.kneePain!=null)stateChips.push('<span class="muay-hist-dot is-knee '+(Number(s.kneePain)>=4?'is-high':Number(s.kneePain)>0?'is-mod':'is-low')+'">'+muayIcon('joelhoAlerta')+'<span>Joelho '+esc(s.kneePain)+'/10</span></span>');
    if(s.homeQuality!=null)stateChips.push('<span class="muay-hist-dot"><i aria-hidden="true"></i>Técnica '+esc(s.homeQuality)+'/5</span>');
    return '<details class="history-entry muay-record" data-history-id="'+esc(s.id)+'"'+(expanded?' open':'')+'>'+
      '<summary class="history-summary muay-hist-summary">'+
      '<div class="muay-hist-head"><span class="muay-hist-date">'+esc(dateBR(s.day))+'</span><span class="muay-hist-place">'+esc(placeLabel)+'</span></div>'+
      '<div class="muay-hist-title-row"><strong>'+esc(title)+'</strong>'+muayIcon('chevron')+'</div>'+
      '<div class="muay-hist-metrics">'+[metaChips,workoutChips].filter(group=>group.length).map(group=>'<div class="muay-metric-row">'+group.join('')+'</div>').join('')+'</div>'+
      iconStrip+
      '</summary>'+
      '<div class="history-content muay-hist-content">'+
      (showControls?root.ForjaHealthSessionUI?.get?.()?.historyMetrics?.('muay:'+s.id,s.day)||'':'')+
      '<ul class="muay-hist-list">'+items.map(activityHistoryRow).join('')+'</ul>'+
      (stateChips.length?'<div class="muay-hist-states">'+stateChips.join('')+'</div>':'')+
      (s.notes?'<p class="small muted muay-hist-notes">'+esc(s.notes)+'</p>':'')+
      legacyNotice(s)+
      (showControls?'<button type="button" class="button-inline history-share-action" data-action="share-open" data-kind="muay" data-id="'+esc(s.id)+'">Compartilhar</button><div class="muay-hist-actions"><button type="button" class="secondary small-button" data-action="muay-edit" data-id="'+esc(s.id)+'">'+muayIcon('edit')+'<span>Editar</span></button>'+
        '<button type="button" class="ghost small-button muay-hist-del" data-action="muay-delete" data-id="'+esc(s.id)+'">'+muayIcon('trash')+'<span>Excluir</span></button></div>':'')+
      '</div></details>';
  }
  function sortedSessions(sessions){
    return [...sessions].sort((a,b)=>b.day.localeCompare(a.day)||b.timestamp.localeCompare(a.timestamp));
  }
  function historySection(sessions,limit=3,summary=null,heroMode='m',showCount=true){
    const recent=sortedSessions(sessions).slice(0,Math.max(0,limit));
    const heroImg=root.ForjaHero?.badge('muaythai','forja-empty-mascot',52,heroMode)||'';
    return '<div class="section-row"><h2 class="section-title">Muay Thai</h2>'+(showCount?'<small>'+recent.length+' de '+sessions.length+'</small>':'')+'</div>'+
      (recent.length?recent.map(s=>sessionCard(s,true,false,summary)).join(''):'<div class="forja-empty-hero card">'+heroImg+'<div><strong>Pronto para o primeiro round?</strong><p class="small muted mb-0">Registre rounds, exaustão e duração do seu Muay Thai.</p></div><button type="button" class="secondary small-button" data-action="open-muay">Registrar</button></div>');
  }

  // Structured academy blocks retain the older activity contract; they never
  // modify the strength diary or infer hypertrophy sets from strikes.
  function quickActivity(q){
    if(!validQuick(q))return {error:'Revise os campos deste bloco.'};
    if(q.mode==='exhaustion'){
      const squat=bilateral(q.movement);
      const limb=squat?'bilateral':q.limb;
      const side=limb==='both'?'each':'total';
      const ladder=['ladder','ladderDesc','ladderCumulative'].includes(q.preset),to=Number(q.ladderTo);
      if(ladder&&!integer(q.ladderTo,2,20))return {error:'Informe o último degrau da escada.'};
      const quantity=ladder?(q.preset==='ladderCumulative'?to*(to+1)*(to+2)/6:to*(to+1)/2):
        Number(q.preset==='custom'?q.quantity:q.preset);
      if(!integer(quantity,1,3000))return {error:'Informe uma quantidade válida de repetições.'};
      const label=QUICK_MOVEMENTS[q.movement]+(squat?'':' · '+QUICK_LIMBS[limb]);
      return {activity:{...activity(label,'reps',{category:'exhaustion',side,quantity}),
        ...quickMeta(q),movement:q.movement,limb,pattern:ladder?q.preset:'fixed',...(ladder?{ladderTo:to}:{})}};
    }
    if(q.mode==='combination'){
      if(!q.combo.length)return {error:'Adicione pelo menos um golpe à sequência.'};
      if(!integer(q.sequenceMinutes,1,90))return {error:'Informe os minutos da sequência.'};
      const name=q.combo.map(key=>COMBO_STRIKES[key]).join(' → ').slice(0,100);
      return {activity:{...activity(name,'min',{category:'combination',quantity:Number(q.sequenceMinutes)}),
        ...quickMeta(q),combo:[...q.combo]}};
    }
    if(!integer(q.rounds,1,30)||!integer(q.roundMinutes,1,30))
      return {error:'Informe rounds e minutos por round.'};
    const name='Sparring · '+SPARRING_EXCHANGE[q.exchange]+' · '+SPARRING_RULES[q.rules];
    return {activity:{...activity(name,'min',{category:'sparring',quantity:Number(q.roundMinutes)}),
      sets:Number(q.rounds),exchange:q.exchange,rules:q.rules,contact:q.contact}};
  }
  const EXPOSURE = Object.freeze({
    soco:['frontDelts','sideDelts','triceps','forearms','obliques'],
    chute:['quadriceps','glutes','hamstrings','calves','obliques'],
    polichinelo:['calves','quadriceps','sideDelts'],
    agachamento:['quadriceps','glutes','calves'],
    joelho:['quadriceps','glutes','abs','obliques']
  });
  function movementTypes(a){
    if(!a||typeof a!=='object')return [];
    if(a.homeDrillId==='jumping-jacks')return ['polichinelo'];
    if(a.category==='exhaustion' && Object.hasOwn(EXPOSURE,a.movement))return [a.movement];
    if(a.category==='combination' && Array.isArray(a.combo))return [...new Set(a.combo.map(id=>
      id.startsWith('chute_')?'chute':id.startsWith('joelho_')?'joelho':
        ['jab','direto','cruzado'].includes(id)?'soco':null).filter(Boolean))];
    if(a.category==='sparring' && Object.hasOwn(SPARRING_RULES,a.rules))
      return a.rules==='kicks'?['soco','chute']:['soco'];
    return [];
  }
  // A qualitative overlay. Never returns equivalent sets, unilateral
  // activation, exposure intensity or recovery prescriptions.
  function exposure(sessions=[],today='',days=30){
    days=[7,30,90].includes(Number(days))?Number(days):30;
    const rows={},seen=new Set(),sessionDates=new Set();
    let mappedActivities=0,unclassifiedActivities=0;
    for(const [index,s] of (Array.isArray(sessions)?sessions:[]).entries()){
      if(!dateOk(today)||!dateOk(s?.day))continue;
      const age=Math.round((Date.parse(today+'T12:00:00Z')-Date.parse(s.day+'T12:00:00Z'))/86400000);
      if(age<0||age>=days)continue;
      const id=typeof s.id==='string'&&s.id?s.id:'row:'+index;
      if(seen.has(id))continue;
      seen.add(id);
      for(const a of (Array.isArray(s.activities)?s.activities:[])){
        const types=movementTypes(a);
        if(!types.length){unclassifiedActivities++;continue;}
        mappedActivities++;sessionDates.add(s.day);
        const regions=[...new Set(types.flatMap(type=>EXPOSURE[type]))];
        for(const region of regions){
          if(!rows[region])rows[region]={id:region,sessionIds:new Set(),days:new Set(),lastDay:null};
          const row=rows[region];row.sessionIds.add(id);row.days.add(s.day);
          if(!row.lastDay||s.day>row.lastDay)row.lastDay=s.day;
        }
      }
    }
    const regions=Object.values(rows).map(row=>({id:row.id,sessions:row.sessionIds.size,
      days:row.days.size,lastDay:row.lastDay})).sort((a,b)=>b.sessions-a.sessions||a.id.localeCompare(b.id));
    return {days,sessions:sessionDates.size,regions,byId:Object.fromEntries(regions.map(row=>[row.id,row])),
      mappedActivities,unclassifiedActivities,method:'qualitative-only'};
  }

  function presetButton(p,i){
    return '<button type="button" class="secondary muay-preset" data-action="muay-preset" data-preset="'+i+'">+ '+esc(p.name)+'</button>';
  }
  function quickChoice(items,action,current){
    return '<div class="muay-quick-choices" role="group" aria-label="'+(action==='muay-effort'?'Esforço percebido':'Fadiga das pernas')+'">'+
      items.map(([value,label])=>
        '<button type="button" class="muay-quick-chip '+(String(current)===String(value)?'selected':'')+'" data-action="'+action+'" data-value="'+esc(value)+'" aria-pressed="'+(String(current)===String(value))+'">'+esc(label)+'</button>'
      ).join('')+'</div>';
  }
  const visualGuide=()=>root.ForjaMuayVisuals||(typeof module!=='undefined'&&module.exports?require('./muay-visuals.js'):null);
  // Icons aligned 100% with official FI_PATHS (app.js) and Contrapelo library.
  // Two composite SVGs explicitly approved: `home` (casa + luva) and `pin` (luva + tachinha).
  const MUAY_ICONS=Object.freeze({
    home:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10.2 12 4.5l7 5.7V19a1.2 1.2 0 0 1-1.2 1.2H6.2A1.2 1.2 0 0 1 5 19z" fill="currentColor" fill-opacity="0.18" stroke="none"/><path d="M3.2 11 12 3.9l8.8 7.1M5 9.8V19a1.2 1.2 0 0 0 1.2 1.2h11.6A1.2 1.2 0 0 0 19 19V9.8"/><path d="M9.6 15.6c-1.1-.4-1.5-1.5-1.5-2.6 0-1.6 1.2-2.4 2.7-2.4h1.6c1.5 0 2.4 1.1 2.4 2.6 0 1.2-.6 2-1.6 2.4V18H9.6z" fill="currentColor" fill-opacity="0.32"/></svg>',
    academy:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16c-3-1-4-4-4-7 0-4 3-6 7-6h4c4 0 6 3 6 7 0 3-1 5-3 6v5H7zM7 16h10M8 8c-2 1-2 5 3 5"/></svg>',
    pin:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 14c-2-.7-2.6-2.7-2.6-4.7 0-2.6 2-4 4.6-4h2.6c2.6 0 3.9 2 3.9 4.6 0 2-.7 3.3-2 4V17H6.5z" fill="currentColor" fill-opacity="0.28"/><path d="M6.5 14H13"/><path d="M17.5 10.2 21 13.7l-1 1-1-.3-2.1 2.1.3 1-1 1-3.5-3.5 1-1 1 .3 2.1-2.1-.3-1z" fill="currentColor" fill-opacity="0.32"/><path d="M14.4 16.9 11.4 19.9"/></svg>',
    mechanics:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    posture:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>',
    footwork:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>',
    balance:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>',
    endurance:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg>',
    // Contrapelo official alongamento.svg for Estabilidade / Mobilidade / Core
    core:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5.5" r="2"/><path d="M6.5 10.5L12 9l5.5 1.5"/><path d="M12 9v5.5L8.5 20M12 14.5l3.5 5.5"/></svg>',
    mobility:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5.5" r="2"/><path d="M6.5 10.5L12 9l5.5 1.5"/><path d="M12 9v5.5L8.5 20M12 14.5l3.5 5.5"/></svg>',
    stability:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5.5" r="2"/><path d="M6.5 10.5L12 9l5.5 1.5"/><path d="M12 9v5.5L8.5 20M12 14.5l3.5 5.5"/></svg>',
    // Contrapelo official saco-pancada.svg for Saco de pancada
    bag:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5v3.5M9.5 6l2.5-1.8L14.5 6"/><rect x="8" y="6.5" width="8" height="13.5" rx="3"/><path d="M8 10.5h8M8 16.5h8"/></svg>',
    // Official FI_PATHS from app.js
    check:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="4.25" width="14.5" height="3.25" rx="1.25" fill="currentColor" fill-opacity="0.30"/><rect x="3.25" y="9.75" width="9.5" height="3.25" rx="1.25" fill="currentColor" fill-opacity="0.26"/><rect x="3.25" y="15.25" width="7.25" height="3.25" rx="1.25" fill="currentColor" fill-opacity="0.22"/><circle cx="16.75" cy="16.25" r="4.25" fill="currentColor" fill-opacity="0.32"/><path d="M14.95 16.35L16.2 17.6L18.65 15.05"/></svg>',
    edit:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    clock:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    flame:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" fill="currentColor" fill-opacity="0.24"/></svg>',
    chevron:'<span class="muay-chevron fold-local" aria-hidden="true"></span>',
    motionChevron:'<svg class="muay-ico muay-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="3.25" width="13" height="17.5" rx="3.5" fill="currentColor" fill-opacity="0.26"/><path d="M9 9.5L12 6.5L15 9.5"/><path d="M9 14.5L12 17.5L15 14.5"/></svg>',
    play:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.75 5.65C6.75 4.7 7.78 4.12 8.6 4.6L18.95 10.95C19.72 11.42 19.72 12.58 18.95 13.05L8.6 19.4C7.78 19.88 6.75 19.3 6.75 18.35V5.65Z" fill="currentColor" fill-opacity="0.30"/></svg>',
    shield:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>',
    catalog:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>',
    seriesFeitas:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.25" y="2.25" width="19.5" height="19.5" rx="5.2" fill="currentColor" fill-opacity="0.18" stroke="none"/><rect x="2.25" y="2.25" width="19.5" height="19.5" rx="5.2" stroke="currentColor" stroke-width="1.9"/><g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none"><text x="12" y="16.4" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="13.2" font-weight="900">S</text></g></svg>',
    heartPulse:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" fill="currentColor" fill-opacity="0.22"/><path d="M4 12h4l1.5-3 2.5 6 1.5-3H18"/></svg>',
    list:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
    repeat:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.65" fill="currentColor" fill-opacity="0.30"/><path d="M4.5 10.75A7.65 7.65 0 0 1 18.1 7.25"/><path d="M15.1 7.5H18.5V4.1"/><path d="M19.5 13.25A7.65 7.65 0 0 1 5.9 16.75"/><path d="M8.9 16.5H5.5V19.9"/></svg>',
    chooseOrCreate:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.75" y="4.5" width="8" height="15" rx="2.25" fill="currentColor" fill-opacity="0.28"/><path d="M5.15 12.1L6.45 13.4L8.65 10.6"/><rect x="13.25" y="4.5" width="8" height="15" rx="2.25" fill="currentColor" fill-opacity="0.22"/><path d="M17.25 10.1V13.9"/><path d="M15.35 12H19.15"/></svg>',
    plus:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.75V9.25"/><rect x="5" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M7.75 7.5H14.25"/><rect x="14.25" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M19 5.75V9.25"/><path d="M3.5 15.25H10"/><path d="M3.5 18.75H8"/><circle cx="16.75" cy="16.75" r="4.25" fill="currentColor" fill-opacity="0.32"/><path d="M16.75 14.85V18.65"/><path d="M14.85 16.75H18.65"/></svg>',
    trash:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.75V9.25"/><rect x="5" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M7.75 7.5H14.25"/><rect x="14.25" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M19 5.75V9.25"/><path d="M3.5 15.25H10"/><path d="M3.5 18.75H8"/><circle cx="16.75" cy="16.75" r="4.25" fill="currentColor" fill-opacity="0.32"/><path d="M14.85 16.75H18.65"/></svg>',
    joelhoAlerta:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4 14 8Q17 9 16 12L12 21H7L10 13 3 11" fill="currentColor" fill-opacity="0.28"/><path d="M12 10.5 12.4 10.7M17 5 19 2.5M19.5 9 22 8M19 13 21.5 14.5"/></svg>',
    fadigaPernas:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5 6 10Q4 13 6.5 18L6 21.5H15Q15 19 11 18L12 11Q13 9 11 6L10 2.5" fill="currentColor" fill-opacity="0.28"/><path d="M20 3 16 9H21L17 15"/></svg>',
    agachamento:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4.75" r="2.25" fill="currentColor" fill-opacity="0.28"/><path d="M6.5 9.25H17.5"/><path d="M9.5 9.25L8 14.25L12 15.5L16 14.25L14.5 9.25Z" fill="currentColor" fill-opacity="0.28"/><path d="M8 14.25L6.25 19.75H9M16 14.25L17.75 19.75H15"/></svg>',
    limbBoth:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 7L4 12L9.5 17V7Z" fill="currentColor" fill-opacity="0.28"/><path d="M14.5 7L20 12L14.5 17V7Z" fill="currentColor" fill-opacity="0.28"/><path d="M9.5 12H14.5"/></svg>',
    limbLeft:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.75 12H10.5"/><path d="M10.5 6.25L4.25 12L10.5 17.75V6.25Z" fill="currentColor" fill-opacity="0.28"/></svg>',
    limbRight:'<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.25 12H13.5"/><path d="M13.5 6.25L19.75 12L13.5 17.75V6.25Z" fill="currentColor" fill-opacity="0.28"/></svg>'
  });
  const MUAY_EMBLEMS=Object.freeze({
    ringueSaco:'<defs><radialGradient id="forja-muay-glow"><stop stop-color="var(--emblem-accent,#C92A2F)" stop-opacity=".75"/><stop offset="1" stop-color="var(--emblem-accent,#C92A2F)" stop-opacity="0"/></radialGradient></defs><circle cx="61" cy="53" r="38" fill="url(#forja-muay-glow)"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" d="M17 82V17H71M8 83H42M17 38 37 45M17 54 37 61M17 70 37 77"/><path fill="var(--emblem-ink,#F3EDE3)" d="M10 26H24V65H10Z"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" d="M61 17 50 33M61 17 72 33"/><path fill="var(--emblem-ink,#F3EDE3)" d="M45 38Q45 31 53 31H69Q77 31 77 38V74Q77 81 69 81H53Q45 81 45 74Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M45 40H77V49H45ZM45 68H77V74H45Z"/><path fill="var(--emblem-hi,#F2797D)" d="M81 32 89 23 91 30ZM81 41 95 38 91 44Z"/>',
    muayCasa:'<path fill="var(--emblem-accent,#C92A2F)" d="M7 43 50 9 93 43 88 49 50 20 12 49Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M17 73H83L93 86H7Z"/><path fill="var(--emblem-hi,#F2797D)" d="M19 77H81L83 80H17Z"/><g transform="translate(3 9) scale(.94)"><g transform="translate(38 51) rotate(-28) scale(.97)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(63 50) rotate(28) scale(.97)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g></g><circle cx="50" cy="73" r="15" fill="var(--emblem-cut,#181717)"/><circle cx="50" cy="73" r="12" fill="var(--emblem-ink,#F3EDE3)"/><circle cx="50" cy="73" r="8" fill="var(--emblem-cut,#181717)"/><path fill="none" stroke="var(--emblem-hi,#F2797D)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" d="M50 68V74L55 76"/>',
    exhaustion:'<path fill="var(--emblem-accent,#C92A2F)" d="M48 73Q81 64 86 31 94 70 48 73M58 81Q90 71 93 52 94 80 58 81M9 42Q11 27 28 13L10 21Z"/><path fill="var(--emblem-hi,#F2797D)" d="M58 69Q78 60 83 45 80 62 58 69"/><circle cx="27" cy="26" r="8" fill="var(--emblem-ink,#F3EDE3)"/><path fill="var(--emblem-ink,#F3EDE3)" d="M27 36 38 33 51 49 65 35 84 19 94 18 91 25 70 41 52 60 45 64 37 85 20 85 24 79 30 78 37 56 23 43 11 62 6 58 18 35Z"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M33 40 48 35 42 24"/><circle cx="42" cy="24" r="5" fill="var(--emblem-ink,#F3EDE3)"/><path fill="var(--emblem-accent,#C92A2F)" d="M56 48 78 41 73 50 54 55ZM54 59 70 57 64 63Z"/>',
    combination:'<g transform="translate(48 61) rotate(76) scale(1.14)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><path fill="var(--emblem-accent,#C92A2F)" d="M11 26H34L29 17 50 29 29 41 34 32H7ZM49 19H66L62 11 83 22 62 34 66 25H45Z"/><path fill="var(--emblem-hi,#F2797D)" d="M51 19H66L64 21H49Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M18 86H47L41 91H12Z"/>',
    sparring:'<path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" d="M72 84 36 57M28 84 65 55"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="20" stroke-linejoin="round" stroke-linecap="round" d="M28 84 65 55"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" d="M28 84 65 55"/><g transform="translate(30 48) rotate(-16)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(70 48) rotate(16) scale(-1 1)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(50 22) scale(0.93)"><path fill="var(--emblem-accent,#C92A2F)" d="M0-17 4-5 15-10 8 0 17 5 5 6 1 17-3 6-15 10-8 0-17-6-5-6Z"/><path fill="var(--emblem-hi,#F2797D)" d="M0-11 2-2 10 1 2 3-1 11-3 2-10-1-2-3Z"/></g>'
  });
  const muayEmblem=(k,size=38,cls='')=>MUAY_EMBLEMS[k]?'<svg class="forja-emblem'+(cls?' '+cls:'')+'" viewBox="0 0 100 100" width="'+size+'" height="'+size+'" aria-hidden="true" focusable="false">'+MUAY_EMBLEMS[k]+'</svg>':'';
  const SUBTAB_MEDIA=Object.freeze({
    bag:'./assets/muay/subtabs/muay-sub-bag.webp',
    mechanics:'./assets/muay/subtabs/muay-sub-mechanics.webp',
    posture:'./assets/muay/subtabs/muay-sub-posture.webp',
    footwork:'./assets/muay/subtabs/muay-sub-footwork.webp',
    balance:'./assets/muay/subtabs/muay-sub-balance.webp',
    core:'./assets/muay/subtabs/muay-sub-core.webp',
    endurance:'./assets/muay/subtabs/muay-sub-endurance.webp',
    mobility:'./assets/muay/subtabs/muay-sub-mobility.webp'
  });
  const subtabIcon=(key,size=26)=>SUBTAB_MEDIA[key]
    ?'<img class="muay-subtab-icon" src="'+SUBTAB_MEDIA[key]+'" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async">'
    :muayIcon(key);
  function activityBadge(index){
    const n=Math.max(1,Number(index)+1);
    const label='A'+n;
    const fs=label.length>2?'8.6':'11.2';
    return '<svg class="series-glyph muay-act-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">'+
      '<rect x="2" y="2" width="20" height="20" rx="5.2" fill="currentColor" fill-opacity="0.16" stroke="none"/>'+
      '<rect x="2" y="2" width="20" height="20" rx="5.2" stroke="currentColor" stroke-width="1.6"/>'+
      '<g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none">'+
      '<text x="12" y="16.1" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="'+fs+'" font-weight="900" letter-spacing="-0.6">'+esc(label)+'</text></g></svg>';
  }
  const muayIcon=key=>MUAY_ICONS[key]||'';
  function homeDose(row){return volumeText(row);}
  // Compact icon-based dose chips using official seriesFeitas / repeat / clock icons.
  function doseChips(row,isDone=false){
    const parts=[];
    const full=volumeText(row);
    if(row.sets!=null&&row.sets!==''){
      parts.push('<span class="muay-dose-chip">'+muayIcon('seriesFeitas')+'<span>'+esc(row.sets)+'</span></span>');
    }
    if(row.quantity!=null&&row.quantity!==''){
      const each=['reps','sec'].includes(row.unit)&&row.side==='each'?'/lado':'';
      if(row.unit==='reps'){
        parts.push('<span class="muay-dose-chip">'+muayIcon('repeat')+'<span>'+esc(row.quantity)+each+'</span></span>');
      }else if(row.unit==='sec'){
        parts.push('<span class="muay-dose-chip">'+muayIcon('clock')+'<span>'+esc(row.quantity)+'s'+each+'</span></span>');
      }else if(row.unit==='min'){
        parts.push('<span class="muay-dose-chip">'+muayIcon('clock')+'<span>'+esc(row.quantity)+' min</span></span>');
      }else{
        parts.push('<span class="muay-dose-chip">'+muayIcon('repeat')+'<span>'+esc(row.quantity)+' r</span></span>');
      }
    }
    if(!parts.length)return '<span class="muay-home-dose">'+esc(full)+'</span>';
    return '<span class="muay-dose-chips'+(isDone?' is-done':'')+'" role="img" aria-label="'+esc(full)+'" title="'+esc(full)+'">'+parts.join('')+'</span>';
  }
  // Custom user-built home plans stored locally (keeps backup/state schema untouched).
  const CUSTOM_PLANS_KEY='forja.muay.customHomePlans.v1';
  const ACTIVE_CUSTOM_KEY='forja.muay.activeCustomHomePlan.v1';
  function safeStorage(){try{return root.localStorage||null;}catch{return null;}}
  function validCustomPlan(p){
    return !!p&&typeof p==='object'&&textOk(p.id,80)&&p.id.length>0&&
      textOk(p.title,60)&&p.title.trim().length>0&&
      Object.hasOwn(HOME_FOCUS,p.icon||'mechanics')&&
      Array.isArray(p.items)&&p.items.length>0&&p.items.length<=15&&
      p.items.every(it=>it&&homeDrill(it.drillId)&&integer(it.sets,1,30)&&decimal(it.quantity,0.1,3000)&&
        Object.hasOwn(units,it.unit)&&Object.hasOwn(sides,it.side||'total'));
  }
  function loadCustomPlans(){
    const st=safeStorage();if(!st)return [];
    try{
      const raw=JSON.parse(st.getItem(CUSTOM_PLANS_KEY)||'[]');
      return Array.isArray(raw)?raw.filter(validCustomPlan):[];
    }catch{return [];}
  }
  function saveCustomPlans(list){
    const st=safeStorage();if(!st)return false;
    try{st.setItem(CUSTOM_PLANS_KEY,JSON.stringify(list.filter(validCustomPlan)));return true;}catch{return false;}
  }
  function getActiveCustomPlan(){
    const st=safeStorage();if(!st)return null;
    try{const id=st.getItem(ACTIVE_CUSTOM_KEY);return id?loadCustomPlans().find(p=>p.id===id)||null:null;}catch{return null;}
  }
  function setActiveCustomPlan(id){
    const st=safeStorage();if(!st)return;
    try{if(id)st.setItem(ACTIVE_CUSTOM_KEY,id);else st.removeItem(ACTIVE_CUSTOM_KEY);}catch{}
  }
  function deleteCustomPlan(id){
    const next=loadCustomPlans().filter(p=>p.id!==id);
    if(getActiveCustomPlan()?.id===id)setActiveCustomPlan(null);
    return saveCustomPlans(next);
  }
  function customPlanRow(planId,item){
    const drill=homeDrill(item.drillId);if(!drill)return null;
    return {...drill,sets:Number(item.sets),quantity:Number(item.quantity),unit:item.unit,side:item.side||'total',customPlanId:planId};
  }
  // Evidence-based concurrent home hybrid generator (NSCA/ACSM ordering):
  // Warmup -> Skill/Technical -> Core/Stability -> Conditioning/HIIT -> Cooldown.
  const HYBRID_FOCUS_OPTIONS=Object.freeze([
    {id:'mechanics',label:'Técnica'},
    {id:'bag',label:'Saco'},
    {id:'endurance',label:'Resistência'},
    {id:'posture',label:'Postura'},
    {id:'core',label:'Core'},
    {id:'mobility',label:'Mobilidade'}
  ]);
  const KNEE_STRESS_DRILLS=new Set([
    'round-kick','slow-kick','teep','teep-hold','teep-time','knees','knee-time','knee-hold',
    'reverse-lunge','rope-march','shadow-interval','bag-kicks','bag-teep','bag-knees','bag-bursts'
  ]);
  const HYBRID_POOLS=Object.freeze({
    mechanics:['jab-cross','jab','cross','hook','round-kick','teep','knees','shadow-tech'],
    bag:['bag-jab-cross','bag-kicks','bag-teep','bag-knees','bag-combos','bag-bursts'],
    endurance:['punch-time','shadow','knee-time','teep-time','shadow-interval','rope-march'],
    posture:['stance','footwork','pivot','check','single-leg','knee-hold','calf'],
    core:['plank','side-plank','dead-bug','bird-dog','bridge'],
    mobility:['hip-9090','ankle','thoracic','leg-raise','adductors']
  });
  function suggestHybridOptions(sessions=[],today='',settings={}){
    const g=readiness(sessions,today,settings);
    const kneeFlag=(settings?.kneePain!==''&&settings?.kneePain!=null&&Number(settings.kneePain)>0)||
      /joelho/i.test(g.note||'');
    if(kneeFlag||g.level==='rest'){
      return {focuses:['mechanics','mobility'],minutes:15,hasBag:false,kneeSafe:true,
        reason:kneeFlag?'Pré-seleção: poupar joelho (braços, base e mobilidade sem impacto).':
          'Pré-seleção: recuperação alta indicada hoje — sessão leve e curta.'};
    }
    if(g.level==='light'){
      return {focuses:['posture','core'],minutes:25,hasBag:false,kneeSafe:true,
        reason:'Pré-seleção: esforço recente moderado/alto — foco em postura, core e baixo impacto.'};
    }
    return {focuses:['mechanics','endurance'],minutes:25,hasBag:false,kneeSafe:false,
      reason:'Pré-seleção: sem alerta informado — combinação equilibrada de técnica e resistência.'};
  }
  function buildHybridPlan(opts={}){
    const rawFocuses=Array.isArray(opts.focuses)?opts.focuses:[];
    const validFocuses=[...new Set(rawFocuses.filter(f=>Object.hasOwn(HYBRID_POOLS,f)))].slice(0,2);
    const focuses=validFocuses.length?validFocuses:['mechanics','core'];
    const minutes=[15,25,35].includes(Number(opts.minutes))?Number(opts.minutes):25;
    const hasBag=Boolean(opts.hasBag);
    const kneeSafe=Boolean(opts.kneeSafe);
    const maxMain=minutes===15?3:minutes===25?5:7;
    const warmupMin=minutes===15?3:minutes===25?4:5;
    const cooldownMin=minutes===15?2:3;
    const pickFrom=(focus,limit)=>{
      const ids=HYBRID_POOLS[focus]||[];
      return ids.filter(id=>{
        if(!homeDrill(id))return false;
        if(!hasBag&&id.startsWith('bag-'))return false;
        if(kneeSafe&&KNEE_STRESS_DRILLS.has(id))return false;
        return true;
      }).slice(0,limit);
    };
    // Allocate drills across selected focuses, ensuring no duplicates.
    const picked=[];
    const perFocus=focuses.length===1?maxMain:Math.ceil(maxMain/2);
    for(const f of focuses){
      for(const id of pickFrom(f,perFocus)){
        if(!picked.includes(id))picked.push(id);
      }
    }
    // If kneeSafe/noBag made pool short, top up gently from safe mobility/core.
    if(picked.length<Math.min(maxMain,2)){
      for(const id of [...pickFrom('core',2),...pickFrom('mobility',2)]){
        if(picked.length>=maxMain)break;
        if(!picked.includes(id))picked.push(id);
      }
    }
    // Concurrent training physiological order:
    // 1) mechanics/posture/bag-tech -> 2) core -> 3) mobility -> 4) endurance/hiit
    const orderRank=id=>{
      const r=homeDrill(id);
      if(!r)return 5;
      if(id==='bag-bursts'||id==='shadow-interval')return 4;
      if(r.focus==='endurance')return 3;
      if(r.focus==='core')return 2;
      if(r.focus==='mobility')return 2.5;
      return 1;
    };
    const ordered=picked.slice(0,maxMain).sort((a,b)=>orderRank(a)-orderRank(b));
    const toItem=(id,scaleSets=false)=>{
      const d=homeDrill(id);
      const sets=scaleSets&&d.sets>2?d.sets-1:d.sets;
      return {drillId:d.id,sets,quantity:d.quantity,unit:d.unit,side:d.side||'total'};
    };
    const items=[
      {drillId:'warmup',sets:1,quantity:warmupMin,unit:'min',side:'total'},
      ...ordered.map(id=>toItem(id,minutes===15)),
      {drillId:'cooldown',sets:1,quantity:cooldownMin,unit:'min',side:'total'}
    ];
    const focusLabels=focuses.map(f=>HYBRID_FOCUS_OPTIONS.find(x=>x.id===f)?.label||f);
    const title=('Híbrido · '+focusLabels.join(' + ')+(kneeSafe?' (leve)':'')).slice(0,60);
    const icon=focuses.includes('bag')&&hasBag?'bag':(focuses[0]==='core'?'stability':focuses[0]);
    return {
      id:uid('hybrid'),
      title,
      icon:Object.hasOwn(HOME_FOCUS,icon)||icon==='bag'?icon:'mechanics',
      focuses,minutes,hasBag,kneeSafe,
      items
    };
  }
  function openHybridBuilder(invoker=null){
    if(!root.document)return false;
    const ctx=root.__forjaMuayHybridContext||{sessions:[],today:'',settings:{}};
    const suggested=suggestHybridOptions(ctx.sessions,ctx.today,ctx.settings);
    const state={
      focuses:[...suggested.focuses],
      minutes:suggested.minutes,
      hasBag:suggested.hasBag,
      kneeSafe:suggested.kneeSafe,
      reason:suggested.reason
    };
    const d=document.createElement('dialog');
    d.className='muay-builder-dialog muay-hybrid-dialog';
    d.setAttribute('aria-labelledby','muay-hybrid-title');
    const paint=()=>{
      // If user picked 'bag' focus, ensure hasBag is turned on automatically.
      const plan=buildHybridPlan(state);
      d.innerHTML='<header class="muay-builder-head"><div><p class="tiny muted">TREINO EM CASA</p><h2 id="muay-hybrid-title">Treino híbrido</h2></div>'+
        '<button type="button" class="secondary small-button" data-h-action="close" aria-label="Fechar">Fechar</button></header>'+
        '<div class="muay-builder-body">'+
        '<p class="muay-hybrid-reason">'+muayIcon('shield')+'<span>'+esc(state.reason)+'</span></p>'+
        '<section class="muay-b-pool"><h3>1. Focos (escolha 1 ou 2)</h3>'+
        '<div class="muay-b-filters" role="group" aria-label="Focos do treino híbrido">'+
        HYBRID_FOCUS_OPTIONS.map(opt=>{
          const active=state.focuses.includes(opt.id);
          return '<button type="button" class="muay-b-chip'+(active?' is-selected':'')+'" data-h-action="focus" data-value="'+opt.id+'" aria-pressed="'+active+'">'+esc(opt.label)+'</button>';
        }).join('')+'</div></section>'+
        '<section class="muay-b-pool"><h3>2. Tempo disponível</h3>'+
        '<div class="muay-b-filters" role="group" aria-label="Duração">'+
        [15,25,35].map(m=>'<button type="button" class="muay-b-chip'+(state.minutes===m?' is-selected':'')+'" data-h-action="minutes" data-value="'+m+'" aria-pressed="'+(state.minutes===m)+'">'+muayIcon('clock')+'<span>'+m+' min</span></button>').join('')+
        '</div></section>'+
        '<section class="muay-b-pool"><h3>3. Condição hoje</h3>'+
        '<div class="muay-hybrid-toggles">'+
        '<button type="button" class="muay-b-chip'+(state.hasBag?' is-selected':'')+'" data-h-action="toggle-bag" aria-pressed="'+state.hasBag+'">'+muayIcon('bag')+'<span>Tenho saco de pancada</span></button>'+
        '<button type="button" class="muay-b-chip'+(state.kneeSafe?' is-selected':'')+'" data-h-action="toggle-knee" aria-pressed="'+state.kneeSafe+'">'+muayIcon('shield')+'<span>Poupar joelho / baixo impacto</span></button>'+
        '</div></section>'+
        '<section class="muay-b-selected"><h3>Sessão sugerida ('+plan.items.length+' blocos)</h3>'+
        '<p class="tiny muted muay-hybrid-order-note">Ordem: aquecimento → técnica → core/mobilidade → condicionamento → desaceleração.</p>'+
        '<ul class="muay-home-preview muay-hybrid-preview">'+plan.items.map(it=>{
          const r=homeDrill(it.drillId);if(!r)return '';
          return '<li><span class="muay-mini-fallback" aria-hidden="true">'+muayIcon(r.id.startsWith('bag-')?'bag':r.focus)+'</span><span>'+esc(r.name)+'</span>'+doseChips({...r,...it})+'</li>';
        }).join('')+'</ul></section></div>'+
        '<footer class="muay-builder-foot muay-hybrid-foot">'+
        '<button type="button" class="secondary" data-h-action="save">Salvar ficha</button>'+
        '<button type="button" class="primary" data-h-action="start">'+muayIcon('play')+'<span>Salvar e iniciar</span></button></footer>';
    };
    const persistPlan=()=>{
      const built=buildHybridPlan(state);
      const saved={id:built.id,title:built.title,icon:built.icon==='bag'?'endurance':built.icon,items:built.items};
      if(!validCustomPlan(saved))return null;
      const list=loadCustomPlans().filter(p=>p.id!==saved.id);
      list.push(saved);saveCustomPlans(list);
      return saved;
    };
    d.addEventListener('click',e=>{
      const btn=e.target.closest('[data-h-action]');if(!btn)return;
      const act=btn.dataset.hAction;
      if(act==='close'){d.close();return;}
      if(act==='focus'){
        const val=btn.dataset.value;
        if(state.focuses.includes(val)){
          if(state.focuses.length>1)state.focuses=state.focuses.filter(x=>x!==val);
        }else{
          state.focuses=state.focuses.length>=2?[state.focuses[1],val]:[...state.focuses,val];
          if(val==='bag')state.hasBag=true;
        }
        state.reason='Combinação personalizada. Ordem ajustada para preservar a técnica.';
        paint();return;
      }
      if(act==='minutes'){state.minutes=Number(btn.dataset.value);paint();return;}
      if(act==='toggle-bag'){
        state.hasBag=!state.hasBag;
        if(!state.hasBag)state.focuses=state.focuses.filter(x=>x!=='bag');
        if(!state.focuses.length)state.focuses=['mechanics'];
        paint();return;
      }
      if(act==='toggle-knee'){
        state.kneeSafe=!state.kneeSafe;
        state.reason=state.kneeSafe?'Modo baixo impacto ativo: chutes, joelhadas e saltos removidos.':
          'Modo padrão ativo. Interrompa se sentir qualquer desconforto articular.';
        paint();return;
      }
      if(act==='save'||act==='start'){
        const saved=persistPlan();if(!saved)return;
        d.close();
        if(act==='start'){
          setActiveCustomPlan(saved.id);
          const startHome=root.document.querySelector('[data-action="muay-start"][data-place="casa"]');
          if(startHome)startHome.click();
        }else{
          root.document.querySelector('[data-tab="plans"].active')?.click?.();
        }
      }
    });
    d.addEventListener('close',()=>{d.remove();if(invoker?.isConnected)invoker.focus({preventScroll:true});},{once:true});
    document.body.appendChild(d);paint();
    if(typeof d.showModal==='function'){d.showModal();return true;}
    d.remove();return false;
  }
  function renderCustomPlansSection(){
    const plans=loadCustomPlans(),visual=visualGuide();
    return '<div class="muay-custom-plans-bar">'+
      '<button type="button" class="secondary muay-build-plan-btn" data-muay-builder="open">'+muayIcon('chooseOrCreate')+'<span>Montar ficha</span></button>'+
      '<button type="button" class="secondary muay-build-plan-btn muay-hybrid-open-btn" data-muay-builder="hybrid">'+muayIcon('endurance')+'<span>Treino híbrido</span></button></div>'+
      (plans.length?'<div class="muay-home-plan-list muay-custom-plan-list">'+plans.map(p=>{
        const previewThumbs=[...new Set(p.items.map(it=>visual?.get?.(it.drillId)?.frames?.at(-1)?.src).filter(Boolean).slice(0,3))];
        return '<details class="muay-home-plan muay-custom-plan" data-custom-home-plan="'+esc(p.id)+'">'+
          '<summary><div class="muay-plan-summary-main"><span class="muay-plan-badge is-custom" aria-hidden="true">'+muayIcon(p.icon||'mechanics')+'</span>'+
          '<div class="muay-plan-summary-copy"><strong>'+esc(p.title)+'</strong>'+
          '<div class="muay-plan-meta"><span class="muay-meta-chip muay-meta-custom">Sua ficha</span>'+
          '<span class="muay-meta-chip">'+p.items.length+' exerc.</span></div></div></div>'+
          '<span class="muay-plan-side">'+(previewThumbs.length?'<span class="muay-plan-thumbs" aria-hidden="true">'+previewThumbs.map(src=>'<img src="'+esc(src)+'" alt="" width="28" height="28" loading="lazy" decoding="async">').join('')+'</span>':'')+muayIcon('chevron')+'</span></summary>'+
          '<div class="muay-plan-body"><ul class="muay-home-preview">'+p.items.map(it=>{
            const row=customPlanRow(p.id,it);if(!row)return '';
            return '<li>'+(visual?.thumbnail(row,true)||'<span class="muay-mini-fallback" aria-hidden="true">'+muayIcon(row.focus)+'</span>')+'<span>'+esc(row.name)+'</span>'+doseChips(row)+'</li>';
          }).join('')+'</ul>'+
          '<div class="muay-custom-plan-actions">'+
          '<button type="button" class="primary muay-plan-start-btn" data-muay-builder="start" data-plan-id="'+esc(p.id)+'">'+muayIcon('play')+'<span>Iniciar</span></button>'+
          '<button type="button" class="secondary small-button muay-btn-icon" data-muay-builder="edit" data-plan-id="'+esc(p.id)+'" aria-label="Editar '+esc(p.title)+'">'+muayIcon('edit')+'<span>Editar</span></button>'+
          '<button type="button" class="ghost small-button muay-btn-icon muay-btn-del" data-muay-builder="delete" data-plan-id="'+esc(p.id)+'" aria-label="Excluir '+esc(p.title)+'">'+muayIcon('trash')+'</button>'+
          '</div></div></details>';
      }).join('')+'</div>':'');
  }
  function openCustomPlanBuilder(editId=null,invoker=null){
    if(!root.document)return false;
    const existing=editId?loadCustomPlans().find(p=>p.id===editId):null;
    const state={
      id:existing?.id||uid('homeplan'),
      title:existing?.title||'',
      icon:existing?.icon||'mechanics',
      focusFilter:'all',
      items:existing?existing.items.map(x=>({...x})):[]
    };
    const d=document.createElement('dialog');
    d.className='muay-builder-dialog';
    d.setAttribute('aria-labelledby','muay-builder-title');
    const paint=()=>{
      const chosen=new Set(state.items.map(x=>x.drillId));
      const pool=HOME_DRILLS.filter(r=>!chosen.has(r.id)&&(state.focusFilter==='all'||r.focus===state.focusFilter));
      d.innerHTML='<header class="muay-builder-head"><div><p class="tiny muted">TREINO EM CASA</p><h2 id="muay-builder-title">'+(existing?'Editar ficha':'Montar ficha em casa')+'</h2></div>'+
        '<button type="button" class="secondary small-button" data-b-action="close" aria-label="Fechar">Fechar</button></header>'+
        '<div class="muay-builder-body">'+
        '<div class="field"><label for="muay-b-name">Nome da ficha</label><input id="muay-b-name" maxlength="60" placeholder="Ex.: Chutes + core" value="'+esc(state.title)+'"></div>'+
        '<div class="muay-b-icons" role="group" aria-label="Ícone da ficha">'+['mechanics','posture','endurance','mobility'].map(k=>
          '<button type="button" class="muay-b-icon-btn'+(state.icon===k?' is-selected':'')+'" data-b-action="icon" data-value="'+k+'" aria-pressed="'+(state.icon===k)+'">'+muayIcon(k)+'</button>'
        ).join('')+'</div>'+
        '<section class="muay-b-selected"><h3>Exercícios da ficha ('+state.items.length+')</h3>'+
        (state.items.length?state.items.map((it,idx)=>{
          const row=homeDrill(it.drillId);
          return '<div class="muay-b-item" data-b-idx="'+idx+'"><div class="muay-b-item-top"><strong>'+(idx+1)+'. '+esc(row?.name||it.drillId)+'</strong>'+
            '<div class="muay-b-item-moves"><button type="button" class="ghost small-button" data-b-action="up" data-idx="'+idx+'" '+(idx===0?'disabled':'')+' aria-label="Subir">↑</button>'+
            '<button type="button" class="ghost small-button" data-b-action="down" data-idx="'+idx+'" '+(idx===state.items.length-1?'disabled':'')+' aria-label="Descer">↓</button>'+
            '<button type="button" class="ghost small-button muay-btn-del" data-b-action="remove" data-idx="'+idx+'" aria-label="Remover">'+muayIcon('trash')+'</button></div></div>'+
            '<div class="muay-b-item-fields">'+
            '<label class="muay-b-field" title="Séries">'+muayIcon('seriesFeitas')+'<input type="number" min="1" max="30" step="1" inputmode="numeric" data-b-prop="sets" data-idx="'+idx+'" value="'+esc(it.sets)+'" aria-label="Séries de '+esc(row?.name||'')+'"></label>'+
            '<label class="muay-b-field" title="Quantidade">'+muayIcon(it.unit==='reps'?'repeat':'clock')+'<input type="number" min="0.1" max="3000" step="any" inputmode="decimal" data-b-prop="quantity" data-idx="'+idx+'" value="'+esc(it.quantity)+'" aria-label="Quantidade de '+esc(row?.name||'')+'"></label>'+
            '<select data-b-prop="unit" data-idx="'+idx+'" aria-label="Unidade">'+select({reps:'reps',sec:'seg',min:'min',rounds:'rounds'},it.unit)+'</select>'+
            (['reps','sec'].includes(it.unit)?'<select data-b-prop="side" data-idx="'+idx+'" aria-label="Lado">'+select({total:'total',each:'/lado'},it.side||'total')+'</select>':'')+
            '</div></div>';
        }).join(''):'<p class="tiny muted">Toque nos exercícios abaixo para montar sua ficha.</p>')+
        '</section>'+
        '<section class="muay-b-pool"><h3>Adicionar exercícios</h3>'+
        '<div class="muay-b-filters" role="group" aria-label="Filtrar por foco">'+
        '<button type="button" class="muay-b-chip'+(state.focusFilter==='all'?' is-selected':'')+'" data-b-action="filter" data-value="all">Todos</button>'+
        Object.entries(HOME_FOCUS).map(([k,lbl])=>'<button type="button" class="muay-b-chip'+(state.focusFilter===k?' is-selected':'')+'" data-b-action="filter" data-value="'+k+'">'+esc(lbl.split(',')[0].split(' e ')[0])+'</button>').join('')+
        '</div><div class="muay-b-pool-list">'+pool.map(r=>
          '<button type="button" class="muay-b-pool-item" data-b-action="add" data-drill="'+esc(r.id)+'">'+
          '<span class="muay-b-pool-main">'+muayIcon(r.focus)+'<span><strong>'+esc(r.name)+'</strong><small>'+esc(HOME_FOCUS[r.focus]||'')+'</small></span></span>'+
          doseChips(r)+muayIcon('plus')+'</button>'
        ).join('')+'</div></section></div>'+
        '<footer class="muay-builder-foot"><button type="button" class="primary full" data-b-action="save" '+(state.items.length?'':'disabled')+'>Salvar ficha</button></footer>';
      const nameInput=d.querySelector('#muay-b-name');
      nameInput?.addEventListener('input',e=>{state.title=e.target.value;});
      d.querySelectorAll('[data-b-prop]').forEach(el=>el.addEventListener('input',e=>{
        const idx=Number(e.target.dataset.idx),prop=e.target.dataset.bProp;
        if(!state.items[idx])return;
        state.items[idx][prop]=e.target.value;
        if(prop==='unit'){if(!['reps','sec'].includes(e.target.value))state.items[idx].side='total';paint();}
      }));
    };
    d.addEventListener('click',e=>{
      const btn=e.target.closest('[data-b-action]');if(!btn)return;
      const act=btn.dataset.bAction;
      if(act==='close'){d.close();return;}
      if(act==='icon'){state.icon=btn.dataset.value;paint();return;}
      if(act==='filter'){state.focusFilter=btn.dataset.value;paint();return;}
      if(act==='add'){
        const r=homeDrill(btn.dataset.drill);if(!r||state.items.length>=15)return;
        state.items.push({drillId:r.id,sets:r.sets,quantity:r.quantity,unit:r.unit,side:r.side||'total'});paint();return;
      }
      if(act==='remove'){state.items.splice(Number(btn.dataset.idx),1);paint();return;}
      if(act==='up'){const i=Number(btn.dataset.idx);if(i>0)[state.items[i-1],state.items[i]]=[state.items[i],state.items[i-1]];paint();return;}
      if(act==='down'){const i=Number(btn.dataset.idx);if(i<state.items.length-1)[state.items[i+1],state.items[i]]=[state.items[i],state.items[i+1]];paint();return;}
      if(act==='save'){
        const cleanTitle=state.title.trim();
        if(!cleanTitle){d.querySelector('#muay-b-name')?.focus();return;}
        const plan={id:state.id,title:cleanTitle,icon:state.icon,items:state.items.map(x=>({
          drillId:x.drillId,sets:Number(x.sets),quantity:Number(x.quantity),unit:x.unit,side:x.side||'total'
        }))};
        if(!validCustomPlan(plan))return;
        const list=loadCustomPlans().filter(p=>p.id!==plan.id);
        list.push(plan);saveCustomPlans(list);d.close();
        // Refresh the Muay Thai view by triggering a harmless custom event or clicking current nav tab
        root.document.querySelector('[data-tab="plans"].active')?.click?.();
        root.dispatchEvent(new CustomEvent('forja:muay-plans-changed'));
      }
    });
    d.addEventListener('close',()=>{d.remove();if(invoker?.isConnected)invoker.focus({preventScroll:true});},{once:true});
    document.body.appendChild(d);paint();
    if(typeof d.showModal==='function'){d.showModal();return true;}
    d.remove();return false;
  }
  function bindBuilderDelegation(){
    if(!root.document||root.__forjaMuayBuilderBound)return;
    root.__forjaMuayBuilderBound=true;
    root.document.addEventListener('click',e=>{
      const btn=e.target.closest('[data-muay-builder]');if(!btn)return;
      const mode=btn.dataset.muayBuilder,id=btn.dataset.planId;
      if(mode==='open'){openCustomPlanBuilder(null,btn);return;}
      if(mode==='hybrid'){openHybridBuilder(btn);return;}
      if(mode==='edit'){openCustomPlanBuilder(id,btn);return;}
      if(mode==='delete'){
        if(typeof root.confirm==='function'&&!root.confirm('Excluir esta ficha personalizada?'))return;
        deleteCustomPlan(id);
        btn.closest('[data-custom-home-plan]')?.remove();
        return;
      }
      if(mode==='start'){
        setActiveCustomPlan(id);
        const startHome=root.document.querySelector('[data-action="muay-start"][data-place="casa"]');
        if(startHome)startHome.click();
      }
    });
  }
  bindBuilderDelegation();
  const normGuideText=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const uiPairIco=(slug,size=30)=>'<span class="ui-pair-ico" style="--ui-ico-sz:'+size+'px" aria-hidden="true"><img class="ui-ico-dark" src="./assets/brand/ui-'+slug+'-dark.webp" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async"><img class="ui-ico-light" src="./assets/brand/ui-'+slug+'-light.webp" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async"></span>';
  let guideLimit=4,guideQuery='';
  function syncVisualGallery(rootEl){
    const box=rootEl?.closest?.('.muay-available-visuals')||rootEl;
    if(!box)return;
    const items=[...box.querySelectorAll('.muay-visual-gallery > li[data-guide-name]')];
    if(!items.length)return;
    const q=normGuideText(guideQuery.trim());
    let matched=0,shown=0;
    items.forEach(li=>{
      const ok=!q||normGuideText(li.dataset.guideName).includes(q);
      if(ok){
        matched++;
        const show=q?true:matched<=guideLimit;
        li.hidden=!show;
        if(show)shown++;
      }else{
        li.hidden=true;
      }
    });
    const countEl=box.querySelector('[data-muay-guide-count]');
    if(countEl)countEl.textContent=q?matched+' encontrado(s)':'Mostrando '+shown+' de '+items.length+' movimentos';
    const emptyEl=box.querySelector('[data-muay-guide-empty]');
    if(emptyEl)emptyEl.hidden=matched>0;
    const actions=box.querySelector('[data-muay-guide-actions]');
    if(actions)actions.hidden=Boolean(q)||items.length<=4;
    const moreBtn=box.querySelector('[data-muay-guide-more]');
    if(moreBtn)moreBtn.hidden=guideLimit>=items.length;
    const allBtn=box.querySelector('[data-muay-guide-all]');
    if(allBtn)allBtn.textContent=guideLimit>=items.length?'Recolher para 4':'Ver todos ('+items.length+')';
  }
  function renderAvailableVisuals(){
    const visual=visualGuide(),rows=(visual?.ids||[]).map(homeDrill).filter(Boolean);
    if(!rows.length)return '';
    const q=normGuideText(guideQuery.trim());
    let matched=0,shown=0;
    const listHtml=rows.map(row=>{
      const searchText=row.name+' '+(row.focus||'')+' '+(row.cue||'');
      const ok=!q||normGuideText(searchText).includes(q);
      let isHidden=true;
      if(ok){matched++;const show=q?true:matched<=guideLimit;isHidden=!show;if(show)shown++;}
      return '<li data-guide-name="'+esc(searchText)+'"'+(isHidden?' hidden':'')+'>'+visual.thumbnail(row,true)+'<span>'+esc(row.name)+'</span></li>';
    }).join('');
    const searchIco='<svg class="muay-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    return '<details class="muay-home-focus muay-available-visuals"><summary><span class="muay-guides-head">'+uiPairIco('guias-visuais',32)+'<span><strong>Guias visuais disponíveis</strong><small>'+rows.length+' movimentos · busca rápida</small></span></span>'+muayIcon('chevron')+'</summary>'+
      '<div class="muay-guides-body"><label class="muay-guide-search">'+searchIco+'<input type="search" data-muay-guide-search value="'+esc(guideQuery)+'" placeholder="Buscar movimento (ex.: jab, chute, teep…)" autocomplete="off" aria-label="Buscar movimento nos guias visuais"></label>'+
      '<div class="muay-guide-meta-row"><span data-muay-guide-count>'+(q?matched+' encontrado(s)':'Mostrando '+shown+' de '+rows.length+' movimentos')+'</span></div>'+
      '<ul class="muay-home-preview muay-visual-gallery">'+listHtml+'<li class="muay-guide-empty" data-muay-guide-empty'+(matched?' hidden':'')+'>Nenhum movimento encontrado.</li></ul>'+
      '<div class="muay-guide-actions" data-muay-guide-actions'+(q||rows.length<=4?' hidden':'')+'><button type="button" class="secondary small-button" data-muay-guide-more'+(guideLimit>=rows.length?' hidden':'')+'>Mostrar mais 4</button><button type="button" class="secondary small-button" data-muay-guide-all>'+(guideLimit>=rows.length?'Recolher para 4':'Ver todos ('+rows.length+')')+'</button></div></div></details>';
  }
  function renderHomeChoices(){
    const visual=visualGuide();
    return '<section class="card muay-home-choices" aria-labelledby="muay-home-title">'+
      '<div class="muay-section-head"><div><h2 id="muay-home-title" class="section-title">Treinos guiados em casa</h2>'+
      '<p class="small muted">Escolha o foco que quiser, quando quiser. Sem dias fixos, ordem obrigatória ou meta de frequência.</p></div></div>'+
      '<div class="muay-home-plan-list">'+HOME_PLANS.map(p=>{
        const previewThumbs=p.items.map(([id])=>visual?.get?.(id)?.frames?.at(-1)?.src).filter(Boolean).slice(0,3);
        const uniqueThumbs=[...new Set(previewThumbs)];
        return '<details class="muay-home-plan muay-plan-'+esc(p.id)+'" data-home-plan="'+p.id+'">'+
          '<summary><div class="muay-plan-summary-main"><span class="muay-plan-badge" aria-hidden="true">'+muayIcon(p.id)+'</span>'+
          '<div class="muay-plan-summary-copy"><strong>'+esc(p.title)+'</strong>'+
          '<div class="muay-plan-meta"><span class="muay-meta-chip">'+muayIcon('clock')+esc(p.time)+'</span>'+
          '<span class="muay-meta-chip">'+p.items.length+' exerc.</span></div>'+
          '<small>'+esc(p.intensity)+'</small></div></div>'+
          '<span class="muay-plan-side">'+(uniqueThumbs.length?'<span class="muay-plan-thumbs" aria-hidden="true">'+uniqueThumbs.map(src=>'<img src="'+esc(src)+'" alt="" width="28" height="28" loading="lazy" decoding="async">').join('')+'</span>':'')+muayIcon('chevron')+'</span></summary>'+
          '<div class="muay-plan-body"><p class="small muted muay-plan-desc">'+esc(p.description)+'</p>'+
          '<ul class="muay-home-preview">'+p.items.map(([id])=>{
            const row=homePrescription(p.id,id);
            return '<li>'+(visual?.thumbnail(row,true)||'<span class="muay-mini-fallback" aria-hidden="true">'+muayIcon(row.focus)+'</span>')+'<span>'+esc(row.name)+'</span>'+doseChips(row)+'</li>';
          }).join('')+'</ul><p class="tiny muted muay-plan-rest">'+muayIcon('clock')+'<span>'+esc(p.rest)+'</span></p>'+
          '<button type="button" class="primary full muay-plan-start-btn" data-action="muay-home-start" data-plan="'+p.id+'">'+muayIcon('play')+'<span>Iniciar '+esc(p.title)+'</span></button></div></details>';
      }).join('')+'</div>'+renderCustomPlansSection()+renderAvailableVisuals()+
      '<p class="tiny muted muay-home-safety">Sem equipamentos obrigatórios. Se houver dor ou fadiga alta, reduza, adapte ou descanse.</p></section>';
  }
  const FREE_BAG_STRIKE_KEY=Object.freeze({
    Jab:'jab',Direto:'direto',Cruzado:'cruzado',Gancho:'cruzado',Upper:'upper',
    'Low Kick':'chute_d','Chute circular':'chute_d',Teep:'teep',Joelhada:'joelho_d',Cotovelada:'cotovelo'
  });
  const DRILL_STRIKE_KEY=Object.freeze({
    'jumping-jacks':'polichinelo',
    jab:'jab',cross:'direto','jab-cross':'direto',hook:'cruzado',
    'round-kick':'chute_d','slow-kick':'chute_d',teep:'teep','teep-hold':'teep','teep-time':'teep',
    knees:'joelho_d','knee-time':'joelho_d','knee-hold':'joelho_d',elbow:'cotovelo',check:'bloqueio',
    'punch-time':'direto','bag-jab-cross':'direto','bag-kicks':'chute_d','bag-teep':'teep','bag-knees':'joelho_d'
  });
  function strikeBadgeHtml(key,size=30,withPlus=false,cls=''){
    const media=STRIKE_MEDIA[key];
    if(!media)return '';
    if(key==='polichinelo')return ['light','dark'].map(theme=>'<img class="muay-theme-ico is-theme-'+theme+' muay-jack" src="./assets/muay/subtabs/muay-polichinelo-'+theme+'.webp" width="'+size+'" height="'+size+'" alt="">').join('')
    const img='<img class="muay-strike-thumb muay-strike-icon'+(media.mirror?' is-mirror':'')+(cls?' '+cls:'')+'" src="'+media.img+'" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async">';
    return withPlus?'<span class="muay-strike-wrap">'+img+'<span class="muay-strike-plus" aria-hidden="true">+</span></span>':img;
  }
  function homeDrillCard(d,row){
    const loggedItem=d.activities.find(a=>a.homeDrillId===row.id);
    const logged=Boolean(loggedItem);
    const thumb=visualGuide()?.thumbnail(row)||'';
    const strikeKey=DRILL_STRIKE_KEY[row.id];
    const fallback=!thumb&&strikeKey&&STRIKE_MEDIA[strikeKey]
      ?'<span class="muay-drill-fallback muay-drill-strike-fallback" aria-hidden="true">'+strikeBadgeHtml(strikeKey,38,false,'is-drill')+'</span>'
      :'<span class="muay-drill-fallback" aria-hidden="true">'+muayIcon(row.focus)+'</span>';
    return '<div class="muay-home-drill'+(logged?' is-logged':'')+'" data-home-drill="'+esc(row.id)+'">'+
      '<div class="muay-home-visual-row'+(thumb?'':' no-visual')+'">'+
      (thumb||fallback)+
      '<div class="muay-home-visual-info"><div class="muay-drill-title-row"><strong>'+esc(row.name)+'</strong>'+
      (logged?'<span class="muay-done-pill">'+muayIcon('check')+'Feito</span>':'')+'</div>'+
      doseChips(row,logged)+'<p>'+esc(row.cue)+'</p></div></div>'+
      (logged?'<div class="muay-home-logged-row"><span class="muay-home-logged">Incluído no registro</span>'+doseChips(loggedItem,true)+'</div>':
        '<div class="muay-home-drill-actions"><button type="button" class="secondary small-button muay-btn-done" data-action="muay-home-log" data-drill="'+esc(row.id)+'" data-complete="yes">'+muayIcon('check')+'<span>Fiz a dose</span></button>'+
        '<button type="button" class="ghost small-button muay-btn-custom" data-action="muay-home-log" data-drill="'+esc(row.id)+'" data-complete="no">'+muayIcon('edit')+'<span>Outro volume</span></button></div>')+'</div>';
  }
  // Persistent active category for flat side-by-side Muay home tiles (null = all collapsed).
  const OPEN_DETAILS = new Set();
  let activeHomeCat = null;
  const HOME_CAT_SHORT = Object.freeze({
    freebag:'Saco', mechanics:'Golpes', posture:'Guarda', footwork:'Passos',
    balance:'Equil.', core:'Core', endurance:'Resist.', mobility:'Mobil.'
  });
  // Optional technical patterns, never automatic prescriptions.
  const bagPatterns=[['Jab','Direto','Gancho'],['Jab','Jab','Direto','Low Kick'],['Jab','Direto','Joelhada']]
  function bagIdeas(){
    let previous
    for(const s of sortedSessions(liveMuayRef?.sessions||[])){
      previous=s.activities.findLast(a=>a.bagStrikes?.length)
      if(previous)break
    }
    const options=bagPatterns.map((seq,i)=>({seq,title:['Boxe','Final com chute','Final com joelhada'][i]}))
    if(previous)options.unshift({seq:previous.bagStrikes,title:'Última registrada'})
    return options.filter((x,i,all)=>all.findIndex(y=>y.seq.join('|')===x.seq.join('|'))===i)
  }
  const freshBag=()=>({sets:3,minutes:3,stance:'normal',strikes:[]})
  let freeBagState=freshBag(),bagOwner=null
  function clearBag(){freeBagState=freshBag()}
  function pendingBag(){
    if(!integer(freeBagState.sets,1,30)||!decimal(freeBagState.minutes,0.5,90))return null
    return buildFreeBagActivity()
  }
  let liveMuayRef = null;
  function buildFreeBagActivity(cfg = freeBagState){
    const strikes = Array.isArray(cfg.strikes) ? cfg.strikes.filter(s => FREE_BAG_STRIKES.includes(s)).slice(0, 12) : [];
    const sets = integer(cfg.sets, 1, 30) ? Number(cfg.sets) : 3;
    const minutes = decimal(cfg.minutes, 0.5, 90) ? Number(cfg.minutes) : 3;
    const stance = Object.hasOwn(STANCES, cfg.stance) ? cfg.stance : 'normal';
    const seq = strikes.length ? strikes.join(' → ') : 'Livre';
    const name = ('Saco livre · ' + seq).slice(0, 100);
    return {
      ...activity(name, 'min', { category: 'combination', quantity: minutes }),
      sets,bagStrikes:strikes,
      ...(stance !== 'normal' ? { stance } : {})
    };
  }
  function bindInteractiveDelegation(){
    if(!root.document||root.__forjaMuayInteractiveBound)return;
    root.__forjaMuayInteractiveBound=true;
    // #1 Preserve open state of catalog, focus tabs and free bag fold across app.js re-renders.
    root.document.addEventListener('toggle',e=>{
      const el=e.target;
      if(!(el instanceof Element))return;
      const key=el.getAttribute('data-muay-fold');
      if(!key)return;
      if(el.hasAttribute('open'))OPEN_DETAILS.add(key);
      else OPEN_DETAILS.delete(key);
    },true);
    root.document.addEventListener('input',e=>{
      const search=e.target.closest?.('[data-muay-guide-search]');
      if(!search)return;
      guideQuery=search.value||'';
      syncVisualGallery(search);
    });
    // #4 Base trocada (Destra + Canhota) toggle & live quantity sync
    root.document.addEventListener('click',e=>{
      const moreGuides=e.target.closest?.('[data-muay-guide-more]');
      if(moreGuides){
        const box=moreGuides.closest('.muay-available-visuals');
        const total=box?.querySelectorAll('.muay-visual-gallery > li[data-guide-name]').length||0;
        guideLimit=Math.min(total,guideLimit+4);
        syncVisualGallery(box);
        return;
      }
      const allGuides=e.target.closest?.('[data-muay-guide-all]');
      if(allGuides){
        const box=allGuides.closest('.muay-available-visuals');
        const total=box?.querySelectorAll('.muay-visual-gallery > li[data-guide-name]').length||0;
        guideLimit=guideLimit>=total?4:total;
        syncVisualGallery(box);
        return;
      }
      // Flat side-by-side category tile toggle (expand on demand, collapse/switch with Motion)
      const catBtn=e.target.closest?.('[data-muay-cat-toggle]');
      if(catBtn){
        const key=catBtn.getAttribute('data-muay-cat-toggle');
        const next=activeHomeCat===key?null:key;
        activeHomeCat=next;
        const shelf=catBtn.closest('.muay-cat-shelf');
        if(shelf){
          shelf.querySelectorAll('[data-muay-cat-toggle]').forEach(b=>{
            const isAct=b.getAttribute('data-muay-cat-toggle')===next;
            b.classList.toggle('is-open',isAct);
            b.setAttribute('aria-expanded',String(isAct));
          });
          shelf.querySelectorAll('[data-muay-cat-panel]').forEach(p=>{
            const show=p.getAttribute('data-muay-cat-panel')===next;
            p.hidden=!show;
            if(show){
              p.classList.remove('is-entering');
              void p.offsetWidth;
              p.classList.add('is-entering');
            }
          });
        }
        return;
      }
      const closeCat=e.target.closest?.('[data-muay-cat-close]');
      if(closeCat){
        activeHomeCat=null;
        const shelf=closeCat.closest('.muay-cat-shelf');
        if(shelf){
          shelf.querySelectorAll('[data-muay-cat-toggle]').forEach(b=>{
            b.classList.remove('is-open');b.setAttribute('aria-expanded','false');
          });
          shelf.querySelectorAll('[data-muay-cat-panel]').forEach(p=>{p.hidden=true;});
        }
        return;
      }
      const stBtn=e.target.closest?.('[data-muay-stance-toggle]');
      if(stBtn){
        const id=stBtn.getAttribute('data-muay-stance-toggle');
        const row=liveMuayRef?.draft?.activities?.find(a=>a.id===id);
        if(!row)return;
        const turningOn=row.stance!=='trocada';
        row.stance=turningOn?'trocada':'normal';
        if(turningOn){
          const half=row.quantity!==''&&row.quantity!=null?Math.max(0,Math.round(Number(row.quantity)/2*10)/10):'';
          if(row.orthoQty==null||row.orthoQty==='')row.orthoQty=half;
          if(row.southpawQty==null||row.southpawQty==='')row.southpawQty=half;
        }
        const card=stBtn.closest('[data-muay-activity]');
        if(card){
          card.classList.toggle('is-stance-mode',turningOn);
          stBtn.classList.toggle('is-active',turningOn);
          stBtn.setAttribute('aria-pressed',String(turningOn));
          const inputs=card.querySelector('.muay-act-inputs');
          if(inputs)inputs.classList.toggle('is-three',turningOn);
          const singleQty=card.querySelector('.muay-qty-single');
          if(singleQty)singleQty.hidden=turningOn;
          const meta=card.querySelector('.muay-act-meta');
          const tot=(Number(row.orthoQty)||0)+(Number(row.southpawQty)||0);
          if(meta){
            const existingChip=meta.querySelector('.is-stance');
            if(turningOn&&!existingChip)meta.insertAdjacentHTML('beforeend','<span class="muay-meta-chip is-stance">Base trocada'+(tot>0?' · '+tot:'')+'</span>');
            else if(!turningOn&&existingChip)existingChip.remove();
          }
          card.querySelectorAll('.muay-stance-field').forEach(el=>el.remove());
          card.querySelector('.muay-stance-summary')?.remove();
          if(turningOn&&inputs){
            inputs.insertAdjacentHTML('beforeend',
              '<div class="muay-act-field muay-stance-field"><label for="muay-ortho-'+esc(row.id)+'"><span>Destra</span></label>'+
              '<input id="muay-ortho-'+esc(row.id)+'" type="number" min="0" max="3000" step="any" inputmode="decimal" placeholder="10" data-muay-activity-id="'+esc(row.id)+'" data-muay-stance-qty="ortho" value="'+esc(row.orthoQty??'')+'"/></div>'+
              '<div class="muay-act-field muay-stance-field"><label for="muay-south-'+esc(row.id)+'"><span>Canhota</span></label>'+
              '<input id="muay-south-'+esc(row.id)+'" type="number" min="0" max="3000" step="any" inputmode="decimal" placeholder="10" data-muay-activity-id="'+esc(row.id)+'" data-muay-stance-qty="southpaw" value="'+esc(row.southpawQty??'')+'"/></div>');
            inputs.insertAdjacentHTML('afterend','<div class="muay-stance-summary"><span class="muay-stance-total" data-stance-total>'+(tot>0?'Total: '+tot:'Informe Destra e Canhota')+'</span></div>');
            card.querySelector('[data-muay-stance-qty="ortho"]')?.focus({preventScroll:true});
          }
          const qtyInput=card.querySelector('[data-muay-prop="quantity"]');
          if(qtyInput){qtyInput.dispatchEvent(new Event('input',{bubbles:true}));}
        }
        return;
      }
      // #6 Treino no saco livre controls
      const fbBtn=e.target.closest?.('[data-freebag-action]');
      if(fbBtn){
        const act=fbBtn.getAttribute('data-freebag-action');
        if(act==='add-strike'){
          const s=fbBtn.getAttribute('data-strike');
          if(s&&FREE_BAG_STRIKES.includes(s)&&freeBagState.strikes.length<12)freeBagState.strikes.push(s);
          refreshFreeBagPreview();return;
        }
        if(act==='undo'){freeBagState.strikes.pop();refreshFreeBagPreview();return;}
        if(act==='clear'){freeBagState.strikes=[];refreshFreeBagPreview();return;}
        if(act==='stance'){freeBagState.stance=fbBtn.getAttribute('data-value')||'normal';refreshFreeBagPreview();return;}
        if(act==='suggest'&&!freeBagState.strikes.length){
          const seq=bagIdeas()[Number(fbBtn.dataset.pattern)]?.seq
          if(seq){freeBagState.strikes=[...seq];fbBtn.closest('details').open=false;refreshFreeBagPreview()}

        }
      }
    });
    root.document.addEventListener('input',e=>{
      const el=e.target;
      if(!(el instanceof Element))return;
      const fbField=el.getAttribute('data-freebag-field');
      if(fbField==='sets'){freeBagState.sets=el.value;refreshFreeBagPreview();return;}
      if(fbField==='minutes'){freeBagState.minutes=el.value;refreshFreeBagPreview();return;}
      // #5 Post-workout sliders (effort 1-10 & leg fatigue 0-2)
      const sliderKind=el.getAttribute('data-muay-slider');
      if(sliderKind==='intensity'){
        const v=Number(el.value);
        if(liveMuayRef?.draft)liveMuayRef.draft.intensity=String(v);
        const lbl=el.closest('.muay-slider-block')?.querySelector('[data-slider-label]');
        if(lbl)lbl.textContent=effortLabel(v);
        return;
      }
      if(sliderKind==='fatigue'){
        const map=['normal','moderada','alta'];
        const key=map[Number(el.value)]||'normal';
        if(liveMuayRef?.draft)liveMuayRef.draft.fatigue=key;
        const lbl=el.closest('.muay-slider-block')?.querySelector('[data-slider-label]');
        if(lbl)lbl.textContent=fatigueLabels[key]||'Normal';
        return;
      }
      const sideKind=el.getAttribute('data-muay-stance-qty');
      if(sideKind){
        const id=el.getAttribute('data-muay-activity-id');
        const row=liveMuayRef?.draft?.activities?.find(a=>a.id===id);
        if(!row)return;
        row.stance='trocada';
        if(sideKind==='ortho')row.orthoQty=el.value;
        else row.southpawQty=el.value;
        const o=Number(row.orthoQty)||0,s=Number(row.southpawQty)||0;
        const total=Math.round((o+s)*10)/10;
        const card=el.closest('[data-muay-activity]');
        const qtyInput=card?.querySelector('[data-muay-prop="quantity"]');
        const badge=card?.querySelector('[data-stance-total]');
        if(badge)badge.textContent=total>0?'Total: '+total:'';
        if(qtyInput&&total>0){
          row.quantity=total;
          qtyInput.value=String(total);
          qtyInput.dispatchEvent(new Event('input',{bubbles:true}));
        }
      }
    });
  }
  function refreshFreeBagPreview(){
    const box=root.document?.querySelector('[data-freebag-preview]');
    if(box){
      const seq=freeBagState.strikes.length?freeBagState.strikes.join(' → '):'Toque nos golpes abaixo';
      box.textContent=(freeBagState.sets||'?')+' × '+(freeBagState.minutes||'?')+' min · '+seq;
    }
    root.document?.querySelectorAll('[data-freebag-action="stance"]').forEach(b=>{
      const sel=b.getAttribute('data-value')===freeBagState.stance;
      b.classList.toggle('is-selected',sel);b.setAttribute('aria-pressed',String(sel));
    });
    const undo=root.document?.querySelector('[data-freebag-action="undo"]');
    const clr=root.document?.querySelector('[data-freebag-action="clear"]');
    const suggestions=root.document?.querySelector('[data-bag-patterns]')
    if(suggestions)suggestions.hidden=Boolean(freeBagState.strikes.length)
    if(undo)undo.disabled=!freeBagState.strikes.length;
    if(clr)clr.disabled=!freeBagState.strikes.length;
  }
  function effortLabel(n){
    const v=Number(n);
    if(!v)return 'Não informado';
    if(v<=3)return v+'/10 · Leve';
    if(v<=6)return v+'/10 · Moderado';
    if(v<=8)return v+'/10 · Forte';
    return v+'/10 · Muito forte';
  }
  function fatigueIndex(f){return f==='alta'?2:(f==='moderada'?1:0);}
  function renderFreeBagBody(){
    const seq=freeBagState.strikes.length?freeBagState.strikes.join(' → '):'Toque nos golpes abaixo';
    return '<div class="muay-freebag-body">'+
      '<div class="muay-freebag-preview-box"><span class="tiny muted">SEQUÊNCIA</span><strong data-freebag-preview>'+esc((freeBagState.sets||3)+' × '+(freeBagState.minutes||3)+' min · '+seq)+'</strong></div>'+
      '<div class="muay-freebag-num-row">'+
      '<label class="muay-b-field" title="Séries / Rounds">'+muayIcon('seriesFeitas')+'<input type="number" min="1" max="30" step="1" inputmode="numeric" data-freebag-field="sets" value="'+esc(freeBagState.sets)+'" aria-label="Séries ou rounds"></label>'+
      '<label class="muay-b-field" title="Minutos por round">'+muayIcon('clock')+'<input type="number" min="0.5" max="90" step="any" inputmode="decimal" data-freebag-field="minutes" value="'+esc(freeBagState.minutes)+'" aria-label="Minutos por round"></label>'+
      '</div>'+
      '<div class="muay-b-filters muay-b-filters-2" role="group" aria-label="Base no saco">'+
      [['normal','Base padrão'],['trocada','Base trocada']].map(([val,lbl])=>
        '<button type="button" class="muay-b-chip'+(freeBagState.stance===val?' is-selected':'')+'" data-freebag-action="stance" data-value="'+val+'" aria-pressed="'+(freeBagState.stance===val)+'">'+esc(lbl)+'</button>'
      ).join('')+'</div>'+
      '<details data-bag-patterns'+(freeBagState.strikes.length?' hidden':'')+'><summary>'+muayIcon('list')+' Sugestões de sequência</summary>'+
      bagIdeas().map(({seq,title},i)=>'<button type="button" class="ghost" data-freebag-action="suggest" data-pattern="'+i+'"><small>'+esc(title)+'</small>'+esc(seq.join(' → '))+'</button>').join('')+'</details>'+
      '<div class="muay-freebag-strikes" role="group" aria-label="Adicionar golpe">'+
      FREE_BAG_STRIKES.map(s=>{
        const badge=strikeBadgeHtml(FREE_BAG_STRIKE_KEY[s],24,true,'is-chip');
        return '<button type="button" class="muay-freebag-strike'+(badge?' has-icon':'')+'" data-freebag-action="add-strike" data-strike="'+esc(s)+'" aria-label="Acrescentar '+esc(s)+'">'+(badge?badge:'+ ')+'<span>'+esc(s)+'</span></button>';
      }).join('')+
      '</div>'+
      '<div class="muay-freebag-actions">'+
      '<button type="button" class="ghost small-button" data-freebag-action="undo"'+(!freeBagState.strikes.length?' disabled':'')+'>Desfazer</button>'+
      '<button type="button" class="ghost small-button" data-freebag-action="clear"'+(!freeBagState.strikes.length?' disabled':'')+'>Limpar</button>'+
      '<button type="button" class="primary small-button" data-freebag-action="commit" data-action="muay-bag-add">'+muayIcon('plus')+'<span>Adicionar</span></button>'+
      '</div></div>';
  }
  bindInteractiveDelegation();

  function renderHomeGuidance(d){
    if(d.place!=='casa')return '';
    const plan=homePlan(d.homePlanId);
    const customPlan=!plan?getActiveCustomPlan():null;
    const included=new Set(plan?plan.items.map(x=>x[0]):(customPlan?customPlan.items.map(x=>x.drillId):[]));
    const guidedRows=plan?plan.items.map(([id])=>homePrescription(plan.id,id)):(customPlan?customPlan.items.map(it=>customPlanRow(customPlan.id,it)).filter(Boolean):[]);
    const doneInPlan=guidedRows.filter(r=>d.activities.some(a=>a.homeDrillId===r.id)).length;
    const totalInPlan=guidedRows.length;
    const pct=totalInPlan?Math.round((doneInPlan/totalInPlan)*100):0;
    const guidedTitle=plan?plan.title:(customPlan?customPlan.title:'');
    const guidedIcon=plan?plan.id:(customPlan?.icon||'mechanics');
    const categories=[
      {key:'freebag',icon:'bag',short:HOME_CAT_SHORT.freebag,title:'Treino no saco livre',countLabel:'Seq.',hasDone:false,doneSummary:'',body:renderFreeBagBody()},
      ...Object.entries(HOME_FOCUS).map(([focus,label])=>{
        const items=HOME_DRILLS.filter(row=>row.focus===focus&&!included.has(row.id));
        if(!items.length)return null;
        const doneItems=items.filter(row=>d.activities.some(a=>a.homeDrillId===row.id));
        const doneSummary=doneItems.length?'<small class="muay-focus-done-summary">✓ '+esc(doneItems.slice(0,2).map(x=>x.name).join(', ')+(doneItems.length>2?' +'+(doneItems.length-2):''))+'</small>':'';
        return {
          key:focus,icon:focus,short:HOME_CAT_SHORT[focus]||label,title:label,
          countLabel:doneItems.length?doneItems.length+'/'+items.length:String(items.length),
          hasDone:doneItems.length>0,doneSummary,
          body:'<div class="muay-flat-drill-list">'+items.map(row=>homeDrillCard(d,row)).join('')+'</div>'
        };
      }).filter(Boolean)
    ];
    const tiles='<div class="muay-cat-grid" role="group" aria-label="Escolher categoria de exercícios">'+
      categories.map(cat=>{
        const open=activeHomeCat===cat.key;
        return '<button type="button" class="muay-cat-tile'+(open?' is-open':'')+(cat.hasDone?' has-done':'')+'" data-muay-cat-toggle="'+esc(cat.key)+'" aria-expanded="'+open+'" aria-controls="muay-cat-panel-'+esc(cat.key)+'" aria-label="'+esc(cat.title)+' ('+esc(cat.countLabel)+')">'+
          '<span class="muay-cat-tile-top">'+subtabIcon(cat.icon,32)+'<span class="muay-cat-tile-count'+(cat.hasDone?' has-done':'')+'">'+esc(cat.countLabel)+'</span></span>'+
          '<span class="muay-cat-tile-bottom"><span class="muay-cat-tile-lbl">'+esc(cat.short)+'</span><span class="muay-cat-tile-exp" aria-hidden="true">'+muayIcon('motionChevron')+'</span></span>'+
          '</button>';
      }).join('')+'</div>';
    const panels=categories.map(cat=>{
      const open=activeHomeCat===cat.key;
      return '<div id="muay-cat-panel-'+esc(cat.key)+'" class="muay-cat-panel" data-muay-cat-panel="'+esc(cat.key)+'" role="region" aria-label="'+esc(cat.title)+'"'+(open?'':' hidden')+'>'+
        '<div class="muay-cat-panel-head"><div class="muay-cat-panel-title">'+subtabIcon(cat.icon,26)+'<div><strong>'+esc(cat.title)+'</strong>'+cat.doneSummary+'</div></div>'+
        '<button type="button" class="ghost small-button muay-cat-close-btn" data-muay-cat-close aria-label="Recolher '+esc(cat.title)+'">Recolher ✕</button></div>'+
        cat.body+'</div>';
    }).join('');
    return ((plan||customPlan)?'<section class="card muay-home-guided" aria-label="Ficha guiada em casa">'+
      '<div class="muay-guided-head"><span class="muay-plan-badge'+(customPlan?' is-custom':'')+'" aria-hidden="true">'+muayIcon(guidedIcon)+'</span>'+
      '<div class="muay-guided-copy"><h2 class="section-title">'+esc(guidedTitle)+'</h2>'+
      '<div class="muay-plan-meta">'+(plan?'<span class="muay-meta-chip">'+muayIcon('clock')+esc(plan.time)+'</span><span class="muay-meta-chip">'+esc(plan.intensity)+'</span>':'<span class="muay-meta-chip muay-meta-custom">Sua ficha</span><span class="muay-meta-chip">'+totalInPlan+' exerc.</span>')+'</div></div></div>'+
      '<div class="muay-progress-wrap" aria-label="Progresso da ficha">'+
      '<div class="muay-progress-row"><span>'+doneInPlan+' de '+totalInPlan+' exercício(s) registrados</span><strong class="'+(doneInPlan===totalInPlan&&totalInPlan>0?'is-complete':'')+'">'+pct+'%</strong></div>'+
      '<div class="muay-progress-track" role="progressbar" aria-valuenow="'+doneInPlan+'" aria-valuemin="0" aria-valuemax="'+totalInPlan+'"><div class="muay-progress-fill'+(doneInPlan===totalInPlan&&totalInPlan>0?' is-complete':'')+'" style="width:'+pct+'%"></div></div></div>'+
      (plan?'<p class="small muay-guided-rest">'+muayIcon('clock')+'<span>'+esc(plan.rest)+'</span></p>':'')+
      '<p class="tiny muted muay-guided-note">As doses abaixo são sugestões. Registre somente o que realizou; não é necessário completar toda a ficha.</p>'+
      '<div class="muay-guided-list">'+guidedRows.map(row=>homeDrillCard(d,row)).join('')+'</div></section>':'')+
      '<section class="muay-cat-shelf" aria-label="Categorias de exercícios em casa">'+
      '<div class="muay-cat-shelf-head"><h2 class="section-title">Exercícios em casa</h2><small class="muted">Toque para expandir</small></div>'+
      tiles+panels+'</section>';
  }
  function homeProgress(sessions,today,days=30){
    days=[7,30,90].includes(Number(days))?Number(days):30;
    const seen=new Set(),byPlan=Object.fromEntries(HOME_PLANS.map(p=>[p.id,{sessions:0,lastDay:null,quality:null}])),
      byFocus=Object.fromEntries(Object.keys(HOME_FOCUS).map(key=>[key,{sessions:0,activities:0}])),byDrill={};
    let sessionCount=0;
    for(const session of sortedSessions(Array.isArray(sessions)?sessions:[])){
      if(!dateOk(today)||!dateOk(session.day)||session.place!=='casa'||seen.has(session.id))continue;
      const age=(Date.parse(today+'T12:00:00Z')-Date.parse(session.day+'T12:00:00Z'))/86400000;
      if(age<0||age>=days)continue;seen.add(session.id);
      const rows=(session.activities||[]).filter(a=>homeDrill(a.homeDrillId)&&Number(a.quantity)>0&&Number(a.sets)>0);
      if(!rows.length)continue;sessionCount++;
      if(Object.hasOwn(byPlan,session.homePlanId)){
        const p=byPlan[session.homePlanId];p.sessions++;
        if(!p.lastDay){p.lastDay=session.day;p.quality=session.homeQuality??null;}
      }
      const focuses=new Set();
      for(const a of rows){
        const drill=homeDrill(a.homeDrillId),focus=byFocus[drill.focus];focus.activities++;focuses.add(drill.focus);
        if(!byDrill[drill.id])byDrill[drill.id]={day:session.day,sets:a.sets,quantity:a.quantity,unit:a.unit,side:a.side};
      }
      for(const focus of focuses)byFocus[focus].sessions++;
    }
    return {days,sessionCount,byPlan,byFocus,byDrill};
  }
  function renderHomeProgress(sessions,today,days=30){
    const model=homeProgress(sessions,today,days);
    return '<section id="evo-muay-home" class="evo-section muay-home-progress" aria-label="Muay Thai em casa: evolução">'+
      '<div class="evo-card-heading"><div><h2>Muay Thai em casa</h2></div></div>'+
      '<div class="evo-periods" role="group" aria-label="Período de Muay Thai em casa">'+[7,30,90].map(n=>'<button type="button" data-action="evo-period" data-kind="muayHome" data-days="'+n+'" aria-pressed="'+(n===model.days)+'" class="'+(n===model.days?'is-selected':'')+'">'+n+' dias</button>').join('')+'</div>'+
      (model.sessionCount?'<p class="small muted">'+model.sessionCount+' sessão(ões) no período</p>'+
       '<div class="muay-home-progress-list">'+Object.entries(HOME_FOCUS).map(([id,title])=>'<div><strong>'+esc(title)+'</strong><span>'+model.byFocus[id].sessions+'</span></div>').join('')+'</div>'+
       '<details><summary>Última prática por ficha</summary>'+HOME_PLANS.map(p=>{const data=model.byPlan[p.id];return '<p class="small">'+esc(p.title)+': '+(data.lastDay?dateBR(data.lastDay)+(data.quality!=null?' · '+data.quality+'/5':''):'—')+'</p>';}).join('')+'</details>'+
       '<details><summary>Último volume por exercício</summary>'+Object.entries(model.byDrill).map(([id,row])=>'<p class="small">'+esc(homeDrill(id).name)+' · '+esc(volumeText(row))+' · '+dateBR(row.day)+'</p>').join('')+'</details>':
       '<div class="forja-empty-emblem-row">'+muayEmblem('muayCasa',46,'forja-empty-emblem')+'<p class="evo-empty">Sem treinos em casa registrados neste período.</p></div>')+
      '</section>';
  }
  function renderEditor(d){
    const featured=new Set([6,7,8,0]);
    const isHome=d.place==='casa';
    const hasHomePlan=isHome&&Boolean(homePlan(d.homePlanId));
    const effortVal=Number(d.intensity)||5;
    const fatVal=fatigueIndex(d.fatigue);
    const homeQuickCard='<details class="card muay-fast-card muay-post-workout" data-muay-fold="postworkout"'+(OPEN_DETAILS.has('postworkout')?' open':'')+'>'+
      '<summary class="muay-post-summary"><div><strong id="muay-quick-title">Pós-treino (opcional)</strong>'+
      '<small>Avalie esforço, fadiga, duração e joelho ao encerrar.</small></div>'+muayIcon('chevron')+'</summary>'+
      '<div class="muay-post-body">'+
      '<div class="muay-slider-block"><div class="muay-slider-head"><label for="muay-effort-slider">Esforço da sessão</label><strong data-slider-label>'+esc(d.intensity?effortLabel(effortVal):'5/10 · Moderado')+'</strong></div>'+
      '<input id="muay-effort-slider" class="muay-range" type="range" min="1" max="10" step="1" value="'+effortVal+'" data-muay-slider="intensity" data-muay-field="intensity"/>'+
      '<div class="muay-slider-scale"><span>1 Leve</span><span>5 Moderado</span><span>10 Máx.</span></div></div>'+
      '<div class="muay-slider-block"><div class="muay-slider-head"><label for="muay-fatigue-slider" class="muay-fatigue-lbl">'+muayIcon('fadigaPernas')+'<span>Fadiga das pernas</span></label><strong data-slider-label>'+esc(fatigueLabels[d.fatigue||'normal']||'Normal')+'</strong></div>'+
      '<input id="muay-fatigue-slider" class="muay-range" type="range" min="0" max="2" step="1" value="'+fatVal+'" data-muay-slider="fatigue"/>'+
      '<div class="muay-slider-scale"><span>Normal</span><span>Moderada</span><span>Alta</span></div></div>'+
      '<div class="muay-quick-grid"><div class="field"><label for="muay-duration">Duração (min)</label>'+
      '<input id="muay-duration" type="number" min="1" max="360" step="1" inputmode="numeric" placeholder="Ex.: 30" data-muay-field="duration" value="'+esc(d.duration)+'" /></div>'+
      '<div class="field"><label for="muay-knee">Joelho após treino</label>'+
      '<select id="muay-knee" data-muay-field="kneePain">'+
      select({'':'Não informado',0:'0 · Sem dor',1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10 · Máximo'},d.kneePain)+'</select></div></div>'+
      (d.notes?'<div class="field"><label for="muay-notes">Observações</label><textarea id="muay-notes" data-muay-field="notes" maxlength="1000">'+esc(d.notes)+'</textarea></div>':'')+
      '</div></details>';
    const quickCard=isHome?homeQuickCard:'<section class="card muay-fast-card" aria-labelledby="muay-quick-title">'+
      '<div class="row-between"><h2 id="muay-quick-title" class="section-title">'+(d.editingId?'Editar treino':'Registro rápido')+'</h2><span class="pill green">Salvo automaticamente</span></div>'+
      '<p class="small muted">Escolha o que realizou e informe apenas os dados que souber. O restante é opcional.</p>'+
      '<div class="muay-quick-grid"><div class="field"><label for="muay-duration">Duração total (min)</label>'+
      '<input id="muay-duration" type="number" min="1" max="360" step="1" inputmode="numeric" placeholder="Ex.: 30" data-muay-field="duration" value="'+esc(d.duration)+'" /></div>'+
      '<div class="field"><label for="muay-knee">Joelho após treino</label>'+
      '<select id="muay-knee" data-muay-field="kneePain">'+
      select({'':'Não informado',0:'0 · Sem dor',1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10 · Máximo'},d.kneePain)+'</select></div></div>'+
      '<div class="muay-quick-question"><strong>Qual foi o esforço?</strong><p>Marque a nota que melhor descreve a sessão.</p>'+
      quickChoice([['5','5/10 · Moderado'],['7','7/10 · Forte'],['9','9/10 · Muito forte']],'muay-effort',d.intensity)+'</div>'+
      '<div class="muay-quick-question"><strong>Como ficaram as pernas?</strong>'+
      quickChoice([['normal','Normal'],['moderada','Moderada'],['alta','Alta fadiga']],'muay-fatigue',d.fatigue)+'</div>'+
      '<details class="muay-advanced"><summary><span>Data, local e informações adicionais</span>'+muayIcon('chevron')+'</summary>'+
      '<div class="field-row mt-12"><div class="field"><label for="muay-day">Data</label><input id="muay-day" type="date" data-muay-field="day" value="'+esc(d.day)+'"/></div>'+
      '<div class="field"><label for="muay-place">Local</label><select id="muay-place" data-muay-field="place">'+select(places,d.place)+'</select></div></div>'+
      '<div class="field-row mt-12"><div class="field"><label for="muay-kind">Tipo</label><select id="muay-kind" data-muay-field="kind">'+select(kinds,d.kind)+'</select></div>'+
      '<div class="field"><label for="muay-intensity">Esforço exato (1–10)</label><select id="muay-intensity" data-muay-field="intensity">'+
      select({'':'Não informado',1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10'},d.intensity)+'</select></div></div>'+
      '<div class="field mt-12"><label for="muay-fatigue">Fadiga</label><select id="muay-fatigue" data-muay-field="fatigue">'+
      select(fatigueLabels,d.fatigue)+'</select></div>'+
      '<div class="field mt-12"><label for="muay-notes">Observações (opcional)</label><textarea id="muay-notes" data-muay-field="notes" maxlength="1000" placeholder="O que foi diferente hoje?">'+esc(d.notes)+'</textarea></div>'+
      '</details></section>';
    const presetsBlock='<div class="muay-presets muay-featured" role="group" aria-label="Adicionar atividade realizada">'+
      PRESETS.map((p,i)=>featured.has(i)?presetButton(p,i):'').join('')+'</div>'+
      '<details class="muay-extra-presets"><summary><span>Mais exercícios e técnicas</span>'+muayIcon('chevron')+'</summary><div class="muay-presets mt-12">'+
      PRESETS.map((p,i)=>featured.has(i)?'':presetButton(p,i)).join('')+
      '<button type="button" class="secondary muay-preset" data-action="muay-custom">+ Outro exercício</button></div></details>';
    const baseIcon='<img class="muay-stance-png" src="./assets/muay/subtabs/muay-base-trocada.webp" alt="" width="20" height="20" loading="lazy" decoding="async">';
    const activitiesCard='<section class="muay-activity-section"><div class="section-row"><h2 class="section-title">O que você fez?</h2><small>'+d.activities.length+' exercício(s)</small></div>'+
      (isHome?'':
        '<p class="small muted">Toque para adicionar. Golpes por tempo e exaustão por repetições já vêm com a unidade correta.</p>'+presetsBlock)+
      (d.editingId?'<p class="muay-legacy-note">Se o registro antigo tiver campos incompletos, confirme apenas o que souber. Não converteremos unidades automaticamente.</p>':'')+
      (d.activities.length?d.activities.map((a,i)=>{
        const label=a.unit==='reps'?(a.side==='each'?'Reps / lado':'Repetições'):
          a.unit==='sec'?(a.side==='each'?'Seg / lado':'Segundos'):a.unit==='min'?'Minutos':'Rounds';
        const qtyIcon=a.unit==='reps'||a.unit==='rounds'?'repeat':'clock';
        const isTrocada=a.stance==='trocada';
        const sideChip=a.side==='each'?'/lado':'';
        const totalStance=(Number(a.orthoQty)||0)+(Number(a.southpawQty)||0);
        return '<section class="muay-compact-activity muay-workout-style-card'+(isTrocada?' is-stance-mode':'')+'" data-muay-activity="'+esc(a.id)+'">'+
          '<div class="muay-compact-head">'+
          '<div class="muay-act-lead">'+activityBadge(i)+
          '<div class="muay-act-title-wrap"><strong class="muay-activity-title">'+esc(a.name||'Novo exercício')+'</strong>'+
          '<div class="muay-act-meta"><span class="muay-meta-chip">'+esc(units[a.unit]||a.unit)+esc(sideChip)+'</span>'+
          (isTrocada?'<span class="muay-meta-chip is-stance">Base trocada'+(totalStance>0?' · '+totalStance:'')+'</span>':'')+
          '</div></div></div>'+
          '<div class="muay-act-head-actions">'+
          '<button type="button" class="muay-stance-toggle'+(isTrocada?' is-active':'')+'" data-muay-stance-toggle="'+esc(a.id)+'" aria-pressed="'+isTrocada+'" title="Alternar Base trocada (Destra + Canhota)">'+baseIcon+'<span>Base</span></button>'+
          '<button type="button" class="muay-act-remove" data-action="muay-remove" data-id="'+esc(a.id)+'" aria-label="Remover '+esc(a.name||'exercício')+'">'+muayIcon('trash')+'</button>'+
          '</div></div>'+
          '<div class="muay-act-inputs'+(isTrocada?' is-three':'')+'">'+
          '<div class="muay-act-field"><label for="muay-sets-'+esc(a.id)+'">'+muayIcon('seriesFeitas')+'<span>Séries</span></label>'+
          '<input id="muay-sets-'+esc(a.id)+'" type="number" min="1" max="30" step="1" inputmode="numeric" placeholder="—" data-muay-id="'+esc(a.id)+'" data-muay-prop="sets" value="'+esc(a.sets)+'"/></div>'+
          '<div class="muay-act-field muay-qty-single"'+(isTrocada?' hidden':'')+'><label for="muay-quantity-'+esc(a.id)+'">'+muayIcon(qtyIcon)+'<span>'+esc(label)+'</span></label>'+
          '<input id="muay-quantity-'+esc(a.id)+'" type="number" min="0.1" max="3000" step="any" inputmode="decimal" placeholder="—" data-muay-id="'+esc(a.id)+'" data-muay-prop="quantity" value="'+esc(a.quantity)+'"/></div>'+
          (isTrocada?
            '<div class="muay-act-field muay-stance-field"><label for="muay-ortho-'+esc(a.id)+'"><span>Destra</span></label>'+
            '<input id="muay-ortho-'+esc(a.id)+'" type="number" min="0" max="3000" step="any" inputmode="decimal" placeholder="10" data-muay-activity-id="'+esc(a.id)+'" data-muay-stance-qty="ortho" value="'+esc(a.orthoQty??'')+'"/></div>'+
            '<div class="muay-act-field muay-stance-field"><label for="muay-south-'+esc(a.id)+'"><span>Canhota</span></label>'+
            '<input id="muay-south-'+esc(a.id)+'" type="number" min="0" max="3000" step="any" inputmode="decimal" placeholder="10" data-muay-activity-id="'+esc(a.id)+'" data-muay-stance-qty="southpaw" value="'+esc(a.southpawQty??'')+'"/></div>'
            :'')+
          '</div>'+
          (isTrocada?'<div class="muay-stance-summary"><span class="muay-stance-total" data-stance-total>'+(totalStance>0?'Total: '+totalStance:'Informe Destra e Canhota')+'</span></div>':'')+
          (isAir(a)?loadField(a):'')+
          (a.homeDrillId?'':'<details class="muay-activity-more"'+(!a.name.trim()?' open':'')+'><summary><span>Personalizar exercício</span>'+muayIcon('chevron')+'</summary>'+
          '<div class="field mt-12"><label for="muay-name-'+esc(a.id)+'">Nome do exercício</label>'+
          '<input id="muay-name-'+esc(a.id)+'" data-muay-id="'+esc(a.id)+'" data-muay-prop="name" maxlength="100" value="'+esc(a.name)+'" placeholder="Ex.: sequência de chutes"/></div>'+
          '<div class="field-row mt-12"><div class="field"><label for="muay-unit-'+esc(a.id)+'">Unidade</label><select id="muay-unit-'+esc(a.id)+'" data-muay-id="'+esc(a.id)+'" data-muay-prop="unit">'+select(units,a.unit)+'</select></div>'+
          (['reps','sec'].includes(a.unit)?'<div class="field"><label for="muay-side-'+esc(a.id)+'">Contagem</label><select id="muay-side-'+esc(a.id)+'" data-muay-id="'+esc(a.id)+'" data-muay-prop="side">'+select(sides,a.side||'total')+'</select></div>':'')+
          '</div></details>')+'</section>';
      }).join(''):'<p class="muay-empty-hint">Toque em uma categoria acima para registrar exercícios.</p>')+
      (isHome?'<button type="button" class="ghost full muay-custom-other-btn" data-action="muay-custom">'+muayIcon('plus')+'<span>Outro exercício fora do catálogo</span></button>':'')+
      '</section>';
    const saveBar='<div class="muay-save-actions"><button type="button" class="primary full" data-action="muay-finish">Salvar treino</button>'+
      '<button type="button" class="button-inline" data-action="muay-cancel">Descartar rascunho</button></div>';
    // In guided home training, Pós-treino opens as a pop-up when saving.
    if(isHome){
      return renderHomeGuidance(d)+activitiesCard+saveBar;
    }
    return quickCard+activitiesCard+saveBar;
  }

  function academyChips(options,field,current,label,iconMap=null,ariaMap=null){
    return '<div class="muay-academy-chips" data-muay-chip-group="'+esc(field)+'" role="group" aria-label="'+esc(label)+'">'+
      Object.entries(options).map(([value,name])=>{
        const ico=iconMap&&iconMap[value]?iconMap[value]:'';
        const aria=ariaMap&&ariaMap[value]?' aria-label="'+esc(ariaMap[value])+'"':'';
        return '<button type="button" class="muay-academy-chip'+(ico?' has-icon':'')+(String(current)===String(value)?' selected':'')+
          '" data-action="muay-quick-choice" data-quick-field="'+esc(field)+'" data-value="'+esc(value)+
          '" aria-pressed="'+(String(current)===String(value))+'"'+aria+'>'+ico+'<span>'+esc(name)+'</span></button>';
      }).join('')+'</div>';
  }
  // SVGs compartilhados de escada de chutes. A direção muda apenas nas barras e na seta.
  const ladderFigure='<svg class="muay-ladder-icon" aria-hidden="true" viewBox="0 0 64 64" width="26" height="26" fill="currentColor">'+
    '<circle cx="12" cy="13" r="6"/><path d="M13 21Q17 18 22 20L30 28 40 20 53 8 61 6 60 11 45 26 30 37 25 42 22 55 25 59 9 59 10 56 15 54 17 39 21 34 13 27 7 41 3 40 7 26Q8 23 13 21Z"/><path d="M19 23 30 21 26 12" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="26" cy="11" r="3.8"/>';
  const ladderIcons={
    ladder:ladderFigure+'<g fill="var(--forja-accent,#D4373D)"><path d="M33 55H39V60H33ZM43 50H49V60H43ZM53 45H59V60H53Z"/><path d="M35 45 57 32M48 31 58 31 56 39" fill="none" stroke="var(--forja-accent,#D4373D)" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"/></g></svg>',
    ladderDesc:ladderFigure+'<g fill="var(--forja-accent,#D4373D)"><path d="M33 45H39V60H33ZM43 50H49V60H43ZM53 55H59V60H53Z"/><path d="M38 32 58 43M50 44 59 44 57 35" fill="none" stroke="var(--forja-accent,#D4373D)" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"/></g></svg>'
  };
  const loadBadge=()=>root.forjaLoadIcon?.()||''
  function loadField(a,quick=false){
    const attr=quick?'data-muay-quick-field="loadKg"':'data-muay-id="'+esc(a.id)+'" data-muay-prop="loadKg"'
    return '<label class="muay-load-field">'+loadBadge()+'<span>kg por lado</span><input type="number" inputmode="decimal" min="0" max="100" step="any" placeholder="Opcional" value="'+esc(a.loadKg??'')+'" '+attr+'></label>'
  }
  function renderAcademyEditor(d){
    const q=d.quick;
    const modeTabs='<div class="muay-academy-modes" role="group" aria-label="Escolher modalidade do bloco">'+
      Object.entries(QUICK_MODES).map(([mode,label])=>
        '<button type="button" data-action="muay-quick-mode" data-value="'+mode+
        '" class="muay-academy-mode'+(mode===q.mode?' selected':'')+'" aria-pressed="'+(mode===q.mode)+'">'+
        muayEmblem(mode,32,'muay-mode-emblem')+'<span>'+esc(label)+'</span></button>').join('')+'</div>';
    const themePair=(base,size=26,cls='')=>
      '<img class="muay-theme-ico is-theme-dark'+(cls?' '+cls:'')+'" src="'+base+'-dark.webp" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async">'+
      '<img class="muay-theme-ico is-theme-light'+(cls?' '+cls:'')+'" src="'+base+'-light.webp" alt="" width="'+size+'" height="'+size+'" loading="lazy" decoding="async">';
    const movementIcons=Object.fromEntries(Object.keys(QUICK_MOVEMENTS).map(key=>[
      key,'<span class="muay-chip-ico-slot" aria-hidden="true">'+
        themePair('./assets/muay/subtabs/muay-'+key,34,'muay-movement-image')+'</span>'
    ]));
    const limbIcons={
      both:'<span class="muay-chip-limb-ico has-webp" aria-hidden="true">'+themePair('./assets/muay/subtabs/muay-lado-ambos',26,'muay-lado-webp')+'</span>',
      left:'<span class="muay-chip-limb-ico has-webp" aria-hidden="true">'+themePair('./assets/muay/subtabs/muay-lado-esquerdo',26,'muay-lado-webp')+'</span>',
      right:'<span class="muay-chip-limb-ico has-webp" aria-hidden="true">'+themePair('./assets/muay/subtabs/muay-lado-direito',26,'muay-lado-webp')+'</span>'
    };
    const movement=academyChips({soco:'Soco',chute:'Chute',joelho:'Joelho',agachamento:'Agachamento',polichinelo:'Polichinelos'},
      'movement',q.movement,'Movimento para exaustão',movementIcons);
    const limbs=bilateral(q.movement)?
      '':
      academyChips({both:'Ambos',left:'Esquerdo',right:'Direito'},
        'limb',q.limb,'Lado que executou o movimento',limbIcons,{both:'Ambos (por lado)',left:'Esquerdo',right:'Direito'});
    const isLadder=['ladder','ladderDesc','ladderCumulative'].includes(q.preset);
    const to=Number(q.ladderTo)||10;
    const ladderSum=q.preset==='ladderCumulative'?to*(to+1)*(to+2)/6:to*(to+1)/2;
    const reps=academyChips({
      custom:'Livre',
      ladder:'1→'+to,
      ladderDesc:to+'→1'
    },'preset',isLadder?q.preset:'custom','Formato de repetições',ladderIcons,{
      ladder:'Repetições crescentes de 1 até '+to,
      ladderDesc:'Repetições decrescentes de '+to+' até 1'
    });
    const exhaustion='<div class="muay-academy-form" aria-label="Bloco de exaustão">'+
      '<h3>Movimento</h3>'+movement+
      (bilateral(q.movement)?'':'<h3>Lado</h3>')+limbs+'<h3>Repetições</h3>'+reps+
      (!isLadder?'<div class="field muay-academy-number"><label for="muay-quick-quantity">Repetições '+(bilateral(q.movement)?'totais':'no lado escolhido')+'</label>'+
        '<input id="muay-quick-quantity" type="number" min="1" max="3000" step="1" inputmode="numeric" value="'+esc(q.quantity)+'" data-muay-quick-field="quantity"></div>':
        '<div class="muay-academy-number-row">'+
        '<div class="field"><label for="muay-ladder-to">'+(q.preset==='ladderDesc'?'Começar em':'Subir até')+'</label>'+
        '<input id="muay-ladder-to" type="number" min="2" max="20" step="1" inputmode="numeric" value="'+esc(q.ladderTo)+'" data-muay-quick-field="ladderTo"></div>'+
        '<div class="field muay-ladder-total-box"><span>Total</span><strong>'+ladderSum+' reps'+(bilateral(q.movement)?'':'/lado')+'</strong></div></div>'+
        '<p class="muay-academy-help" role="note">'+
        (q.preset==='ladderDesc'?'Descendente: '+to+', '+(to-1)+', '+(to-2)+'… até 1.':
          q.preset==='ladderCumulative'?'Escada acumulada: 1, 1+2, 1+2+3… até '+to+'.':
          'Crescente: 1, 2, 3… até '+to+'.')+
        '</p>')+
      '</div>';
    const strikes=Object.entries(COMBO_STRIKES).map(([key,label])=>{
      const badge=strikeBadgeHtml(key,30,true);
      return '<button type="button" class="muay-strike-add" data-action="muay-combo-add" data-value="'+key+
        '"'+(q.combo.length>=12?' disabled':'')+' aria-label="Acrescentar '+esc(label)+' à sequência">'+badge+'<span>'+esc(label)+'</span></button>';
    }).join('');
    const comboSteps=q.combo.length?
      '<ol class="muay-combo-steps">'+q.combo.map((id,i)=>{
        const media=STRIKE_MEDIA[id];
        return '<li><span class="muay-combo-step-label">'+(media?'<img class="muay-strike-icon is-step'+(media.mirror?' is-mirror':'')+'" src="'+media.img+'" alt="" width="24" height="24" loading="lazy" decoding="async">':'')+'<span>'+(i+1)+'. '+esc(COMBO_STRIKES[id])+'</span></span>'+
        '<button type="button" class="button-inline" data-action="muay-combo-remove" data-index="'+i+
        '" aria-label="Retirar '+esc(COMBO_STRIKES[id])+' da sequência">Retirar</button></li>';
      }).join('')+'</ol>':
      '<p class="muay-combo-empty">Toque nos golpes abaixo na ordem em que foram executados.</p>';
    const combination='<div class="muay-academy-form" aria-label="Bloco de sequência por tempo">'+
      '<div class="field muay-academy-number"><label for="muay-sequence-minutes">Duração da sequência (min)</label>'+
      '<input id="muay-sequence-minutes" type="number" min="1" max="90" step="1" inputmode="numeric" data-muay-quick-field="sequenceMinutes" value="'+esc(q.sequenceMinutes)+'"></div>'+
      '<h3>Golpes em ordem</h3>'+comboSteps+
      '<div class="muay-strike-grid" role="group" aria-label="Adicionar golpe à sequência">'+strikes+'</div>'+
      '<p class="small muted">Repita a sequência durante o tempo informado. O número de repetições não é presumido.</p>'+
      '</div>';
    const rounds=Number(q.rounds)*Number(q.roundMinutes);
    const sparring='<div class="muay-academy-form" aria-label="Bloco de sparring">'+
      '<h3>Troca de golpes</h3>'+
      academyChips(SPARRING_EXCHANGE,'exchange',q.exchange,'Regra de troca no sparring')+
      '<h3>Técnicas permitidas</h3>'+
      academyChips(SPARRING_RULES,'rules',q.rules,'Técnicas permitidas no sparring')+
      '<div class="muay-academy-number-row">'+
      '<div class="field"><label for="muay-spar-rounds">Rounds</label>'+
      '<input id="muay-spar-rounds" type="number" min="1" max="30" step="1" inputmode="numeric" data-muay-quick-field="rounds" value="'+esc(q.rounds)+'"></div>'+
      '<div class="field"><label for="muay-spar-minutes">Minutos por round</label>'+
      '<input id="muay-spar-minutes" type="number" min="1" max="30" step="1" inputmode="numeric" data-muay-quick-field="roundMinutes" value="'+esc(q.roundMinutes)+'"></div></div>'+
      '<p class="muay-academy-help">Tempo de rounds: <strong id="muay-spar-total">'+rounds+' min</strong> (intervalos não incluídos).</p>'+
      '<details class="muay-advanced" data-muay-panel="contact"><summary>Contato do sparring (opcional)</summary>'+
      academyChips(SPARRING_CONTACT,'contact',q.contact,'Intensidade de contato relatada')+
      '</details></div>';
    const builder=q.mode==='exhaustion'?exhaustion:q.mode==='combination'?combination:sparring;
    // Keep the most recent block visible. Older blocks remain removable,
    // in chronological order, inside a native disclosure (no data mutation).
    const recordHTML=(a,i)=>
        '<div class="muay-academy-record"><div><span class="muay-record-index">'+(i+1)+' · '+
        esc(categories[a.category]||'Atividade')+'</span><strong>'+esc(a.name)+'</strong>'+
        '<small>'+esc([volumeText(a),isAir(a)?'':targetText(a)].filter(Boolean).join(' · '))+'</small>'+
        (isAir(a)?'<details class="muay-edit-load"><summary>'+loadBadge()+esc(targetText(a))+'</summary>'+loadField(a)+'</details>':'')+'</div>'+
        '<button type="button" class="button-inline" data-action="muay-remove" data-id="'+esc(a.id)+
        '" aria-label="Remover bloco '+(i+1)+'">Remover</button></div>';
    const count=d.activities.length;
    const blocks=count?
      (count>1?'<details class="muay-previous-blocks" data-muay-panel="blocks"><summary>Ver '+(count-1)+' '+(count===2?'bloco anterior':'blocos anteriores')+'</summary>'+
      '<div class="muay-academy-records">'+d.activities.slice(0,-1).map(recordHTML).join('')+'</div></details>':'')+
      '<div class="muay-academy-records muay-latest-block">'+recordHTML(d.activities[count-1],count-1)+'</div>':
      '<p class="small muted">Nenhum bloco registrado nesta sessão ainda.</p>';
    return '<section class="card muay-academy-editor" aria-labelledby="muay-academy-heading">'+
      '<div class="row-between"><h2 id="muay-academy-heading" class="section-title">'+
      (d.editingId?'Editar treino na academia':'Registrar treino na academia')+
      '</h2><span class="muay-block-count" role="status">'+d.activities.length+' '+(d.activities.length===1?'bloco registrado':'blocos registrados')+'</span></div>'+
      modeTabs+(striking(q)?academyChips({pads:'Aparador',air:'No ar',bag:'Saco'},'target',q.target||'pads','Onde treinou?',{pads:muayIcon('shield'),air:muayIcon('mechanics'),bag:muayIcon('bag')})+(q.target==='air'?loadField(q,true):''):'')+builder+
      '<button type="button" class="primary full muay-academy-add" data-action="muay-quick-add">'+
      '+ Adicionar bloco</button></section>'+
      '<section class="card muay-academy-session" aria-labelledby="muay-academy-records">'+
      '<div class="row-between"><h2 id="muay-academy-records" class="section-title">Blocos do treino</h2>'+
      '<span class="small muted">'+(count?'Último registrado':'Sem blocos')+'</span></div>'+
      blocks+
      '<details class="muay-advanced" data-muay-panel="session"><summary>Duração e observações</summary>'+
      '<div class="muay-academy-number-row mt-12"><div class="field"><label for="muay-duration">Duração total da aula (min)</label>'+
      '<input id="muay-duration" type="number" min="1" max="360" step="1" inputmode="numeric" data-muay-field="duration" value="'+esc(d.duration)+'" placeholder="Ex.: 50"></div>'+
      '</div>'+
      (d.editingId?['intensity','fatigueScore','kneePain'].map((field,i)=>
        '<label class="field">'+['Esforço','Fadiga das pernas','Joelho'][i]+' <output>'+(d[field]!==''&&d[field]!=null?esc(d[field])+'/10':'—')+'</output>'+
        '<input type="range" class="muay-range" min="0" max="10" step="1" data-muay-rating="'+field+'" value="'+esc(d[field]||0)+'"></label>').join(''):'')+
      '<div class="field mt-12"><label for="muay-day">Data</label>'+
      '<input id="muay-day" type="date" data-muay-field="day" value="'+esc(d.day)+'"></div>'+
      '<div class="field mt-12"><label for="muay-notes">Observações</label>'+
      '<textarea id="muay-notes" maxlength="1000" data-muay-field="notes">'+esc(d.notes)+'</textarea></div>'+
      '</details>'+
      '<details class="muay-advanced" data-muay-panel="map"><summary>Como isso entra no mapa corporal?</summary>'+
      '<p class="small muted">O mapa pode indicar regiões provavelmente envolvidas em golpes e deslocamentos. '+
      'Não mede ativação, assimetria, fadiga muscular nem converte repetições de Muay Thai em séries de musculação.</p>'+
      '</details>'+
      '<div class="muay-save-actions"><button type="button" class="primary full" data-action="muay-finish"'+
      (d.activities.length?'':' disabled')+'>Salvar treino</button>'+
      '<button type="button" class="button-inline" data-action="muay-cancel">Descartar rascunho</button></div>'+
      '</section>';
  }

  // Avaliação conservadora baseada em esforço relatado, nunca em gasto calórico inferido.
  // Quantidade de golpes e duração não equivalem automaticamente a fadiga fisiológica.
  function readiness(sessions,today,settings={}) {
    const latest=sortedSessions(sessions||[]).find(s=>{
      if(!dateOk(s?.day)||!dateOk(today))return false;
      const days=(Date.parse(today+'T12:00:00Z')-Date.parse(s.day+'T12:00:00Z'))/86400000;
      return days>=0&&days<=2;
    });
    if(!latest)return {level:'unknown',title:'Sem Muay Thai recente para avaliar',
      note:'Registre os exercícios, o esforço percebido e a fadiga para orientar a escolha da próxima sessão.',
      activities:0};
    const days=(Date.parse(today+'T12:00:00Z')-Date.parse(latest.day+'T12:00:00Z'))/86400000;
    const legPain=(latest.kneePain!=null&&Number(latest.kneePain)>0) ||
      (settings.kneePain!==''&&settings.kneePain!=null&&Number(settings.kneePain)>0);
    const high=latest.fatigue==='alta'||Number(latest.intensity)>=9 ||
      (settings.fatigue==='alta');
    const significant=latest.fatigue==='moderada'||Number(latest.intensity)>=7;
    const volume=(latest.activities||[]).filter(a=>a.category==='exhaustion'&&a.unit==='reps'&&Number(a.quantity)>0);
    const combos=(latest.activities||[]).filter(a=>a.category==='combination'&&a.unit==='min'&&Number(a.quantity)>0);
    const kickingExhaustion=volume.some(a=>a.movement==='chute'||a.movement==='joelho'||/chute|perna|joelho/i.test(a.name||''));
    const sparring=(latest.activities||[]).some(a=>a.category==='sparring');
    const nextFocus=sparring?'Houve sparring: considere a intensidade, contato e recuperação antes de repetir rounds.':kickingExhaustion?
      'Como houve exaustão de chutes, prefira mobilidade confortável ou técnica leve de braços, sem repetir alto volume de chutes.':
      combos.length?'Como houve combinações cronometradas, prefira técnica controlada e mobilidade, sem repetir rounds intensos.':
      volume.length?'Como houve exaustão por repetições, prefira técnica leve ou mobilidade em vez de repetir o mesmo volume.':
      'Você pode priorizar técnica de baixa intensidade e mobilidade.';
    if(legPain)return {level:'rest',title:'Evite impactos e treino intenso de pernas',
      note:'Há desconforto relatado no joelho. Prefira recuperação e reavalie os sintomas antes de chutes ou exercícios de pernas. Dor persistente merece avaliação profissional.',
      activities:latest.activities.length,days,volume:volume.length,combos:combos.length};
    if(high&&days<=1)return {level:'rest',title:'Considere descanso ou recuperação leve',
      note:'Fadiga alta ou esforço máximo recente. Amanhã, prefira descanso ou apenas mobilidade confortável. Antes de voltar a golpes intensos, confirme recuperação, sono e ausência de sintomas.',
      activities:latest.activities.length,days,volume:volume.length,combos:combos.length};
    if(significant&&days<=1)return {level:'light',title:'Priorize técnica leve ou recuperação',
      note:'O esforço recente pede cautela. '+nextFocus+' Se ainda houver fadiga, descanse.',
      activities:latest.activities.length,days,volume:volume.length,combos:combos.length};
    if(latest.intensity==null&&(!latest.fatigue||latest.fatigue===''))return {
      level:'unknown',title:'Faltam sinais de recuperação',
      note:'Sem esforço percebido ou fadiga informados, não é possível indicar aumentar a carga amanhã. Registre esses dados para uma orientação mais útil.',
      activities:latest.activities.length,days,volume:volume.length,combos:combos.length};
    return {level:'normal',title:'Treino adaptável à recuperação de hoje',
      note:'Não há sinal de alerta informado. Se estiver recuperado, '+nextFocus+' Alternar focos ou descansar é uma opção; não aumente volume apenas por ter concluído a sessão.',
      activities:latest.activities.length,days,volume:volume.length,combos:combos.length};
  }
  function readinessCard(data) {
    return '<section class="card muay-readiness muay-readiness-'+esc(data.level)+'" aria-label="Orientação de recuperação">'+
      '<p class="section-eyebrow">PRÓXIMA SESSÃO · ORIENTAÇÃO</p><h2>'+esc(data.title)+'</h2>'+
      '<p>'+esc(data.note)+'</p>'+
      (data.activities?'<small>'+data.activities+' atividade(s) na última sessão · '+
         (data.volume||0)+' exercício(s) de exaustão · '+(data.combos||0)+' combinação(ões) cronometradas</small>':'')+
      '</section>';
  }

  function renderPage(muay,today,settings={},selectedPlace='casa'){
    const previewPlace=selectedPlace==='academia'?'academia':'casa';
    if(bagOwner!==muay.draft){clearBag();bagOwner=muay.draft}
    liveMuayRef=muay;
    // Share latest recovery snapshot with the self-contained hybrid generator.
    if(typeof root==='object'&&root)root.__forjaMuayHybridContext={sessions:muay.sessions||[],today,settings};
    const last=sortedSessions(muay.sessions).slice(0,1);
    const guidance=readiness(muay.sessions,today,settings);
    const recovery='<details class="muay-guidance muay-guidance-'+esc(guidance.level)+'"><summary><span class="muay-guidance-main"><span class="muay-guidance-ico" aria-hidden="true">'+muayIcon('shield')+'</span><span><strong>Recuperação e próximo treino</strong><small>'+esc(guidance.title)+'</small></span></span>'+muayIcon('chevron')+'</summary>'+
      readinessCard(guidance)+
      '<section class="card muay-today-check"><h2 class="section-title">Como está sua recuperação hoje?</h2>'+
      '<p class="small muted">Não reutilizamos avaliações de outros dias. Este relato não é diagnóstico.</p>'+
      '<div class="field-row mt-12"><div class="field"><label for="muay-today-fatigue">Fadiga atual</label>'+
      '<select id="muay-today-fatigue" data-recovery-field="fatigue">'+select({normal:'Normal',moderada:'Moderada',alta:'Alta'},settings.fatigue||'normal')+'</select></div>'+
      '<div class="field"><label for="muay-today-knee">Dor no joelho agora</label>'+
      '<select id="muay-today-knee" data-recovery-field="kneePain">'+
      select({'':'Não informado','0':'0 · Sem dor','1':'1 · Mínima','2':'2 · Leve','3':'3 · Moderada','4':'4 · Importante','5':'5+ · Forte'},settings.kneePain??'')+
      '</select></div></div></section></details>';
    const academyActive=muay.draft?.place==='academia'&&Boolean(muay.draft.quick);
    const homeActive=muay.draft?.place==='casa';
    return '<div class="'+(academyActive?'muay-academy-heading':'muay-page-heading')+'">'+
      '<h1 class="page-title">Muay Thai</h1>'+
      (academyActive||homeActive?'':'<p class="lead">Treinos em casa guiados, aulas na academia e registro rápido.</p>')+'</div>'+
      (muay.draft?(academyActive?renderAcademyEditor(muay.draft):renderEditor(muay.draft)):
        '<section class="card muay-start-card"><h2 class="section-title">Registrar treino realizado</h2>'+
        '<div class="muay-choices mt-12">'+
        '<button type="button" class="muay-place-card is-home'+(previewPlace==='casa'?' is-selected':'')+'" data-action="muay-select-place" data-place="casa" aria-pressed="'+(previewPlace==='casa')+'"><span class="muay-place-ico has-emblem" aria-hidden="true">'+muayEmblem('muayCasa',40,'muay-place-emblem')+'</span><span class="muay-place-copy"><strong>Treino em casa</strong><small>Livre ou catálogo</small></span></button>'+
        '<button type="button" class="muay-place-card is-academy'+(previewPlace==='academia'?' is-selected':'')+'" data-action="muay-select-place" data-place="academia" aria-pressed="'+(previewPlace==='academia')+'"><span class="muay-place-ico has-emblem" aria-hidden="true">'+muayEmblem('ringueSaco',40,'muay-place-emblem')+'</span><span class="muay-place-copy"><strong>Aula na academia</strong><small>Exaustão, combo ou sparring</small></span></button>'+
        '<button type="button" class="primary full muay-start-cta" data-action="muay-start" data-place="'+previewPlace+'"><span>'+(previewPlace==='academia'?'Iniciar aula na academia':'Iniciar treino em casa')+'</span></button>'+
        '</div>'+(previewPlace==='academia'?'<p class="tiny muted mt-8 mb-0">Na aula na academia você escolhe blocos de Exaustão, Sequência ou Sparring e registra rounds e intensidade.</p>':'')+'</section>'+(previewPlace==='casa'?renderHomeChoices():''))+
      recovery+
      (!muay.draft?'<div class="section-row"><h2 class="section-title">Último registro</h2><small>'+muay.sessions.length+' no total</small></div>'+
      (last.length?last.map(s=>sessionCard(s)).join(''):'<p class="small muted">Nenhum treino registrado até agora.</p>')+
      '<button type="button" class="secondary full" data-action="navigate" data-to="history">Ver histórico completo</button>':'');
  }
  root.AcademiaMuay = {
    PRESETS, HOME_FOCUS, HOME_DRILLS, HOME_PLANS, homeDrill, homePlan, homePrescription, homeDraft, homeActivity, homeProgress, renderHomeProgress,
    loadCustomPlans, saveCustomPlans, deleteCustomPlan, openCustomPlanBuilder, openHybridBuilder,
    suggestHybridOptions, buildHybridPlan, HYBRID_FOCUS_OPTIONS, doseChips,
    STANCES, FREE_BAG_STRIKES, buildFreeBagActivity,clearBag,pendingBag,isAir,validKg,bilateral,
    QUICK_MODES, QUICK_MOVEMENTS, QUICK_LIMBS, COMBO_STRIKES,
    SPARRING_EXCHANGE,SPARRING_RULES,SPARRING_CONTACT,
    quickDefaults,validQuick,quickActivity,movementTypes,exposure,
    archive, activity, draft, ensureArchive, validDraft, validSession, legacyReview,
    readiness,readinessCard,
    validArchive, finishDraft, draftFromSession, volumeText, sortedSessions,
    muayIcon, activityStrikeKey, STRIKE_MEDIA, renderPage, historySection, sessionCard, activityBadge,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AcademiaMuay;
})(typeof globalThis !== 'undefined' ? globalThis : this);
