/* HC3 candidate: pure reconciliation of exercise observations; no device or storage access. */
(function(root){
  'use strict';
  const DAY=86400000, MAX_ROWS=5000, MAX_BATCH=500;
  const KINDS=new Set(['strength','martial_arts','running','walking','cycling','swimming','cardio','other','unknown']);
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const id=x=>typeof x==='string'&&x.length>0&&x.length<=200&&x.trim()===x;
  const origin=x=>typeof x==='string'&&x.length<=255&&/^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+$/.test(x);
  const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
  const offset=x=>x===null||(Number.isInteger(x)&&Math.abs(x)<=1080);
  const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
  const key=x=>JSON.stringify([x.origin,x.recordId]);
  const identity=x=>obj(x)&&origin(x.origin)&&id(x.recordId);
  const live=x=>identity(x)&&id(x.sourceType)&&KINDS.has(x.kind)&&time(x.start)&&time(x.end)&&x.end>x.start&&time(x.modifiedAt)&&offset(x.startOffset)&&offset(x.endOffset);
  const canonical=(x,readAt)=>({origin:x.origin,recordId:x.recordId,sourceType:x.sourceType,kind:x.kind,start:x.start,end:x.end,startOffset:x.startOffset,endOffset:x.endOffset,modifiedAt:x.modifiedAt,readAt,status:'live'});
  const tombstone=(x,readAt)=>({origin:x.origin,recordId:x.recordId,readAt,status:'removed'});
  const exact=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&a[k]===b[k]);
  const validItem=x=>identity(x)&&time(x.readAt)&&(x.status==='removed'?exact(x,tombstone(x,x.readAt)):x.status==='live'&&live(x)&&x.end<=x.readAt&&x.modifiedAt<=x.readAt&&exact(x,canonical(x,x.readAt)));
  function unique(rows,getKey,validate,max){
    if(!Array.isArray(rows)||rows.length>max)return false;
    const seen=new Set();return rows.every(x=>{if(!validate(x))return false;const k=getKey(x);if(seen.has(k))return false;seen.add(k);return true;});
  }
  function validItems(rows){return rows===undefined||unique(rows,key,validItem,MAX_ROWS);}
  const err=code=>({error:code});
  // A complete validated batch is atomic. An empty/failed read is not deletion.
  // Deletions must be explicit, attributed events normalized by the trusted adapter.
  function applyBatch(current,batch){
    if(!validItems(current)||!obj(batch))return err('invalid_state_or_batch');
    const items=(current||[]).slice();
    if(['denied','unavailable','error','partial'].includes(batch.status))return {items,status:batch.status,changed:0,conflicts:[]};
    if(batch.status!=='ok'||!time(batch.readAt)||!time(batch.windowStart)||!time(batch.windowEnd)||batch.windowStart>=batch.windowEnd||batch.windowEnd>batch.readAt||batch.windowEnd-batch.windowStart>29*DAY||!unique(batch.events,key,e=>identity(e)&&(e.op==='delete'||e.op==='upsert'&&live(e)&&e.start<batch.windowEnd&&e.end>batch.windowStart&&e.end<=batch.readAt&&e.modifiedAt<=batch.readAt),MAX_BATCH))return err('invalid_batch');
    const pos=new Map(items.map((x,i)=>[key(x),i]));let changed=0;const conflicts=[];
    for(const e of batch.events){
      const k=key(e),i=pos.get(k),old=i===undefined?null:items[i];
      if(old&&batch.readAt<old.readAt)continue;
      if(e.op==='delete'){
        if(!old||old.status==='removed')continue;
        if(batch.readAt===old.readAt)return err('ambiguous_revision');
        items[i]=tombstone(e,batch.readAt);changed++;continue;
      }
      const next=canonical(e,batch.readAt);
      if(!old){pos.set(k,items.length);items.push(next);changed++;continue;}
      // A tombstone is sticky until a separately confirmed restoration policy exists.
      if(old.status==='removed'){conflicts.push({key:k,reason:'removed_reappeared'});continue;}
      if(e.modifiedAt<old.modifiedAt)continue;
      if(e.modifiedAt===old.modifiedAt){
        if(!exact(old,canonical(e,old.readAt)))return err('ambiguous_revision');
        if(batch.readAt>old.readAt){items[i]=next;changed++;}
        continue;
      }
      if(batch.readAt===old.readAt)return err('ambiguous_revision');
      items[i]=next;changed++;
    }
    return validItems(items)?{items,status:'ok',changed,conflicts}:err('invalid_result');
  }
  const validLocal=x=>obj(x)&&id(x.id)&&KINDS.has(x.kind)&&day(x.day)&&(x.start===null||time(x.start))&&(x.end===null||time(x.end))&&(x.start===null||x.end!==null&&x.end>x.start);
  const validLink=x=>identity(x)&&id(x.localId)&&KINDS.has(x.kind)&&id(x.sourceType)&&time(x.start)&&time(x.end)&&x.end>x.start&&validLocal({id:x.localId,kind:x.localKind,day:x.localDay,start:x.localStart,end:x.localEnd});
  const overlap=(a,b)=>Math.max(0,Math.min(a.end,b.end)-Math.max(a.start,b.start));
  const knownKind=x=>x!=='unknown'&&x!=='other';
  const compatible=(a,b)=>a.kind===b.kind&&knownKind(a.kind);
  const complete=x=>x.start!==null&&x.end!==null;
  function sourceDay(t,off){
    if(off===null)return null;
    const d=new Date(t+off*60000);if(!Number.isFinite(d.getTime()))return null;
    const label=d.toISOString().slice(0,10);return day(label)?label:null;
  }
  // A civil day alone is not evidence of a time collision. A generic Samsung
  // workout (Health Connect type 58) can be confirmed as strength. Preserve
  // earlier manual martial arts links, including records with no subtype.
  function samsungStrength(a,b){
    return a.origin==='com.sec.android.app.shealth'&&a.kind==='other'&&a.sourceType==='58'&&
      b.kind==='strength'&&b.id.startsWith('workout:');
  }
  function manualPair(a,b){
    if(b.start!==null||b.end!==null||sourceDay(a.start,a.startOffset)!==b.day||
       sourceDay(a.end-1,a.endOffset)!==b.day)return false;
    return compatible(a,b)||samsungStrength(a,b)||(a.origin==='com.sec.android.app.shealth'&&a.kind==='other'&&
      b.kind==='martial_arts'&&b.id.startsWith('muay:'));
  }
  function potential(a,b){
    if(complete(b))return overlap(a,b)>0;
    if(b.end!==null)return b.end>=a.start-15*60000&&b.end<=a.end+15*60000;
    const first=sourceDay(a.start,a.startOffset),last=sourceDay(a.end-1,a.endOffset);
    return first===null||last===null||(b.day>=first&&b.day<=last);
  }
  function strong(a,b){
    if(!complete(b)||!compatible(a,b))return false;
    const n=overlap(a,b);return n/(a.end-a.start)>=0.8&&n/(b.end-b.start)>=0.8;
  }
  // Proposal only. Never write or synthesize a local workout, count or energy target.
  // Match across the complete candidate sets, not a greedy first matching row.
  function reconcile(current,locals,links=[]){
    if(!validItems(current)||!unique(locals,x=>x.id,validLocal,MAX_ROWS)||!unique(links,key,validLink,MAX_ROWS)||new Set(links.map(x=>x.localId)).size!==links.length)return err('invalid_reconciliation_inputs');
    const observations=(current||[]).filter(x=>x.status==='live');
    const linkByKey=new Map(links.map(x=>[key(x),x])),claimed=new Set(links.map(x=>x.localId));
    const pairs=new Map(),counts=new Map();
    for(const a of observations){
      const options=locals.filter(b=>potential(a,b));pairs.set(key(a),options);
      for(const b of options)counts.set(b.id,(counts.get(b.id)||0)+1);
    }
    const decisions=observations.map(a=>{
      const k=key(a),link=linkByKey.get(k),options=pairs.get(k);
      const candidateIds=options.map(x=>x.id).sort();
      const externalOverlap=observations.some(b=>key(b)!==k&&overlap(a,b)>0);
      let action;
      if(link){
        const b=locals.find(x=>x.id===link.localId);
        action=b&&(compatible(a,b)||manualPair(a,b))&&potential(a,b)&&a.kind===link.kind&&a.sourceType===link.sourceType&&a.start===link.start&&a.end===link.end&&b.kind===link.localKind&&b.day===link.localDay&&b.start===link.localStart&&b.end===link.localEnd&&!externalOverlap?'linked':'review_link';
      }else if(externalOverlap)action='review_external_overlap';
      else if(!options.length)action='import_observation';
      else if(options.some(b=>!compatible(a,b)))action='review_overlap';
      else if(options.length===1&&!claimed.has(options[0].id)&&counts.get(options[0].id)===1&&strong(a,options[0]))action='suggest_link';
      else action='review_match';
      return {key:k,action,candidateIds,linkedLocalId:link?.localId||null};
    });
    const missingLinks=links.filter(l=>!observations.some(a=>key(a)===key(l))).map(l=>({key:key(l),localId:l.localId,action:'review_missing_source'}));
    return {decisions,missingLinks};
  }
  const api={manualPair,validItems,applyBatch,reconcile};root.ForjaHealthSessions=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
