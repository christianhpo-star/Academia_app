'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {audit,all,preview,synthetic,gym} = require('../scripts/audit_training_catalog.cjs');
const ids = all.map(x=>x.id);
const run = changes => preview({...synthetic,access:gym(ids),...changes});

test('initial plan: cross-check reviewed identities, muscle mapping and family membership',()=>{
  const {summary:s,unknown,rows}=audit();
  assert.deepEqual(unknown,[]);
  assert.equal(s.unique,s.base+s.alternatives-s.overlap);
  assert.deepEqual(rows.filter(x=>!x.match||!x.anatomy.length||x.family.length!==1),[]);
  assert.ok(s.candidates>0 && s.floorCandidates>0);
});
test('initial plan: no recommendation without confirmed context or after a stop signal',()=>{
  for(const changes of [{adult:undefined},{adult:'minor'},{safety:[]},{safety:['movement_pain']},
    {safety:['urgent_symptoms']},{access:{}},{access:gym(['unknown'])},{activities:['martial_arts']},
    {readiness:'fatigued'},{goal:'conditioning'}]){
    const p=run(changes);
    assert.equal(p.sessions,undefined,p.status);
    assert.equal(p.autoApply,false);
  }
  const floor=run({location:'home_none',access:{home:{confirmed:true,floor:true}}});
  assert.equal(floor.status,'partial_draft');
  assert.ok(floor.gaps.length);
});
test('initial plan: 2520 combinations respect availability, exclusions and time budget',()=>{
  let count=0, drafts=0;
  const mixed=ids.filter((_,i)=>i%2===0);
  const subset=['supino-halteres','terra-romeno-halter','agachamento-goblet','dead-bug','remada-unilateral-halter'];
  for(const goal of ['hypertrophy','strength','fat_loss','recomposition','conditioning','maintenance'])
  for(const [experience,continuity,technique] of [['starting','unknown','learning'],['starting','regular','learning'],
    ['months','regular','adequate'],['years','regular','adequate'],['months','returning','learning']])
  for(const minutes of [30,45,60,75])
  for(let days=1;days<=7;days++)
  for(const allowed of [ids,subset,mixed]){
    const excludeIds=['supino-halteres','graviton-barra'];
    const p=run({goal,experience,continuity,technique,minutes,days,excludeIds,
      location:allowed===mixed?'mixed':'gym',
      access:allowed===mixed?{...gym(ids),home:{confirmed:true,exerciseIds:mixed}}:gym(allowed)});
    count++;
    assert.equal(p.autoApply,false);
    assert.equal(p.loadTarget,null);
    if(goal==='conditioning'){assert.equal(p.status,'modality_review');continue;}
    assert.ok(p.sessions?.length && p.sessions.length<=days,p.status);
    drafts++;
    for(const s of p.sessions){
      assert.ok(s.illustrativeMinutes<=minutes);
      const chosen=s.exercises.map(x=>x.exerciseId);
      assert.equal(new Set(chosen).size,chosen.length);
      for(const e of s.exercises) for(const id of [e.exerciseId,...e.alternatives]){
        assert.ok(allowed.includes(id)&&!excludeIds.includes(id),id);
      }
    }
  }
  assert.equal(count,2520);
  assert.equal(drafts,2100);
});