'use strict';
// Offline audit. Only bundled definitions and synthetic answers, never user state.
const { exercises } = require('../data.js');
const { catalog } = require('../flex.js');
const anatomy = require('../exercise-anatomy.js');
const register = require('../docs/evidence-register.json');
const { prepare, recommend } = require('../consultive-onboarding.js');
const { exerciseReview: { inventory, families } } = register;
const defaults = new Map(exercises.map(x => [x.id, x]));
const extras = new Map(catalog.map(x => [x.id, x]));
const all = [...new Set([...defaults.keys(), ...extras.keys()])].sort().map(id => ({
  id, name: (defaults.get(id) || extras.get(id)).name
}));
const synthetic = {
  adult:'adult', safety:['none_reported'], readiness:'ready', goal:'hypertrophy',
  experience:'months', continuity:'regular', technique:'adequate',
  days:3, minutes:60, location:'gym', activities:['none'], priorityPatterns:['calf']
};

// Keep the actual CP2A contract: each site must explicitly confirm IDs.
// Missing, mixed and disallowed access are resolved by the existing planner.
function preview(answers) {
  return recommend({answers}, all, register).recommendation;
}
function gym(ids) {
  return {gym:{confirmed:true, exerciseIds:ids}};
}
function audit() {
  const ids = all.map(x => x.id);
  const probe = preview({...synthetic, access:gym(ids)});
  if (!probe.sessions) throw Error('CP2A: '+probe.status);
  const patterns = new Map();
  for (const s of probe.sessions) for (const e of s.exercises) {
    for (const id of [e.exerciseId,...e.alternatives]) patterns.set(id,e.pattern);
  }
  const floor = prepare({answers:{...synthetic, location:'home_none',
    access:{home:{confirmed:true,floor:true}}}}, all).input.availableIds;
  const rows = all.map(({id,name}) => {
    const d = defaults.get(id), f = extras.get(id);
    const family = families.filter(x=>x.exerciseIds.includes(id)).map(x=>x.id);
    const reviewed = inventory.filter(x=>x.id===id);
    return {id,name,source:d && f?'ambos':d?'data':'flex',
      match:reviewed.length===1 && reviewed[0].name===name && (!f || f.name===name),
      anatomy:anatomy.coveredIds.includes(id) ? anatomy.describe(id).main : [],
      family, equipment:f?.equipment || d?.equipment || null,
      pattern:patterns.get(id)||null, floor:floor.includes(id)};
  });
  const count = fn => rows.filter(fn).length;
  const summary = {
    base:exercises.length, alternatives:catalog.length, overlap:count(x=>x.source==='ambos'),
    unique:rows.length, reviewed:count(x=>x.match), anatomical:count(x=>x.anatomy.length),
    families:families.length, singleFamily:count(x=>x.family.length===1),
    equipmentLabels:new Set(rows.map(x=>x.equipment).filter(Boolean)).size,
    missingEquipment:count(x=>!x.equipment), candidates:count(x=>x.pattern),
    candidatesWithoutEquipment:count(x=>x.pattern&&!x.equipment),
    floor:count(x=>x.floor), floorCandidates:count(x=>x.floor&&x.pattern)
  };
  const unknown = [...new Set([...inventory.map(x=>x.id), ...families.flatMap(x=>x.exerciseIds),
    ...anatomy.coveredIds])].filter(id=>!ids.includes(id));
  return {summary,unknown,rows};
}
function markdown({summary,unknown,rows}) {
  const cell = v=>String(v).replaceAll('|','&#124;').replace(/[\r\n]+/g,' ');
  return ['# FORJA · Inventário para a ficha inicial','',
    'Gerado por `node scripts/audit_training_catalog.cjs --markdown`. Dados de fábrica, sem perfis pessoais.',
    'A coluna CP2A inclui candidatos e alternativas em uma simulação com todos os IDs confirmados e prioridade de panturrilha. Um traço significa ausência de cobertura nessa simulação. O rótulo de equipamento é descritivo e não garante os acessórios necessários.',
    '', 'IDs externos ao catálogo: '+(unknown.join(', ')||'nenhum')+'. Total: '+summary.unique+'.','',
    '| ID | Exercício | Fonte | Anatomia principal | Família | Equipamento declarado | CP2A | Solo CP2A |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map(x=>'| '+[x.id,x.name,x.source,x.anatomy.join(', '),x.family.join(', '),
      x.equipment||'A revisar',x.pattern||'—',x.floor?'Sim':'—'].map(cell).join(' | ')+' |')
  ].join('\n')+'\n';
}
if (require.main===module) {
  const report=audit();
  if(process.argv.includes('--markdown')) process.stdout.write(markdown(report));
  else console.log(JSON.stringify(process.argv.includes('--json')?report:report.summary,null,2));
}
module.exports={audit,markdown,preview,synthetic,gym,all};
