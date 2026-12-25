const test=require('node:test');
const assert=require('node:assert/strict');
const store=require('../plan-store.js');
require('../firebase-config.js');

const exercises=['a','b','c'].map((id,i)=>({id,group:'A',active:i<2}));
const block=exerciseIds=>({id:'A',title:'Treino A',exerciseIds});
const active=(state,date='2026-12-25')=>store.activeBlocks({exercises,...state},date,['A','B']);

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
