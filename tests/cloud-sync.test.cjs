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

test('mergeStates preserves local customTemplates and activeTemplateId while updating same ID by updatedAt',()=>{
  const local={
    sessions:[],weights:[],
    customTemplates:[{id:'custom-local',name:'Local',updatedAt:'2026-12-27T12:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'supino',sets:3,target:'10'}]]}]}],
    activeTemplateId:'custom-local'
  };
  const cloud={
    sessions:[],weights:[],
    customTemplates:[
      {id:'custom-local',name:'Nuvem velho',updatedAt:'2026-12-27T10:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'supino',sets:2,target:'8'}]]}]},
      {id:'custom-cloud',name:'Da nuvem',updatedAt:'2026-12-27T11:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'leg-press',sets:4,target:'12'}]]}]}
    ],
    activeTemplateId:'custom-cloud'
  };
  const merged=Cloud.mergeStates(local,cloud);
  assert.equal(merged.activeTemplateId,'custom-local');
  assert.equal(merged.customTemplates.length,2);
  assert.equal(merged.customTemplates.find(t=>t.id==='custom-local').name,'Local');
  assert.equal(merged.customTemplates.find(t=>t.id==='custom-cloud').name,'Da nuvem');
});

test('initial signInGoogle isolates pre-auth unowned local data without auto-uploading, and signOut restores it',async()=>{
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
  assert.equal(sync.getSnapshot().hasUnownedData,true);
  // Pre-auth local data MUST NOT be auto-associated or uploaded to u-123
  assert.equal(JSON.parse(remoteDoc.payloadJson).sessions.length,0);
  assert.equal(state.sessions.length,0);

  // Signing out restores the preserved unowned local state intact
  await sync.signOut();
  assert.equal(sync.getSnapshot().status,'signed_out');
  assert.equal(state.sessions[0].id,'s-local');

  // Explicit user-initiated opt-in imports unowned data on demand
  await sync.signInGoogle();
  assert.equal(sync.getSnapshot().hasUnownedData,true);
  const imported=sync.importUnownedLocalData();
  assert.equal(imported.ok,true);
  assert.equal(state.sessions[0].id,'s-local');
  assert.equal(sync.getSnapshot().hasUnownedData,false);
});

test('P0: account switch A -> signOut -> B -> signOut -> A never leaks sessions or customTemplates across UIDs',async()=>{
  const storage=memStorage();
  const tplA={id:'custom-A',name:'Ficha A',updatedAt:'2026-12-27T10:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'supino',sets:3,target:'10'}]]}]};
  const remoteByUid={
    'u-A':{schema:Cloud.SCHEMA,revision:2,updatedAt:1000,payloadJson:JSON.stringify({
      sessions:[{id:'session-A',day:'2026-12-26'}],weights:[],customTemplates:[tplA],activeTemplateId:'custom-A',nutrition:{entries:[]}
    })},
    'u-B':null
  };
  let activeUid=null;
  let state={sessions:[],weights:[],customTemplates:[],nutrition:{entries:[]}};
  const writes=[];
  const adapter={
    async signInGoogle(){const u={uid:activeUid,email:`${activeUid}@example.com`};return {ok:true,user:u};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(uid){return remoteByUid[uid]||null;},
    async writeState(uid,doc){writes.push({uid,payload:JSON.parse(doc.payloadJson)});remoteByUid[uid]=doc;},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter,now:()=>2000});
  sync.init();

  // Login A
  activeUid='u-A';
  await sync.signInGoogle();
  assert.deepEqual(state.sessions.map(s=>s.id),['session-A']);
  assert.deepEqual(state.customTemplates.map(t=>t.id),['custom-A']);
  assert.equal(state.activeTemplateId,'custom-A');

  // Logout A -> Login B (empty remote)
  await sync.signOut();
  assert.deepEqual(state.sessions,[]);
  assert.deepEqual(state.customTemplates||[],[]);
  activeUid='u-B';
  await sync.signInGoogle();
  const bWrite=writes.find(w=>w.uid==='u-B');
  assert.ok(bWrite,'B should perform initial write');
  assert.deepEqual(bWrite.payload.sessions,[]);
  assert.deepEqual(bWrite.payload.customTemplates||[],[]);
  assert.equal(bWrite.payload.activeTemplateId,undefined);

  // Add B data, logout B, return to A -> A fully restored without B data
  state={...state,sessions:[{id:'session-B',day:'2026-12-27'}]};
  await sync.signOut();
  activeUid='u-A';
  await sync.signInGoogle();
  assert.deepEqual(state.sessions.map(s=>s.id),['session-A']);
  assert.deepEqual(state.customTemplates.map(t=>t.id),['custom-A']);
  assert.equal(state.activeTemplateId,'custom-A');
});

test('P0: stale async readState/writeState after account switch is invalidated and cannot overwrite B',async()=>{
  const storage=memStorage();
  let releaseReadA;
  const readAPromise=new Promise(resolve=>{releaseReadA=resolve;});
  let state={sessions:[],weights:[],customTemplates:[],nutrition:{entries:[]}};
  const writes=[];
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-B'}};},
    async signInEmail(email){return {ok:true,user:{uid:email}};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(uid){
      if(uid==='u-A')return readAPromise;
      return {schema:Cloud.SCHEMA,revision:5,updatedAt:500,payloadJson:JSON.stringify({
        sessions:[{id:'session-B',day:'2026-12-27'}],weights:[],nutrition:{entries:[]}
      })};
    },
    async writeState(uid,doc){writes.push({uid,payload:JSON.parse(doc.payloadJson)});},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter,now:()=>3000});
  sync.init();

  // Start login A (hangs inside readState)
  const loginA=sync.signInEmail('u-A','pw');
  await new Promise(r=>setTimeout(r,10));
  // Switch to B before A's read finishes
  await sync.signOut();
  await sync.signInGoogle();
  assert.deepEqual(state.sessions.map(s=>s.id),['session-B']);
  const revB=sync.getSnapshot().revision;
  assert.ok(revB>=5);

  // Resolve stale A read
  releaseReadA({schema:Cloud.SCHEMA,revision:99,updatedAt:999,payloadJson:JSON.stringify({
    sessions:[{id:'session-A-STALE',day:'2026-12-20'}],weights:[],nutrition:{entries:[]}
  })});
  await loginA;

  // B must remain completely untouched
  assert.deepEqual(state.sessions.map(s=>s.id),['session-B']);
  assert.equal(sync.getSnapshot().user.uid,'u-B');
  assert.equal(sync.getSnapshot().revision,revB);
  assert.equal(writes.filter(w=>w.uid==='u-A').length,0);
});

test('P0: offline edit under A stays isolated from B and survives returning to A offline',async()=>{
  const prevNav=global.navigator;
  Object.defineProperty(global,'navigator',{value:{onLine:true},configurable:true});
  try{
    const storage=memStorage();
    let state={sessions:[],weights:[],customTemplates:[],nutrition:{entries:[]}};
    let currentUid='u-A';
    const adapter={
      async signInGoogle(){return {ok:true,user:{uid:currentUid}};},
      async signInEmail(){return {ok:false};},
      async signUpEmail(){return {ok:false};},
      async ensureProfile(){},
      async readState(uid){
        if(uid==='u-A')return {schema:Cloud.SCHEMA,revision:1,updatedAt:100,payloadJson:JSON.stringify({sessions:[{id:'s-A1',day:'2026-12-25'}],weights:[],nutrition:{entries:[]}})};
        return null;
      },
      async writeState(){},
      async signOut(){}
    };
    const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter,now:()=>4000});
    sync.init();
    await sync.signInGoogle();
    // Go offline and record local change for A
    Object.defineProperty(global,'navigator',{value:{onLine:false},configurable:true});
    state={...state,sessions:[...state.sessions,{id:'s-A-offline',day:'2026-12-27'}]};
    sync.schedulePush();
    await sync.signOut();
    // Sign in B while offline -> clean empty state
    currentUid='u-B';
    await sync.signInGoogle();
    assert.deepEqual(state.sessions,[]);
    await sync.signOut();
    // Return to A while offline -> both s-A1 and s-A-offline are preserved
    currentUid='u-A';
    await sync.signInGoogle();
    assert.deepEqual(state.sessions.map(s=>s.id).sort(),['s-A-offline','s-A1']);
    assert.equal(sync.getSnapshot().status,'offline');
  }finally{
    if(prevNav===undefined)delete global.navigator;
    else Object.defineProperty(global,'navigator',{value:prevNav,configurable:true});
  }
});

test('P0: legacy single META_KEY from u-A is never inherited by u-B',async()=>{
  const storage=memStorage();
  storage.setItem('forja.cloud.sync.meta.v1',JSON.stringify({uid:'u-A',revision:42,lastSyncAt:999}));
  let state={sessions:[],weights:[],nutrition:{entries:[]}};
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-B'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(){},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter,now:()=>5000});
  sync.init();
  await sync.signInGoogle();
  assert.equal(sync.getSnapshot().revision,1);
});

test('P1: daily syncMerge prevents ghost resurrection, avoids edit duplication, records real conflicts and is idempotent',()=>{
  const prevT=global.ForjaTemplates;
  global.ForjaTemplates=require('../plan-templates.js');
  try{
    const baseTpl={id:'custom-1',name:'Original',updatedAt:'2026-12-27T10:00:00Z',blocks:[{id:'A',name:'A',groups:[[{id:'supino',sets:3,target:'10'}]]}]};
    const editedNewer={...baseTpl,name:'Editada',updatedAt:'2026-12-27T12:00:00Z'};
    // 1. Deletion tombstone prevents ghost resurrection even when local list is empty
    const delMerged=Cloud.mergeStates(
      {sessions:[],weights:[],customTemplates:[],templateTombstones:[{id:'custom-1',deletedAt:'2026-12-27T11:00:00Z'}],activeTemplateId:'custom-1'},
      {sessions:[],weights:[],customTemplates:[baseTpl],activeTemplateId:'custom-1'}
    );
    assert.deepEqual(delMerged.customTemplates,[]);
    assert.equal(delMerged.activeTemplateId,undefined);
    assert.equal(delMerged.templateTombstones[0].id,'custom-1');

    // 2. Edit with newer updatedAt updates in-place (NO duplicate UUID!)
    const editMerged=Cloud.mergeStates(
      {sessions:[],weights:[],customTemplates:[editedNewer]},
      {sessions:[],weights:[],customTemplates:[baseTpl]}
    );
    assert.equal(editMerged.customTemplates.length,1);
    assert.equal(editMerged.customTemplates[0].id,'custom-1');
    assert.equal(editMerged.customTemplates[0].name,'Editada');
    assert.equal(editMerged.templateConflicts,undefined);
    // Idempotent repeat
    const editAgain=Cloud.mergeStates(editMerged,{sessions:[],weights:[],customTemplates:[baseTpl]});
    assert.deepEqual(editAgain.customTemplates,editMerged.customTemplates);

    // 3. Simultaneous divergent edit (same updatedAt) keeps local AND preserves cloud in templateConflicts
    const cloudConflict={...baseTpl,name:'Versão Nuvem',updatedAt:'2026-12-27T12:00:00Z'};
    const conflictMerged=Cloud.mergeStates(
      {sessions:[],weights:[],customTemplates:[editedNewer]},
      {sessions:[],weights:[],customTemplates:[cloudConflict]}
    );
    assert.equal(conflictMerged.customTemplates.length,1);
    assert.equal(conflictMerged.customTemplates[0].name,'Editada');
    assert.equal(conflictMerged.templateConflicts.length,1);
    assert.equal(conflictMerged.templateConflicts[0].id,'custom-1');
    assert.equal(conflictMerged.templateConflicts[0].cloudVersion.name,'Versão Nuvem');
    // Idempotent repeat of conflict merge
    const conflictAgain=Cloud.mergeStates(conflictMerged,{sessions:[],weights:[],customTemplates:[cloudConflict]});
    assert.equal(conflictAgain.customTemplates.length,1);
    assert.equal(conflictAgain.templateConflicts.length,1);
  }finally{
    if(prevT===undefined)delete global.ForjaTemplates;
    else global.ForjaTemplates=prevT;
  }
});

test('Lote 6.2 P0: two instances sharing storage — first onAuthChanged(null) isolates persisted owner A',async()=>{
  const storage=memStorage();
  const remoteA={sessions:[{id:'session-A',day:'2026-12-26'}],weights:[],nutrition:{entries:[]}};
  let state1={sessions:[],weights:[],nutrition:{entries:[]}};
  let authCb1=null;
  const adapter1={
    onAuthChanged(cb){authCb1=cb;},
    async signInGoogle(){return {ok:true,user:{uid:'u-A'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return {schema:Cloud.SCHEMA,revision:2,updatedAt:100,payloadJson:JSON.stringify(remoteA)};},
    async writeState(){},
    async signOut(){}
  };
  const s1=Cloud.create({storage,getState:()=>state1,applyMergedState:next=>{state1=next;},adapter:adapter1});
  s1.init();
  await authCb1({uid:'u-A'});
  assert.equal(storage.getItem(Cloud.OWNER_KEY),'u-A');
  assert.equal(state1.sessions[0].id,'session-A');

  // Second independent instance (e.g. fresh reload with expired session) sharing the same storage
  let state2=JSON.parse(JSON.stringify(state1));
  let authCb2=null;
  const adapter2={
    onAuthChanged(cb){authCb2=cb;},
    async signInGoogle(){return {ok:false};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(){},
    async signOut(){}
  };
  const s2=Cloud.create({storage,getState:()=>state2,applyMergedState:next=>{state2=next;},adapter:adapter2});
  s2.init();
  assert.equal(s2.getSnapshot().authResolved,false);
  // First callback is null (expired session) -> A's data MUST be isolated immediately
  await authCb2(null);
  assert.equal(s2.getSnapshot().authResolved,true);
  assert.equal(s2.getSnapshot().status,'signed_out');
  assert.equal(s2.getSnapshot().ownerUid,null);
  assert.deepEqual(state2.sessions,[]);
  // A's cache remains safely preserved under u-A
  assert.equal(JSON.parse(storage.getItem(Cloud.ACCOUNT_STATE_PREFIX+'u-A')).sessions[0].id,'session-A');
});

test('Lote 6.2 P0: same UID recovery preserves live local state when cache is missing or stale and blocks empty overwrite',async()=>{
  const storage=memStorage();
  storage.setItem(Cloud.OWNER_KEY,'u-A');
  let state={sessions:[{id:'session-A-live',day:'2026-12-27'}],weights:[],nutrition:{entries:[]}};
  const writes=[];
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-A'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(uid,doc){writes.push({uid,payload:JSON.parse(doc.payloadJson)});},
    async signOut(){}
  };
  // Missing cache for same owner u-A
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter});
  sync.init();
  await sync.signInGoogle();
  assert.deepEqual(state.sessions.map(s=>s.id),['session-A-live']);
  assert.deepEqual(writes[0].payload.sessions.map(s=>s.id),['session-A-live']);

  // Stale cache for same owner u-A must not drop newer live session
  storage.setItem(Cloud.ACCOUNT_STATE_PREFIX+'u-A',JSON.stringify({sessions:[{id:'session-A-old',day:'2026-12-20'}],weights:[],nutrition:{entries:[]}}));
  state={sessions:[{id:'session-A-old',day:'2026-12-20'},{id:'session-A-new',day:'2026-12-27'}],weights:[],nutrition:{entries:[]}};
  await sync.signInGoogle();
  assert.deepEqual(state.sessions.map(s=>s.id).sort(),['session-A-new','session-A-old']);

  // Empty overwrite blocked when previous revision > 0 and remote is null
  storage.removeItem(Cloud.ACCOUNT_STATE_PREFIX+'u-A');
  storage.setItem(Cloud.META_PREFIX+'u-A',JSON.stringify({uid:'u-A',revision:4,lastSyncAt:100}));
  state={sessions:[],weights:[],nutrition:{entries:[]}};
  const blocked=await sync.syncNow();
  assert.equal(blocked.ok,false);
  assert.equal(blocked.status,'empty_overwrite_blocked');
});

test('Lote 6.2 P1: quota failure aborts switch without losing unowned prefs, Muay draft or active state',async()=>{
  const base=memStorage();
  let failUnowned=true;
  const storage={
    getItem:k=>base.getItem(k),
    removeItem:k=>base.removeItem(k),
    setItem:(k,v)=>{
      if(failUnowned&&k===Cloud.UNOWNED_KEY)throw new Error('QuotaExceededError');
      base.setItem(k,v);
    }
  };
  let state={
    sessions:[],weights:[],
    settings:{trainingProfile:{version:1},targetWeight:80},
    muay:{sessions:[],draft:{planId:'posture',startedAt:123}},
    nutrition:{entries:[]}
  };
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-B'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(){},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter});
  sync.init();
  const failed=await sync.signInGoogle();
  assert.equal(failed.ok,false);
  assert.equal(failed.status,'storage_write_failed');
  assert.equal(sync.getSnapshot().ownerUid,null);
  assert.equal(sync.getSnapshot().user,null);
  assert.equal(state.settings.targetWeight,80);
  assert.equal(state.muay.draft.planId,'posture');

  // Once storage recovers, preferences & Muay draft are safely backed up and restored on signOut
  failUnowned=false;
  const ok=await sync.signInGoogle();
  assert.equal(ok.ok,true);
  assert.equal(sync.getSnapshot().hasUnownedData,true);
  await sync.signOut();
  assert.equal(state.settings.targetWeight,80);
  assert.equal(state.muay.draft.planId,'posture');
});

test('Lote 6.2 P1: Health Connect stays local per-UID, never enters cloud payloads, and honors deletion',async()=>{
  const storage=memStorage();
  let currentUid='u-A';
  let state={sessions:[],weights:[],nutrition:{entries:[]}};
  const writes=[];
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:currentUid}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(uid){
      return {schema:Cloud.SCHEMA,revision:1,updatedAt:100,payloadJson:JSON.stringify({sessions:[{id:'s-'+uid,day:'2026-12-27'}],weights:[],nutrition:{entries:[]}})};
    },
    async writeState(uid,doc){writes.push({uid,payload:JSON.parse(doc.payloadJson)});},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter});
  sync.init();
  await sync.signInGoogle();
  // Add authorized Health Connect readings under account A
  state={...state,healthReadings:[{id:'hc-A',metric:'sleep'}],healthMonthly:[{id:'hm-A'}]};
  await sync.pushCurrent();
  assert.equal(writes.at(-1).payload.healthReadings,undefined);
  assert.equal(writes.at(-1).payload.healthMonthly,undefined);

  // Switch A -> signOut -> B -> signOut -> A
  await sync.signOut();
  currentUid='u-B';
  await sync.signInGoogle();
  assert.equal(state.healthReadings,undefined);
  await sync.signOut();
  currentUid='u-A';
  await sync.signInGoogle();
  assert.deepEqual(state.healthReadings,[{id:'hc-A',metric:'sleep'}]);
  assert.deepEqual(state.healthMonthly,[{id:'hm-A'}]);

  // Revocation/deletion stays deleted across sync & switch
  state={...state};delete state.healthReadings;
  await sync.pushCurrent();
  await sync.signOut();
  await sync.signInGoogle();
  assert.equal(state.healthReadings,undefined);
});

