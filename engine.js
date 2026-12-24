/* Motor de progressao explicavel, conservador, sem diagnosticos ou prescricao medica. */
(function (root) {
  'use strict';
  const SETS = root.ForjaTrainingSets || (typeof require === 'function' ? require('./training-sets.js') : null);
  const hasSide = entry => !!entry && Object.hasOwn(entry, 'sideSeries');
  const sideAdapter = () => root.ForjaUnilateralEntry || (typeof module !== 'undefined' && module.exports ? require('./unilateral-entry.js') : null);
  const hasSideHistory = (sessions,id) => (sessions || []).some(s => (s?.entries || []).some(e => e?.id === id && hasSide(e)));
  // Scalar consumers must never project a side record to a single load/reps.
  const workSets = entry => hasSide(entry) ? [] : SETS.workSets(entry);
  const historyOf = (sessions, id, side) => hasSideHistory(sessions,id) ? [] : [...(sessions || [])]
    .map(session=>{
      const entry=session.entries?.find(e=>e.id===id);
      if(!entry || (!side&&!entry.sets?.some(SETS.paired)))return {session,entry};
      const sets=(entry.sets||[]).filter(r=>SETS.paired(r)===!!side)
        .map(r=>side?{...r[side],warmup:r.warmup}:r);
      return {session,entry:{...entry,sets}};
    })
    .filter(item=>item.entry&&workSets(item.entry).length)
    .sort((a,b)=>(b.session.timestamp||'').localeCompare(a.session.timestamp||''));
  const topSet = (entry) => workSets(entry).filter(s=>!SETS.paired(s)).reduce((best, item) => {
    if (!best || Number(item.load) > Number(best.load) ||
      (Number(item.load) === Number(best.load) && Number(item.reps) > Number(best.reps))) return item;
    return best;
  }, null);
  const roundWeight = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const cleanNumber = v => {
    if (typeof v === 'string') v = v.replace(',', '.');
    const n = Number(v);
    return v === '' || v === null || !Number.isFinite(n) ? null : n;
  };
  const formatWeight = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  function successful(item, ex) {
    const sets = workSets(item.entry);
    if (!sets.length) return false;
    const hasRir = sets.every(s => Number.isFinite(cleanNumber(s.rir)));
    if (!hasRir || sets.some(s => Number(s.rir) < 1)) return false;
    if (ex.mode === 'pyramid') {
      const top = topSet(item.entry);
      return !!top && Number(top.reps) >= ex.high && Number(top.rir) >= 2;
    }
    return sets.length >= Math.max(1, ex.sets - 1) &&
      sets.every(s => Number(s.reps) >= ex.high && Number(s.rir) >= 1);
  }
  function kneeSafe(item) {
    // Falta de relato explicito, mesmo com joelheira, nunca libera aumento automatico.
    return item.entry.pain === 0 && item.session.kneeNextDay === 0;
  }
  function recommend(ex, sessions, side) {
    if (hasSideHistory(sessions,ex.id)) return {
      level:'protect', title:'Revise a execução por lado', last:null, next:null,
      lastSets:[], lastDate:null, sideReviewRequired:true,
      explanation:'Há registros por lado. Não use uma carga escalar antiga para os dois lados; consulte o histórico individual antes de ajustar.',
    };
    const h = historyOf(sessions, ex.id, side);
    if (SETS.allowsZero(ex)) {
      const elastic=ex.id.endsWith('-elastico'),timed=SETS.isTimed(ex);
      if (!h.length) return {
        level: 'start', title: 'Primeiro registro', last: null, next: null,
        explanation: timed?'Registre segundos efetivamente sustentados com boa postura. Comece com uma duração confortável e interrompa antes de perder o alinhamento; use 0 kg quando não houver carga extra.':
          elastic?'Registre repetições e RIR com o elástico. Sem medida de tensão, use 0 kg e acompanhe a técnica.':
          'Registre as repetições e o RIR. Comece sem carga adicional e priorize uma execução controlada.',
      };
      const last = h[0], top = topSet(last.entry), load = Number(top.load);
      return {
        level: 'hold', title: timed?'Acompanhe duração e postura':'Acompanhe repetições e técnica', next: null,
        last: `${top.reps} ${timed?(ex.repPerSide?'s por lado':'s de sustentação'):'rep.'} · ${load === 0 ? (elastic?'elástico sem tensão quantificada':'peso do corpo') : formatWeight(load) + ' kg adicionais'}`,
        lastSets: workSets(last.entry), lastDate: last.session.day,
        explanation: timed?`Mantenha a prancha por ${ex.low}–${ex.high} segundos conforme tolerância, sem perder a postura. Aumente alguns segundos apenas quando estiver confortável. Tempo sustentado não é repetição nem permite calcular 1RM.`:
          `Consolide a faixa de ${ex.low}–${ex.high} repetições com execução controlada. ${elastic?'A tensão da faixa elástica não é estimada em quilogramas pelo app.':'A carga informada é apenas o peso adicional.'} O app não calcula força máxima nem sugere aumentá-la automaticamente neste movimento.`,
      };
    }
    if (!h.length) return {
      level: 'start', title: 'Primeiro registro', last: null, next: null,
      explanation: ex.example
        ? 'As cargas exibidas são um modelo informado por você, não um treino salvo. Registre repetições e esforço reais.'
        : 'Registre sua primeira sessão: carga, repetições e repetições em reserva (RIR).',
    };
    const last = h[0];
    const lastTop = topSet(last.entry);
    const next = Number(lastTop.load);
    const lastText = `${formatWeight(next)} ${ex.unit} · ${lastTop.reps} rep. no topo`;
    const base = { last: lastText, next, lastSets: workSets(last.entry), lastDate: last.session.day };
    if (ex.knee && !kneeSafe(last)) {
      const notice = last.entry.pain === null || last.entry.pain === undefined
        ? 'Registre a dor no joelho durante o exercício (inclusive 0) antes de considerar subir.'
        : last.entry.pain > 0
          ? 'Houve desconforto no joelho: não aumente a carga; reavalie técnica, recuperação e sintomas.'
          : last.session.kneeNextDay === null || last.session.kneeNextDay === undefined
            ? 'Aguarde e registre como ficou o joelho no dia seguinte antes de aumentar.'
            : 'Houve sintoma no dia seguinte: mantenha ou reduza carga e procure avaliação se persistir.';
      return { ...base, level: 'protect', title: 'Não aumentar por enquanto', explanation: notice };
    }
    const qualified = successful(last, ex);
    if (!qualified) {
      const hasRir = workSets(last.entry).every(s => cleanNumber(s.rir) !== null);
      const plateau = h.length >= 3 && h.slice(0,3).every(item => {
        const top = topSet(item.entry); return top && Number(top.load) === next;
      }) && Number(lastTop.reps) <= Number(topSet(h[2].entry).reps);
      return {
        ...base, level: 'hold', title: plateau ? 'Reavalie o exercício' : 'Mantenha a carga',
        explanation: plateau
          ? 'Três registros sem avanço no topo: revise descanso, técnica e recuperação antes de trocar a variação. Não mude exercício automaticamente.'
          : hasRir
            ? `Primeiro consolide a faixa de ${ex.low}–${ex.high} repetições com técnica e 1–3 RIR.`
            : 'Registre o RIR em todas as séries efetivas para liberar recomendações mais confiáveis.',
      };
    }
    if (h.length < 2 || !successful(h[1], ex) || Number(topSet(h[1].entry).load) !== next ||
      (ex.knee && !kneeSafe(h[1]))) {
      return { ...base, level: 'confirm', title: 'Confirme mais uma sessão',
        explanation: 'Você atingiu a meta uma vez. Repita com boa técnica e recuperação antes de aumentar.' };
    }
    const candidate = roundWeight(next + Number(ex.step));
    return { ...base, level: 'increase', title: `Pode testar ${formatWeight(candidate)} ${ex.unit}`,
      next: candidate,
      explanation: `Duas sessões consecutivas no topo da faixa (${ex.high} rep.) com esforço controlado${ex.knee ? ' e sem sintomas relatados' : ''}. Aumente somente se a execução seguir boa; comece na parte baixa da faixa.` };
  }
  // A rodada só termina quando os quatro blocos distintos foram concluídos.
  // Repetir um bloco já feito não apaga os blocos ainda pendentes.
  // Rotation recognizes a saved session with confirmed work, not the number
  // of sides or completion of every planned exercise. Contradictions require
  // review before selecting another block automatically.
  function sessionActivity(session) {
    const entries=Array.isArray(session?.entries)?session.entries:[];
    const sideIds=new Set(entries.filter(hasSide).map(e=>e.id));
    const skipped=new Set((Array.isArray(session?.skipped)?session.skipped:[]).map(x=>typeof x==='string'?x:x?.id));
    let performed=false,sideReviewRequired=false;
    for(const entry of entries){
      if(!entry)continue;
      if(sideIds.has(entry.id)&&entries.filter(e=>e?.id===entry.id).length!==1){sideReviewRequired=true;continue;}
      if(!hasSide(entry)){performed=performed||workSets(entry).length>0;continue;}
      const q=!skipped.has(entry.id)&&!entry.skipped&&entry.status!=='skipped'&&sideAdapter()?.counts(entry,'saved');
      if(!q?.ok){sideReviewRequired=true;continue;}
      performed=performed||q.logicalWorkSlots>0;
    }
    return {performed,sideReviewRequired};
  }
  function pendingWorkouts(sessions, rotation = ['A', 'C', 'B', 'D']) {
    const order = [...new Set(rotation)];
    const done = new Set();
    let completedRounds = 0;
    const scoped=(sessions || []).filter(s=>order.includes(s.planId));
    const activity=scoped.map(s=>({session:s,...sessionActivity(s)}));
    const byId=new Map();
    for(const s of scoped)if(typeof s.id==='string'&&s.id){
      const old=byId.get(s.id)||{count:0,hasSide:false};
      byId.set(s.id,{count:old.count+1,hasSide:old.hasSide||(Array.isArray(s.entries)&&s.entries.some(hasSide))});
    }
    const conflicts=new Set([...byId].filter(([,v])=>v.count>1&&v.hasSide).map(([id])=>id));
    const sideReviewRequired=conflicts.size>0||activity.some(row=>row.sideReviewRequired);
    const ordered = activity.filter(row=>row.performed&&!row.sideReviewRequired&&!conflicts.has(row.session.id)).map(row=>row.session)
      .sort((a,b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
    for (const session of ordered) {
      if (done.has(session.planId)) continue;
      done.add(session.planId);
      if (done.size === order.length) {
        completedRounds++;
        done.clear();
      }
    }
    return {
      pending: order.filter(id => !done.has(id)),
      completed: order.filter(id => done.has(id)),
      completedRounds,
      ...(sideReviewRequired?{sideReviewRequired:true}:{}),
    };
  }
  function nextWorkout(sessions, fatigue, kneePain, rotation = ['A', 'C', 'B', 'D']) {
    const queue = pendingWorkouts(sessions, rotation);
    if(queue.sideReviewRequired)return {...queue,id:null,rest:true,modified:true,
      reason:'Há registros por lado incompatíveis. Revise o histórico antes de escolher o próximo bloco.'};
    const last = [...(sessions || [])]
      .filter(s => rotation.includes(s.planId) && sessionActivity(s).performed)
      .sort((a,b) => (b.timestamp || '').localeCompare(a.timestamp || ''))[0];
    const legBlocked = fatigue === 'alta' || (kneePain != null && Number(kneePain) > 0);
    let choice = queue.pending.find(id => id !== last?.planId) || queue.pending[0];
    let modified = choice !== queue.pending[0];
    if (legBlocked && ['C','D'].includes(choice)) {
      const other = queue.pending.find(id => ['A','B'].includes(id) && id !== last?.planId);
      if (!other) return {
        ...queue, id: null, rest: true, modified: true,
        reason: 'Pernas sensíveis e nenhum treino de superiores pendente: priorize a recuperação. Os blocos de pernas continuam na fila.',
      };
      choice = other;
      modified = true;
    }
    return {
      ...queue, id: choice, rest: false, modified,
      reason: legBlocked && modified
        ? 'Fadiga ou dor nas pernas: antecipe um treino de superiores ainda pendente. Os demais continuam na fila.'
        : queue.completed.length > 0
          ? 'Próximo bloco pendente desta rodada. Você pode mudar a ordem sem perder os outros.'
          : queue.completedRounds > 0
            ? 'Rodada completa! Vamos começar uma nova sequência, respeitando sua recuperação.'
            : 'Inicie pelo bloco sugerido ou escolha outro. Os que não fizer continuam pendentes.',
    };
  }
  // Compara a mesma posição de série, inclusive diferenciando aquecimento de série efetiva.
  function compareSet(previous, current) {
    if([previous,current].some(v=>v&&['left','right','sideSeries'].some(k=>Object.hasOwn(v,k))))
      return {kind:'neutral',label:'Compare somente registros do mesmo lado e contexto.'};
    if (!previous) return { kind:'none', label:'Primeiro registro desta série.' };
    if (!!previous.warmup !== !!current?.warmup)
      return { kind:'neutral', label:'Tipo de série diferente: comparação não aplicável.' };
    const load = cleanNumber(current?.load), reps = cleanNumber(current?.reps);
    const oldLoad = cleanNumber(previous.load), oldReps = cleanNumber(previous.reps);
    if (load === null || reps === null || reps < 1)
      return { kind:'none', label:'Registre carga e repetições para comparar.' };
    if (oldLoad === null || oldReps === null)
      return { kind:'none', label:'Não há valores anteriores comparáveis.' };
    if (load > oldLoad) return {
      kind: reps >= oldReps ? 'good' : 'neutral',
      label: reps >= oldReps
        ? `Carga +${formatWeight(roundWeight(load - oldLoad))} kg mantendo ou superando as repetições.`
        : 'Carga maior com menos repetições: avalie técnica e esforço.',
    };
    if (load === oldLoad && reps > oldReps)
      return {kind:'good',label:`+${reps - oldReps} repetição(ões) com a mesma carga!`};
    if (load === oldLoad && reps === oldReps)
      return {kind:'neutral',label:'Carga e repetições mantidas.'};
    if (load === oldLoad)
      return {kind:'neutral',label:'Menos repetições hoje: observe recuperação e fadiga.'};
    return {kind:'neutral',label:'Carga reduzida hoje: ajuste conforme sua recuperação.'};
  }
  // Força estimada por serie efetiva (Epley). Nunca usada como 1RM medido.
  function estimateStrength(load, reps) {
    const nLoad = cleanNumber(load), nReps = cleanNumber(reps);
    if (nLoad === null || nReps === null || nLoad <= 0 || nReps < 1 || nReps > 30) return null;
    return roundWeight(nLoad * (1 + Number(nReps) / 30));
  }
  function entryStrength(entry) {
    if (SETS.allowsZero(entry)) return null;
    const scores = workSets(entry).map(set => estimateStrength(set.load, set.reps)).filter(Number.isFinite);
    return scores.length ? Math.max(...scores) : null;
  }
  function strengthSeries(exercise, sessions, days = 90, now = Date.now()) {
    if (SETS.allowsZero(exercise)) return [];
    const cutoff = now - days * 86400000;
    return historyOf(sessions, exercise.id)
      .map(item => {
        const timestamp = Date.parse(item.session.timestamp || item.session.day || '');
        const ranked = workSets(item.entry).map(set => ({
          set, value: estimateStrength(set.load, set.reps),
        })).filter(row => Number.isFinite(row.value))
          .sort((a, b) => b.value - a.value);
        return {
          id: item.session.id,
          timestamp: item.session.timestamp || item.session.day,
          time: timestamp,
          day: item.session.day || (Number.isFinite(timestamp) ? new Date(timestamp).toISOString().slice(0,10) : ''),
          top: ranked[0]?.set || null,
          strength: ranked[0]?.value ?? null,
        };
      })
      .filter(item => Number.isFinite(item.time) && item.time >= cutoff && item.time <= now &&
        item.top && Number.isFinite(item.strength))
      .sort((a,b) => a.time - b.time || String(a.id).localeCompare(String(b.id)));
  }
  function exerciseStrength(exercise, sessions, days = 90, now = Date.now()) {
    const points = strengthSeries(exercise, sessions, days, now);
    if (!points.length) return {
      id: exercise.id, name: exercise.name, group: exercise.group, unit: exercise.unit,
      count: 0, baseline: null, current: null, score: null, percent: null,
      firstTop: null, latestTop: null, firstDate: null, lastDate: null,
      ...(hasSideHistory(sessions,exercise.id)?{sideReviewRequired:true}:{}),
    };
    const first = points[0], latest = points[points.length - 1];
    const score = first.strength > 0 ? roundWeight(latest.strength / first.strength * 100) : 100;
    return {
      id: exercise.id,
      name: exercise.name,
      group: exercise.group,
      unit: exercise.unit,
      count: points.length,
      baseline: first.strength,
      current: latest.strength,
      score,
      percent: roundWeight(score - 100),
      firstTop: first.top,
      latestTop: latest.top,
      firstDate: first.day,
      lastDate: latest.day,
    };
  }
  function groupStrength(exercises, sessions, days = 90, now = Date.now()) {
    const groups = [...new Set((exercises || []).map(ex => ex.group))];
    return groups.map(group => {
      const items = (exercises || [])
        .filter(ex => ex.group === group && ex.active !== false)
        .map(ex => exerciseStrength(ex, sessions, days, now))
        .filter(item => item.count >= 2 && Number.isFinite(item.current));
      if (!items.length) return { group, tracked: 0, baseline: 100, current: null, delta: null, best: null, items: [] };
      const current = roundWeight(items.reduce((sum, item) => sum + item.score, 0) / items.length);
      const ranked = [...items].sort((a, b) => b.percent - a.percent || b.current - a.current);
      return {
        group,
        tracked: items.length,
        baseline: 100,
        current,
        delta: roundWeight(current - 100),
        best: ranked[0],
        items: ranked,
      };
    });
  }
  function strengthLeaders(exercises, sessions, days = 90, limit = 6, now = Date.now()) {
    return (exercises || [])
      .filter(ex => ex.active !== false)
      .map(ex => exerciseStrength(ex, sessions, days, now))
      .filter(item => item.count >= 2 && Number.isFinite(item.current))
      .sort((a, b) => b.percent - a.percent || b.current - a.current)
      .slice(0, limit);
  }
  function progress(weights, start, goal) {
    const weight=v=>{const n=cleanNumber(v);return n!==null&&n>0?n:null;};
    const latest = [...(weights || [])].filter(row=>row&&weight(row.weight)!==null).sort((a,b)=> (b.date || '').localeCompare(a.date || ''))[0];
    const initial=weight(start),target=weight(goal);
    const current = latest ? weight(latest.weight) : initial;
    const lost = initial!==null&&current!==null?initial-current:null;
    const total = initial!==null&&target!==null?initial-target:null;
    return { current, lost: lost===null?null:roundWeight(lost), remaining: current!==null&&target!==null?roundWeight(current-target):null,
      percent: lost===null||total===null?null:total>0?Math.max(0, Math.min(100, Math.round(lost / total * 100))):0 };
  }
  const api = { workSets, hasSideHistory, sessionActivity, historyOf, topSet, cleanNumber, formatWeight, successful, kneeSafe, recommend, pendingWorkouts, nextWorkout, compareSet, estimateStrength, entryStrength, strengthSeries, exerciseStrength, groupStrength, strengthLeaders, progress };
  root.AcademiaEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
