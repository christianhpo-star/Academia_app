/* FORJA Online Sync — Firebase Auth + Cloud Firestore strict per-UID offline-first sync. */
(function(root){
  'use strict';
  const SCHEMA='FORJA_CLOUD_STATE_V1';
  const MAX_PAYLOAD_BYTES=900000;
  const CONFIG_KEY='forja.firebase.config.v1';
  const LEGACY_META_KEY='forja.cloud.sync.meta.v1';
  const META_PREFIX='forja.cloud.sync.meta.v2.';
  const ACCOUNT_STATE_PREFIX='forja.cloud.account-state.v1.';
  const OWNER_KEY='forja.cloud.owner.v1';
  const UNOWNED_KEY='forja.cloud.unowned-state.v1';
  const PENDING_HEALTH_KEY='forja.cloud.pending-health.v1';
  const PENDING_HEALTH_PREFIX='forja.cloud.pending-health.v2.';
  const HEALTH_KEYS=['healthReadings','healthMonthly','healthWeightReports'];

  const clone=v=>JSON.parse(JSON.stringify(v));
  const safeParse=raw=>{try{return raw?JSON.parse(raw):null;}catch(_){return null;}};
  const parseTs=v=>{
    if(typeof v==='number'&&Number.isFinite(v))return v;
    if(typeof v==='string'){const ms=Date.parse(v);if(Number.isFinite(ms))return ms;}
    return 0;
  };
  const uidKey=(prefix,uid)=>prefix+encodeURIComponent(String(uid||''));
  const hasUserData=state=>{
    if(!state||typeof state!=='object')return false;
    return Boolean(
      (Array.isArray(state.sessions)&&state.sessions.length)||
      (Array.isArray(state.weights)&&state.weights.length)||
      (Array.isArray(state.customTemplates)&&state.customTemplates.length)||
      (Array.isArray(state.muay?.sessions)&&state.muay.sessions.length)||
      Boolean(state.muay?.draft)||
      (Array.isArray(state.nutrition?.entries)&&state.nutrition.entries.length)||
      Boolean(state.nutrition?.draft)||
      (Array.isArray(state.bodyMeasurements)&&state.bodyMeasurements.length)||
      (Array.isArray(state.bodyMeasures)&&state.bodyMeasures.length)||
      (Array.isArray(state.activitySteps)&&state.activitySteps.length)||
      (Array.isArray(state.healthReadings)&&state.healthReadings.length)||
      (Array.isArray(state.healthMonthly)&&state.healthMonthly.length)||
      (Array.isArray(state.healthWeightReports)&&state.healthWeightReports.length)||
      Boolean(state.settings?.goalMode || state.nutrition?.settings?.profile || state.nutrition?.settings?.targets?.length)||
      Boolean(state.settings?.trainingProfile)||
      state.settings?.targetWeight!=null||
      state.settings?.startWeight!=null||
      Boolean(state.settings?.goalDate)||
      Boolean(state.settings?.gender)||
      Boolean(state.settings?.heroMascot)||
      Boolean(state.planLibrary)
    );
  };

  function mergeById(localRows,cloudRows){
    const map=new Map();
    for(const row of (Array.isArray(cloudRows)?cloudRows:[])){
      if(row&&row.id!=null)map.set(String(row.id),clone(row));
    }
    for(const row of (Array.isArray(localRows)?localRows:[])){
      if(!row||row.id==null)continue;
      const key=String(row.id),prev=map.get(key);
      if(!prev){map.set(key,clone(row));continue;}
      const lTs=parseTs(row.updatedAt||row.timestamp),cTs=parseTs(prev.updatedAt||prev.timestamp);
      map.set(key,lTs>=cTs?clone(row):prev);
    }
    return [...map.values()];
  }

  function fallbackSyncMerge(localList=[],cloudList=[],{localTombstones=[],cloudTombstones=[],now=new Date().toISOString()}={}){
    const delMap=new Map();
    for(const t of [...(Array.isArray(cloudTombstones)?cloudTombstones:[]),...(Array.isArray(localTombstones)?localTombstones:[])]){
      if(!t||typeof t.id!=='string'||!t.deletedAt)continue;
      const prev=delMap.get(t.id)||0,ts=parseTs(t.deletedAt);
      if(ts>prev)delMap.set(t.id,ts);
    }
    const tombstones=[...delMap.entries()].map(([id,ts])=>({id,deletedAt:new Date(ts).toISOString()})).sort((a,b)=>parseTs(b.deletedAt)-parseTs(a.deletedAt)).slice(0,500);
    const localMap=new Map((Array.isArray(localList)?localList:[]).filter(x=>x?.id).map(x=>[x.id,x]));
    const cloudMap=new Map((Array.isArray(cloudList)?cloudList:[]).filter(x=>x?.id).map(x=>[x.id,x]));
    const ids=[...new Set([...localMap.keys(),...cloudMap.keys()])];
    const templates=[],conflicts=[];
    const contentKey=p=>{const {updatedAt:_u,...rest}=p||{};return JSON.stringify(rest);};
    for(const id of ids){
      const loc=localMap.get(id)||null,cld=cloudMap.get(id)||null;
      const locTs=parseTs(loc?.updatedAt||loc?.createdAt);
      const cldTs=parseTs(cld?.updatedAt||cld?.createdAt);
      const delTs=delMap.get(id)||0;
      if(delTs>0&&delTs>=Math.max(locTs,cldTs))continue;
      if(loc&&!cld){templates.push(clone(loc));continue;}
      if(cld&&!loc){templates.push(clone(cld));continue;}
      if(contentKey(loc)===contentKey(cld)){templates.push(clone(locTs>=cldTs?loc:cld));continue;}
      if(locTs>cldTs){templates.push(clone(loc));continue;}
      if(cldTs>locTs){templates.push(clone(cld));continue;}
      templates.push(clone(loc));
      conflicts.push({id,detectedAt:now,cloudVersion:clone(cld)});
    }
    return {templates,tombstones,conflicts};
  }

  function mergeTemplatesForSync(localState,cloudState){
    const localList=Array.isArray(localState?.customTemplates)?localState.customTemplates:[];
    const cloudList=Array.isArray(cloudState?.customTemplates)?cloudState.customTemplates:[];
    const localTombstones=Array.isArray(localState?.templateTombstones)?localState.templateTombstones:[];
    const cloudTombstones=Array.isArray(cloudState?.templateTombstones)?cloudState.templateTombstones:[];
    const fn=root.ForjaTemplates?.syncMerge||fallbackSyncMerge;
    return fn(localList,cloudList,{localTombstones,cloudTombstones});
  }

  function mergeConflictRecords(existing=[],incoming=[]){
    const map=new Map();
    for(const c of [...(Array.isArray(existing)?existing:[]),...(Array.isArray(incoming)?incoming:[])]){
      if(c&&typeof c.id==='string'&&c.cloudVersion)map.set(c.id,clone(c));
    }
    return [...map.values()].slice(0,50);
  }

  // Daily cloud sync merge (NOT backup import).
  // Preserves tombstones, updates edited templates in-place by ID, and records real conflicts without data loss.
  function mergeStates(localState,cloudState,{restoreGoals=true}={}){
    if(!cloudState||typeof cloudState!=='object')return clone(localState);
    if(!localState||typeof localState!=='object')return clone(cloudState);
    const out=clone(localState);
    // A newly initialized workspace already contains null weights and targets: [].
    // Recover only absent goal groups for the same account. Never mix body plans.
    if(restoreGoals && cloudState.settings){
      const saved=cloudState.settings, own=localState.settings||{};
      const body=['goalMode','startWeight','targetWeight','goalDate'];
      const recovered={};
      if(body.every(k=>own[k]==null)){
        for(const k of body)if(saved[k]!=null)recovered[k]=saved[k];
      }
      if(own.trainingProfile===undefined && saved.trainingProfile)recovered.trainingProfile=saved.trainingProfile;
      if(Object.keys(recovered).length)out.settings={...own,...clone(recovered)};
    }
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
    if(restoreGoals && cloudState.nutrition?.settings){
      const saved=cloudState.nutrition.settings, own=localState.nutrition?.settings||{};
      const goals={...own};
      const tombMap=new Map();
      for(const list of [own.targetTombstones,saved.targetTombstones]){
        if(!Array.isArray(list))continue;
        for(const t of list){
          if(!t||typeof t.id!=='string'||!Number.isFinite(t.deletedAt)||t.deletedAt<=0)continue;
          const prev=tombMap.get(t.id);
          if(!prev||t.deletedAt>prev.deletedAt)tombMap.set(t.id,{id:t.id,deletedAt:t.deletedAt});
        }
      }
      const mergedTargetTombstones=[...tombMap.values()].sort((x,y)=>x.id.localeCompare(y.id));
      const deletedTargetIds=new Set(mergedTargetTombstones.map(t=>t.id));
      if(own.profile===undefined && saved.profile)goals.profile=clone(saved.profile);
      if(Array.isArray(goals.targets)&&deletedTargetIds.size){
        goals.targets=goals.targets.filter(t=>!deletedTargetIds.has(t?.id));
      }
      if(!goals.targets?.length && Array.isArray(saved.targets) && saved.targets.length){
        const aliveSaved=saved.targets.filter(t=>t?.id&&!deletedTargetIds.has(t.id));
        if(aliveSaved.length)goals.targets=clone(aliveSaved);
        else if(deletedTargetIds.size)goals.targets=[];
      }
      if(mergedTargetTombstones.length)goals.targetTombstones=mergedTargetTombstones;
      else delete goals.targetTombstones;
      out.nutrition.settings=goals;
    }
    const hasTpl=Object.hasOwn(localState,'customTemplates')||Object.hasOwn(cloudState,'customTemplates')||
      Object.hasOwn(localState,'templateTombstones')||Object.hasOwn(cloudState,'templateTombstones');
    if(hasTpl){
      const res=mergeTemplatesForSync(localState,cloudState);
      out.customTemplates=res.templates;
      if(res.tombstones.length)out.templateTombstones=res.tombstones;
      else delete out.templateTombstones;
      const aliveIds=new Set(res.templates.map(t=>t.id));
      const keptExisting=(Array.isArray(localState.templateConflicts)?localState.templateConflicts:[])
        .filter(c=>aliveIds.has(c.id));
      const keptCloud=(Array.isArray(cloudState.templateConflicts)?cloudState.templateConflicts:[])
        .filter(c=>aliveIds.has(c.id));
      const allConflicts=mergeConflictRecords([...keptExisting,...keptCloud],res.conflicts.filter(c=>aliveIds.has(c.id)));
      if(allConflicts.length)out.templateConflicts=allConflicts;
      else delete out.templateConflicts;
      if(Object.hasOwn(out,'activeTemplateId')&&out.activeTemplateId&&!aliveIds.has(out.activeTemplateId)){
        delete out.activeTemplateId;
      }
    }
    const localHasTemplates=Array.isArray(localState.customTemplates)&&localState.customTemplates.length>0;
    const localHasActive=Object.hasOwn(localState,'activeTemplateId');
    if(localHasActive&&localState.activeTemplateId&&
       (!Array.isArray(out.customTemplates)||out.customTemplates.some(t=>t.id===localState.activeTemplateId))){
      out.activeTemplateId=localState.activeTemplateId;
    }else if(!localHasActive&&!hasUserData(localState)&&!localHasTemplates&&cloudState.activeTemplateId&&
       Array.isArray(out.customTemplates)&&out.customTemplates.some(t=>t.id===cloudState.activeTemplateId)){
      // First-time restore of the user's OWN empty account workspace preserves their active template.
      out.activeTemplateId=cloudState.activeTemplateId;
    }else{
      delete out.activeTemplateId;
    }
    if(cloudState.planLibrary&&!localState.planLibrary)out.planLibrary=clone(cloudState.planLibrary);
    return out;
  }

  // Cloud-only sanitization: NEVER send device-only Health Connect readings to Firestore.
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

  function create({durable=root.ForjaDurable,storage=root.localStorage,getState,applyMergedState,createEmptyState=null,onStatus=()=>{},adapter=null,now=Date.now}={}){
    adapter=adapter||root.ForjaFirebaseAdapter||null;
    let user=null,status='unconfigured',lastError='',revision=0,pendingTimer=null,lastSyncAt=null;
    let epoch=0,authResolved=false,isolationBlocked=false;
    const isCurrent=(e,uid)=>e===epoch&&Boolean(uid)&&user?.uid===uid;
    const getItem=k=>{try{return storage?.getItem?.(k)??null;}catch(_){return null;}};
    const setItem=(k,v)=>{try{storage?.setItem?.(k,v);return true;}catch(_){return false;}};
    const removeItem=k=>{try{storage?.removeItem?.(k);return true;}catch(_){return false;}};

    const readOwner=()=>getItem(OWNER_KEY)||'';
    const writeOwner=uid=>uid?setItem(OWNER_KEY,uid):removeItem(OWNER_KEY);
    const readMeta=uid=>{
      if(!uid)return {revision:0,lastSyncAt:null};
      const scoped=safeParse(getItem(uidKey(META_PREFIX,uid)));
      if(scoped&&scoped.uid===uid)return scoped;
      // Only migrate legacy meta when its recorded UID explicitly matches this account.
      const legacy=safeParse(getItem(LEGACY_META_KEY));
      if(legacy&&legacy.uid===uid)return legacy;
      return {uid,revision:0,lastSyncAt:null};
    };
    const writeMeta=(uid,next)=>{
      if(!uid)return false;
      return setItem(uidKey(META_PREFIX,uid),JSON.stringify({...next,uid}));
    };
    // Per-UID local cache keeps full local state INCLUDING authorized Health Connect readings.
    // Sanitization (`sanitizeForCloud`) runs ONLY when building the cloud payload.
    const readAccountState=uid=>{
      if(!uid)return null;
      return safeParse(getItem(uidKey(ACCOUNT_STATE_PREFIX,uid)));
    };
    const writeAccountState=(uid,state)=>{
      if(!uid||!state||typeof state!=='object')return false;
      return setItem(uidKey(ACCOUNT_STATE_PREFIX,uid),JSON.stringify(state));
    };
    const readUnownedBackup=()=>safeParse(getItem(UNOWNED_KEY));
    const writeUnownedBackup=state=>{
      if(!state||typeof state!=='object')return false;
      return setItem(UNOWNED_KEY,JSON.stringify(state));
    };
    const readPendingHealth=(uid=user?.uid)=>{
      if(!uid||readOwner()!==uid)return null;
      const data=safeParse(getItem(uidKey(PENDING_HEALTH_PREFIX,uid)));
      if(!data||typeof data!=='object')return null;
      if(data.ownerUid&&data.ownerUid!==uid)return null;
      return data;
    };
    const writePendingHealth=(uid,data)=>{
      if(!uid||!data||typeof data!=='object')return false;
      const payload={ownerUid:uid};
      for(const k of HEALTH_KEYS){
        if(Array.isArray(data[k])&&data[k].length)payload[k]=clone(data[k]);
      }
      return setItem(uidKey(PENDING_HEALTH_PREFIX,uid),JSON.stringify(payload));
    };
    const removePendingHealth=uid=>{
      if(!uid)return;
      removeItem(uidKey(PENDING_HEALTH_PREFIX,uid));
    };
    const getPendingHealthSummary=(uid=user?.uid)=>{
      const empty={hasPending:false,counts:{healthReadings:0,healthMonthly:0,healthWeightReports:0}};
      if(!uid||readOwner()!==uid)return empty;
      const pending=readPendingHealth(uid);
      if(!pending||typeof pending!=='object')return empty;
      const counts={
        healthReadings:Array.isArray(pending.healthReadings)?pending.healthReadings.length:0,
        healthMonthly:Array.isArray(pending.healthMonthly)?pending.healthMonthly.length:0,
        healthWeightReports:Array.isArray(pending.healthWeightReports)?pending.healthWeightReports.length:0
      };
      return {hasPending:counts.healthReadings+counts.healthMonthly+counts.healthWeightReports>0,counts};
    };
    const emptyWorkspace=()=>{
      if(typeof createEmptyState==='function'){
        const fresh=createEmptyState();
        if(fresh&&typeof fresh==='object')return clone(fresh);
      }
      return {sessions:[],weights:[],exercises:[],nutrition:{entries:[]}};
    };
    const readConfig=()=>{
      if(validConfig(root.FORJA_FIREBASE_CONFIG))return root.FORJA_FIREBASE_CONFIG;
      const saved=safeParse(getItem(CONFIG_KEY));
      return validConfig(saved)?saved:null;
    };
    const setStatus=(next,err='')=>{
      status=next;lastError=err;
      onStatus({
        status,user,lastError,lastSyncAt,revision,authResolved,isolationBlocked,
        hasUnownedData:Boolean(readUnownedBackup()),
        hasPendingHealth:getPendingHealthSummary(user?.uid).hasPending
      });
    };
    const cancelPending=()=>{
      if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}
    };
    const applyWorkspace=(target,meta)=>{
      if(typeof applyMergedState!=='function')return true;
      const res=applyMergedState(target,meta);
      return res!==false;
    };

    // Safely transition the active workspace to `nextUid`.
    // - Verifies every local write before switching owner, mutating active state or removing backups.
    // - Preserves live local state of the SAME UID when its per-UID cache is missing or stale.
    // - NEVER auto-associates unowned pre-auth data to an account.
    function switchWorkspaceTo(nextUid,checkpoint=null){
      const currentOwner=readOwner();
      const liveState=getState?.();
      const sameOwner=Boolean(currentOwner&&nextUid&&currentOwner===nextUid);

      if(currentOwner&&!sameOwner&&liveState&&typeof liveState==='object'){
        if(!writeAccountState(currentOwner,liveState)){
          return {ok:false,error:'storage_write_failed'};
        }
      }else if(!currentOwner&&nextUid&&hasUserData(liveState)){
        // Preserve pre-auth local data safely — NEVER auto-associate to nextUid.
        if(!writeUnownedBackup(liveState)){
          return {ok:false,error:'storage_write_failed'};
        }
      }

      if(!nextUid){
        const unowned=readUnownedBackup();
        const target=unowned?clone(unowned):emptyWorkspace();
        if(!writeOwner(''))return {ok:false,error:'storage_write_failed'};
        if(!applyWorkspace(target,{uid:null,reason:'sign_out',skipPush:true})){
          writeOwner(currentOwner);
          return {ok:false,error:'apply_failed'};
        }
        // Only remove backup AFTER target is confirmed applied & owner cleared.
        if(unowned)removeItem(UNOWNED_KEY);
        revision=0;lastSyncAt=null;
        return {ok:true,state:target};
      }

      const meta=readMeta(nextUid);
      let cached=readAccountState(nextUid);
      const snapshot=safeParse(checkpoint?.snapshot);
      if(snapshot&&checkpoint.ticket&&checkpoint.owner===nextUid){
        const old=cached;
        cached=cached?mergeStates(snapshot,cached):snapshot;
        for(const k of HEALTH_KEYS){
          if(Object.hasOwn(old||{},k))cached[k]=clone(old[k]);
        }
      }
      let target;
      if(sameOwner&&liveState&&typeof liveState==='object'){
        // Same UID recovery: preserve live local records even if cache is absent or stale.
        target=cached?mergeStates(liveState,cached):clone(liveState);
        // Preserve local Health Connect readings, revocations and deletions from liveState.
        for(const k of ['healthReadings','healthMonthly','healthWeightReports']){
          if(Object.hasOwn(liveState,k))target[k]=clone(liveState[k]);
          else delete target[k];
        }
        filterRemoved(target,getItem(ticketKey(nextUid)));
        if(!writeAccountState(nextUid,target)){
          return {ok:false,error:'storage_write_failed'};
        }
      }else{
        target=cached?clone(cached):emptyWorkspace();
      }
      filterRemoved(target,getItem(ticketKey(nextUid)));
      if(!writeOwner(nextUid))return {ok:false,error:'storage_write_failed'};
      if(!applyWorkspace(target,{uid:nextUid,reason:'account_switch',skipPush:true})){
        writeOwner(currentOwner);
        return {ok:false,error:'apply_failed'};
      }
      revision=Number(meta.revision)||0;
      lastSyncAt=meta.lastSyncAt||null;
      return {ok:true,state:target};
    }

    function resolveLocalForSync(uid){
      const cached=readAccountState(uid);
      const live=readOwner()===uid?getState?.():null;
      if(live&&typeof live==='object'){
        if(!cached)return clone(live);
        const merged=mergeStates(live,cached);
        for(const k of ['healthReadings','healthMonthly','healthWeightReports']){
          if(Object.hasOwn(live,k))merged[k]=clone(live[k]);
          else delete merged[k];
        }
        return filterRemoved(merged,getItem(ticketKey(uid)));
      }
      return cached?clone(cached):emptyWorkspace();
    }

    // Per-account outbox. Payload stays in the existing local account cache.
    const ticketKey=uid=>uidKey('forja.cloud.pending.v1.',uid);
    const active=(e,uid)=>isCurrent(e,uid)&&readOwner()===uid&&!isolationBlocked&&authResolved;
    const stale=()=>({ok:false,status:'stale_session'});
    const delays=[1500,5000,15000];
    let flight=null, resumeBound=false, lastActivation=null;
    const paths=['sessions','muay.sessions','weights','activitySteps','bodyMeasures','nutrition.entries','nutrition.customFoods'];
    const rows=(s,path)=>path.split('.').reduce((v,k)=>v?.[k],s);
    function filterRemoved(state,ticket){
      const removed=safeParse(ticket)?.removed;
      if(!removed)return state;
      for(const path of paths){
        if(!Array.isArray(removed[path]))continue;
        const ids=new Set(removed[path]),list=rows(state,path);
        if(!Array.isArray(list))continue;
        for(let i=list.length-1;i>=0;i--)if(ids.has(String(list[i]?.id)))list.splice(i,1);
      }
      return state;
    }

    function inventory(state){
      const result={};
      for(const path of paths){
        const list=rows(state,path);
        if(Array.isArray(list))result[path]=list.filter(r=>r?.id!=null).map(r=>String(r.id));
      }
      return result;
    }
    // Never infer an intentional local deletion just from opening an empty workspace.
    // Record removals at save time, scoped to IDs present in the last synced baseline.
    function pendingChanges(uid,state){
      const base=readMeta(uid).ids||{}, previous=inventory(readAccountState(uid));
      const prior=safeParse(getItem(ticketKey(uid)))?.removed||{};
      const current=inventory(state),removed={};
      for(const path of paths){
        if(!Array.isArray(base[path])||!current[path])continue;
        const before=new Set([...(previous[path]||[]),...(prior[path]||[])]);
        const after=new Set(current[path]);
        const ids=base[path].filter(id=>before.has(id)&&!after.has(id));
        if(ids.length)removed[path]=ids;
      }
      return JSON.stringify({id:root.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random(),removed});
    }
    // A newer remote snapshot may also carry an intentional deletion.

    function mergeConfirmed(local,remote,meta,ticket,remoteRev){
      const removed=safeParse(ticket)?.removed||{};
      const merged=mergeStates(local,remote);
      for(const path of paths){
        const base=meta.ids?.[path],a=rows(local,path),b=rows(remote,path);
        if(!Array.isArray(base)||!Array.isArray(a)||!Array.isArray(b))continue;
        const known=new Set(base),deleted=new Set(removed[path]||[]),right=new Set(b.map(x=>String(x?.id)));
        const list=rows(merged,path);
        if(!Array.isArray(list))continue;
        for(let i=list.length-1;i>=0;i--){
          const id=String(list[i].id);
          if(known.has(id)&&(deleted.has(id)||(remoteRev>meta.revision&&!right.has(id))))list.splice(i,1);
        }
      }
      for(const k of HEALTH_KEYS){
        if(Object.hasOwn(local,k))merged[k]=clone(local[k]);
        else delete merged[k];
      }
      return merged;
    }

    async function exchange(e,uid){
      if(!active(e,uid))return stale();
      if(root.navigator?.onLine===false){setStatus('offline');return {ok:false,status:'offline'};}
      setStatus('syncing');
      for(let attempt=0;attempt<4;attempt++){
        try{
          const remote=await adapter.readState(uid);
          if(!active(e,uid))return stale();
          const ticket=getItem(ticketKey(uid));
          const local=resolveLocalForSync(uid);
          const cloud=remote?safeParse(remote.payloadJson):null;
          if(remote&&(!cloud||typeof cloud!=='object'||Array.isArray(cloud)))throw Error('invalid_remote_payload');
          if(!remote&&!hasUserData(local)&&revision>0)throw Error('empty_overwrite_blocked');
          const merged=cloud?mergeConfirmed(local,cloud,readMeta(uid),ticket,remote.revision):local;
          let doc=remote;
          if(!remote||JSON.stringify(sanitizeForCloud(merged))!==JSON.stringify(sanitizeForCloud(cloud))){
            const nextRev=remote?(Number(remote.revision)||0)+1:1;
            doc=buildCloudDoc(merged,nextRev,now());
            if(doc.error)throw Error(doc.error);
            await adapter.writeState(uid,doc,remote,()=>active(e,uid)&&getItem(ticketKey(uid))===ticket);
          }
          if(!active(e,uid))return stale();
          if(getItem(ticketKey(uid))!==ticket)continue;
          if(!writeAccountState(uid,merged))throw Error('storage_write_failed');
          if(JSON.stringify(merged)!==JSON.stringify(local)&&
             !applyWorkspace(merged,{uid,reason:'sync_merge',skipPush:true}))throw Error('apply_failed');
          const next={revision:doc.revision,lastSyncAt:now(),ids:inventory(merged)};
          if(durable?.checkpoint){
            const stored=await durable.checkpoint(uid,JSON.stringify(getState()),null,next,storage);
            if(!active(e,uid))return stale();
            if(getItem(ticketKey(uid))!==ticket)continue;
            if(!stored.ok)throw Error('durable_ack_failed');
          }
          if(!writeMeta(uid,next))throw Error('storage_write_failed');
          if(ticket&&getItem(ticketKey(uid))===ticket&&!removeItem(ticketKey(uid)))throw Error('storage_write_failed');
          revision=next.revision;lastSyncAt=next.lastSyncAt;
          cancelPending();
          setStatus('synced');
          return {ok:true,direction:remote?'merged':'pushed_initial',revision,conflicts:merged.templateConflicts||[]};
        }catch(err){
          if(!active(e,uid))return stale();
          const error=err?.code||err?.message||'sync_failed';
          if((error==='revision_conflict'||error==='stale_session')&&attempt<3)continue;
          const offline=root.navigator?.onLine===false;
          setStatus(offline?'offline':'error',error);
          return {ok:false,status:offline?'offline':error,error};
        }
      }
      return {ok:false,status:'revision_conflict'};
    }

    function pullAndMerge(e=epoch,uid=user?.uid,attempt=0){
      if(!adapter||!uid||!active(e,uid))return Promise.resolve({ok:false,status:'unauthenticated'});
      if(flight?.epoch===e)return flight.promise;
      const job={epoch:e};
      flight=job;
      job.promise=exchange(e,uid).then(result=>{
        if(!result.ok&&active(e,uid)&&getItem(ticketKey(uid))&&attempt<delays.length&&
           ['unavailable','deadline-exceeded','aborted','revision_conflict','network-request-failed'].includes(result.status)){
          cancelPending();
          pendingTimer=setTimeout(()=>pullAndMerge(e,uid,attempt+1),delays[attempt]);
        }
        return result;
      }).finally(()=>{if(flight===job)flight=null;});
      return job.promise;
    }

    function schedulePush(immediate=false){
      const uid=user?.uid,e=epoch;
      if(!adapter||!uid||!active(e,uid))return {ok:false,status:'unauthenticated'};
      const ticket=pendingChanges(uid,getState?.());
      const persisted=durable?.checkpoint?.(uid,JSON.stringify(getState()),ticket,readMeta(uid),storage);
      persisted?.then(result=>{
        if(!result.ok&&active(e,uid)&&getItem(ticketKey(uid))===ticket)setStatus('error','durable_pending_failed');
      });
      if(!setItem(ticketKey(uid),ticket)||!writeAccountState(uid,getState?.())){
        setStatus('error','storage_write_failed');
        return {ok:false,status:'storage_write_failed'};
      }
      cancelPending();
      if(immediate===true)return pullAndMerge(e,uid);
      if(root.navigator?.onLine===false){setStatus('offline');return;}
      pendingTimer=setTimeout(()=>pullAndMerge(e,uid),1200);
    }
    function resume(){
      const uid=user?.uid;
      if(uid&&active(epoch,uid)&&root.navigator?.onLine!==false&&
         (getItem(ticketKey(uid))||status==='offline'))void pullAndMerge(epoch,uid);
    }

    function activateUser(nextUser){
      const uid=nextUser?.uid;
      if(!uid)return Promise.resolve({ok:false,status:'unauthenticated'});
      if(lastActivation&&!lastActivation.done&&lastActivation.uid===uid&&lastActivation.epoch===epoch){
        return lastActivation.promise;
      }
      cancelPending();
      epoch++;
      const myEpoch=epoch;
      const prevUser=user;
      const entry={epoch:myEpoch,uid,done:false,promise:null};
      entry.promise=(async()=>{
        try{
          let saved=null;
          if(durable?.readCheckpoint){
            try{
              saved=await durable.readCheckpoint(uid);
              if(epoch!==myEpoch)return stale();
              if(saved?.owner===uid){
                if(saved.meta&&!writeMeta(uid,saved.meta))throw Error('storage_write_failed');
                if(saved.ticket){
                  if(!setItem(ticketKey(uid),saved.ticket))throw Error('storage_write_failed');
                }else if(!removeItem(ticketKey(uid)))throw Error('storage_write_failed');
              }
            }catch(err){
              if(epoch!==myEpoch)return stale();
              isolationBlocked=true;
              setStatus('error','storage_write_failed');
              return {ok:false,status:'storage_write_failed'};
            }
          }
          const switched=switchWorkspaceTo(uid,saved);
          if(!switched.ok){
            user=prevUser;
            isolationBlocked=Boolean(readOwner()&&readOwner()!==uid);
            setStatus('error',switched.error);
            return {ok:false,status:switched.error};
          }
          isolationBlocked=false;
          user=nextUser;
          authResolved=true;
          if(root.navigator&&root.navigator.onLine===false){setStatus('offline');return {ok:false,status:'offline'};}
          try{
            await adapter.ensureProfile(nextUser);
          }catch(err){
            if(!isCurrent(myEpoch,uid))return stale();
            const offline=root.navigator&&root.navigator.onLine===false;
            setStatus(offline?'offline':'error',err?.code||err?.message||'profile_failed');
            return {ok:false,status:offline?'offline':'error',error:lastError};
          }
          if(!isCurrent(myEpoch,uid))return stale();
          return pullAndMerge(myEpoch,uid);
        }finally{
          entry.done=true;
        }
      })();
      lastActivation=entry;
      return entry.promise;
    }

    async function performSignIn(fn){
      if(!adapter)return {ok:false,status:'unconfigured'};
      const startEpoch=epoch;
      const res=await fn();
      if(!res?.ok){
        if(epoch!==startEpoch){
          if(res?.user&&user?.uid===res.user.uid)return res;
          return stale();
        }
        return res;
      }
      if(epoch!==startEpoch){
        if(res?.user&&lastActivation&&lastActivation.uid===res.user.uid&&lastActivation.epoch===epoch){
          const actEpoch=lastActivation.epoch;
          const act=await lastActivation.promise;
          if(epoch!==actEpoch)return stale();
          if(!act?.ok&&(act?.status==='storage_write_failed'||act?.status==='apply_failed')){
            return {ok:false,error:act.status,status:act.status};
          }
          if(user?.uid===res.user.uid)return res;
          return stale();
        }
        if(res?.user&&user?.uid===res.user.uid)return res;
        return stale();
      }
      if(res?.user){
        const act=await activateUser(res.user);
        if(!act?.ok&&(act?.status==='storage_write_failed'||act?.status==='apply_failed')){
          return {ok:false,error:act.status,status:act.status};
        }
        if(act?.status==='stale_session'||user?.uid!==res.user.uid){
          return stale();
        }
      }
      return res;
    }
    const signInGoogle=()=>performSignIn(()=>adapter.signInGoogle());
    const signInEmail=(email,password)=>performSignIn(()=>adapter.signInEmail(email,password));
    const signUpEmail=(email,password,displayName)=>performSignIn(()=>adapter.signUpEmail(email,password,displayName));

    async function signOut(){
      cancelPending();
      epoch++;
      lastActivation=null;
      const myEpoch=epoch;
      const prevUser=user;
      const outgoingUid=user?.uid||readOwner()||null;
      if(outgoingUid){
        const switched=switchWorkspaceTo(null);
        if(!switched.ok){
          user=prevUser;
          setStatus('error',switched.error);
          return {ok:false,status:switched.error};
        }
      }
      user=null;
      authResolved=true;
      if(adapter)await adapter.signOut();
      if(epoch!==myEpoch)return {ok:false,status:'stale_session'};
      setStatus(adapter?'signed_out':'unconfigured');
      return {ok:true};
    }

    function mergeHealthRows(liveRows,incomingRows){
      const seen=new Set(liveRows.map(r=>r?.id!=null?'id:'+r.id:JSON.stringify(r)));
      const combined=clone(liveRows);
      for(const row of incomingRows){
        const key=row?.id!=null?'id:'+row.id:JSON.stringify(row);
        if(!seen.has(key)){combined.push(clone(row));seen.add(key);}
      }
      return combined;
    }

    function importUnownedLocalData({includeHealth=false}={}){
      const uid=user?.uid;
      if(!uid||readOwner()!==uid)return {ok:false,status:'unauthenticated'};
      const unowned=readUnownedBackup();
      const existingPending=readPendingHealth(uid);
      if(!unowned&&!existingPending)return {ok:false,status:'no_unowned_data'};
      if(!unowned&&existingPending){
        return applyPendingHealth({include:includeHealth,expectedUid:uid});
      }
      const live=getState?.()||emptyWorkspace();
      const merged=mergeStates(live,unowned,{restoreGoals:false});
      const pendingHealth={...(existingPending||{}),ownerUid:uid};
      const pendingHealthKeys=[];
      for(const k of HEALTH_KEYS){
        const incomingRows=Array.isArray(unowned[k])?unowned[k]:[];
        const liveRows=Array.isArray(live[k])?live[k]:[];
        if(includeHealth){
          if(incomingRows.length)merged[k]=mergeHealthRows(liveRows,incomingRows);
          else if(Object.hasOwn(live,k))merged[k]=clone(live[k]);
        }else{
          // Respect account's current Health Connect state (including empty [] / revocation).
          if(Object.hasOwn(live,k))merged[k]=clone(live[k]);
          else delete merged[k];
          // Defer unowned health records into per-UID protected storage (never global, guest, or another account).
          if(incomingRows.length){
            const prevRows=Array.isArray(pendingHealth[k])?pendingHealth[k]:[];
            pendingHealth[k]=mergeHealthRows(prevRows,incomingRows);
            pendingHealthKeys.push(k);
          }
        }
      }
      if(!writeAccountState(uid,merged)){
        setStatus('error','storage_write_failed');
        return {ok:false,status:'storage_write_failed'};
      }
      if(pendingHealthKeys.length){
        if(!writePendingHealth(uid,pendingHealth)){
          setStatus('error','storage_write_failed');
          return {ok:false,status:'storage_write_failed'};
        }
      }
      if(!applyWorkspace(merged,{uid,reason:'import_unowned',skipPush:true})){
        setStatus('error','apply_failed');
        return {ok:false,status:'apply_failed'};
      }
      removeItem(UNOWNED_KEY);
      if(includeHealth&&existingPending)removePendingHealth(uid);
      schedulePush();
      setStatus(status);
      return {ok:true,merged,pendingHealthKeys};
    }

    function applyPendingHealth({include=false,expectedUid=null}={}){
      const uid=user?.uid;
      if(!uid||readOwner()!==uid)return {ok:false,status:'unauthenticated'};
      if(expectedUid&&expectedUid!==uid)return {ok:false,status:'owner_mismatch'};
      const rawPending=safeParse(getItem(uidKey(PENDING_HEALTH_PREFIX,uid)));
      if(!rawPending||typeof rawPending!=='object')return {ok:false,status:'no_pending_health'};
      if(rawPending.ownerUid&&rawPending.ownerUid!==uid)return {ok:false,status:'owner_mismatch'};
      if(!include){
        // Explicit deferral: keep this UID's pending health storage protected and untouched.
        setStatus(status);
        return {ok:true,deferred:true};
      }
      const live=getState?.()||emptyWorkspace();
      const merged=clone(live);
      for(const k of HEALTH_KEYS){
        const incomingRows=Array.isArray(rawPending[k])?rawPending[k]:[];
        if(!incomingRows.length)continue;
        const liveRows=Array.isArray(live[k])?live[k]:[];
        merged[k]=mergeHealthRows(liveRows,incomingRows);
      }
      if(!writeAccountState(uid,merged)){
        setStatus('error','storage_write_failed');
        return {ok:false,status:'storage_write_failed'};
      }
      if(!applyWorkspace(merged,{uid,reason:'import_pending_health',skipPush:true})){
        setStatus('error','apply_failed');
        return {ok:false,status:'apply_failed'};
      }
      removePendingHealth(uid);
      setStatus(status);
      return {ok:true,merged,deferred:false};
    }

    function retryIsolation(){
      const persistedOwner=readOwner();
      if(!persistedOwner&&!isolationBlocked){
        authResolved=true;
        return {ok:true};
      }
      const switched=switchWorkspaceTo(null);
      if(!switched.ok){
        isolationBlocked=true;
        authResolved=true;
        setStatus('error',switched.error);
        return {ok:false,status:switched.error};
      }
      user=null;
      isolationBlocked=false;
      authResolved=true;
      setStatus(adapter?'signed_out':'unconfigured');
      return {ok:true};
    }

    function init(){
      if(!resumeBound&&root.addEventListener){
        root.addEventListener('online',resume);
        root.addEventListener('pageshow',resume);
        resumeBound=true;
      }
      const currentOwner=readOwner();
      if(currentOwner){
        const meta=readMeta(currentOwner);
        revision=Number(meta.revision)||0;
        lastSyncAt=meta.lastSyncAt||null;
      }else{
        revision=0;
        lastSyncAt=null;
      }
      const cfg=readConfig();
      if(!adapter&&!cfg){authResolved=true;setStatus('unconfigured');return false;}
      if(adapter?.onAuthChanged){
        // While auth is resolving on a storage that belongs to a previous account,
        // mark authResolved=false so the UI never assumes the data is guest/unowned.
        authResolved=!currentOwner;
        adapter.onAuthChanged(async nextUser=>{
          if(!nextUser){
            authResolved=true;
            const persistedOwner=readOwner();
            if(user||persistedOwner||(lastActivation&&!lastActivation.done)){
              cancelPending();
              epoch++;
              lastActivation=null;
              const switched=switchWorkspaceTo(null);
              if(!switched.ok){
                isolationBlocked=true;
                setStatus('error',switched.error);
                return;
              }
              isolationBlocked=false;
              user=null;
            }
            setStatus('signed_out');
            return;
          }
          if(lastActivation&&!lastActivation.done&&lastActivation.uid===nextUser.uid&&lastActivation.epoch===epoch){
            await lastActivation.promise;
            return;
          }
          if(user?.uid===nextUser.uid){
            authResolved=true;
            if(status==='syncing')return;
            const myEpoch=epoch;
            await pullAndMerge(myEpoch,nextUser.uid);
            return;
          }
          await activateUser(nextUser);
        });
      }else if(user){
        authResolved=true;
        setStatus('ready');
      }else{
        authResolved=true;
        setStatus('signed_out');
      }
      return true;
    }

    return Object.freeze({
      init,
      getSnapshot:()=>({
        status,user,lastError,lastSyncAt,revision,authResolved,isolationBlocked,
        hasPendingSync:Boolean(user?.uid&&active(epoch,user.uid)&&getItem(ticketKey(user.uid))),
        configured:Boolean(adapter||readConfig()),
        ownerUid:readOwner()||null,
        hasUnownedData:Boolean(readUnownedBackup()),
        hasPendingHealth:getPendingHealthSummary(user?.uid).hasPending,
        pendingHealthSummary:getPendingHealthSummary(user?.uid)
      }),
      signInGoogle,signInEmail,signUpEmail,signOut,retryIsolation,
      syncNow:()=>pullAndMerge(epoch,user?.uid),
      pushCurrent:async()=>schedulePush(true),
      schedulePush,
      importUnownedLocalData,
      applyPendingHealth,
      getPendingHealthSummary
    });
  }

  const api={
    SCHEMA,MAX_PAYLOAD_BYTES,OWNER_KEY,UNOWNED_KEY,PENDING_HEALTH_KEY,PENDING_HEALTH_PREFIX,META_PREFIX,ACCOUNT_STATE_PREFIX,
    hasUserData,mergeById,mergeTemplatesForSync,mergeStates,sanitizeForCloud,buildCloudDoc,validConfig,create
  };
  root.ForjaCloudSync=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
