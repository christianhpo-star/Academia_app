/* FORJA Online Sync — Firebase Auth + Cloud Firestore conservative offline-first sync. */
(function(root){
  'use strict';
  const SCHEMA='FORJA_CLOUD_STATE_V1';
  const MAX_PAYLOAD_BYTES=900000;
  const CONFIG_KEY='forja.firebase.config.v1';
  const META_KEY='forja.cloud.sync.meta.v1';

  const clone=v=>JSON.parse(JSON.stringify(v));
  const safeParse=raw=>{try{return raw?JSON.parse(raw):null;}catch(_){return null;}};

  function mergeById(localRows,cloudRows){
    const map=new Map();
    for(const row of (Array.isArray(cloudRows)?cloudRows:[])){
      if(row&&row.id!=null)map.set(String(row.id),clone(row));
    }
    for(const row of (Array.isArray(localRows)?localRows:[])){
      if(!row||row.id==null)continue;
      const key=String(row.id),prev=map.get(key);
      if(!prev){map.set(key,clone(row));continue;}
      const lTs=Number(row.updatedAt||row.timestamp||0),cTs=Number(prev.updatedAt||prev.timestamp||0);
      map.set(key,lTs>=cTs?clone(row):prev);
    }
    return [...map.values()];
  }

  function mergeStates(localState,cloudState){
    if(!cloudState||typeof cloudState!=='object')return clone(localState);
    if(!localState||typeof localState!=='object')return clone(cloudState);
    const out=clone(localState);
    out.sessions=mergeById(localState.sessions,cloudState.sessions);
    out.weights=mergeById(localState.weights,cloudState.weights);
    if(Array.isArray(localState.bodyMeasures)||Array.isArray(cloudState.bodyMeasures))
      out.bodyMeasures=mergeById(localState.bodyMeasures,cloudState.bodyMeasures);
    if(Array.isArray(localState.activitySteps)||Array.isArray(cloudState.activitySteps))
      out.activitySteps=mergeById(localState.activitySteps,cloudState.activitySteps);
    out.exercises=mergeById(localState.exercises,cloudState.exercises);
    if(localState.muay||cloudState.muay){
      out.muay={
        ...(cloudState.muay||{}),
        ...(localState.muay||{}),
        sessions:mergeById(localState.muay?.sessions,cloudState.muay?.sessions)
      };
    }
    if(localState.nutrition||cloudState.nutrition){
      out.nutrition={
        ...(cloudState.nutrition||{}),
        ...(localState.nutrition||{}),
        entries:mergeById(localState.nutrition?.entries,cloudState.nutrition?.entries),
        customFoods:mergeById(localState.nutrition?.customFoods,cloudState.nutrition?.customFoods)
      };
    }
    if(cloudState.planLibrary&&!localState.planLibrary)out.planLibrary=clone(cloudState.planLibrary);
    return out;
  }

  function sanitizeForCloud(state){
    const copy=clone(state||{});
    delete copy.healthReadings;
    delete copy.healthMonthly;
    delete copy.healthWeightReports;
    return copy;
  }

  function buildCloudDoc(state,revision=1,now=Date.now()){
    const clean=sanitizeForCloud(state);
    const payloadJson=JSON.stringify(clean);
    const bytes=typeof TextEncoder!=='undefined'?new TextEncoder().encode(payloadJson).length:payloadJson.length;
    if(bytes>MAX_PAYLOAD_BYTES)return {error:'payload_too_large',bytes};
    return {
      schema:SCHEMA,
      revision:Math.max(0,Math.floor(Number(revision)||0)),
      updatedAt:now,
      payloadJson
    };
  }

  function validConfig(cfg){
    return Boolean(cfg&&typeof cfg==='object'&&typeof cfg.apiKey==='string'&&cfg.apiKey.trim()&&typeof cfg.projectId==='string'&&cfg.projectId.trim()&&typeof cfg.authDomain==='string'&&cfg.authDomain.trim());
  }

  function create({storage=root.localStorage,getState,applyMergedState,onStatus=()=>{},adapter=null,now=Date.now}={}){
    adapter=adapter||root.ForjaFirebaseAdapter||null;
    let user=null,status='unconfigured',lastError='',revision=0,pendingTimer=null,lastSyncAt=null;
    const readMeta=()=>safeParse(storage?.getItem?.(META_KEY))||{};
    const writeMeta=next=>{try{storage?.setItem?.(META_KEY,JSON.stringify(next));}catch(_){}};
    const readConfig=()=>{
      if(validConfig(root.FORJA_FIREBASE_CONFIG))return root.FORJA_FIREBASE_CONFIG;
      const saved=safeParse(storage?.getItem?.(CONFIG_KEY));
      return validConfig(saved)?saved:null;
    };

    const setStatus=(next,err='')=>{status=next;lastError=err;onStatus({status,user,lastError,lastSyncAt,revision});};

    async function pullAndMerge(){
      if(!adapter||!user)return {ok:false,status:'unauthenticated'};
      setStatus('syncing');
      try{
        const remote=await adapter.readState(user.uid);
        const local=getState?.();
        if(!remote){
          const doc=buildCloudDoc(local,revision+1,now());
          if(doc.error){setStatus('error',doc.error);return {ok:false,status:doc.error};}
          await adapter.writeState(user.uid,doc);
          revision=doc.revision;lastSyncAt=doc.updatedAt;
          writeMeta({uid:user.uid,revision,lastSyncAt});
          setStatus('synced');
          return {ok:true,direction:'pushed_initial',revision};
        }
        const remoteState=safeParse(remote.payloadJson);
        if(!remoteState){setStatus('error','invalid_remote_payload');return {ok:false,status:'invalid_remote_payload'};}
        const merged=mergeStates(local,remoteState);
        const localJson=JSON.stringify(sanitizeForCloud(local)),mergedJson=JSON.stringify(sanitizeForCloud(merged));
        if(mergedJson!==localJson&&typeof applyMergedState==='function')applyMergedState(merged);
        const nextRev=Math.max(Number(remote.revision)||0,revision)+1;
        if(JSON.stringify(sanitizeForCloud(merged))!==JSON.stringify(sanitizeForCloud(remoteState))){
          const doc=buildCloudDoc(merged,nextRev,now());
          if(doc.error){setStatus('error',doc.error);return {ok:false,status:doc.error};}
          await adapter.writeState(user.uid,doc);
          revision=doc.revision;lastSyncAt=doc.updatedAt;
        }else{
          revision=Number(remote.revision)||revision;lastSyncAt=now();
        }
        writeMeta({uid:user.uid,revision,lastSyncAt});
        setStatus('synced');
        return {ok:true,direction:'merged',revision};
      }catch(err){
        const offline=root.navigator&&root.navigator.onLine===false;
        setStatus(offline?'offline':'error',err?.code||err?.message||'sync_failed');
        return {ok:false,status:offline?'offline':'error',error:lastError};
      }
    }

    async function pushCurrent(){
      if(!adapter||!user)return {ok:false,status:'unauthenticated'};
      if(root.navigator&&root.navigator.onLine===false){setStatus('offline');return {ok:false,status:'offline'};}
      try{
        const doc=buildCloudDoc(getState?.(),revision+1,now());
        if(doc.error){setStatus('error',doc.error);return {ok:false,status:doc.error};}
        await adapter.writeState(user.uid,doc);
        revision=doc.revision;lastSyncAt=doc.updatedAt;
        writeMeta({uid:user.uid,revision,lastSyncAt});
        setStatus('synced');
        return {ok:true,revision};
      }catch(err){
        setStatus('error',err?.code||err?.message||'push_failed');
        return {ok:false,status:'error',error:lastError};
      }
    }

    function schedulePush(){
      if(!adapter||!user)return;
      if(pendingTimer)clearTimeout(pendingTimer);
      pendingTimer=setTimeout(()=>{pendingTimer=null;void pushCurrent();},1200);
    }

    async function signInGoogle(){
      if(!adapter)return {ok:false,status:'unconfigured'};
      const res=await adapter.signInGoogle();
      if(res?.user){user=res.user;await adapter.ensureProfile(user);await pullAndMerge();}
      return res;
    }
    async function signInEmail(email,password){
      if(!adapter)return {ok:false,status:'unconfigured'};
      const res=await adapter.signInEmail(email,password);
      if(res?.user){user=res.user;await adapter.ensureProfile(user);await pullAndMerge();}
      return res;
    }
    async function signUpEmail(email,password,displayName){
      if(!adapter)return {ok:false,status:'unconfigured'};
      const res=await adapter.signUpEmail(email,password,displayName);
      if(res?.user){user=res.user;await adapter.ensureProfile(user);await pullAndMerge();}
      return res;
    }
    async function signOut(){
      if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}
      if(adapter)await adapter.signOut();
      user=null;revision=0;lastSyncAt=null;
      setStatus(adapter?'signed_out':'unconfigured');
    }

    function init(){
      const meta=readMeta();
      revision=Number(meta.revision)||0;
      lastSyncAt=meta.lastSyncAt||null;
      const cfg=readConfig();
      if(!adapter&&!cfg){setStatus('unconfigured');return false;}
      if(adapter?.onAuthChanged){
        adapter.onAuthChanged(async nextUser=>{
          user=nextUser||null;
          if(!user){setStatus('signed_out');return;}
          await adapter.ensureProfile(user);
          await pullAndMerge();
        });
      }else if(user){
        setStatus('ready');
      }else{
        setStatus('signed_out');
      }
      return true;
    }

    return Object.freeze({
      init,
      getSnapshot:()=>({status,user,lastError,lastSyncAt,revision,configured:Boolean(adapter||readConfig())}),
      signInGoogle,signInEmail,signUpEmail,signOut,
      syncNow:pullAndMerge,pushCurrent,schedulePush
    });
  }

  const api={SCHEMA,MAX_PAYLOAD_BYTES,mergeById,mergeStates,sanitizeForCloud,buildCloudDoc,validConfig,create};
  root.ForjaCloudSync=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
