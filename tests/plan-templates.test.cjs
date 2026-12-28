const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../plan-templates.js');
const data=require('../data.js');
const body=require('../muscle-body.js');
const personal=()=>({id:'custom-test',name:'Treino pessoal',blocks:[
  {id:'A',name:'Pernas',groups:[[{id:'agachamento-hack',sets:4,target:'10'}]]}
]});
test('ABC preview counts each set once per exercise and separates assists',()=>{
  const blocks=T.plans[0].blocks;
  const preview=T.volume(blocks);
  assert.deepEqual(blocks.map(b=>T.volume([b]).items.length),[9,11,9]);
  assert.deepEqual(blocks.map(b=>T.volume([b]).count),[29,34,29]);
  assert.equal(preview.count,92);
  assert.equal(preview.rows[0].id,'quadriceps');
  assert.equal(preview.rows[0].total,26);
  assert.ok(preview.rows.some(r=>!r.total&&r.assist));
  assert.doesNotMatch(body.figure({planned:true,rows:preview.rows}),/data-action="muscle-region"|treinos registrados/);
});
test('preparing a block stages inactive catalog additions without prescribing loads or changing the base',()=>{
  const before=JSON.stringify(data.exercises);
  for(const block of T.plans[0].blocks){
    const {draft,additions}=T.prepare(block,data.exercises,'2026-12-24');
    assert.ok(additions.every(x=>x.active===false));
    assert.deepEqual(Object.keys(draft.entries),block.groups.flat().map(x=>x.id));
    for(const item of block.groups.flat()){
      const sets=draft.entries[item.id].sets;
      assert.equal(sets.length,item.sets);
      assert.ok(sets.every(x=>!x.reps&&!x.load));
      assert.notEqual(sets[0],sets[1]);
    }
  }
  assert.equal(before,JSON.stringify(data.exercises));
});
test('personal templates survive merge, reject malformed blocks and follow the draft even when notes change',()=>{
  const p=personal();
  assert.ok(T.valid([p],data.exercises));
  const merged=T.merge([p],[personal()]);
  assert.equal(merged.length,1);
  const draft={templateId:p.id,templateBlock:'A',notes:'Nova observação'};
  assert.equal(T.selected(draft,merged),p.blocks[0]);
  assert.equal(T.hint(p.blocks[0],'agachamento-hack'),'4 × 10');
  for(const patch of [{sets:0},{sets:13},{id:'missing'},{target:''}]){
    const bad=personal(); Object.assign(bad.blocks[0].groups[0][0],patch);
    assert.equal(T.valid([bad],data.exercises),false);
  }
  assert.equal(T.valid([p,p],data.exercises),false);
});
test('muscleIcons derives currentColor anatomical SVGs automatically from any exercise list',()=>{
  assert.equal(T.muscleIcons([]),'');
  const legs=T.muscleIcons(['agachamento-hack','stiff'],2);
  assert.match(legs,/muscle-region-svg/);
  assert.match(legs,/viewBox="24 252 212 296"/);
  assert.doesNotMatch(legs,/#[0-9a-fA-F]{3,8}/);
  const back=T.muscleIcons(['puxada-estribo'],2);
  assert.equal((back.match(/<svg /g)||[]).length,1);
  assert.match(back,/viewBox="24 62 212 212"/);
  assert.doesNotMatch(back,/#[0-9a-fA-F]{3,8}/);
  const chestBack=T.muscleIcons(['voador','remada-baixa-triangulo'],2);
  assert.equal((chestBack.match(/<svg /g)||[]).length,2);
  assert.doesNotMatch(chestBack,/#[0-9a-fA-F]{3,8}/);
});

test('Lote 6: same exercise across blocks keeps independent sets, target, RIR, rest and day',()=>{
  const plan={
    id:'custom-lote6-repeat',name:'Rotina Full',origin:'proposal',
    blocks:[
      {id:'A',name:'Inferiores',day:0,groups:[
        [{id:'agachamento-goblet',sets:3,target:'10',rir:2,rest:90}],
        [{id:'prancha-lateral',sets:3,target:'25 s por lado',rest:60}],
        [{id:'dead-bug',sets:2,target:'12 por lado',rir:3,rest:60}]
      ]},
      {id:'B',name:'Corpo inteiro',day:4,groups:[
        [{id:'agachamento-goblet',sets:4,target:'12',rir:1,rest:120}],
        [{id:'prancha-frontal',sets:3,target:'35 s',rest:45}]
      ]}
    ]
  };
  assert.equal(T.valid([plan],data.exercises),true);
  assert.equal(T.hint(plan.blocks[0],'agachamento-goblet'),'3 × 10 · RIR 2 · 90s');
  assert.equal(T.hint(plan.blocks[1],'agachamento-goblet'),'4 × 12 · RIR 1 · 120s');
  assert.equal(T.hint(plan.blocks[0],'prancha-lateral'),'3 × 25 s por lado · 60s');
  assert.equal(T.hint(plan.blocks[0],'dead-bug'),'2 × 12 por lado · RIR 3 · 60s');
  // RIR on timed/isometric exercise must be rejected
  const badTimed=JSON.parse(JSON.stringify(plan));
  badTimed.blocks[1].groups[1][0].rir=2;
  assert.equal(T.valid([badTimed],data.exercises),false);
  // Out-of-range rest or day must be rejected
  const badRest=JSON.parse(JSON.stringify(plan));
  badRest.blocks[0].groups[0][0].rest=10;
  assert.equal(T.valid([badRest],data.exercises),false);
  const badDay=JSON.parse(JSON.stringify(plan));
  badDay.blocks[0].day=7;
  assert.equal(T.valid([badDay],data.exercises),false);
  // Merge preserves per-block differences without losing data
  const merged=T.merge([plan],[JSON.parse(JSON.stringify(plan))]);
  assert.equal(merged.length,1);
  assert.deepEqual(merged[0].blocks,plan.blocks);
  const modified=JSON.parse(JSON.stringify(plan));
  modified.blocks[1].groups[0][0].sets=5;
  const mergedDiff=T.merge([plan],[modified]);
  assert.equal(mergedDiff.length,2);
  assert.equal(mergedDiff[0].blocks[1].groups[0][0].sets,4);
  assert.equal(mergedDiff[1].blocks[1].groups[0][0].sets,5);
});

test('Lote 6: fromProposal gates partial/pending plans, detects duplicates and strips private screening',()=>{
  const TP=require('../training-proposal.js');
  const E=require('../training-equipment.js');
  const {all,synthetic}=require('../scripts/audit_training_catalog.cjs');
  const site=(items,confirmedIds=E.ids)=>({confirmed:true,items,confirmedIds});
  const gym=site(Object.keys(E.labels));
  const full=TP.generate({
    answers:{...synthetic,contextConfirmed:true,goal:'hypertrophy'},
    sites:{gym},location:'gym',catalog:all,days:[1,0,1,0,1,0,0],other:Array(7).fill(0)
  });
  assert.equal(full.status,'review_draft');
  // Convert full proposal into a named copy
  const name=T.defaultName('Ganhar massa',[]);
  assert.equal(name,'Rotina Ganhar massa');
  const res=T.fromProposal(full,{name,existing:data.exercises,saved:[],now:'2026-12-27T19:30:00Z'});
  assert.equal(res.ok,true);
  assert.equal(res.duplicateOf,null);
  assert.equal(res.template.origin,'proposal');
  assert.ok(T.valid([res.template],data.exercises));
  const serialized=JSON.stringify(res.template);
  for(const forbidden of ['adult','safety','readiness','movement_pain','urgent_symptoms','fatigued','avoid']){
    assert.ok(!serialized.includes(forbidden),'must not persist '+forbidden);
  }
  // Duplicate name blocked
  const dupName=T.fromProposal(full,{name:'rotina ganhar massa',existing:data.exercises,saved:[res.template]});
  assert.equal(dupName.ok,false);
  assert.equal(dupName.error,'duplicate_name');
  // Identical structure under new name surfaces duplicateOf
  const name2=T.defaultName('Ganhar massa',[res.template]);
  assert.equal(name2,'Rotina Ganhar massa 2');
  const dupStruct=T.fromProposal(full,{name:name2,existing:data.exercises,saved:[res.template]});
  assert.equal(dupStruct.ok,true);
  assert.equal(dupStruct.duplicateOf?.id,res.template.id);
  // Changing sets changes fingerprint (no false duplicate)
  const ex0=full.sessions[0].exercises[0];
  const edited=TP.edit(full,full.sessions[0].day,0,'sets',ex0.dose.sets+1);
  const resEdited=T.fromProposal(edited,{name:'Editada',existing:data.exercises,saved:[res.template]});
  assert.equal(resEdited.ok,true);
  assert.equal(resEdited.duplicateOf,null);
  // Partial proposal rejected
  const partial=TP.generate({
    answers:{...synthetic,contextConfirmed:true,continuity:'returning'},
    sites:{home:site(['floor'])},location:'home_none',catalog:all,days:[1,0,1,0,1,0,0],other:Array(7).fill(0)
  });
  assert.equal(partial.status,'partial_draft');
  assert.equal(T.fromProposal(partial,{name:'Parcial',existing:data.exercises}).ok,false);
  assert.equal(T.fromProposal(partial,{name:'Parcial',existing:data.exercises}).error,'proposal_incomplete');
  // Unconfirmed proposal (no range) rejected
  const unconfirmed=TP.generate({
    answers:{...synthetic,contextConfirmed:false},
    sites:{gym},location:'gym',catalog:all,days:[1,0,1,0,1,0,0],other:Array(7).fill(0)
  });
  assert.equal(T.fromProposal(unconfirmed,{name:'Sem revisar',existing:data.exercises}).ok,false);
  // Avoided exercise rejected
  const firstId=full.sessions[0].exercises[0].id;
  assert.equal(T.fromProposal(full,{name:'Evitado',existing:data.exercises,avoid:[firstId]}).error,'invalid_exercise');
  // Prepare first block stages missing exercises inactive with zero fake loads
  const prep=T.prepare(res.template.blocks[0],data.exercises,'2026-12-27');
  assert.ok(!prep.error);
  assert.ok(prep.additions.every(a=>a.active===false));
  for(const en of Object.values(prep.draft.entries)){
    assert.ok(en.sets.every(s=>!s.reps&&!s.load));
  }
});

test('Lote 6.1: recordDeletions and syncMerge stay distinct from backup merge',()=>{
  const v1={id:'custom-sync-1',name:'Base',updatedAt:'2026-12-27T09:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'agachamento-hack',sets:3,target:'10'}]]}]};
  const v2={...v1,name:'Editada',updatedAt:'2026-12-27T11:00:00Z'};
  // Backup merge remains conservative union (preserves both variants)
  const backupMerged=T.merge([v2],[v1]);
  assert.equal(backupMerged.length,2);
  // Daily syncMerge updates in-place with zero duplicate
  const syncEdited=T.syncMerge([v2],[v1]);
  assert.equal(syncEdited.templates.length,1);
  assert.equal(syncEdited.templates[0].name,'Editada');
  assert.equal(syncEdited.conflicts.length,0);
  // Deletion tombstone prevents ghost resurrection
  const tombs=T.recordDeletions([v2],[],[],'2026-12-27T12:00:00Z');
  assert.equal(T.validTombstones(tombs),true);
  const afterDel=T.syncMerge([],[v2],{localTombstones:tombs});
  assert.deepEqual(afterDel.templates,[]);
  // Re-edit strictly newer than tombstone wins over stale tombstone
  const reEdited={...v2,name:'Nova',updatedAt:'2026-12-27T13:00:00Z'};
  const afterRevive=T.syncMerge([reEdited],[v1],{localTombstones:tombs});
  assert.equal(afterRevive.templates.length,1);
  assert.equal(afterRevive.templates[0].name,'Nova');
  // Malformed tombstone rejected
  assert.equal(T.validTombstones([{id:'bad',deletedAt:'2026-12-27T12:00:00Z'}]),false);
  assert.equal(T.validTombstones([{id:'custom-ok',deletedAt:'not-a-date'}]),false);
});
