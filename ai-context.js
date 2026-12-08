/* FORJA — prepare a limited read-only AI consultation on-device.
 * No provider, credentials, fetch, persistence, or application of AI output.
 * A future authenticated gateway can consume a deliberately approved context. */
(function installAI(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const C=root.ForjaCatalogRecommendations||(node?require('./catalog-recommendations.js'):null);
  const H=root.ForjaMuscleHistory||(node?require('./muscle-history.js'):null);
  const D=root.ForjaDose||(node?require('./dose.js'):null);
  const E=root.AcademiaEngine||(node?require('./engine.js'):null);
  const SCI=root.ForjaEvidence||(node?require('./evidence-library.js'):null);
  const INTENTS=Object.freeze({
    distribution:'Revise a distribuição da ficha e possíveis sobreposições. Sugira manter, substituir ou revisar, sem somar exercícios automaticamente.',
    recovery:'Revise o contexto de recuperação, considerando a musculação e Muay Thai. Sugira prioridades sem afirmar prontidão fisiológica.',
    progression:'Revise a possibilidade de progressão de carga ou séries. Respeite os sinais de cautela e os registros efetivos.'
  });
  const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function build({strengthSessions=[],muaySessions=[],exercises=[],settings={},nutritionGoal='',today=''}={}){
    const goal=C.resolveGoal(settings,nutritionGoal);
    const explicit=Object.hasOwn(C.GOAL_LABELS,settings.goalMode)||
      ['recomposition','loss','gain','maintain'].includes(nutritionGoal);
    const week=H.analyze({strengthSessions,today,days:7});
    const month=H.analyze({strengthSessions,today,days:30});
    if(!week.validToday||!month.validToday)throw Error('Invalid reference date');
    const workload=C.workload({strengthSessions,today,muaySessions});
    const recovery=D.recoveryContext({settings,muaySessions,today});
    const inventory=new Map(SCI.register.exerciseReview.inventory.map(x=>[x.id,x]));
    const active=exercises.filter(x=>x?.active===true);
    const known=active.filter(x=>inventory.has(x.id)&&fold(x.name)===fold(inventory.get(x.id).name));
    const plan=known.map(x=>{
      const row=inventory.get(x.id);
      const profile=D.MAP[x.id]||(x.knee?{direct:['quadriceps'],indirect:[]}:null);
      const reason=D.recoverySignal({settings,muaySessions,today,profile});
      return {id:row.id,name:row.name,block:row.group,
        family:SCI.familyFor(x.id)?.id||null,
        plannedSets:Number.isInteger(x.sets)&&x.sets>=1&&x.sets<=12?x.sets:null,
        recordedSets7:workload.byExercise[x.id]?.week||0,
        progression:E.recommend(x,strengthSessions,reason).level};
    });
    const regions=month.rows.map(row=>({id:row.id,label:row.label,
      direct7:week.byId[row.id]?.directSets||0,indirect7:week.byId[row.id]?.indirectSets||0,
      direct30:row.directSets,indirect30:row.indirectSets,days30:row.days}));
    const ids=new Set(['currier-2026-acsm','pelland-2026-dose','kassiano-2022-variation','schumann-2022-concurrent',
      ...known.flatMap(x=>SCI.familyFor(x.id)?.sources||[])]);
    const references=SCI.register.entries.filter(x=>ids.has(x.id)).map(x=>({
      id:x.id,title:x.title,locator:x.locator,summary:x.summaryPt||null,limits:x.limitationsPt||null}));
    return {format:'FORJA_AI_TRAINING_CONTEXT_V1',language:'pt-BR',scope:'limited-training-summary',
      goal:{id:goal,label:C.GOAL_LABELS[goal],explicit},
      history:{sessions7:week.completedSessions,sessions30:month.completedSessions,
        sets7:week.totalSets,sets30:month.totalSets,mappedCoverage30:month.coverage,
        unknownSets30:month.unknownSets,regions},
      recovery:{...recovery},plan,omittedCustomizedExercises:active.length-known.length,references,
      limits:['Apenas registros concluídos; sem histórico não significa sem treino.',
        'Séries indiretas são registradas separadamente; a ponderação de 0,5 é descritiva.',
        'Muay Thai não equivale a séries; recuperação é sinal de cautela, não medição.',
        'Progressão é apenas o nível do motor local; cargas e séries individuais não são exportadas neste resumo.',
        'Ficha planejada não equivale a treino feito; variantes não têm cargas intercambiáveis.',
        'Não contém peso, alimentação, medicação, medidas corporais, notas, identificadores de sessões ou rascunhos. Exercícios personalizados são omitidos da ficha individual, não dos totais.',
        'Não faça diagnóstico, prescrição clínica, mudança automática de ficha ou inferência de dados ausentes.']};
  }
  function prepare(args={}){
    const intent=Object.hasOwn(INTENTS,args.intent)?args.intent:'distribution';
    return 'Atue como assistente de revisão de treino do FORJA. '+INTENTS[intent]+
      '\nUse apenas os dados e referências apresentados, explicite incerteza e diferencie evidência de heurística. Responda em português, com até três ações práticas e justificativa curta. Não invente fontes ou dados.\n\n'+
      JSON.stringify(build(args),null,2);
  }
  function renderPanel(){
    return '<details class="science-panel ai-panel"><summary><span>Assistente de IA</span><small>Consulta manual · sem modelo conectado</small></summary>'+
      '<div><p>Prepare uma consulta com seu contexto de treino. Você revisa e escolhe onde compartilhar; nada é enviado automaticamente.</p>'+
      '<div class="field"><label for="ai-consultation-intent">O que analisar?</label><select id="ai-consultation-intent">'+
      '<option value="distribution">Ficha e distribuição muscular</option><option value="recovery">Recuperação e Muay Thai</option><option value="progression">Progressão de carga e séries</option></select></div>'+
      '<button type="button" class="secondary full mt-12" data-action="ai-prepare">Preparar consulta</button>'+
      '<p id="ai-consultation-status" class="small muted" role="status" aria-live="polite"></p>'+
      '<div class="ai-result" hidden><div class="field"><label for="ai-consultation-text">Prévia · dados pessoais de treino</label>'+
      '<textarea id="ai-consultation-text" readonly rows="6" spellcheck="false"></textarea></div>'+
      '<button type="button" class="primary full mt-12" data-action="ai-copy">Copiar consulta</button></div>'+
      '<p class="small muted">Sem chave de API no aparelho. Conexão automática depende da escolha de provedor e configuração segura. O histórico completo continua em Seus dados.</p></div></details>';
  }
  const api=Object.freeze({VERSION:1,build,prepare,renderPanel});
  root.ForjaAI=api;
  if(node)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
