/* H1A: Health Connect elapsed time by the last seven local dates; no device/storage IO. */
(function(root){
 'use strict';
 const H=root.ForjaHealthSessions||(typeof require==='function'?require('./health-sessions.js'):null);
 const R=root.ForjaHealthSessionReview||(typeof require==='function'?require('./health-session-review.js'):null);
 const DAY=86400000, kinds=['strength','martial_arts','cardio','other','overlap'];
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const dense=a=>Array.isArray(a)&&Object.keys(a).length===a.length;
 const instant=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000;
 const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
 const key=x=>JSON.stringify([x.origin,x.recordId]);
 const dateLabel=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const civilAdd=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
 const boundary=d=>{const [y,m,k]=d.split('-').map(Number),t=new Date(y,m-1,k);return dateLabel(t)===d?t.getTime():null;};
 const result=(status,extra={})=>({status,elapsedMs:null,days:[],byKind:null,coverage:'unknown',source:'health-connect',semantics:'elapsed_recorded_not_active',...extra});
 function weekWindow(anchorDay,now){
  if(!day(anchorDay)||!instant(now)||anchorDay>dateLabel(new Date(now)))return null;
  // Include the anchor and six preceding civil dates, even across DST.
  const first=civilAdd(anchorDay,-6);
  const dates=Array.from({length:8},(_,i)=>civilAdd(first,i)),bounds=dates.map(boundary);
  if(bounds.some(t=>!instant(t))||bounds.some((t,i)=>i&&t<=bounds[i-1]))return null;
  return {fromDay:first,toDay:dates[6],start:bounds[0],end:Math.min(now,bounds[7]),weekEnd:bounds[7],timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,days:dates.slice(0,7).map((d,i)=>({day:d,start:bounds[i],end:bounds[i+1]}))};
 }
 const category=k=>['strength','martial_arts'].includes(k)?k:['running','walking','cycling','swimming','cardio'].includes(k)?'cardio':'other';
 const emptyKinds=()=>Object.fromEntries(kinds.map(k=>[k,0]));
 // Sweep endpoints, not rows. Concurrent records of the same kind count once;
 // mixed kinds go in an exclusive overlap bucket, never in two subtotals.
 function unionByKind(items,start,end){
  const events=[];
  for(const a of items){const s=Math.max(start,a.start),e=Math.min(end,a.end);if(e>s)events.push([s,category(a.kind),1],[e,category(a.kind),-1]);}
  events.sort((a,b)=>a[0]-b[0]);
  const counts=emptyKinds(),ms=emptyKinds();let cursor=start;
  for(let i=0;i<events.length;){const t=events[i][0],active=kinds.filter(k=>counts[k]>0);if(active.length)ms[active.length===1?active[0]:'overlap']+=t-cursor;while(i<events.length&&events[i][0]===t){counts[events[i][1]]+=events[i][2];i++;}cursor=t;}
  return ms;
 }
 // This receipt is a candidate interface, not a claim that HC3 stores it.
 // Only the future trusted adapter can attest a complete current snapshot.
 function trustedReceipt(receipt,revision,items,now){
  return obj(receipt)&&receipt.status==='complete'&&typeof revision==='string'&&revision.length>0&&revision.length<=200&&receipt.revision===revision&&instant(receipt.start)&&instant(receipt.end)&&instant(receipt.readAt)&&receipt.start<receipt.end&&receipt.end<=receipt.readAt&&receipt.readAt<=now&&items.every(a=>a.readAt<=receipt.readAt)?receipt:null;
 }
 function summarize(input){
  if(!obj(input))return result('invalid_input');
  const {archive,anchorDay,now,permission,receipt,revision,projection}=input;
  const w=weekWindow(anchorDay,now);if(!w)return result('invalid_window');
  const base={window:w};
  if(permission!=='granted')return result(permission==='denied'?'permission_denied':'permission_unknown',base);
  if(w.end<=w.start)return result('not_started',base);
  if(archive===undefined||archive===null)return result('not_synced',base);
  if(!H||!R||!obj(archive)||archive.version!==1||!dense(archive.items)||!H.validItems(archive.items)||!obj(archive.review)||!dense(archive.review.links)||!dense(archive.review.ignored)||R.review([],[],archive.review).error)return result('invalid_archive',base);
  const keys=new Set(archive.items.map(key));
  if([...archive.review.links,...archive.review.ignored].some(x=>!keys.has(key(x)))||archive.items.some(a=>a.readAt>now))return result('invalid_archive',base);
  const ignored=new Set(archive.review.ignored.map(key));
  const live=archive.items.filter(a=>a.status==='live'&&!ignored.has(key(a))&&a.start<w.end&&a.end>w.start);
  let pending=null,classified=live;
  if(projection?.ready===true){
   if(!dense(projection.locals))return result('invalid_projection',base);
   const r=R.review(archive.items,projection.locals,archive.review);if(r.error)return result('invalid_projection',base);
   // Classify only confirmed links for display. Keep the original provider kind.
   const linkedMuay=new Set(r.decisions.filter(d=>d.action==='linked'&&d.linkedLocalId?.startsWith('muay:')).map(d=>d.key));
   classified=live.map(a=>a.kind==='other'&&linkedMuay.has(key(a))?{...a,kind:'martial_arts'}:a);
   const activeKeys=new Set(live.map(key));pending=r.decisions.filter(d=>activeKeys.has(d.key)&&!['linked','import_observation'].includes(d.action)).length;
  }
  const certified=trustedReceipt(receipt,revision,archive.items,now);
  const covers=(start,end)=>!!certified&&certified.start<=start&&certified.end>=end;
  const byKind=emptyKinds(),days=w.days.map(d=>{
   const end=Math.min(d.end,w.end);if(end<=d.start)return {day:d.day,status:'future',elapsedMs:null,byKind:null};
   const part=unionByKind(classified,d.start,end),ms=Object.values(part).reduce((a,b)=>a+b,0),covered=covers(d.start,end);
   for(const k of kinds)byKind[k]+=part[k];
   return {day:d.day,status:ms>0?'recorded':covered?'zero_recorded':'unknown',elapsedMs:ms>0||covered?ms:null,byKind:ms>0||covered?part:null,coverage:covered?'complete_read':'unknown'};
  });
  const ms=Object.values(byKind).reduce((a,b)=>a+b,0),covered=covers(w.start,w.end);
  const intersects=!!certified&&certified.start<w.end&&certified.end>w.start;
  const coverage=covered?'complete_read':intersects?'partial_read':'unknown';
  return result(ms>0?'recorded':covered?'zero_recorded':'unknown',{...base,elapsedMs:ms>0||covered?ms:null,byKind:ms>0||covered?byKind:null,days,coverage,coveredFrom:intersects?Math.max(w.start,certified.start):null,coveredThrough:intersects?Math.min(w.end,certified.end):null,lastReadAt:certified?.readAt??null,recordCount:live.length,daysWithRecords:days.filter(d=>d.status==='recorded').length,pendingReconciliation:pending,hasIgnoredRecords:archive.review.ignored.length>0});
 }
 const api=Object.freeze({weekWindow,summarize});root.ForjaHealthWeeklyTraining=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
