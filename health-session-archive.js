/* HC3.1C candidate: legacy projection and reversible archive proposals.
 * No access to storage, Android, the live FORJA state or remote services. */
(function(root){
  'use strict';
  const H=root.ForjaHealthSessions||(typeof require==='function'?require('./health-sessions.js'):null);
  const R=root.ForjaHealthSessionReview||(typeof require==='function'?require('./health-session-review.js'):null);
  const DAY=86400000, MAX=5000;
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const fields=(x,fs)=>obj(x)&&Object.keys(x).length===fs.length&&fs.every(k=>Object.hasOwn(x,k));
  const key=x=>JSON.stringify([x.origin,x.recordId]);
  const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
  const stableId=x=>typeof x==='string'&&x.length>0&&x.length<=192&&x.trim()===x;
  const err=error=>({error});
  const empty=()=>({version:1,items:[],review:R.empty()});
  const clone=x=>JSON.parse(JSON.stringify(x));
  const sorted=x=>Array.isArray(x)?x.map(sorted):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
  const equal=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
  function validArchive(a){
    if(a===undefined)return true;
    if(!fields(a,['version','items','review'])||a.version!==1||!Array.isArray(a.items)||!H.validItems(a.items)||!obj(a.review)||R.review([],[],a.review).error)return false;
    const keys=new Set(a.items.map(key));
    return [...a.review.links,...a.review.ignored].every(x=>keys.has(key(x)));
  }
  // The app's timestamp is a save/edit instant, not a verified activity end.
  // Do not derive instants from duration or reinterpret a legacy civil date.
  // CARDIO is the existing ForjaCardio API, injected by the future consumer.
  function projectLocal(state,window,CARDIO){
    if(!obj(state)||!Array.isArray(state.sessions)||state.sessions.length>30000||state.muay!==undefined&&(!obj(state.muay)||!Array.isArray(state.muay.sessions)||state.muay.sessions.length>10000)||!obj(window)||!day(window.fromDay)||!day(window.toDay)||window.fromDay>window.toDay||Date.parse(window.toDay)-Date.parse(window.fromDay)>31*DAY||typeof CARDIO?.parse!=='function'||typeof CARDIO?.isStandalone!=='function')return err('invalid_projection_input');
    const locals=[],reported=[],issues=[],seen=new Set();
    function add(s,namespace){
      if(!obj(s)||!day(s.day)){issues.push({kind:namespace,reason:'missing_civil_day'});return;}
      if(s.day<window.fromDay||s.day>window.toDay)return;
      if(!stableId(s.id)){issues.push({kind:namespace,reason:'missing_stable_id'});return;}
      const id=namespace+':'+s.id;
      if(seen.has(id)){issues.push({kind:namespace,reason:'duplicate_id'});return;}
      seen.add(id);
      let kind='martial_arts',reportedMinutes=null,associatedCardioMinutes=null;
      if(namespace==='workout'){
        if(!Array.isArray(s.entries)||typeof s.planId!=='string'){issues.push({kind:namespace,reason:'invalid_workout'});return;}
        const cardio=CARDIO.parse(s.cardio);
        if(!cardio.ok){issues.push({kind:namespace,reason:'invalid_cardio'});return;}
        if(CARDIO.isStandalone(s)){kind='cardio';reportedMinutes=cardio.totalMinutes;}
        else if(s.entries.length){kind='strength';associatedCardioMinutes=cardio.totalMinutes>0?cardio.totalMinutes:null;}
        else {issues.push({kind:namespace,reason:'empty_workout'});return;}
      }else {
        if(!Array.isArray(s.activities)||!s.activities.length){issues.push({kind:namespace,reason:'invalid_martial_arts'});return;}
        if(typeof s.duration==='number'&&Number.isFinite(s.duration)&&s.duration>0)reportedMinutes=s.duration;
      }
      locals.push({id,kind,day:s.day,start:null,end:null});
      // An existing cardio segment may be reconciled separately from the sets.
      // This address is derived at read time and never written to the workout.
      if(associatedCardioMinutes&&('cardio:'+s.id).length<=200){
        locals.push({id:'cardio:'+s.id,kind:'cardio',day:s.day,start:null,end:null});
      }
      reported.push({id,kind,reportedMinutes,associatedCardioMinutes,semantics:'declared_not_interval'});
    }
    for(const s of state.sessions)add(s,'workout');
    for(const s of state.muay?.sessions||[])add(s,'muay');
    if(locals.length>MAX)return err('projection_limit');
    // Unresolvable history must not silently disappear from reconciliation.
    return {locals,reported,issues,ready:issues.length===0};
  }
  // A denied permission never creates an archive. Unknown deletion identity is
  // a pending adapter/retention policy: fail closed rather than silently ignore.
  function stageImport(current,batch,permissionGranted){
    if(!validArchive(current))return err('invalid_archive');
    if(permissionGranted!==true)return {status:'denied',next:current===undefined?undefined:clone(current),changed:0};
    if(!obj(batch))return err('invalid_batch');
    const a=current||empty();
    const known=new Set(a.items.map(key));
    if(batch.status==='ok'&&Array.isArray(batch.events)&&batch.events.some(e=>obj(e)&&e.op==='delete'&&!known.has(key(e))))return err('unknown_delete_requires_review');
    const result=H.applyBatch(a.items,batch);
    if(result.error)return result;
    if(result.changed===0)return {status:result.status,next:current===undefined?undefined:clone(current),changed:0,conflicts:result.conflicts};
    const next={version:1,items:result.items,review:a.review};
    return validArchive(next)?{status:result.status,next:clone(next),changed:result.changed,conflicts:result.conflicts}:err('invalid_result');
  }
  function stageReview(current,state,window,CARDIO,command){
    if(!validArchive(current)||current===undefined)return err('invalid_archive');
    const projection=projectLocal(state,window,CARDIO);
    if(projection.ready!==true)return err('local_review_required');
    // Linking a date-only local requires both source civil dates to be covered.
    // Unknown source offsets cannot establish that the candidate set is complete.
    if(command?.action==='link'){
      const a=current.items.find(x=>key(x)===command.key&&x.status==='live');
      if(a){
        if(a.startOffset===null||a.endOffset===null)return err('source_timezone_review_required');
        const label=(t,off)=>{const d=new Date(t+off*60000);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):null;};
        const dates=[label(a.start,a.startOffset),label(a.end-1,a.endOffset)];
        if(!dates.every(d=>day(d)&&d>=window.fromDay&&d<=window.toDay))return err('projection_window_incomplete');
      }
    }
    const result=R.change(current.items,projection.locals,current.review,command);
    if(result.error)return result;
    const next={version:1,items:current.items,review:result.next};
    return validArchive(next)?{next:clone(next),review:result.review}:err('invalid_result');
  }
  // Export is optional and explicit. This returns only a candidate payload;
  // it cannot write a file, modify the app backup or include unrelated data.
  function exportCandidate(current,include){
    if(!validArchive(current))return err('invalid_archive');
    return {included:include===true&&current!==undefined,archive:include===true&&current!==undefined?clone(current):undefined};
  }
  function mergeList(a,b,k,resolve){
    const rows=a.slice(),pos=new Map(rows.map((x,i)=>[k(x),i]));
    for(const x of b){const id=k(x),i=pos.get(id);if(i===undefined){pos.set(id,rows.length);rows.push(x);}else {const value=resolve(rows[i],x);if(value===null)return null;rows[i]=value;}}
    return rows;
  }
  function resolveItem(a,b){
    const {readAt:ar,...av}=a,{readAt:br,...bv}=b;
    return equal(av,bv)?(br>ar?b:a):null;
  }
  const identical=(a,b)=>equal(a,b)?a:null;
  // Never select a changed revision, resurrect a tombstone, transfer a link
  // or erase local review choices just because a backup is newer.
  function restoreCandidate(current,incoming,confirmed){
    if(!validArchive(current)||!validArchive(incoming))return err('invalid_archive');
    if(confirmed!==true)return err('confirmation_required');
    if(incoming===undefined)return {next:current===undefined?undefined:clone(current)};
    if(current===undefined)return {next:clone(incoming)};
    const choices=a=>new Map([...a.review.links,...a.review.ignored].map(x=>[key(x),x]));
    const oldChoices=choices(current),newChoices=choices(incoming),currentKeys=new Set(current.items.map(key));
    if(incoming.items.some(x=>currentKeys.has(key(x))&&!equal(oldChoices.get(key(x))||null,newChoices.get(key(x))||null)))return err('restore_conflict');
    const items=mergeList(current.items,incoming.items,key,resolveItem);
    const links=mergeList(current.review.links,incoming.review.links,key,identical);
    const ignored=mergeList(current.review.ignored,incoming.review.ignored,key,identical);
    if(!items||!links||!ignored)return err('restore_conflict');
    const next={version:1,items,review:{links,ignored}};
    return validArchive(next)?{next:clone(next)}:err('restore_conflict');
  }
  const api={empty,validArchive,projectLocal,stageImport,stageReview,exportCandidate,restoreCandidate};
  root.ForjaHealthSessionArchive=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