test('Lote 6.2 P1: AuthUI shows explicit local-data association button only when unowned data exists',()=>{
  const withData=AuthUI.renderPanel({status:'synced',configured:true,user:{uid:'u-A',email:'a@b.com'},hasUnownedData:true});
  assert.match(withData,/cloud-import-unowned/);
  assert.match(withData,/Associar dados locais a esta conta/);
  const withoutData=AuthUI.renderPanel({status:'synced',configured:true,user:{uid:'u-A',email:'a@b.com'},hasUnownedData:false});
  assert.doesNotMatch(withoutData,/cloud-import-unowned/);
});

test('Lote 6.3 P0: quota failure on first onAuthChanged(null) sets isolationBlocked and retryIsolation recovers safely',async()=>{
  const base=memStorage();
  let failWrite=true;
  const storage={
    getItem:k=>base.getItem(k),
    removeItem:k=>base.removeItem(k),
    setItem:(k,v)=>{
      if(failWrite&&k===Cloud.ACCOUNT_STATE_PREFIX+'u-A')throw new Error('QuotaExceededError');
      base.setItem(k,v);
    }
  };
  base.setItem(Cloud.OWNER_KEY,'u-A');
  let state={sessions:[{id:'session-A',day:'2026-12-27'}],weights:[],nutrition:{entries:[]}};
  let authCb=null;
  const adapter={
    onAuthChanged(cb){authCb=cb;},
    async signInGoogle(){return {ok:false};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(){},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter});
  sync.init();
  assert.equal(sync.getSnapshot().authResolved,false);

  // First callback is null while storage is full -> UI must stay blocked, data preserved
  await authCb(null);
  assert.equal(sync.getSnapshot().authResolved,true);
  assert.equal(sync.getSnapshot().isolationBlocked,true);
  assert.equal(sync.getSnapshot().status,'error');
  assert.equal(sync.getSnapshot().ownerUid,'u-A');
  assert.equal(state.sessions[0].id,'session-A');

  // Once storage frees up, retryIsolation completes safely
  failWrite=false;
  const retried=sync.retryIsolation();
  assert.equal(retried.ok,true);
  assert.equal(sync.getSnapshot().isolationBlocked,false);
  assert.equal(sync.getSnapshot().ownerUid,null);
  assert.equal(sync.getSnapshot().status,'signed_out');
  assert.deepEqual(state.sessions,[]);
  assert.equal(JSON.parse(base.getItem(Cloud.ACCOUNT_STATE_PREFIX+'u-A')).sessions[0].id,'session-A');
});

