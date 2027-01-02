'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E=require('../training-equipment.js');
const A=require('../scripts/audit_training_catalog.cjs');
const O=require('../consultive-onboarding.js');
const site=(items,confirmedIds=E.ids)=>({confirmed:true,items,confirmedIds});
const full=Object.keys(E.labels);
const ok=(id,items)=>E.assess(id,items).status==='compatible';

test('equipment: exact ID match, unique minimal alternatives and no unused capabilities',()=>{
  assert.deepEqual(E.ids,A.all.map(x=>x.id).sort());
  assert.ok(Object.isFrozen(E.rules));
  const used=new Set();
  for(const id of E.ids){
    const options=E.rules[id];
    assert.ok(options.length && Object.isFrozen(options));
    assert.equal(new Set(options.map(o=>[...o].sort().join(' '))).size,options.length);
    for(const option of options){
      assert.ok(option.length && Object.isFrozen(option));
      assert.ok(ok(id,option),id);
      for(const token of option){
        used.add(token);
        assert.ok(E.labels[token]);
        const incomplete=option.filter(k=>k!==token);
        assert.equal(ok(id,incomplete),false,id+' missing '+token);
      }
    }
    assert.equal(ok(id,[]),false,id);
  }
  assert.deepEqual([...used].sort(),full.slice().sort());
});

test('equipment: benches, bars, grips, counts and specific machines are not interchangeable',()=>{
  for(const [id,yes,no] of [
    ['supino-halteres',['pair','bench'],['dumbbell','bench']],
    ['supino-inclinado',['pair','incline'],['pair','bench']],
    ['supino-barra',['bar','bench','rack','plates'],['bar','bench','plates']],
    ['rosca-w',['ez','plates'],['cableEZ','plates']],
    ['triceps-polia-w',['high','cableEZ'],['high','ez']],
    ['triceps-testa',['bench','low','cableBar'],['bench','bar','plates']],
    ['triceps-testa',['low','cableEZ'],['high','cableEZ']],
    ['triceps-testa',['low','rope'],['rope']],
    ['agachamento-goblet',['pair'],['bar']],
    ['face-pull-elastico',['anchor','band'],['band']],
    ['remada-baixa-triangulo',['row','triangle'],['row','rope']],
    ['crossover-polia',['twinHigh','handles'],['twinHigh','handle']],
    ['triceps-unilateral-polia',['high','handles'],['high','rope']],
    ['gluteo-cabo',['low','ankle'],['low','handle']],
    ['extensora-unilateral',['extOne'],['ext']],
    ['graviton-barra',['assistedPull'],['hang']],
    ['voador-inverso',['rear'],['pec']],
    ['panturrilha-leg',['legCalf'],['leg']],
    ['flexora-d',['flexSeated'],['flexStanding']],
    ['flexora-d',['prone'],['proneOne']],
    ['leg-press-horizontal',['legHorizontal'],['leg']]
  ]){
    assert.ok(ok(id,yes),id);
    assert.equal(E.assess(id,no).status,'missing',id);
  }
  assert.deepEqual(E.assess('bulgaro',['pair']).missing,[['bench'],['step']]);
});

test('equipment: do not guess unknown, sparse, duplicate or unconfirmed answers',()=>{
  for(const id of ['constructor','__proto__','novo',null,{}])
    assert.equal(E.assess(id,full).status,'unknown_exercise');
  for(const items of [null,{},'gym',['machines'],['pair','pair'],['pair','__proto__'],new Array(1)])
    assert.equal(E.assess('supino-halteres',items).status,'invalid_inventory');
  for(const [loc,sites,exclude] of [
    ['unknown',{gym:site(full)}],['mixed',{gym:site(full)}],
    ['gym',{gym:{items:full,confirmedIds:E.ids}}],
    ['gym',{gym:{items:full,confirmed:true}}],
    ['gym',{gym:site(full,['old-id'])}],
    ['gym',{gym:site(full)},['old-id']],
    ['gym',{gym:{...site(full),unavailableIds:['old-id']}}],
    ['home_none',{home:site(['floor','pair'])}],
    ['home_equipment',{home:site(['floor'])}],
    ['home_none',{home:site([])}]
  ]){
    const r=E.forPlanner(loc,sites,exclude);
    assert.deepEqual(r.ids,[]);
    assert.equal(r.answers,undefined);
  }
});

