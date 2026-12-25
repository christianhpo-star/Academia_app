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
