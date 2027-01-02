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
  function cleanNum(value) {
    if (value === '' || value === null || value === undefined || typeof value === 'boolean') return null;
    const raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    if (raw === '' || Array.isArray(raw)) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  const fmtLoad = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  function medianOf(nums) {
    if (!nums.length) return null;
    const sorted = nums.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }
  const isSquadSession = session => !session || session.planId === 'SQUAD' ||
    session.prescription?.source === 'squad' ||
    (typeof session.id === 'string' && session.id.startsWith('squad-'));
  // Pure read-only load statistics isolated by exercise ID, execution mode, unit,
  // and variant; excludes Squad sessions (8.1.28a/9.1.7) and adjusted sessions by default.
  function historicalLoadStats(ex, sessions, options = {}) {
    const exId = idFor(ex);
    const mode = options.mode === 'unilateral' ? 'unilateral' : 'bilateral';
    const expectedUnit = options.unit || ex?.unit || 'kg';
    const excludeId = options.excludeSessionId || null;
    const variantKey = options.variantKey || null;
    const maxSessions = Number.isInteger(options.maxSessions) && options.maxSessions > 0 ? options.maxSessions : 6;
    const includeSquad = options.includeSquad === true;
    const loads = [];
    let sessionCount = 0;
    if (!exId || !Array.isArray(sessions) || !sessions.length) {
      return { sessionCount: 0, loads, min: null, max: null, median: null };
    }
    const ordered = sessions
      .filter(s => s && Array.isArray(s.entries) &&
        !(excludeId && s.id === excludeId) &&
        (includeSquad || !isSquadSession(s)) &&
        !(Array.isArray(s.adjustedIds) && s.adjustedIds.includes(exId)))
      .sort((a, b) => String(b.timestamp || b.day || '').localeCompare(String(a.timestamp || a.day || '')));
    for (const s of ordered) {
      if (sessionCount >= maxSessions) break;
      const entry = s.entries.find(e => e && e.id === exId && !e.skipped && e.status !== 'skipped');
      if (!entry) continue;
      if (entry.unit && expectedUnit && entry.unit !== expectedUnit) continue;
      const collected = [];
      if (mode === 'unilateral') {
        if (Object.hasOwn(entry, 'sideSeries') && Array.isArray(entry.sideSeries)) {
          for (const slot of entry.sideSeries) {
            if (!slot || typeof slot !== 'object') continue;
            if (slot.context?.unit && expectedUnit && slot.context.unit !== expectedUnit) continue;
            if (variantKey && slot.context?.variantKey && slot.context.variantKey !== variantKey) continue;
            for (const side of [slot.left, slot.right]) {
              if (side && side.status === 'performed' && !side.warmup && validLoad(side.load, exId) && Number(side.load) > 0) {
                collected.push(Number(side.load));
              }
            }
          }
        } else if (Array.isArray(entry.sets)) {
          for (const r of entry.sets) {
            if (!r || r.warmup || !paired(r) || !performed(r, ex)) continue;
            for (const p of parts(r)) {
              const l = cleanNum(p?.load);
              if (l !== null && l > 0) collected.push(l);
            }
          }
        }
      } else {
        if (Object.hasOwn(entry, 'sideSeries')) continue;
        if (Array.isArray(entry.sets)) {
          for (const r of entry.sets) {
            if (!r || r.warmup || paired(r) || !performed(r, ex)) continue;
            const l = cleanNum(r.load);
            if (l !== null && l > 0) collected.push(l);
          }
        }
      }
      if (collected.length) {
        sessionCount++;
        loads.push(...collected);
      }
    }
    if (!loads.length) return { sessionCount: 0, loads, min: null, max: null, median: null };
    return {
      sessionCount,
      loads,
      min: Math.min(...loads),
      max: Math.max(...loads),
      median: medianOf(loads),
    };
  }
  const HEAVY_LEG_IDS = new Set(['leg-press', 'leg-press-horizontal', 'panturrilha-leg', 'agachamento-hack', 'panturrilha-hack']);
  function checkSetAnomalyDetails(row, ex, options = {}) {
    if (!row || typeof row !== 'object' || !ex) return null;
    const exId = idFor(ex);
    const exName = ex?.name || 'este exercício';
    const unit = options.unit || ex?.unit || 'kg';
    const timed = isTimed(ex);
    const zeroAllowed = allowsZero(ex);
    const mode = options.mode || (paired(row) ? 'unilateral' : 'bilateral');
    const segments = [];
    if (paired(row)) {
      segments.push(
        { part: row.left, side: 'left', isDrop: false, dropIndex: -1, warmup: !!row.warmup },
        { part: row.right, side: 'right', isDrop: false, dropIndex: -1, warmup: !!row.warmup }
      );
    } else {
      segments.push({ part: row, side: options.side || null, isDrop: false, dropIndex: -1, warmup: !!row.warmup });
    }
    if (Array.isArray(row.drops)) {
      row.drops.forEach((drop, dropIndex) => {
        if (!drop || typeof drop !== 'object') return;
        if (paired(drop)) {
          segments.push(
            { part: drop.left, side: 'left', isDrop: true, dropIndex, warmup: false },
            { part: drop.right, side: 'right', isDrop: true, dropIndex, warmup: false }
          );
        } else {
          segments.push({ part: drop, side: null, isDrop: true, dropIndex, warmup: false });
        }
      });
    }
    // Check 1: unusually high repetitions (only for non-timed exercises).
    if (!timed) {
      const high = cleanNum(options.dayHigh ?? ex?.high);
      const low = cleanNum(options.dayLow ?? ex?.low);
      if (high !== null && high > 0) {
        const repThreshold = Math.max(30, high * 2);
        for (const item of segments) {
          const isResult = Boolean(item.part && Object.hasOwn(item.part, 'result'));
          const repsVal = cleanNum(isResult ? item.part.result : item.part?.reps);
          if (repsVal !== null && Number.isInteger(repsVal) && repsVal <= 100 && repsVal > repThreshold) {
            const range = (low !== null ? low + '–' : '') + high;
            return {
              kind: 'reps_high',
              field: isResult ? 'result' : 'reps',
              side: item.side,
              dropIndex: item.dropIndex,
              value: repsVal,
              message: `Confira as repetições: ${fmtLoad(repsVal)} está bem acima da faixa ${range}. Registre o valor real, não a carga.`,
            };
          }
        }
      }
    }
    // Check 2: unusually high or low load (within hard cap 1500 kg).
    const stats = historicalLoadStats(ex, options.sessions, { ...options, mode, unit });
    const rawStep = cleanNum(ex?.step);
    const step = rawStep !== null && rawStep > 0 ? rawStep : 2.5;
    const isDumbbell = unit === 'kg/halter';
    const minJumpDelta = isDumbbell ? Math.max(2 * step, 6) : Math.max(2 * step, 10);
    const priorLoads = (Array.isArray(options.priorSessionLoads) ? options.priorSessionLoads : [])
      .map(cleanNum)
      .filter(v => v !== null && v > 0);
    for (const item of segments) {
      const loadVal = cleanNum(item.part?.load);
      if (loadVal === null || loadVal <= 0 || loadVal > 1500) continue;
      if (stats.loads.length > 0) {
        const rangeText = stats.min === stats.max
          ? `${fmtLoad(stats.max)} ${unit}`
          : `${fmtLoad(stats.min)}–${fmtLoad(stats.max)} ${unit}`;
        if (loadVal > stats.max * 1.35 && (loadVal - stats.max) > minJumpDelta) {
          const tenth = Math.round((loadVal / 10) * 100) / 100;
          const hint = (tenth >= stats.min * 0.8 && tenth <= stats.max * 1.2)
            ? ` (ex.: ${fmtLoad(tenth)} ${unit}?)`
            : '';
          return {
            kind: 'load_high',
            field: 'load',
            side: item.side,
            dropIndex: item.dropIndex,
            value: loadVal,
            min: stats.min,
            max: stats.max,
            median: stats.median,
            message: `Confira a carga: ${fmtLoad(loadVal)} ${unit} está muito acima do seu histórico recente em ${exName} (${rangeText})${hint}.`,
          };
        }
        if (!item.warmup && !item.isDrop && !zeroAllowed && !ex?.assistance && ex?.loadDirection !== 'decrease') {
          if (stats.median >= 20 && loadVal <= stats.median * 0.35 && (stats.median - loadVal) >= 15) {
            return {
              kind: 'load_low',
              field: 'load',
              side: item.side,
              dropIndex: -1,
              value: loadVal,
              min: stats.min,
              max: stats.max,
              median: stats.median,
              message: `Confira a carga: ${fmtLoad(loadVal)} ${unit} está muito abaixo da sua faixa habitual em ${exName} (${rangeText}). Se for aquecimento, marque [W].`,
            };
          }
        }
      } else if (priorLoads.length > 0) {
        const maxIntra = Math.max(...priorLoads);
        const minIntra = Math.min(...priorLoads);
        if (loadVal > maxIntra * 1.5 && (loadVal - maxIntra) > Math.max(minJumpDelta, 15)) {
          const intraRange = minIntra === maxIntra
            ? `${fmtLoad(maxIntra)} ${unit}`
            : `${fmtLoad(minIntra)}–${fmtLoad(maxIntra)} ${unit}`;
          return {
            kind: 'load_intra_high',
            field: 'load',
            side: item.side,
            dropIndex: item.dropIndex,
            value: loadVal,
            message: `Confira a carga: ${fmtLoad(loadVal)} ${unit} destoa das séries anteriores deste treino (${intraRange}).`,
          };
        }
      } else {
        const softMax = isDumbbell ? 80 : HEAVY_LEG_IDS.has(exId) ? 450 : step <= 2.5 ? 150 : 250;
        if (loadVal > softMax) {
          return {
            kind: 'load_first_high',
            field: 'load',
            side: item.side,
            dropIndex: item.dropIndex,
            value: loadVal,
            message: `Confira a carga: ${fmtLoad(loadVal)} ${unit} é incomum para um primeiro registro em ${exName}.`,
          };
        }
      }
    }
    return null;
  }
  function checkSetAnomaly(row, ex, options = {}) {
    return checkSetAnomalyDetails(row, ex, options)?.message || '';
  }
  const api = Object.freeze({flexible,conditional,paired,parts,started,blankPair,normalizeSeries,allowsZero, isTimed, validLoad, performed, workSets, historicalLoadStats, checkSetAnomalyDetails, checkSetAnomaly});
  root.ForjaTrainingSets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