test('Lote 6.5 P0: pending health records are strictly isolated per UID across defer, logout, Account B, return to A, single import, and legacy key preservation',async()=>{
  const storage=memStorage();
  // Legacy global pending-health key MUST be preserved untouched and never auto-associated
  storage.setItem(Cloud.PENDING_HEALTH_KEY,JSON.stringify({
    healthReadings:[{id:'hc-legacy',metric:'sleep'}]
  }));
  storage.setItem(Cloud.UNOWNED_KEY,JSON.stringify({
    sessions:[{id:'s-unowned',day:'2026-12-26'}],
    healthReadings:[{id:'hc-unowned',metric:'sleep'}],
    healthMonthly:[{id:'hm-unowned'}],
    weights:[],nutrition:{entries:[]}
  }));
  const writes=[];
  let currentUid='u-A';
  let state={sessions:[],weights:[],healthReadings:[],healthMonthly:[],nutrition:{entries:[]}};
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:currentUid}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(uid,doc){writes.push({uid,payload:JSON.parse(doc.payloadJson)});},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:next=>{state=next;},adapter});
  sync.init();
  await sync.signInGoogle();
  state={...state,healthReadings:[],healthMonthly:[]};

  // Before association, getPendingHealthSummary must NOT leak unowned or legacy counts
  assert.equal(sync.getSnapshot().hasPendingHealth,false);
  assert.deepEqual(sync.getPendingHealthSummary('u-A').counts,{healthReadings:0,healthMonthly:0,healthWeightReports:0});

  // 1. Account A associates non-health data and defers health records -> bound strictly to u-A
  const partial=sync.importUnownedLocalData();
  assert.equal(partial.ok,true);
  assert.deepEqual(state.sessions.map(s=>s.id),['s-unowned']);
  assert.deepEqual(state.healthReadings,[]);
  assert.deepEqual(partial.pendingHealthKeys.sort(),['healthMonthly','healthReadings']);
  assert.equal(sync.getSnapshot().hasUnownedData,false);
  assert.equal(sync.getSnapshot().hasPendingHealth,true);
  assert.deepEqual(sync.getPendingHealthSummary('u-A').counts,{healthReadings:1,healthMonthly:1,healthWeightReports:0});
  const keptA=JSON.parse(storage.getItem(Cloud.PENDING_HEALTH_PREFIX+'u-A'));
  assert.equal(keptA.ownerUid,'u-A');
  assert.deepEqual(keptA.healthReadings,[{id:'hc-unowned',metric:'sleep'}]);
  assert.deepEqual(keptA.healthMonthly,[{id:'hm-unowned'}]);
  assert.equal(sync.applyPendingHealth({include:false,expectedUid:'u-A'}).deferred,true);

  // 2. Logout -> visitor MUST NOT see pending health records OR counts OR import them
  await sync.signOut();
  assert.equal(state.healthReadings,undefined);
  assert.equal(sync.getSnapshot().hasPendingHealth,false);
  assert.equal(sync.getSnapshot().pendingHealthSummary.hasPending,false);
  assert.deepEqual(sync.getPendingHealthSummary('u-A').counts,{healthReadings:0,healthMonthly:0,healthWeightReports:0});
  assert.equal(sync.applyPendingHealth({include:true}).status,'unauthenticated');

  // 3. Account B MUST NOT see A's pending health records, counts, or import them (even with expectedUid u-A)
  currentUid='u-B';
  await sync.signInGoogle();
  assert.equal(state.healthReadings,undefined);
  assert.equal(sync.getSnapshot().hasPendingHealth,false);
  assert.equal(sync.getSnapshot().pendingHealthSummary.hasPending,false);
  assert.deepEqual(sync.getPendingHealthSummary('u-A').counts,{healthReadings:0,healthMonthly:0,healthWeightReports:0});
  assert.equal(sync.applyPendingHealth({include:true}).status,'no_pending_health');
  assert.equal(sync.applyPendingHealth({include:true,expectedUid:'u-A'}).status,'owner_mismatch');
  assert.equal(state.healthReadings,undefined);
  assert.equal(storage.getItem(Cloud.ACCOUNT_STATE_PREFIX+'u-B')?.includes('hc-unowned')||false,false);
  await sync.signOut();

  // 4. Account A returns and recovers its pending health records
  currentUid='u-A';
  await sync.signInGoogle();
  assert.equal(sync.getSnapshot().hasPendingHealth,true);
  assert.deepEqual(sync.getPendingHealthSummary('u-A').counts,{healthReadings:1,healthMonthly:1,healthWeightReports:0});

  // 5. Account A imports once without duplication; second attempt finds nothing pending
  const withHealth=sync.applyPendingHealth({include:true,expectedUid:'u-A'});
  assert.equal(withHealth.ok,true);
  assert.deepEqual(state.healthReadings,[{id:'hc-unowned',metric:'sleep'}]);
  assert.deepEqual(state.healthMonthly,[{id:'hm-unowned'}]);
  assert.equal(sync.getSnapshot().hasPendingHealth,false);
  assert.equal(storage.getItem(Cloud.PENDING_HEALTH_PREFIX+'u-A'),null);
  assert.equal(sync.applyPendingHealth({include:true,expectedUid:'u-A'}).status,'no_pending_health');
  assert.equal(state.healthReadings.length,1);

  // Legacy global key remains completely untouched
  assert.deepEqual(JSON.parse(storage.getItem(Cloud.PENDING_HEALTH_KEY)).healthReadings,[{id:'hc-legacy',metric:'sleep'}]);

  // 7. Cloud payload must NEVER contain health readings
  await sync.pushCurrent();
  assert.equal(writes.at(-1).payload.healthReadings,undefined);
  assert.equal(writes.at(-1).payload.healthMonthly,undefined);
});