test('equipment: mixed sites never pool items or confirmations, different complete alternatives allowed',()=>{
  const gym=site(['pair','prone']),home=site(['bench','flexSeated']);
  const r=E.forPlanner('mixed',{gym,home});
  assert.deepEqual(r.ids,['flexora-d']);
  assert.deepEqual(O.available('mixed',r.answers.access,A.all),r.ids);
  assert.deepEqual(E.forPlanner('mixed',{gym,home:site(home.items,[])}).ids,[]);
  assert.deepEqual(E.forPlanner('mixed',{gym:{...gym,unavailableIds:['flexora-d']},home}).ids,[]);
  assert.deepEqual(E.forPlanner('mixed',{gym,home},['flexora-d']).ids,[]);
  assert.deepEqual(E.forPlanner('gym',{gym:site(['pair'],['supino-halteres'])}).ids,[]);
});

test('equipment: floor-only respects CP2A and cannot reintroduce unconfirmed IDs',()=>{
  const home=site(['floor'],['abdominal-solo','dead-bug','bird-dog','ponte-gluteo']);
  const r=E.forPlanner('home_none',{home},['dead-bug']);
  assert.deepEqual(r.ids,['abdominal-solo']);
  const plan=A.preview({...A.synthetic,...r.answers});
  assert.equal(plan.status,'partial_draft');
  for(const s of plan.sessions)for(const e of s.exercises){
    assert.equal(e.exerciseId,'abdominal-solo');
    assert.deepEqual(e.alternatives,[]);
  }
  assert.equal(E.forPlanner('home_none',{home:site(['floor'],['bird-dog'])}).status,'no_match');
});

test('equipment: every setup checked alone and split across sites, exclusions cover substitutions',()=>{
  for(const id of E.ids)for(const option of E.rules[id]){
    const gym=site(option,[id]);
    const r=E.forPlanner('gym',{gym});
    assert.deepEqual(r.ids,[id]);
    assert.deepEqual(O.available('gym',r.answers.access,A.all),[id]);
    assert.deepEqual(E.forPlanner('gym',{gym},[id]).ids,[]);
    assert.deepEqual(E.shortlist('mixed',{gym:site(option.slice(1)),home:site(option.slice(0,1))}).ids.includes(id),false,id);
  }
  for(const excluded of E.ids){
    const r=E.forPlanner('gym',{gym:site(full)},[excluded]);
    const plan=A.preview({...A.synthetic,...r.answers});
    assert.ok(plan.sessions?.length);
    for(const s of plan.sessions)for(const e of s.exercises)
      assert.ok([e.exerciseId,...e.alternatives].every(id=>r.ids.includes(id)&&id!==excluded));
  }
});

test('equipment: isolated browser export, no DOM or storage required',()=>{
  const window={};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../training-equipment.js'),'utf8'),{window});
  const api=window.ForjaTrainingEquipment;
  assert.equal(api.ids.length,E.ids.length);
  assert.equal(api.forPlanner('home_none',{home:site(['floor'])}).status,'planner_pending');
  window.ForjaConsultiveOnboarding=O;
  assert.equal(api.forPlanner('home_none',{home:site(['floor'])}).status,'confirmed');
});

test('equipment: reproducible published matrix and legacy gaps covered',()=>{
  const {report,markdown}=require('../scripts/audit_equipment.cjs');
  const r=report();
  const output=fs.readFileSync(path.join(__dirname,'../docs/equipamentos-ficha-inicial.md'),'utf8');
  assert.equal(output.replaceAll('\r\n','\n'),markdown(r));
  for(const row of r.rows.filter(x=>!x.legacy)) assert.ok(row.options.length);
  assert.equal(r.scenarios.at(-1).access,E.ids.length);
  assert.equal(r.scenarios[0].status,'partial_draft');
});
