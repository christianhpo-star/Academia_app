/* FORJA · Equipment only. No profile, storage, network or exercise mutations.
 * A station denotes the complete named capability, including usable resistance.
 * Each alternative is self-contained. Never combine equipment from two sites. */
(function (root) {
  'use strict';
  const labels = Object.freeze({
    floor:'Espaço livre no solo', step:'Degrau baixo estável', support:'Apoio fixo',
    bench:'Banco plano', incline:'Banco inclinado', seated:'Banco com encosto',
    decline:'Banco declinado com fixação', absBench:'Banco abdominal inclinado',
    roman45:'Banco de extensão 45°', roman:'Banco romano horizontal', scottBench:'Banco Scott',
    dumbbell:'Um halter', pair:'Par de halteres', bar:'Barra reta', ez:'Barra W',
    plates:'Anilhas compatíveis', rack:'Suporte de barra compatível com o movimento',
    landmine:'Ancoragem de barra T', tHandle:'Pegador da barra T',
    band:'Elástico', anchor:'Ancoragem para elástico na altura necessária',
    low:'Polia baixa', high:'Polia alta', mid:'Polia à altura do peito',
    face:'Polia à altura do rosto', twinHigh:'Duas polias altas opostas',
    twinMid:'Duas polias opostas à altura do peito',
    rope:'Corda para polia', ankle:'Tornozeleira para polia', handle:'Estribo',
    handles:'Par de estribos', triangle:'Triângulo', cableBar:'Barra reta de polia',
    cableEZ:'Barra W de polia', wide:'Barra longa de puxada', neutral:'Pegador neutro de puxada',
    lat:'Estação de puxada alta com contenção das coxas', row:'Remada baixa com apoio dos pés',
    hang:'Barra fixa', captain:'Apoios suspensos para elevação de joelhos',
    smith:'Smith', hack:'Hack squat', hackCalf:'Hack habilitado para panturrilha',
    leg:'Leg press inclinado', legHorizontal:'Leg press horizontal', legCalf:'Leg press habilitado para panturrilha',
    abductor:'Cadeira abdutora', adductor:'Cadeira adutora', sumo:'Máquina de agachamento sumô',
    ext:'Cadeira extensora', extOne:'Extensora com configuração unilateral',
    prone:'Mesa flexora', proneOne:'Mesa flexora com configuração unilateral',
    flexSeated:'Cadeira flexora', flexStanding:'Flexora em pé',
    calfStanding:'Panturrilha em pé na máquina', calfSeated:'Panturrilha sentada na máquina',
    hip:'Máquina de elevação pélvica', press:'Supino reto na máquina',
    inclinePress:'Supino inclinado na máquina', shoulder:'Desenvolvimento na máquina',
    neutralShoulder:'Desenvolvimento com pegada neutra na máquina',
    lateral:'Máquina de elevação lateral', pec:'Peck deck frontal', rear:'Peck deck inverso',
    assistedPull:'Graviton para barra fixa', assistedDip:'Graviton para paralelas',
    leverRow:'Remada articulada', tRow:'Estação de remada cavalinho',
    scott:'Máquina Scott', triceps:'Máquina de tríceps',
    leverPulldown:'Puxada alta na máquina articulada', pulloverMachine:'Pullover na máquina',
    abMachine:'Abdominal na máquina', curlMachine:'Rosca bíceps na máquina',
    declinePress:'Supino declinado na máquina', dipMachine:'Máquina de mergulho sentado',
    pendulum:'Máquina de agachamento pêndulo', beltSquat:'Máquina belt squat',
    gluteKickMachine:'Máquina de glúteo coice', lumbarMachine:'Máquina de extensão lombar'
  });
  const own = (obj,key) => typeof key==='string' && Object.hasOwn(obj,key);
  const rules = Object.create(null);
  // Space separates required capabilities. Each additional argument is a full alternative.
  function map(ids,...options) {
    const sets = Object.freeze(options.map(option => {
      const tokens = option.split(' ');
      if (!tokens.every(k=>own(labels,k)) || new Set(tokens).size!==tokens.length)
        throw Error('Requisito inválido: '+option);
      return Object.freeze(tokens);
    }));
    for (const id of ids.split(' ')) {
      if (!sets.length || !id || own(rules,id)) throw Error('Regra inválida: '+id);
      rules[id]=sets;
    }
  }

  // Core, posterior trunk and stability
  map('abdominal-bicicleta abdominal-inverso abdominal-solo bird-dog dead-bug prancha-frontal prancha-joelhos prancha-lateral','floor');
  map('abdominal-inclinado','absBench');
  map('abdominal-maquina','abMachine');
  map('extensao-lombar-maquina','lumbarMachine');
  map('abdominal-polia','high rope floor');
  map('elevacao-joelhos-suspenso','hang','captain');
  map('extensao-lombar-45','roman45');
  map('extensao-lombar-horizontal','roman');
  map('flexao-lateral-polia','low handle');
  map('pallof-press','mid handle');
  map('woodchop-polia','high handle');

  // Lower body
  map('abducao-polia aducao-polia gluteo-cabo','low ankle');
  map('abdutora abdutora-inclinada','abductor');
  map('cadeira-adutora','adductor');
  map('afundo-estatico avanco-halteres passada-reversa terra-romeno-halter','pair');
  map('agachamento-goblet agachamento-sumo-halter passada-lateral-halter','dumbbell');
  map('agachamento-hack','hack');
  map('agachamento-pendulo','pendulum');
  map('belt-squat','beltSquat');
  map('gluteo-coice-maquina','gluteKickMachine');
  map('agachamento-livre','bar rack plates');
  map('agachamento-smith encolhimento-smith','smith');
  map('bulgaro','pair bench','pair step');
  map('elevacao-pelvica','bench bar plates');
  map('extensora extensora-d','ext');
  map('extensora-unilateral','extOne');
  map('flexora-c','prone');
  map('flexora-d','prone','flexSeated');
  map('flexora-em-pe','flexStanding');
  map('flexora-sentada','flexSeated');
  map('flexora-unilateral','proneOne');
  map('hip-thrust-maquina','hip');
  map('leg-press','leg');
  map('leg-press-horizontal','legHorizontal');
  map('panturrilha-banco','bench dumbbell','pair step');
  map('panturrilha-em-pe','calfStanding');
  map('panturrilha-hack','hackCalf');
  map('panturrilha-leg','legCalf');
  map('panturrilha-sentada-maquina','calfSeated');
  map('panturrilha-smith','smith step');
  map('panturrilha-unilateral-pe','dumbbell support');
  map('ponte-gluteo','floor');
  map('pull-through-polia','low rope');
  map('step-up-baixo','step');
  map('stiff remada-curvada-pronada encolhimento-barra','bar plates');
  map('sumo-maquina','sumo');

  // Chest and shoulders
  map('crossover-polia','twinHigh handles');
  map('crucifixo-cabo crucifixo-inverso-polia','twinMid handles');
  map('crucifixo-inclinado-halter crucifixo-inverso-banco elevacao-y-inclinada remada-peito-apoiado rosca-inclinada-halter supino-inclinado','incline pair');
  map('crucifixo-inverso-elastico elevacao-y-elastico','band');
  map('crucifixo-inverso-halter','bench pair','incline pair');
  map('desenvolvimento-barra','seated bar plates rack');
  map('desenvolvimento-halter elevacao-frontal-halteres elevacao-lateral encolhimento-halteres rosca-martelo','pair');
  map('desenvolvimento-halter-sentado','seated pair');
  map('desenvolvimento-maquina','shoulder');
  map('desenvolvimento-maquina-neutro','neutralShoulder');
  map('elevacao-frontal-polia elevacao-lateral-polia elevacao-lateral-unilateral-polia','low handle');
  map('elevacao-lateral-maquina','lateral');
  map('elevacao-lateral-sentado','bench pair','seated pair');
  map('encolhimento-polia','low cableBar');
  map('face-pull face-pull-alto','face rope');
  map('face-pull-elastico','band anchor');
  map('remada-alta rosca-inversa','ez plates','bar plates');
  map('remada-alta-polia','low rope');
  map('supino-barra','bench rack bar plates');
  map('supino-canadense','decline rack bar plates');
  map('supino-halteres','bench pair');
  map('supino-inclinado-maquina','inclinePress');
  map('supino-declinado-maquina','declinePress');
  map('supino-maquina','press');
  map('voador','pec');
  map('voador-inverso','rear');

  // Pulls, rows and arms
  map('graviton-barra','assistedPull');
  map('graviton-paralelas','assistedDip');
  map('pulley-aberto','lat wide');
  map('pulley-fechado','lat triangle','lat cableBar');
  map('pullover-polia','high cableBar','high rope');
  map('pullover-maquina','pulloverMachine');
  map('puxada-articulada','leverPulldown');
  map('puxada-estribo','lat handle');
  map('puxada-neutra','lat neutral','lat triangle');
  map('puxada-unilateral-polia','high handle');
  map('remada-articulada','leverRow');
  map('remada-baixa','row triangle','row cableBar');
  map('remada-baixa-triangulo','row triangle');
  map('remada-cavalinho','tRow','landmine bar plates tHandle');
  map('remada-unilateral-halter triceps-coice-halter','bench dumbbell');
  map('rosca-polia-baixa','low cableBar','low cableEZ');
  map('rosca-scott','scott','scottBench ez plates','scottBench bar plates');
  map('rosca-maquina','curlMachine');
  map('mergulho-maquina','dipMachine');
  map('rosca-w','ez plates');
  map('triceps-corda','high rope');
  map('triceps-frances','high rope','low rope');
  map('triceps-maquina','triceps');
  map('triceps-polia-w','high cableEZ');
  map('triceps-testa','low cableEZ','low rope','bench low cableBar');
  map('triceps-unilateral-polia','high handle');
  Object.freeze(rules);

  const ids = Object.freeze(Object.keys(rules).sort());
  const locations = Object.freeze({
    gym:['gym'], home_equipment:['home'], home_none:['home'], mixed:['gym','home']
  });
  const valid = (list,dict) => Array.isArray(list) && list.length<=Object.keys(dict).length &&
    new Set(list).size===list.length && Array.from(list).every(k=>own(dict,k));
  function inventory(items) {
    if (!valid(items,labels)) return null;
    const set=new Set(items);
    if (set.has('pair')) set.add('dumbbell');
    if (set.has('handles')) set.add('handle');
    return set;
  }
  function compare(id,set) {
    if (!own(rules,id)) return {status:'unknown_exercise'};
    if (!set) return {status:'invalid_inventory'};
    const missing=rules[id].map(option=>option.filter(k=>!set.has(k)));
    const i=missing.findIndex(group=>!group.length);
    return i<0 ? {status:'missing',missing} : {status:'compatible',matched:rules[id][i]};
  }
  function assess(id,items) {
    return compare(id,inventory(items));
  }
  // This is a shortlist for confirmation, never a grant of access.
  function shortlist(location,sites,excludeIds=[]) {
    if (!own(locations,location)) return {status:'unknown_location',ids:[]};
    if (!valid(excludeIds,rules)) return {status:'invalid_exclusions',ids:[]};
    const excluded=new Set(excludeIds);
    let common=ids.filter(id=>!excluded.has(id));
    const bySite={};
    for (const name of locations[location]) {
      const site=sites?.[name];
      if (site?.confirmed!==true) return {status:'site_pending',site:name,ids:[]};
      const set=inventory(site.items);
      if (!set || (location==='home_none' && (set.size!==1 || !set.has('floor'))) ||
          (location==='home_equipment' && set.size===1 && set.has('floor')))
        return {status:'invalid_inventory',site:name,ids:[]};
      const blocked=site.unavailableIds===undefined?[]:site.unavailableIds;
      if (!valid(blocked,rules)) return {status:'invalid_exclusions',site:name,ids:[]};
      bySite[name]=ids.filter(id=>!excluded.has(id) && !blocked.includes(id) &&
        compare(id,set).status==='compatible');
      const here=new Set(bySite[name]);
      common=common.filter(id=>here.has(id));
    }
    return {status:common.length?'candidates':'no_match',ids:common,bySite};
  }
  // Convert only explicitly confirmed IDs to CP2A. An old confirmation may
  // refer to equipment that is no longer available. Recheck it on every call.
  function forPlanner(location,sites,excludeIds=[]) {
    const result=shortlist(location,sites,excludeIds);
    if (result.status!=='candidates') return {status:result.status,ids:[]};
    let common=result.ids;
    for (const name of locations[location]) {
      const confirmed=sites[name].confirmedIds;
      if (!valid(confirmed,rules)) return {status:'confirmation_pending',ids:[]};
      const selection=new Set(confirmed);
      common=common.filter(id=>selection.has(id));
    }
    if (location==='home_none') {
      const onboarding=typeof module!=='undefined' && module.exports ?
        require('./consultive-onboarding.js') : root.ForjaConsultiveOnboarding;
      const allowed=onboarding?.available?.(location,{home:{confirmed:true,floor:true}},
        ids.map(id=>({id})));
      if (!Array.isArray(allowed)) return {status:'planner_pending',ids:[]};
      common=common.filter(id=>allowed.includes(id));
    }
    if (!common.length) return {status:'no_match',ids:[]};
    const access={};
    for (const name of locations[location]) access[name]={confirmed:true,exerciseIds:common.slice()};
    // CP2A home_none uses its own floor allowlist instead of exerciseIds.
    // Preserve that narrower list AND exclude every unconfirmed identity.
    if (location==='home_none') access.home.floor=true;
    const blocked=location==='home_none'?ids.filter(id=>!common.includes(id)):excludeIds.slice();
    return {status:'confirmed',ids:common,answers:{location,access,excludeIds:blocked}};
  }

  const api=Object.freeze({labels,rules,ids,assess,shortlist,forPlanner});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  else root.ForjaTrainingEquipment=api;
})(typeof window==='undefined'?globalThis:window);