test('AuthUI shows pending health consent button only when signed in with pending health records',()=>{
  const withPending=AuthUI.renderPanel({status:'synced',configured:true,user:{uid:'u-A',email:'a@b.com'},hasPendingHealth:true});
  assert.match(withPending,/cloud-health-consent/);
  assert.match(withPending,/Decidir sobre registros de saúde/);
  const withoutPending=AuthUI.renderPanel({status:'synced',configured:true,user:{uid:'u-A',email:'a@b.com'},hasPendingHealth:false});
  assert.doesNotMatch(withoutPending,/cloud-health-consent/);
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

test('P1: targetTombstones prevents intentionally deleted nutritional targets from resurrecting during cloud sync',()=>{
  const Goals=require('../nutrition-goals.js');
  const deletedTarget={id:'manual-2026-12-20',from:'2026-12-20',source:'manual',values:{energyKcal:2100,proteinG:160,carbsG:200,fatG:70,fiberG:25},profile:null,formula:'manual'};
  const keptTarget={id:'manual-2026-12-25',from:'2026-12-25',source:'manual',values:{energyKcal:2200,proteinG:170,carbsG:210,fatG:72,fiberG:28},profile:null,formula:'manual'};
  const tombstones=Goals.recordTargetDeletions([deletedTarget],[],[],1798400000000);
  assert.equal(Goals.validTargetTombstones(tombstones),true);

  // Case 1: All local targets deleted -> cloud still has deletedTarget -> MUST stay empty
  const localEmpty={nutrition:{settings:{targets:[],targetTombstones:tombstones}}};
  const remoteWithOld={nutrition:{settings:{targets:[deletedTarget]}}};
  const mergedEmpty=Cloud.mergeStates(localEmpty,remoteWithOld);
  assert.deepEqual(mergedEmpty.nutrition.settings.targets,[]);
  assert.deepEqual(mergedEmpty.nutrition.settings.targetTombstones,tombstones);

  // Case 2: Remote has both deleted and alive target -> ONLY alive target is recovered
  const remoteBoth={nutrition:{settings:{targets:[deletedTarget,keptTarget]}}};
  const mergedPartial=Cloud.mergeStates(localEmpty,remoteBoth);
  assert.deepEqual(mergedPartial.nutrition.settings.targets.map(t=>t.id),[keptTarget.id]);
  assert.deepEqual(mergedPartial.nutrition.settings.targetTombstones,tombstones);

  // Case 3: Remote tombstone removes stale local target on other device
  const localStale={nutrition:{settings:{targets:[deletedTarget]}}};
  const remoteTomb={nutrition:{settings:{targets:[],targetTombstones:tombstones}}};
  const mergedRemoteTomb=Cloud.mergeStates(localStale,remoteTomb);
  assert.deepEqual(mergedRemoteTomb.nutrition.settings.targets,[]);
  assert.deepEqual(mergedRemoteTomb.nutrition.settings.targetTombstones,tombstones);

  // Case 4: restoreGoals:false keeps unowned goals isolated
  const unownedMerged=Cloud.mergeStates(localEmpty,remoteBoth,{restoreGoals:false});
  assert.deepEqual(unownedMerged.nutrition.settings.targets,[]);
});

test('same account restores missing goals over fresh defaults and preserves deliberate local choices',()=>{
  const local={settings:{startWeight:null,targetWeight:null,goalDate:null},nutrition:{settings:{mode:'simple',targets:[]}}};
  const remote={settings:{trainingProfile:{version:1,goal:2},goalMode:'weight',targetWeight:80},
    nutrition:{settings:{profile:{activity:1.55},targets:[{id:'saved'}]}}};
  const merged=Cloud.mergeStates(local,remote);
  assert.equal(merged.settings.targetWeight,80);
  assert.deepEqual(merged.settings.trainingProfile,remote.settings.trainingProfile);
  assert.deepEqual(merged.nutrition.settings.targets,remote.nutrition.settings.targets);
  assert.equal(merged.nutrition.settings.profile.activity,1.55);
  assert.deepEqual(local.nutrition.settings.targets,[]);
  merged.settings.goalMode='maintenance';
  merged.settings.targetWeight=null;
  merged.nutrition.settings.profile.activity=1.2;
  merged.nutrition.settings.targets=[{id:'manual'}];
  const again=Cloud.mergeStates(merged,remote);
  assert.deepEqual(again.settings,merged.settings);
  assert.deepEqual(again.nutrition.settings,merged.nutrition.settings);
});

test('stale writer retries against fresh data without discarding an in-flight local edit',async()=>{
  const m=new Map(), storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  let state={sessions:[]},doc=Cloud.buildCloudDoc({sessions:[{id:'base'}]},1),race=false;
  const adapter={signInGoogle:async()=>({ok:true,user:{uid:'demo'}}),ensureProfile:async()=>{},
    readState:async()=>doc,writeState:async(uid,next,expected,active)=>{
      if(race){
        race=false;
        doc=Cloud.buildCloudDoc({sessions:[{id:'base'},{id:'remote'}]},doc.revision+1);
        state.sessions.push({id:'later'});sync.schedulePush();
        throw Object.assign(Error('changed'),{code:'revision_conflict'});
      }
      assert.equal(expected,doc);assert.ok(active());doc=next;
    }};
  const sync=Cloud.create({adapter,storage,getState:()=>state,applyMergedState:s=>{state=s;}});
  sync.init();await sync.signInGoogle();
  state.sessions.push({id:'local'});race=true;
  assert.ok((await sync.pushCurrent()).ok);
  assert.deepEqual(JSON.parse(doc.payloadJson).sessions.map(x=>x.id).sort(),['base','later','local','remote']);
  assert.equal(sync.getSnapshot().hasPendingSync,false);
  state={sessions:[]};m.delete(Cloud.ACCOUNT_STATE_PREFIX+'demo');
  await sync.syncNow();
  assert.equal(state.sessions.length,4);
});

test('P2: same-UID performSignIn awaits in-flight onAuthChanged activation and still blocks stale previous-account reads',async()=>{
  const storage=memStorage();
  let state={sessions:[],weights:[],nutrition:{entries:[]}};
  let authCb=null,hangA=false,releaseReadA,releaseCkptB;
  const readAPromise=new Promise(r=>{releaseReadA=r;});
  const ckptBPromise=new Promise(r=>{releaseCkptB=r;});
  const durable={
    async readCheckpoint(uid){
      if(uid==='u-B')return ckptBPromise;
      return null;
    },
    async checkpoint(){return {ok:true};}
  };
  const adapter={
    onAuthChanged(cb){authCb=cb;},
    async signInGoogle(){return {ok:false};},
    async signInEmail(email){return {ok:true,user:{uid:email,email:email+'@example.test'}};},
    async signUpEmail(email){
      const next={uid:email,email:email+'@example.test'};
      // Simulate real Firebase Auth firing onAuthStateChanged BEFORE signUp resolves
      void authCb(next);
      return {ok:true,user:next};
    },
    async ensureProfile(){},
    async readState(uid){
      if(uid==='u-A'&&hangA)return readAPromise;
      return null;
    },
    async writeState(){},
    async signOut(){}
  };
  const sync=Cloud.create({durable,storage,getState:()=>state,applyMergedState:s=>{state=s;},adapter});
  sync.init();
  await sync.signInEmail('u-A','pw');
  hangA=true;
  const staleSync=sync.syncNow();
  await new Promise(r=>setTimeout(r,10));
  await sync.signOut();

  const signUpPromise=sync.signUpEmail('u-B','pw','B');
  // Resolve B checkpoint asynchronously after performSignIn hit epoch !== startEpoch
  await new Promise(r=>setTimeout(r,10));
  releaseCkptB(null);
  const signUpRes=await signUpPromise;
  assert.equal(signUpRes.ok,true);
  assert.equal(signUpRes.user.uid,'u-B');
  assert.equal(sync.getSnapshot().user.uid,'u-B');
  assert.equal(sync.getSnapshot().status,'synced');

  // Delayed previous-account response from u-A remains strictly blocked
  releaseReadA({schema:Cloud.SCHEMA,revision:9,updatedAt:999,payloadJson:JSON.stringify({sessions:[{id:'stale-A'}]})});
  const staleRes=await staleSync;
  assert.deepEqual(staleRes,{ok:false,status:'stale_session'});
  assert.deepEqual(state.sessions,[]);
});

test('P2: superseded signInEmail returns stale_session when signOut intervenes before signIn finishes',async()=>{
  const storage=memStorage();
  let state={sessions:[],weights:[],nutrition:{entries:[]}};
  let releaseSignIn;
  const adapter={
    async signInGoogle(){return {ok:false};},
    async signInEmail(){return new Promise(r=>{releaseSignIn=r;});},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return null;},
    async writeState(){},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:s=>{state=s;},adapter});
  sync.init();
  const pendingSignIn=sync.signInEmail('u-C','pw');
  await sync.signOut();
  releaseSignIn({ok:true,user:{uid:'u-C',email:'u-c@example.test'}});
  const res=await pendingSignIn;
  assert.deepEqual(res,{ok:false,status:'stale_session'});
  assert.equal(sync.getSnapshot().user,null);
});

