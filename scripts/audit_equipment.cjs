'use strict';
// Emit reproducible docs from the production-independent capability map.
const E=require('../training-equipment.js');
const A=require('./audit_training_catalog.cjs');
const V=require('../exercise-visuals.js').MAP;
const assert=require('node:assert/strict');
const cell=v=>String(v).replaceAll('|','&#124;').replace(/[\r\n]+/g,' ');
const row=a=>'| '+a.map(cell).join(' | ')+' |';
const setup=option=>option.map(k=>E.labels[k]).join(' + ');
function report(){
  const {rows}=A.audit();
  assert.deepEqual(rows.map(x=>x.id),E.ids);
  const common=new Map();
  for(const id of E.ids){
    const first=V[id]?.[0]?.src;
    if(!first) continue;
    const url=first.split('?')[0];
    if(!common.has(url)) common.set(url,[]);
    common.get(url).push(id);
  }
  const shared=[...common.values()].filter(ids=>ids.length>1);
  const scenarios=[
    ['Somente solo',['floor'],'home_none'],
    ['Solo e um halter',['floor','dumbbell']],
    ['Solo e par de halteres',['floor','pair']],
    ['Solo, par e banco plano',['floor','pair','bench']],
    ['Solo, elástico e ancoragem',['floor','band','anchor']],
    ['Todos os recursos',Object.keys(E.labels),'gym']
  ].map(([name,items,location='home_equipment'])=>{
    const sites={[location==='gym'?'gym':'home']:{confirmed:true,items,confirmedIds:E.ids}};
    const found=E.shortlist(location,sites);
    const permitted=E.forPlanner(location,sites);
    const plan=A.preview({...A.synthetic,...permitted.answers});
    const candidates=new Set((plan.sessions||[]).flatMap(s=>s.exercises.flatMap(e=>[e.exerciseId,...e.alternatives])));
    return {name,equipment:found.ids.length,access:permitted.ids.length,candidates:candidates.size,
      status:plan.status,filtered:found.ids.filter(id=>!permitted.ids.includes(id))};
  });
  const summary={
    exercises:rows.length,capabilities:Object.keys(E.labels).length,
    combinations:E.ids.flatMap(id=>E.rules[id]).length,
    withAlternatives:E.ids.filter(id=>E.rules[id].length>1).length,
    withoutLegacyLabel:rows.filter(x=>!x.equipment).length,
    sharedFirstFrames:shared.length,affected:shared.flat().length
  };
  return {summary,scenarios,shared,rows:rows.map(x=>({
    id:x.id,name:x.name,legacy:x.equipment,pattern:x.pattern,options:E.rules[x.id]
  }))};
}
function markdown({summary:s,scenarios,shared,rows}){
  return [
    '# FORJA · Lote 2 · Compatibilidade de equipamentos',
    '',
    'Base de revisão 6c6f6a9 com artes locais · 27/12/2026 · Gerar com `node scripts/audit_equipment.cjs --markdown`.',
    '',
    'Fontes locais: data.js, flex.js, exercise-anatomy.js, exercise-visuals.js e docs/evidence-register.json. Regras de produto em training-equipment.js. A auditoria não altera registro, histórico, carga, execução ou elegibilidade clínica.',
    '',
    '## Como ler o mapa',
    '',
    '- '+s.exercises+' IDs, '+s.capabilities+' recursos, '+s.combinations+' combinações. '+s.withAlternatives+' exercícios têm mais de uma montagem. '+s.withoutLegacyLabel+' IDs sem rótulo de equipamento ganharam requisitos separados do cadastro original.',
    '- Dentro de uma montagem, todos os itens indicados por + são obrigatórios. OU separa alternativas completas. Recursos diferentes podem cumprir o mesmo ID em locais distintos. Uma montagem não pode combinar recursos de locais diferentes.',
    '- Um par de halteres atende à necessidade de um halter, e dois estribos atendem à de um. As demais funções precisam ser confirmadas. Um banco regulável pode ter várias posições. Uma estação multifuncional pode oferecer várias capacidades. Registrar somente as efetivamente disponíveis.',
    '- Máquina, Smith ou estação pressupõe configuração completa, carga utilizável e acessórios integrados. Pegadores removíveis e equipamentos livres são discriminados. Barra com anilhas representa a configuração carregável. Não fixa a carga inicial. Solo indica espaço livre adequado. O colchonete não é obrigatório.',
    '- As montagens são hipóteses operacionais conservadoras. Confirmar a variante por exercício. Exemplo: em panturrilha-banco, validar se a execução é sentada ou em pé. Para exercícios com cabo, conferir pegador e altura. Carga opcional na ponte de glúteos não é exigida. A ausência de rótulo legado não implica peso corporal.',
    '- As etiquetas da v4 são categorias de navegação. Máquinas não libera todas as máquinas. Barras não libera suportes ou polias. Banco não confirma todas as inclinações. Não substituir halter por kettlebell sem variante cadastrada. Equipamento não informa prontidão, domínio técnico ou restrição médica.',
    '',
    '## Contrato para o próximo lote',
    '',
    '1. Usar assess(id, items) para obter uma montagem atendida ou os grupos de itens faltantes. Não apresentar um grupo incompleto como alternativa válida.',
    '2. Usar shortlist(location, sites, excludeIds) para sugerir IDs a confirmar. Locais aceitos: gym, home_equipment, home_none e mixed. Cada objeto gym ou home requer confirmed=true e items com chaves do dicionário. unavailableIds bloqueia um ID no local. excludeIds bloqueia globalmente, inclusive nas substituições.',
    '3. Depois da confirmação por exercício ou lote visível, preencher confirmedIds por local. forPlanner revalida o inventário e devolve answers somente com status confirmed. Mesclar estes campos por último sobre as respostas de triagem vigentes. Passar todas as exclusões existentes na chamada. Nunca reutilizar uma autorização após mudança de local, equipamento ou restrição sem reconferência.',
    '4. Em home_none, manter apenas a interseção com a lista de solo de consultive-onboarding.js. Enviar também excludeIds, pois o adaptador legado de solo não lê exerciseIds. Uma ficha parcial continua parcial. Nunca ativar automaticamente.',
    '',
    '## Simulação com confirmação sintética',
    '',
    'A terceira coluna mede os IDs autorizados após o filtro de acesso. A quarta conta candidatos e alternativas retornados pela simulação do Lote 1, com prioridade de panturrilha. Nenhuma coluna representa a quantidade prescrita.',
    '',
    '| Cenário | Montagem atendida | Acesso | Candidatos CP2A | Resultado |',
    '|---|---:|---:|---:|---|',
    ...scenarios.map(x=>row([x.name,x.equipment,x.access,x.candidates,x.status])),
    '',
    'IDs de solo fora da lista atual de home_none: '+scenarios[0].filtered.join(', ')+'. Rever em conjunto com cobertura muscular antes de ampliar a lista.',
    '',
    '## Matriz por exercício',
    '',
    '| ID | Exercício | Rótulo original | Montagens completas | Padrão na simulação CP2A |',
    '|---|---|---|---|---|',
    ...rows.map(x=>row([x.id,x.name,x.legacy||'Sem rótulo',x.options.map(setup).join(' **OU** '),x.pattern||'—'])),
    '',
    '## Dicionário de recursos',
    '',
    '| Chave | Capacidade confirmada |',
    '|---|---|',
    ...Object.entries(E.labels).map(row),
    '',
    '## Pendências visuais para o Antigravity',
    '',
    s.sharedFirstFrames+' imagens iniciais compartilhadas por '+s.affected+' exercícios. Uso compartilhado não comprova erro. Verificar rosca-w e crucifixo-inverso-polia. As novas artes de triceps-testa mostram polia baixa em pé com barra W ou corda. A alternativa deitada com barra reta permanece sem prévia específica. A imagem não participa da decisão de acesso.',
    '',
    ...shared.map(ids=>'- '+ids.join(' · ')),
    '',
    '## Verificação',
    '',
    'Executar `node --test tests/training-equipment.test.cjs tests/training-catalog.test.cjs`. Consultar `node scripts/audit_equipment.cjs --json` para a matriz estruturada.',
    ''
  ].join('\n');
}
if(require.main===module){
  const r=report();
  if(process.argv.includes('--markdown'))process.stdout.write(markdown(r));
  else console.log(JSON.stringify(process.argv.includes('--json')?r:{summary:r.summary,scenarios:r.scenarios},null,2));
}
module.exports={report,markdown};
