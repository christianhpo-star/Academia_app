/* Shared interpretation of an executed strength set. A zero external load is
 * meaningful only for these reviewed bodyweight movements; it never implies
 * execution when repetitions are missing, or when a different ID is supplied. */
(function installTrainingSets(root) {
  'use strict';
  const bodyweightIds = new Set(['abdominal-solo', 'abdominal-inverso', 'abdominal-bicicleta', 'elevacao-joelhos-suspenso', 'dead-bug', 'bird-dog', 'prancha-frontal', 'prancha-joelhos', 'prancha-lateral', 'extensao-lombar-45', 'extensao-lombar-horizontal', 'abdominal-inclinado', 'crucifixo-inverso-elastico', 'face-pull-elastico', 'elevacao-y-elastico']);
  const idFor = value => typeof value === 'string' ? value : value?.id;
  const timedIds = new Set(['prancha-frontal','prancha-joelhos','prancha-lateral']);
  const isTimed = value => timedIds.has(idFor(value));
  const numeric = value => (typeof value === 'number' ||
    (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
  const allowsZero = idOrEntry => bodyweightIds.has(idFor(idOrEntry)) ||
    /^free-bodyweight-[0-9]+-[a-z0-9]{1,12}$/.test(idFor(idOrEntry)||'');
  function validLoad(value, idOrEntry) {
    if (!numeric(value)) return false;
    const load = Number(value);
    return load <= 1500 && (load > 0 || (load === 0 && allowsZero(idOrEntry)));
  }
  function scalar(set, idOrEntry) {
    if (!set || typeof set !== 'object' || Array.isArray(set) ||
        !validLoad(set.load, idOrEntry) || !numeric(set.reps)) return false;
    const reps = Number(set.reps);
    // Legacy field 'reps' holds the measured seconds for known isometric
    // exercises only. No seconds can leak into traditional repetition counts.
    return Number.isInteger(reps) && reps >= (isTimed(idOrEntry)?5:1) &&
      reps <= (isTimed(idOrEntry)?300:100);
  }

  // Require confirmation for machines and cable stations. Dumbbells are direct.
  const conditional = new Set([
    'puxada-estribo', 'panturrilha-hack', 'abdutora-inclinada',
    'extensora', 'extensora-d', 'flexora-c', 'remada-articulada',
    'supino-maquina', 'supino-inclinado-maquina', 'desenvolvimento-maquina', 'desenvolvimento-maquina-neutro',
    'elevacao-lateral-maquina', 'voador', 'voador-inverso', 'triceps-maquina',
    'rosca-scott', 'leg-press', 'leg-press-horizontal', 'panturrilha-leg',
    'panturrilha-em-pe', 'panturrilha-sentada-maquina', 'flexora-sentada', 'abdutora',
    'cadeira-adutora', 'pulley-aberto', 'pulley-fechado', 'puxada-neutra',
    'remada-baixa', 'pullover-polia', 'rosca-polia-baixa', 'crucifixo-cabo',
    'crossover-polia', 'crucifixo-inverso-polia', 'triceps-corda', 'triceps-testa',
    'triceps-frances', 'elevacao-frontal-polia', 'remada-alta-polia', 'encolhimento-polia',
  ]);
  const flexible = new Set([...conditional,
    'supino-halteres', 'supino-inclinado', 'desenvolvimento-halter', 'desenvolvimento-halter-sentado',
    'elevacao-lateral', 'elevacao-lateral-sentado', 'elevacao-frontal-halteres', 'rosca-martelo',
    'rosca-inclinada-halter', 'encolhimento-halteres', 'remada-peito-apoiado', 'triceps-coice-halter',
    'crucifixo-inclinado-halter', 'crucifixo-inverso-halter', 'crucifixo-inverso-banco', 'elevacao-y-inclinada',
  ]);
  const paired = row => row?.execution === 'unilateral';
  const parts = row => paired(row) ? [row.left,row.right] : [row];
  const started = row => !!row?.drops?.length || parts(row).some(s =>
    [s?.reps,s?.rir].some(x=>x!=null && x!=='') || s?.editedLoad);
  function performed(row,ex) {
    return paired(row) ? flexible.has(idFor(ex)) && parts(row).every(s=>scalar(s,ex)) : scalar(row,ex);
  }
  function blankPair(previous,warmup=false) {
    const side = key => ({load:previous?.[key]?.load??'',reps:'',rir:''});
    return {execution:'unilateral',warmup,left:side('left'),right:side('right')};
  }
  function normalizeSeries(row,ex) {
    const clean = s => {
      const rir=s?.rir==null||s.rir===''?null:Number(s.rir);
      if(!scalar(s,ex)|| (rir!==null&&(!Number.isInteger(rir)||rir<0||rir>10)))return null;
      return {load:Number(s.load),reps:Number(s.reps),rir};
    };
    const normalize = r => {
      if(!performed(r,ex)||paired(r)!==paired(row))return null;
      const values=parts(r).map(clean);
      if(values.includes(null))return null;
      return paired(r)?{execution:'unilateral',left:values[0],right:values[1]}:values[0];
    };
    const out=normalize(row);
    if(!out || !Array.isArray(row.drops??[]))return null;
    out.warmup=!!row.warmup;
    let previous=out;
    for(const drop of row.drops??[]){
      const next=normalize(drop);
      if(!next||out.warmup||parts(next).some((v,i)=>v.load>=parts(previous)[i].load))return null;
      (out.drops??=[]).push(next);
      previous=next;
    }
    return out;
  }
  function workSets(entry) {
    return (Array.isArray(entry?.sets) ? entry.sets : [])
      .filter(set => performed(set, entry) && !set.warmup);
  }
  const api = Object.freeze({flexible,conditional,paired,parts,started,blankPair,normalizeSeries,allowsZero, isTimed, validLoad, performed, workSets});
  root.ForjaTrainingSets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