test('P1: next revision uses server remote.revision + 1 (or 1 on create) even if local meta revision is ahead',async()=>{
  const storage=memStorage();
  storage.setItem(Cloud.OWNER_KEY,'u-R');
  storage.setItem(Cloud.META_PREFIX+'u-R',JSON.stringify({uid:'u-R',revision:9,lastSyncAt:100}));
  let state={sessions:[{id:'s-1',day:'2027-01-02'}],weights:[],nutrition:{entries:[]}};
  const writes=[];
  let serverDoc={schema:Cloud.SCHEMA,revision:3,updatedAt:200,payloadJson:JSON.stringify({sessions:[{id:'s-0',day:'2027-01-01'}],weights:[],nutrition:{entries:[]}})};
  const adapter={
    async signInGoogle(){return {ok:true,user:{uid:'u-R'}};},
    async signInEmail(){return {ok:false};},
    async signUpEmail(){return {ok:false};},
    async ensureProfile(){},
    async readState(){return serverDoc;},
    async writeState(uid,doc,expected){writes.push({rev:doc.revision,expectedRev:expected?.revision??null});serverDoc=doc;},
    async signOut(){}
  };
  const sync=Cloud.create({storage,getState:()=>state,applyMergedState:s=>{state=s;},adapter});
  sync.init();
  await sync.signInGoogle();
  assert.deepEqual(writes,[{rev:4,expectedRev:3}]);
  assert.equal(sync.getSnapshot().revision,4);

  // Server reset (!remote) with local user data starts at revision 1
  serverDoc=null;
  await sync.pushCurrent();
  assert.deepEqual(writes.at(-1),{rev:1,expectedRev:null});
  assert.equal(sync.getSnapshot().revision,1);
});
