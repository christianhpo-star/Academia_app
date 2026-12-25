const test=require('node:test');
const assert=require('node:assert/strict');
const store=require('../plan-store.js');
const coach=require('../coach-ui.js');
require('../firebase-config.js');

const auth=uid=>({configured:true,user:{uid}});
function adapterFor(role){
  return {
    async readAccountRole(){return role;},
    async listStudentRelationships(){return [{trainerUid:'teacher',status:'pending'}];},
    async listAssignedPlans(){return [{id:'1',title:'Ficha recebida',status:'proposed'}];},
    async listTrainerRelationships(){return [{studentUid:'pupil',status:'active'}];}
  };
}

test('only a verified trainer sees invitation and delivery controls',async()=>{
  const data=await coach.loadPanel(adapterFor('trainer'),'one');
  const panel=coach.renderPanel(auth('one'),data);
  assert.match(panel,/coach-invite-student/);
  assert.match(panel,/coach-send-plan/);
  assert.doesNotMatch(coach.renderPanel(auth('two'),data),/coach-invite-student|pupil|Ficha recebida/);
  assert.equal(coach.renderPanel({configured:true,user:null},data),'');
});

test('student, admin and unverified roles retain student features without loading a roster',async()=>{
  for(const role of ['student','admin',null,'offline']){
    const adapter=adapterFor(role);
    adapter.listTrainerRelationships=()=>assert.fail('unexpected roster query');
    if(role==='offline')adapter.readAccountRole=async()=>{throw Error('offline');};
    const data=await coach.loadPanel(adapter,'one');
    const panel=coach.renderPanel(auth('one'),data);
    assert.match(panel,/coach-accept-rel/);
    assert.match(panel,/Ficha recebida/);
    assert.doesNotMatch(panel,/coach-invite-student|coach-send-plan|coach-student-uid/);
    if(role==='student')assert.match(panel,/solicite a habilitação/);
    if(role==='offline')assert.match(panel,/tentar novamente/);
  }
});

const exercises=['a','b','c'].map((id,i)=>({id,group:'A',active:i<2}));
const block=exerciseIds=>({id:'A',title:'Treino A',exerciseIds});
const active=(state,date='2026-12-25')=>store.activeBlocks({exercises,...state},date,['A','B']);

test('received sequence expires without overwriting the habitual plan',()=>{
  const state={exercises};
  const propose=blocks=>store.receivedLibrary(state,blocks,'2026-12-24','2026-12-26',['A']);
  for(const ids of [['c'],['unknown'],[],['a','a']])assert.equal(propose([block(ids)]).ok,false);
  const plan=propose([block(['b','a'])]);
  assert.equal(plan.ok,true);
  state.planLibrary=plan.library;
  assert.deepEqual(active(state),[block(['b','a'])]);
  assert.deepEqual(active(state,'2026-12-27'),[block(['a','b'])]);
  assert.equal(propose([block(['a'])]).error,'temporary_exists');
});

test('legacy plans exclude inactive exercises and empty groups',()=>{
  assert.deepEqual(active({}),[block(['a','b'])]);
  assert.deepEqual(active({exercises:[]}),[]);
});

test('effective plan respects temporary dates, order and invalid libraries',()=>{
  const planLibrary={version:1,base:[block(['b','a'])],temporary:{
    start:'2026-12-24',end:'2026-12-26',blocks:[block(['a'])]}};
  assert.deepEqual(active({planLibrary}),[block(['a'])]);
  assert.deepEqual(active({planLibrary},'2026-12-27'),[block(['b','a'])]);
  assert.deepEqual(active({planLibrary:null}),[]);
});

test('empty prescriptions are rejected before contacting Firebase',async()=>{
  for(const blocks of [[],[block([])],[block(['a']),block([' '])]]){
    await assert.rejects(globalThis.ForjaFirebaseAdapter.assignPlanToStudent('t','s',{blocks}),/exercícios válidos/);
  }
});
