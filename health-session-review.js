/* HC3.1B candidate: explicit review and elapsed-time projection, no persistence. */
(function(root){
  'use strict';
  const H=root.ForjaHealthSessions||(typeof require==='function'?require('./health-sessions.js'):null);
  const MAX=5000, DAY=86400000;
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const key=x=>JSON.stringify([x.origin,x.recordId]);
  const identity=x=>obj(x)&&typeof x.origin==='string'&&x.origin.length<=255&&/^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+$/.test(x.origin)&&typeof x.recordId==='string'&&x.recordId.length>0&&x.recordId.length<=200&&x.recordId.trim()===x.recordId;
  const keys=(x,fields)=>obj(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
  const linkFields=['origin','recordId','localId','sourceType','kind','start','end','localKind','localDay','localStart','localEnd'];
  const empty=()=>({links:[],ignored:[]});
  const error=code=>({error:code});
  const localSnapshot=b=>({id:b.id,kind:b.kind,day:b.day,start:b.start,end:b.end});
  const sourceSnapshot=a=>a?{origin:a.origin,recordId:a.recordId,sourceType:a.sourceType,kind:a.kind,start:a.start,end:a.end,startOffset:a.startOffset,endOffset:a.endOffset,modifiedAt:a.modifiedAt,status:a.status}:null;
  const makeLink=(a,b)=>({origin:a.origin,recordId:a.recordId,localId:b.id,sourceType:a.sourceType,kind:a.kind,start:a.start,end:a.end,localKind:b.kind,localDay:b.day,localStart:b.start,localEnd:b.end});
  const overlaps=(a,b)=>a.start<b.end&&b.start<a.end;
  const compatible=(a,b)=>a.kind===b.kind&&!['other','unknown'].includes(a.kind);
  function review(items,locals,state=empty()){
    if(!H?.validItems(items)||!keys(state,['links','ignored'])||!Array.isArray(state.links)||!Array.isArray(state.ignored)||state.links.length>MAX||state.ignored.length>MAX||state.links.some(l=>!keys(l,linkFields))||state.ignored.some(x=>!identity(x)||!keys(x,['origin','recordId'])))return error('invalid_review_state');
    const ignored=new Set(state.ignored.map(key));
    if(ignored.size!==state.ignored.length||state.links.some(x=>ignored.has(key(x))))return error('invalid_review_state');
    const active=(items||[]).filter(x=>!ignored.has(key(x)));
    const checked=H.reconcile(active,locals,state.links);
    if(checked.error)return checked;
    const sources=new Map(active.map(a=>[key(a),a])),localMap=new Map(locals.map(b=>[b.id,b])),linkMap=new Map(state.links.map(l=>[key(l),l]));
    // Tokens detect stale reviews; they are not authentication or permission grants.
    const decisions=checked.decisions.map(d=>({...d,token:JSON.stringify([sourceSnapshot(sources.get(d.key)),d.action,d.candidateIds.map(id=>localSnapshot(localMap.get(id))),linkMap.get(d.key)||null])}));
    const missingLinks=checked.missingLinks.map(d=>({...d,token:JSON.stringify([linkMap.get(d.key),sourceSnapshot(sources.get(d.key))])}));
    return {decisions,missingLinks,ignored:state.ignored.map(x=>({key:key(x),token:JSON.stringify(x)}))};
  }
  // Caller checks individual consent or the authorized proximity policy. Recheck the current review
  // before any proposed change; never modify either original session archive.
  function change(items,locals,state=empty(),command){
    const r=review(items,locals,state);
    if(r.error)return r;
    if(!obj(command)||command.confirmed!==true||typeof command.key!=='string'||typeof command.token!=='string')return error('confirmation_required');
    const d=r.decisions.find(x=>x.key===command.key),m=r.missingLinks.find(x=>x.key===command.key),ig=r.ignored.find(x=>x.key===command.key);
    const a=(items||[]).find(x=>key(x)===command.key&&x.status==='live');
    const old=state.links.find(x=>key(x)===command.key);
    let next;
    if(command.action==='unignore'){
      if(!ig||ig.token!==command.token)return error('stale_review');
      next={links:state.links.slice(),ignored:state.ignored.filter(x=>key(x)!==command.key)};
    }else if(command.action==='unlink'){
      if(!old||!(d||m)||(d||m).token!==command.token)return error('stale_review');
      next={links:state.links.filter(x=>key(x)!==command.key),ignored:command.skipRelink&&a?[...state.ignored,{origin:a.origin,recordId:a.recordId}]:state.ignored.slice()};
    }else{
      if(!d||!a||d.token!==command.token)return error('stale_review');
      if(command.action==='ignore'){
        if(old)return error('unlink_first');
        next={links:state.links.slice(),ignored:[...state.ignored,{origin:a.origin,recordId:a.recordId}]};
      }else if(command.action==='link'){
        const b=locals.find(x=>x.id===command.localId);
        const ignored=new Set(state.ignored.map(key));
        const manual=b&&H.manualPair(a,b)&&(compatible(a,b)||(b.kind==='martial_arts'&&command.confirmMuay===true)||(b.kind==='strength'&&command.confirmStrength===true));
        const eligible=d.action==='review_overlap'?manual:
          ['suggest_link','review_match','review_link'].includes(d.action)&&b&&(compatible(a,b)||manual);
        if(!eligible||!d.candidateIds.includes(b.id)||(old&&old.localId!==b.id)||state.links.some(l=>l.localId===b.id&&key(l)!==command.key)||(items||[]).some(x=>x.status==='live'&&key(x)!==command.key&&!ignored.has(key(x))&&overlaps(a,x)))return error('link_conflict');
        next={links:[...state.links.filter(x=>key(x)!==command.key),makeLink(a,b)],ignored:state.ignored.slice()};
      }else return error('unknown_action');
    }
    const check=review(items,locals,next);
    return check.error?check:{next,review:check};
  }
  const union=intervals=>{
    let end=null,sum=0;
    for(const [s,e] of intervals.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
      sum+=end===null||s>=end?e-s:Math.max(0,e-end);end=end===null?e:Math.max(end,e);
    }
    return sum;
  };
  const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
  // Window instants and civil dates are supplied by a trusted timezone adapter.
  // Only elapsed intervals are united. Uncertain/missing time is not zero.
  function summarize(items,locals,state=empty(),window){
    const r=review(items,locals,state);if(r.error)return r;
    if(!obj(window)||!Number.isSafeInteger(window.start)||!Number.isSafeInteger(window.end)||window.start<0||window.end<=window.start||window.end-window.start>32*DAY||!day(window.fromDay)||!day(window.toDay)||window.fromDay>window.toDay)return error('invalid_window');
    const sources=new Map((items||[]).map(x=>[key(x),x]));
    const linked=new Map(r.decisions.filter(d=>d.action==='linked').map(d=>[d.linkedLocalId,sources.get(d.key)]));
    const rows=[];
    const push=(kind,start,end,localDay,source)=>{
      if(start===null||end===null){if(localDay>=window.fromDay&&localDay<=window.toDay)rows.push({kind,interval:null,source});return;}
      const s=Math.max(start,window.start),e=Math.min(end,window.end);if(e>s)rows.push({kind,interval:[s,e],source});
    };
    for(const b of locals){const a=linked.get(b.id);push(b.kind,a?a.start:b.start,a?a.end:b.end,b.day,a?'linked':'local');}
    for(const d of r.decisions)if(d.action==='import_observation'){const a=sources.get(d.key);push(a.kind,a.start,a.end,null,'external');}
    const pending=r.decisions.filter(d=>!['linked','import_observation'].includes(d.action)&&overlaps(sources.get(d.key),window)).length;
    const known=rows.filter(x=>x.interval),byKind={};
    for(const kind of new Set(rows.map(x=>x.kind))){const rr=rows.filter(x=>x.kind===kind),kk=rr.filter(x=>x.interval);byKind[kind]={sessions:rr.length,unknownDuration:rr.length-kk.length,elapsedMs:kk.length?union(kk.map(x=>x.interval)):null};}
    const elapsedMs=known.length?union(known.map(x=>x.interval)):null;
    return {sessions:rows.length,knownDuration:known.length,unknownDuration:rows.length-known.length,elapsedMs,byKind,pendingExternal:pending,missingLinks:r.missingLinks.length,ignored:state.ignored.length,overlapBetweenKindsMs:elapsedMs===null?null:Object.values(byKind).reduce((sum,x)=>sum+(x.elapsedMs??0),0)-elapsedMs,coverage:'recorded_intervals_only'};
  }
  const api={empty,review,change,summarize};root.ForjaHealthSessionReview=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
