'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Cloud=require('../cloud-sync.js');
const AuthUI=require('../auth-ui.js');

function memStorage(){
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
}

test('sanitizeForCloud strips device-only Health Connect fields and enforces size bound',()=>{
  const state={
    sessions:[{id:'s1',day:'2026-12-24'}],
    healthReadings:[{id:'hc1'}],
    healthMonthly:[{id:'hm1'}],
    healthWeightReports:[{id:'hw1'}]
  };
  const doc=Cloud.buildCloudDoc(state,3,1700000000000);
  assert.equal(doc.schema,Cloud.SCHEMA);
  assert.equal(doc.revision,3);
  const parsed=JSON.parse(doc.payloadJson);
  assert.equal(parsed.sessions.length,1);
  assert.equal(parsed.healthReadings,undefined);
  assert.equal(parsed.healthMonthly,undefined);
  assert.equal(parsed.healthWeightReports,undefined);

  const huge={sessions:[{id:'big',note:'x'.repeat(Cloud.MAX_PAYLOAD_BYTES+100)}]};
  assert.equal(Cloud.buildCloudDoc(huge,1,1).error,'payload_too_large');
});

test('mergeStates merges sessions, weights, nutrition and muay conservatively without losing records',()=>{
  const local={
    sessions:[{id:'s1',day:'2026-12-20',updatedAt:100},{id:'s2',day:'2026-12-24',updatedAt:200}],
    weights:[{id:'w1',weight:88.4,updatedAt:200}],
    muay:{sessions:[{id:'m1',day:'2026-12-22'}]},
    nutrition:{entries:[{id:'n1',date:'2026-12-24'}],customFoods:[{id:'cf1',name:'Item local'}]}
  };
  const cloud={
    sessions:[{id:'s1',day:'2026-12-20',updatedAt:150},{id:'s3',day:'2026-12-18',updatedAt:90}],
    weights:[{id:'w2',weight:89.0,updatedAt:120}],
    muay:{sessions:[{id:'m2',day:'2026-12-19'}]},
    nutrition:{entries:[{id:'n2',date:'2026-12-23'}],customFoods:[{id:'cf2',name:'Item nuvem'}]},
    planLibrary:{base:{id:'habitual'}}
  };
  const merged=Cloud.mergeStates(local,cloud);
  assert.deepEqual(merged.sessions.map(s=>s.id).sort(),['s1','s2','s3']);
  assert.equal(merged.sessions.find(s=>s.id==='s1').updatedAt,150);
  assert.equal(merged.weights.length,2);
  assert.equal(merged.muay.sessions.length,2);
  assert.equal(merged.nutrition.entries.length,2);
  assert.equal(merged.nutrition.customFoods.length,2);
  assert.deepEqual(merged.planLibrary,{base:{id:'habitual'}});
});

test('initial signInGoogle pushes local state when cloud is empty, and signOut preserves local state',async()=>{
  const storage=memStorage();
  let state={sessions:[{id:'s-local',day:'2026-12-24'}],weights:[],nutrition:{entries:[]}};
  let remoteDoc=null,profileEnsured=false;
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-123',email:'aluno@example.com',displayName:'Aluno'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(u){profileEnsured=u.uid==='u-123';},
    async readState(){return remoteDoc;},
    async writeState(uid,doc){assert.equal(uid,'u-123');remoteDoc=doc;},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter,now:()=>1700000000123});
  sync.init();
  await sync.signInGoogle();
  assert.equal(profileEnsured,true);
  assert.equal(sync.getSnapshot().status,'synced');
  assert.equal(JSON.parse(remoteDoc.payloadJson).sessions[0].id,'s-local');

  await sync.signOut();
  assert.equal(sync.getSnapshot().status,'signed_out');
  assert.equal(state.sessions[0].id,'s-local');
});

test('AuthUI renders unconfigured, signed-out and signed-in panels safely',()=>{
  assert.match(AuthUI.renderPanel({status:'unconfigured',configured:false}),/aguardando configuração/);
  const signedOut=AuthUI.renderPanel({status:'signed_out',configured:true,user:null});
  assert.match(signedOut,/Continuar com Google/);
  assert.match(signedOut,/Entrar com e-mail/);
  assert.match(signedOut,/Criar conta/);
  const signup=AuthUI.renderPanel({status:'signed_out',configured:true,user:null},{mode:'signup',feedback:'Erro de teste'});
  assert.match(signup,/Criar minha conta/);
  assert.match(signup,/Erro de teste/);
  const signedIn=AuthUI.renderPanel({status:'synced',configured:true,user:{displayName:'<Aluno>',email:'a@b.com'},lastSyncAt:1700000000000});
  assert.match(signedIn,/&lt;Aluno&gt;/);
  assert.match(signedIn,/Sincronizado na nuvem/);
});

test('ForjaFirebaseAdapter prevents broken popup inside native Capacitor WebView when plugin is absent',async()=>{
  const prevCap=global.window?global.window.Capacitor:undefined;
  const ctx={localStorage:{getItem:()=>null}};
  ctx.Capacitor={isNativePlatform:()=>true,Plugins:{}};
  const fs=require('node:fs');
  const vm=require('node:vm');
  vm.runInNewContext(fs.readFileSync(require('node:path').resolve(__dirname,'../firebase-config.js'),'utf8'),ctx);
  const res=await ctx.ForjaFirebaseAdapter.signInGoogle();
  assert.equal(res.ok,false);
  assert.match(res.error,/versão atualizada/);
  if(global.window)global.window.Capacitor=prevCap;
});
