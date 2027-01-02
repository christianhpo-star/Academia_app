(function installDose(root) {
  'use strict';
  const SETS = root.ForjaTrainingSets || (typeof require === 'function' ? require('./training-sets.js') : null);
  /*
   * FORJA / dose-analysis v1. References:
   * ACSM 2026, DOI 10.1249/MSS.0000000000003897
   * Pelland et al. 2026, DOI 10.1007/s40279-025-02344-w
   * Robinson et al. 2024, PMID 38970765
   * The half-weight for secondary-muscle sets is a descriptive convention
   * from a population-level meta-regression, not a precise biological dose.
   * All escalation gates below are unvalidated, conservative product rules.
   */
  const MUSCLES = [
    ['peito','Peito'],['costas','Costas'],['ombros','Ombros'],
    ['biceps','Bíceps'],['triceps','Tríceps'],['quadriceps','Quadríceps'],
    ['posteriores','Posteriores'],['gluteos','Glúteos'],
    ['panturrilhas','Panturrilhas'],['adutores','Adutores'],['abdutores','Abdutores'],
    ['abdomen','Abdômen'],
  ];
  const MAP = Object.create(null);
  const map = (ids, direct, indirect=[]) => {
    for (const id of ids.split(' ')) MAP[id] = { direct, indirect };
  };
  map('pulley-aberto pulley-fechado puxada-neutra puxada-estribo puxada-articulada', ['costas'], ['biceps']);
  map('remada-baixa remada-baixa-triangulo remada-curvada-pronada remada-cavalinho remada-unilateral-halter remada-articulada', ['costas'], ['biceps']);
  map('pullover-polia pullover-maquina', ['costas']);
  map('face-pull face-pull-alto face-pull-elastico', ['ombros'], ['costas']);
  map('encolhimento-halteres encolhimento-barra encolhimento-smith encolhimento-polia elevacao-y-inclinada elevacao-y-elastico', ['ombros'], ['costas']);
  map('crucifixo-inverso-banco crucifixo-inverso-elastico', ['ombros'], ['costas']);
  map('elevacao-frontal-polia elevacao-lateral-maquina elevacao-lateral-sentado elevacao-lateral-unilateral-polia elevacao-frontal-halteres remada-alta-polia', ['ombros']);
  map('desenvolvimento-barra desenvolvimento-maquina-neutro desenvolvimento-halter-sentado', ['ombros'], ['triceps']);
  map('voador-inverso crucifixo-inverso-halter crucifixo-inverso-polia', ['ombros'], ['costas']);
  map('remada-peito-apoiado puxada-unilateral-polia', ['costas'], ['biceps']);
  map('rosca-w rosca-martelo rosca-inversa rosca-scott rosca-maquina', ['biceps']);
  map('rosca-inclinada-halter rosca-polia-baixa', ['biceps']);
  map('supino-halteres supino-barra supino-inclinado supino-maquina supino-canadense', ['peito'], ['triceps','ombros']);
  map('voador crucifixo-cabo crossover-polia', ['peito']);
  map('crucifixo-inclinado-halter', ['peito']);
  map('supino-inclinado-maquina supino-declinado-maquina', ['peito'], ['triceps','ombros']);
  map('elevacao-lateral desenvolvimento-halter remada-alta', ['ombros'], ['triceps']);
  map('elevacao-lateral-polia', ['ombros']);
  map('desenvolvimento-maquina', ['ombros'], ['triceps']);
  map('triceps-testa triceps-corda triceps-polia-w triceps-maquina triceps-frances mergulho-maquina', ['triceps']);
  map('triceps-unilateral-polia triceps-coice-halter', ['triceps']);
  map('agachamento-hack agachamento-livre leg-press agachamento-goblet agachamento-pendulo belt-squat', ['quadriceps'], ['gluteos']);
  map('agachamento-smith leg-press-horizontal', ['quadriceps'], ['gluteos']);
  map('bulgaro passada-reversa avanco-halteres afundo-estatico step-up-baixo', ['quadriceps'], ['gluteos']);
  map('extensora extensora-d', ['quadriceps']);
  map('extensora-unilateral', ['quadriceps']);
  map('flexora-c flexora-d flexora-sentada', ['posteriores']);
  map('flexora-unilateral flexora-em-pe', ['posteriores']);
  map('panturrilha-leg panturrilha-banco panturrilha-em-pe panturrilha-hack', ['panturrilhas']);
  map('panturrilha-unilateral-pe', ['panturrilhas']);
  map('stiff terra-romeno-halter', ['posteriores'], ['gluteos']);
  map('elevacao-pelvica gluteo-cabo gluteo-coice-maquina ponte-gluteo', ['gluteos']);
  map('hip-thrust-maquina', ['gluteos']);
  map('pull-through-polia', ['gluteos'], ['posteriores']);
  map('sumo-maquina', ['gluteos'], ['quadriceps','adutores']);
  map('abdutora abdutora-inclinada', ['abdutores']);
  map('abducao-polia', ['abdutores']);
  map('cadeira-adutora', ['adutores']);
  map('aducao-polia', ['adutores']);
  map('prancha-frontal prancha-joelhos prancha-lateral', ['abdomen']);
  map('abdominal-solo abdominal-inverso abdominal-polia pallof-press', ['abdomen']);
  map('abdominal-bicicleta dead-bug bird-dog elevacao-joelhos-suspenso', ['abdomen']);
  map('woodchop-polia flexao-lateral-polia', ['abdomen']);
  map('panturrilha-smith panturrilha-sentada-maquina', ['panturrilhas']);
  map('agachamento-sumo-halter', ['gluteos'], ['quadriceps','adutores']);
  map('passada-lateral-halter', ['abdutores','gluteos'], ['quadriceps']);
  map('extensao-lombar-45 extensao-lombar-maquina', ['gluteos'], ['posteriores']);
  map('extensao-lombar-horizontal', ['gluteos','posteriores']);
  map('graviton-barra', ['costas'], ['biceps']);
  map('graviton-paralelas', ['peito','triceps'], ['ombros']);
  map('abdominal-inclinado abdominal-maquina', ['abdomen']);

  const labelFor = id => MUSCLES.find(row=>row[0]===id)?.[1] || id;
  function validDate(day) {
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
    const time=Date.parse(day+'T12:00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===day;
  }
  const dayAge=(today,day)=>(validDate(today)&&validDate(day))
    ? Math.round((Date.parse(today+'T12:00:00Z')-Date.parse(day+'T12:00:00Z'))/86400000):NaN;
  const number=v=>v==null||v===''?null:
    (Number.isFinite(Number(v))?Number(v):null);
  const hasSide = entry => !!entry && Object.hasOwn(entry,'sideSeries');
  const sideAdapter = () => root.ForjaUnilateralEntry || (typeof module !== 'undefined' && module.exports ? require('./unilateral-entry.js') : null);
  const hasSideHistory = (sessions,id) => (sessions || []).some(s=>(s?.entries||[]).some(e=>e?.id===id&&hasSide(e)));
  function workSets(entry) {
    return hasSide(entry)?[]:SETS.workSets(entry);
  }
  function doseItem(id,sets) {
    const profile=MAP[id];
    if(!profile)return null;
    return {id,sets,profile};
  }
  function initStats() {
    return Object.fromEntries(MUSCLES.map(([id,label])=>[id,{
      id,label,direct7:0,indirect7:0,estimated7:0,
      direct28:0,indirect28:0,estimated28:0,
      prior21:0,activeDays7:[],activeDays28:[],lastDay:null,
    }]));
  }
  function accumulate(stats,id,sets,day,today) {
    const item=doseItem(id,sets);
    if(!item || !item.sets) return !!item;
    const age=dayAge(today,day);
    if(!Number.isFinite(age) || age<0 || age>=28) return true;
    const {direct,indirect}=item.profile;
    for(const muscle of direct){
      const m=stats[muscle];m.direct28+=item.sets;
      m.estimated28+=item.sets;
      if(!m.activeDays28.includes(day))m.activeDays28.push(day);
      if(m.lastDay===null || day>m.lastDay)m.lastDay=day;
      if(age<7){m.direct7+=item.sets;m.estimated7+=item.sets;if(!m.activeDays7.includes(day))m.activeDays7.push(day);}
      else m.prior21+=item.sets;
    }
    for(const muscle of indirect){
      const m=stats[muscle];const part=.5*item.sets;
      m.indirect28+=part;m.estimated28+=part;
      if(!m.activeDays28.includes(day))m.activeDays28.push(day);
      if(m.lastDay===null || day>m.lastDay)m.lastDay=day;
      if(age<7){m.indirect7+=part;m.estimated7+=part;if(!m.activeDays7.includes(day))m.activeDays7.push(day);}
      else m.prior21+=part;
    }
    return true;
  }
  function volume({strengthSessions=[],draft=null,today=''}={}) {
    const stats=initStats();
    let unknown=0, known=0, actualEntries=0, completedSessions=0;
    let completePairs=0,partialPairs=0,invalidSideEntries=0,duplicateSideSessions=0,draftEditExcluded=false;
    const sideExerciseIds=new Set();
    const consume=(entries,day,phase,skippedRows=[])=>{
      const sideIds=new Set(entries.filter(hasSide).map(e=>e.id));
      const skipped=new Set((Array.isArray(skippedRows)?skippedRows:[]).map(x=>typeof x==='string'?x:x?.id));
      let performed=false;
      for(const entry of entries){
        if(!entry)continue;
        let count;
        if(sideIds.has(entry.id)&&entries.filter(e=>e?.id===entry.id).length!==1){
          if(hasSide(entry)){invalidSideEntries++;sideExerciseIds.add(entry.id);}continue;
        }
        if(hasSide(entry)){
          sideExerciseIds.add(entry.id);
          const q=!skipped.has(entry.id)&&!entry.skipped&&entry.status!=='skipped'&&sideAdapter()?.counts(entry,phase);
          if(!q?.ok){invalidSideEntries++;continue;}
          completePairs+=q.completePairs;partialPairs+=q.partialPairs;
          performed=performed||q.logicalWorkSlots>0;
          // Complete pairs can enter the existing symmetric estimate once.
          // Partial pairs are reported separately, never an anatomical dose.
          count=q.completePairs;
        }else count=workSets(entry).length;
        if(!count)continue;
        performed=true;actualEntries++;
        if(!MAP[entry.id])unknown++;
        else known++;
        accumulate(stats,entry.id,count,day,today);
      }
      return performed;
    };
    for(const s of strengthSessions||[])if(!validDate(s?.day)&&Array.isArray(s?.entries)){
      for(const e of s.entries.filter(hasSide)){invalidSideEntries++;sideExerciseIds.add(e.id);}
    }
    const scoped=(strengthSessions||[]).filter(s=>{const age=dayAge(today,s?.day);return Number.isFinite(age)&&age>=0&&age<28;});
    const bySession=new Map();
    for(const s of scoped)if(typeof s.id==='string'&&s.id){const rows=bySession.get(s.id)||[];rows.push(s);bySession.set(s.id,rows);}
    const conflicts=new Set([...bySession].filter(([,rows])=>rows.length>1&&rows.some(s=>Array.isArray(s.entries)&&s.entries.some(hasSide))).map(([id])=>id));
    duplicateSideSessions=conflicts.size;
    for(const session of scoped){
      const entries=Array.isArray(session.entries)?session.entries:[];
      if(conflicts.has(session.id)){for(const e of entries.filter(hasSide))sideExerciseIds.add(e.id);continue;}
      if(consume(entries,session.day,'saved',session.skipped))completedSessions++;
    }
    if(draft?.entries && validDate(today)){
      const entries=Object.values(draft.entries);
      const original=(strengthSessions||[]).find(s=>draft.editingId&&s.id===draft.editingId);
      // Editing a saved side session is not a second workout. Keep the saved
      // estimate until the edit is confirmed; don't add its draft again.
      if(draft.editingId&&(entries.some(hasSide)||(Array.isArray(original?.entries)&&original.entries.some(hasSide))))draftEditExcluded=true;
      else consume(entries,today,'draft',draft.skipped);
    }
    const sideCoveragePartial=partialPairs>0||invalidSideEntries>0||duplicateSideSessions>0||draftEditExcluded;
    const rows=Object.values(stats).map(m=>({
      ...m, priorWeekly:m.prior21/3,
      days7:m.activeDays7.length,days28:m.activeDays28.length,
    }));
    return {rows,unknown,known,actualEntries,completedSessions,fromDraft:!!draft,
      completePairs,partialPairs,invalidSideEntries,duplicateSideSessions,draftEditExcluded,sideCoveragePartial,
      sideExerciseIds:[...sideExerciseIds].sort(),
      hasEvidence:completedSessions>0,coverage:actualEntries&&!sideCoveragePartial?known/actualEntries:null};
  }
  function recentExercise(exId,sessions,today) {
    return (Array.isArray(sessions)?sessions:[])
      .filter(s=>{
        const age=dayAge(today,s?.day);
        return age>=0 && age<28;
      }).flatMap(s=>{
        return (s.entries||[]).filter(en=>en?.id===exId && workSets(en).length)
          .map(en=>({session:s,entry:en}));
      }).sort((a,b)=>String(b.session.timestamp||b.session.day).localeCompare(String(a.session.timestamp||a.session.day)));
  }
  const estimatedStrength=set=>{
    const load=number(set?.load),reps=number(set?.reps);
    return load>0&&reps>=1&&reps<=30 ? load*(1+reps/30):null;
  };
  function bestEffort(entry) {
    if (SETS.allowsZero(entry)) return null;
    const ranked=workSets(entry).map(s=>({set:s,score:estimatedStrength(s)}))
      .filter(row=>row.score!==null).sort((a,b)=>b.score-a.score);
    return ranked[0]||null;
  }
  function kneeRelevant(profile) {
    return [...profile.direct,...profile.indirect].some(id=>['quadriceps','posteriores','gluteos'].includes(id));
  }
  function currentPain(draft,id) {
    const raw=draft?.entries?.[id];
    return raw ? number(raw.pain) : null;
  }
  function recoverySignal({settings={},muaySessions=[],today,draft=null,profile=null}={}) {
    if(settings.fatigue==='alta')return 'Você informou fadiga alta.';
    if(draft?.energy==='intenso')return 'Você informou muita fadiga na sessão.';
    if(settings.kneePain!=='' && settings.kneePain!=null && number(settings.kneePain)>0 &&
       profile && kneeRelevant(profile))return 'Há desconforto atual no joelho.';
    const recentMuay=(muaySessions||[]).filter(s=>{
      const age=dayAge(today,s?.day);
      return age>=0 && age<=1;
    });
    if(recentMuay.some(s=>{
      const n=number(s.intensity);return s.day===today || n===null || n>=7;
    }))return 'Há Muay Thai hoje ou sessão recente intensa ou sem esforço informado. Não aumente o volume automaticamente.';
    return null;
  }
  function candidateFor(exercise,sessionRows,draft,summary,settings,muaySessions,today) {
    const entry=draft?.entries?.[exercise.id];
    if(summary?.sideCoveragePartial||hasSide(entry)||hasSideHistory(sessionRows,exercise.id))
      return {eligible:false,reason:'Revise o histórico por lado e a cobertura do volume antes de acrescentar séries.'};
    if(!entry || !MAP[exercise.id])return {eligible:false,reason:'Exercício não mapeado ou não presente no treino atual.'};
    if(draft?.extraChoice)return {eligible:false,reason:'Já existe um acréscimo opcional escolhido nesta sessão.'};
    const profile=MAP[exercise.id];
    if(draft?.energy!=='leve')return {eligible:false,reason:'A sessão ainda não foi registrada como leve/com energia sobrando.'};
    if(exercise.knee && currentPain(draft,exercise.id)!==0)
      return {eligible:false,reason:'Joelho não avaliado como sem dor (0) neste exercício.'};
    const recovery=recoverySignal({settings,muaySessions,today,draft,profile});
    if(recovery)return {eligible:false,reason:recovery};
    const work=workSets(entry);
    if(!work.length)return {eligible:false,reason:'Ainda não há séries efetivas realizadas neste exercício.'};
    if(work.length>=12)return {eligible:false,reason:'Limite de séries por exercício atingido.'};
    // Never offer a second bonus after the user has already added a fifth row.
    // Allow at most one extra row relative to the configured workout template.
    if((entry.sets||[]).length!==Number(exercise.sets))
      return {eligible:false,reason:'A quantidade de séries já foi ajustada nesta sessão; não sugerir aumentos adicionais.'};
    // A bonus series is considered only after planned work has actually been
    // completed, never while empty rows are still awaiting execution.
    const plannedWorkRows=(entry.sets||[]).filter(row=>!row?.warmup);
    if(!plannedWorkRows.length || work.length<plannedWorkRows.length ||
        plannedWorkRows.some(row=>number(row?.reps)===null || number(row?.reps)<=0))
      return {eligible:false,reason:'Conclua primeiro as séries planejadas antes de considerar volume adicional.'};
    if(work.some(s=>number(s.rir)===null || number(s.rir)<2))
      return {eligible:false,reason:'Faltam RIR válidos ou há esforço elevado nas séries registradas.'};
    const history=recentExercise(exercise.id,sessionRows,today)
      .filter(item=>dayAge(today,item.session.day)>=1);
    if(history.length<2)return {eligible:false,reason:'Ainda não há duas sessões anteriores comparáveis deste exercício.'};
    const top=history.slice(0,2).map(item=>bestEffort(item.entry));
    if(top.some(t=>!t||number(t.set.rir)===null||number(t.set.rir)<2))
      return {eligible:false,reason:'Histórico recente sem RIR suficiente para analisar a margem de esforço.'};
    if(top[0].score<top[1].score*.95)
      return {eligible:false,reason:'Estimativa de desempenho caiu em relação ao registro anterior; revise recuperação.'};
    if(kneeRelevant(profile)){
      for(const h of history.slice(0,2)){
        if(exercise.knee && (number(h.entry.pain)!==0||number(h.session.kneeNextDay)!==0))
          return {eligible:false,reason:'Joelho sem registro confirmado de ausência de sintomas nos dias anteriores.'};
      }
    }
    const dominant=profile.direct[0];
    const muscle=summary.rows.find(m=>m.id===dominant);
    if(!muscle || muscle.priorWeekly<=0)
      return {eligible:false,reason:'Não há referência semanal comparável para este grupo muscular.'};
    if(muscle.estimated7>muscle.priorWeekly+1)
      return {eligible:false,reason:'O volume já supera a média registrada nas três semanas anteriores.'};
    const lastMuscleDay=history[0]?.session.day;
    if(lastMuscleDay && dayAge(today,lastMuscleDay)<2)
      return {eligible:false,reason:'Há uma sessão recente do mesmo exercício; priorize recuperação.'};
    // *1 series* is a guarded, optional experiment, never an automatic prescription.
    return {eligible:true,muscleId:dominant,exerciseId:exercise.id,
      muscle:labelFor(dominant),exercise:exercise.name,
      note:'Pode considerar uma única série adicional opcional, mantendo carga e técnica; não aumente a carga simultaneamente. Pare se houver dor, queda de execução ou fadiga.'};
  }
  function analyze({strengthSessions=[],muaySessions=[],exercises=[],draft=null,
    settings={},today=''}={}) {
    const summary=volume({strengthSessions,draft,today});
    const active=exercises.filter(ex=>draft?.entries?.[ex.id]);
    const options=[];
    for(const ex of active){
      const v=candidateFor(ex,strengthSessions,draft,summary,settings,muaySessions,today);
      if(v.eligible)options.push(v);
    }
    const anyRecovery=recoverySignal({settings,muaySessions,today,draft,
      profile:{direct:['quadriceps'],indirect:[]}});
    const missing=summary.unknown>0;
    const suggestions=[];
    if(anyRecovery)suggestions.push({
      level:'recover',title:'Priorize recuperação antes de acrescentar volume',reason:anyRecovery,
    });
    else if(summary.sideCoveragePartial&&draft)suggestions.push({
      level:'maintain',title:'Revise a cobertura do volume',
      reason:'Há registros por lado parciais, incompatíveis ou em edição. Não sugerir séries adicionais até revisar.',
    });
    else if(draft?.extraChoice)suggestions.push({
      level:'maintain',title:'Acréscimo opcional já escolhido nesta sessão',
      reason:'Registre ou retire o acréscimo escolhido antes de considerar outra opção. Não some automaticamente séries e novos equipamentos.',
    });
    else if(draft && options.length){
      const choice=options.sort((a,b)=>a.muscle.localeCompare(b.muscle,'pt-BR'))[0];
      suggestions.push({
        level:'consider',title:`Uma série opcional em ${choice.exercise}`,
        reason:`${choice.muscle}: o histórico recente apresenta ao menos duas sessões comparáveis e o volume da semana não excede claramente o padrão registrado. ${choice.note}`,
        exerciseId:choice.exerciseId,
      });
    } else if(draft){
      suggestions.push({
        level:'maintain',title:'Mantenha o volume planejado por enquanto',
        reason:'Os dados de execução, RIR, recuperação e volume ainda não justificam sugerir séries extras. Registre somente o que realizar.',
      });
    }
    if(missing)suggestions.push({
      level:'unknown',title:'Alguns exercícios não têm mapeamento muscular',
      reason:`Há ${summary.unknown} registro(s) de exercício sem classificação disponível. Eles não entram no volume muscular estimado; isso limita a análise.`,
    });
    const objectives=['recomposition','fat_loss','muscle_gain','maintenance'];
    const objective=objectives.includes(settings?.goalMode)?settings.goalMode:'recomposition';
    return {summary,suggestions,candidates:options,objective,
      disclaimer:'Estimativas de treinamento, não medição de hipertrofia, diagnóstico ou promessa de resultado. Indicadores de disponibilidade e limites para +1 série são heurísticas do FORJA.',
    };
  }
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const val=value=>Number(value).toLocaleString('pt-BR',{maximumFractionDigits:1});
  function renderPanel(data,{duringWorkout=false}={}) {
    const rows=data.summary.rows.filter(m=>m.estimated28>0 || m.estimated7>0);
    const objectiveLabel={recomposition:'Recomposição',fat_loss:'Preservar músculo',
      muscle_gain:'Ganho de massa',maintenance:'Manutenção'}[data.objective]||'Recomposição';
    return `<section class="card dose-card" aria-labelledby="dose-title">
      <div class="row-between"><h2 class="section-title" id="dose-title">Volume por grupo muscular</h2><span class="pill green">${escape(objectiveLabel)}</span></div>
      <p class="small muted">Séries efetivas realizadas, não planejadas. Exercícios principais contam como uma série por músculo; participações auxiliares como 0,5 (estimativa de pesquisa, não medida individual).</p>
      ${data.summary.sideCoveragePartial?'<p class="small muted" role="status">Estimativa parcial: registros por lado incompletos, incompatíveis ou em edição não entram como pares completos. Consulte o histórico.</p>':''}
      ${rows.length?`<div class="dose-table" role="table" aria-label="Volume de treino estimado nos últimos sete e vinte e oito dias">
        <div role="row" class="dose-header"><span role="columnheader">Grupo</span><span role="columnheader">7 dias</span><span role="columnheader">Média 28 dias/sem.</span></div>
        ${rows.map(m=>`<div role="row" class="dose-row"><strong role="cell">${escape(m.label)}</strong><span role="cell">${val(m.estimated7)}</span><span role="cell">${val(m.estimated28/4)}</span></div>`).join('')}
      </div>`:'<p class="small muted">Ainda não há séries registradas e classificadas nesta janela de 28 dias.</p>'}
      <p class="tiny muted">Uma semana não define se você está ganhando ou perdendo massa muscular. A média de 28 dias é descritiva; não é uma meta mínima nem um limite máximo.</p>
      ${duringWorkout?`<div class="dose-recommendations" aria-live="polite">
        <strong>O que ajustar hoje?</strong>
        ${data.suggestions.map(s=>`<div class="dose-suggestion dose-${escape(s.level)}"><strong>${escape(s.title)}</strong><p>${escape(s.reason)}</p>${s.level==='consider' && s.exerciseId?`<button type="button" class="secondary small-button mt-12" data-action="dose-add-one" data-ex="${escape(s.exerciseId)}">Adicionar 1 série opcional</button>`:''}</div>`).join('')}
      </div>`:''}
      ${data.summary.unknown && !duringWorkout ? `<p class="small muted">${data.summary.unknown} exercício(s) sem classificação não entraram nesta estimativa.</p>`:''}
      <p class="tiny muted">${escape(data.disclaimer)}</p>
    </section>`;
  }
  root.ForjaDose={MUSCLES,MAP,validDate,dayAge,workSets,volume,
    candidateFor,recoverySignal,analyze,renderPanel};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaDose;
})(typeof globalThis !== 'undefined' ? globalThis : this);
