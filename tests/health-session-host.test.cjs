'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const H = require('../health-session-host.js');
const S = require('../health-session-store.js');
const NOW = Date.parse('2026-12-14T15:00:00Z');
const DAY = 86400000, MIN = 60000, ANCHOR = '2026-12-14';
const DRAFT = '{"version":1,"draft":{"sets":[{"reps":10,"load":55}]}}';
const LEGACY = '{"sessions":[{"id":"original"}],"plans":["A"]}';
const event = (overrides={}) => ({op:'upsert',origin:'com.sec.android.app.shealth',recordId:'fixture-1',kind:'strength',sourceType:'STRENGTH_TRAINING',start:NOW-120*MIN,end:NOW-60*MIN,modifiedAt:NOW-60*MIN,startOffset:-180,endOffset:-180,...overrides});
const workout = (id,day=ANCHOR) => ({id,day,planId:'A',entries:[{id:'pulley',sets:[{load:55,reps:10}]}]});
function fixture(opts={}) {
  let granted=true, allowed=true, clock=NOW;
  let state={sessions:[workout('wrong-day','2026-12-13'),workout('target')],muay:{sessions:[]}};
  let busy=false;
  const map=new Map([[H.DRAFT,DRAFT],[H.LEGACY,LEGACY]]), calls=[], writes=[], reads=[];
  const storage={get(k){reads.push(k);return map.get(k)??null},set(k,v){writes.push(['set',k]);map.set(k,v)},remove(k){writes.push(['remove',k]);map.delete(k)}};
  const exclusive=async task=>{if(busy)return {ok:false,status:'busy'};busy=true;try{return await task()}finally{busy=false}};
  const batch={status:'ok',readAt:NOW,windowStart:NOW-27*DAY,windowEnd:NOW,events:[event()]};
  const bridge={async status(){calls.push('status');return {status:'available',exercise:granted}},async connect(){calls.push('connect');granted=true;return {status:'available',exercise:true}},async readSessions(){calls.push('read');return batch}};
  const config={storage,bridge,exclusive,allowed:()=>allowed,getState:()=>state,now:()=>clock,timezone:()=> 'America/Sao_Paulo',...opts};
  const host=H.createHost(config);
  return {host,config,storage,map,calls,writes,reads,bridge,batch,deny:()=>{granted=false},grant:()=>{granted=true},block:()=>{allowed=false},advance:ms=>{clock+=ms;batch.readAt=clock;batch.windowEnd=clock},setState:s=>{state=s},getState:()=>state,archive:()=>S.readArchive(storage,H.ARCHIVE).archive};
}
const untouched=f=>{assert.equal(f.map.get(H.DRAFT),DRAFT);assert.equal(f.map.get(H.LEGACY),LEGACY);assert.ok(f.writes.every(([,k])=>k===H.ARCHIVE||k===H.RECOVERY))};

test('real HC3 runtime and H1A compute an observed 60 minutes without changing legacy data',async()=>{
  const f=fixture();assert.deepEqual(f.calls,[]);assert.deepEqual(f.writes,[]);
  assert.equal((await f.host.sync(true)).status,'observed');assert.equal(f.archive().items.length,1);
  const w=await f.host.getWeekly(ANCHOR);assert.equal(w.summary.elapsedMs,60*MIN);assert.equal(w.summary.coverage,'unknown');
  assert.equal(w.summary.byKind.strength,60*MIN);assert.equal(f.map.has(H.RECOVERY),false);untouched(f);
});
test('no permission, no archive reads and no implicit prompt',async()=>{
  const f=fixture();await f.host.sync(true);f.deny();f.reads.length=f.calls.length=f.writes.length=0;
  for(const r of [await f.host.sync(true),await f.host.getWeekly(ANCHOR),await f.host.getPending(ANCHOR)])assert.equal(r.status,'denied');
  assert.deepEqual(f.calls,['status','status','status']);assert.ok(!f.reads.includes(H.ARCHIVE));assert.deepEqual(f.writes,[]);
});
test('absence of native bridge is unavailable and does not expose archived health',async()=>{
  const f=fixture({bridge:null});assert.equal((await f.host.sync(true)).status,'unavailable');assert.equal((await f.host.getPending(ANCHOR)).status,'unavailable');assert.ok(!f.reads.includes(H.ARCHIVE));assert.deepEqual(f.writes,[]);
});
test('empty successful native read remains unknown, not zero',async()=>{
  const f=fixture();f.batch.events=[];assert.equal((await f.host.sync(true)).status,'observed');assert.equal(f.map.has(H.ARCHIVE),false);
  const w=(await f.host.getWeekly(ANCHOR)).summary;assert.equal(w.status,'not_synced');assert.equal(w.elapsedMs,null);untouched(f);
});
test('repeat and overlapping external observations do not double count duration',async()=>{
  const f=fixture();await f.host.sync(true);await f.host.sync(true);assert.equal(f.archive().items.length,1);
  f.advance(MIN);f.batch.events.push(event({recordId:'fixture-2',start:NOW-90*MIN,end:NOW-30*MIN,modifiedAt:NOW-30*MIN}));await f.host.sync(true);
  assert.equal(f.archive().items.length,2);assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,90*MIN);untouched(f);
});
test('pending projection uses actual candidates, not the first unrelated local record',async()=>{
  const f=fixture();await f.host.sync(true);const p=await f.host.getPending(ANCHOR);assert.equal(p.ok,true);assert.equal(p.decisions.length,1);
  const d=p.decisions[0];assert.equal(d.kind,'strength');assert.deepEqual(d.candidates,[{id:'workout:target',kind:'strength',day:ANCHOR}]);
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:wrong-day',confirmed:true})).status,'stale_or_invalid_review');
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true})).status,'reviewed');
  assert.equal(f.archive().review.links[0].localId,'workout:target');assert.equal((await f.host.getPending(ANCHOR)).decisions.length,0);assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,60*MIN);untouched(f);
});
test('multiple compatible candidates remain explicit and a stale token cannot link',async()=>{
  const f=fixture();f.getState().sessions.push(workout('other'));await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];
  assert.deepEqual(d.candidates.map(b=>b.id),['workout:other','workout:target']);f.getState().sessions.pop();
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true})).status,'stale_or_invalid_review');assert.equal(f.archive().review.links.length,0);untouched(f);
});
test('explicit ignore uses canonical review and excludes the observation without deleting it',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'ignore'})).status,'confirmation_required');
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'ignore',confirmed:true})).status,'reviewed');
  assert.equal(f.archive().items.length,1);assert.equal(f.archive().review.ignored.length,1);assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,null);untouched(f);
});
test('revocation on recheck hides pending decisions and blocks subsequent review',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];let checks=0;
  f.bridge.status=async()=>({status:'available',exercise:++checks===1});const p=await f.host.getPending(ANCHOR);assert.equal(p.status,'denied');assert.equal(p.decisions,undefined);
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'ignore',confirmed:true})).status,'denied');assert.equal(f.archive().review.ignored.length,0);
});
test('invalid native batch is rejected by real HC3 validation without changing history',async()=>{
  const f=fixture();f.batch.events=[event({origin:'invalid'})];assert.equal((await f.host.sync(true)).status,'import_failed');assert.equal(f.map.has(H.ARCHIVE),false);assert.equal(f.map.has(H.RECOVERY),false);untouched(f);
});
test('a recoverable archive write failure clears marker and permits retry',async()=>{
  const f=fixture(),set=f.storage.set;let once=true;f.storage.set=(k,v)=>{if(k===H.ARCHIVE&&once){once=false;throw Error('disk full')}return set(k,v)};
  assert.equal((await f.host.sync(true)).status,'import_failed');assert.equal(f.map.has(H.RECOVERY),false);assert.equal(f.map.has(H.ARCHIVE),false);assert.equal((await f.host.sync(true)).status,'observed');untouched(f);
});
test('failed rollback leaves durable recovery marker and blocks a fresh host',async()=>{
  const f=fixture(),set=f.storage.set,remove=f.storage.remove;f.storage.set=(k,v)=>{if(k===H.ARCHIVE){set(k,'corrupt');throw Error('interrupted')}return set(k,v)};f.storage.remove=k=>{if(k===H.ARCHIVE)throw Error('cannot roll back');return remove(k)};
  assert.equal((await f.host.sync(true)).status,'recovery_required');assert.equal(f.map.get(H.RECOVERY),'pending-v1');assert.equal(f.map.get(H.ARCHIVE),'corrupt');
  const fresh=H.createHost(f.config);assert.equal((await fresh.sync(true)).status,'recovery_required');assert.equal((await fresh.getWeekly(ANCHOR)).status,'recovery_required');untouched(f);
});
test('external change to real draft is never overwritten by HC3 compensation',async()=>{
  const f=fixture(),set=f.storage.set;const updated='{"version":1,"draft":{"sets":[{"reps":11,"load":55}]}}';
  f.storage.set=(k,v)=>{set(k,v);if(k===H.ARCHIVE)f.map.set(H.DRAFT,updated)};
  assert.equal((await f.host.sync(true)).status,'recovery_required');assert.equal(f.map.get(H.DRAFT),updated);assert.equal(f.map.get(H.LEGACY),LEGACY);assert.equal(f.map.has(H.ARCHIVE),false);assert.ok(f.writes.every(([,k])=>k!==H.DRAFT&&k!==H.LEGACY));
});
test('two cooperating hosts share exclusive writer and cannot import or review concurrently',async()=>{
  const f=fixture();let resolve;f.bridge.readSessions=()=>new Promise(r=>{resolve=r});const second=H.createHost(f.config);const a=f.host.sync(true);await new Promise(r=>setImmediate(r));
  assert.equal((await second.sync(true)).status,'busy');assert.equal((await f.host.getPending(ANCHOR)).status,'busy');resolve(f.batch);assert.equal((await a).status,'observed');assert.equal(f.archive().items.length,1);untouched(f);
});
test('lifecycle invalidation during read does not touch archive or recovery marker',async()=>{
  const f=fixture();f.bridge.readSessions=async()=>{f.host.invalidate();return f.batch};assert.equal((await f.host.sync(true)).status,'interrupted');assert.deepEqual(f.writes,[]);
});
test('missing source offsets never offer an unverifiable local link',async()=>{
  const f=fixture();f.batch.events=[event({startOffset:null,endOffset:null})];await f.host.sync(true);
  const d=(await f.host.getPending(ANCHOR)).decisions[0];assert.deepEqual(d.candidates,[]);assert.equal(d.canIgnore,true);
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true})).status,'stale_or_invalid_review');untouched(f);
});
test('a previously linked source with a new external overlap cannot offer a contradictory relink',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true});
  f.advance(MIN);f.batch.events.push(event({recordId:'fixture-2'}));await f.host.sync(true);
  const linked=(await f.host.getPending(ANCHOR)).decisions.find(x=>x.key===d.key);assert.equal(linked.action,'review_link');assert.deepEqual(linked.candidates,[]);assert.equal(linked.canIgnore,false);untouched(f);
});
test('Web Locks adapter does not run without lease and singleton install is not replaced',async()=>{
  assert.equal(H.webLock(undefined),null);let ran=false;const lock=H.webLock({request:async (name,opts,cb)=>{assert.equal(name,H.LOCK);assert.equal(opts.ifAvailable,true);return cb(null)}});
  assert.equal((await lock(()=>{ran=true})).status,'busy');assert.equal(ran,false);const f=fixture();const h=H.installHost(f.config);assert.equal(H.getHost(),h);assert.throws(()=>H.installHost(f.config),/host_already_installed/);
});

test('unlink reverses a confirmed link without deleting either original',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];
  await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true});
  const u=(await f.host.getPending(ANCHOR)).undo[0];assert.equal(u.action,'unlink');
  assert.equal((await f.host.applyReview(ANCHOR,{...u,confirmed:true})).status,'reviewed');
  assert.equal(f.archive().items.length,1);assert.equal(f.archive().review.links.length,0);
  assert.equal((await f.host.getPending(ANCHOR)).decisions.length,1);untouched(f);
  assert.equal((await f.host.applyReview(ANCHOR,{...u,confirmed:true})).status,'stale_or_invalid_review');
});
test('unignore restores an observation and its recorded minutes',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];
  await f.host.applyReview(ANCHOR,{...d,action:'ignore',confirmed:true});
  const u=(await f.host.getPending(ANCHOR)).undo[0];assert.equal(u.action,'unignore');
  assert.equal((await f.host.applyReview(ANCHOR,{...u,confirmed:true})).status,'reviewed');
  assert.equal(f.archive().review.ignored.length,0);assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,60*MIN);untouched(f);
});
test('undo is explicit and a revoked grant cannot expose or modify decisions',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];await f.host.applyReview(ANCHOR,{...d,action:'ignore',confirmed:true});
  const u=(await f.host.getPending(ANCHOR)).undo[0];assert.equal((await f.host.applyReview(ANCHOR,u)).status,'confirmation_required');f.deny();
  assert.equal((await f.host.getPending(ANCHOR)).undo,undefined);assert.equal((await f.host.applyReview(ANCHOR,{...u,confirmed:true})).status,'denied');assert.equal(f.archive().review.ignored.length,1);untouched(f);
});
test('HC3 opt-in export/restore is independent of the actual legacy and draft keys',async()=>{
  const f=fixture();assert.equal((await f.host.exportHealth(true)).status,'not_synced');await f.host.sync(true);
  assert.equal((await f.host.exportHealth(false)).status,'confirmation_required');
  const exp=await f.host.exportHealth(true);assert.equal(exp.payload.type,'forja-health-sessions');assert.equal(exp.payload.version,1);
  assert.deepEqual(Object.keys(exp.payload).sort(),['healthSessions','type','version']);
  const target=fixture();assert.equal((await target.host.restoreHealth(exp.payload,false)).status,'confirmation_required');assert.equal((await target.host.restoreHealth(exp.payload,true)).status,'restored');
  assert.deepEqual(target.archive(),f.archive());assert.equal((await target.host.getWeekly(ANCHOR)).summary.elapsedMs,60*MIN);untouched(f);untouched(target);
});
test('backup conflicts do not overwrite observations or leave a recovery marker',async()=>{
  const f=fixture();await f.host.sync(true);const exp=(await f.host.exportHealth(true)).payload;
  f.advance(MIN);f.batch.events=[event({end:NOW-50*MIN,modifiedAt:NOW-50*MIN})];await f.host.sync(true);const before=f.map.get(H.ARCHIVE);
  assert.equal((await f.host.restoreHealth(exp,true)).status,'restore_conflict');assert.equal(f.map.get(H.ARCHIVE),before);assert.equal(f.map.has(H.RECOVERY),false);untouched(f);
});
test('invalid or foreign backup and denied permission cannot access health archive',async()=>{
  const f=fixture();await f.host.sync(true);const exp=(await f.host.exportHealth(true)).payload;f.deny();f.reads.length=0;
  assert.equal((await f.host.exportHealth(true)).status,'denied');assert.equal((await f.host.restoreHealth(exp,true)).status,'denied');assert.ok(!f.reads.includes(H.ARCHIVE));
  assert.equal((await f.host.restoreHealth({...exp,legacy:{sessions:[]}},true)).status,'invalid_backup');untouched(f);
});

test('recovery resumes only a validated archive after preserving an exact local copy',async()=>{
  const f=fixture();await f.host.sync(true);const raw=f.map.get(H.ARCHIVE);f.map.set(H.RECOVERY,'pending-v1');
  assert.equal((await f.host.sync(true)).status,'recovery_required');
  assert.deepEqual(await f.host.inspectRecovery(),{ok:true,status:'valid_interrupted',hasCopy:false});
  assert.equal((await f.host.resumeRecovery(false)).status,'confirmation_required');assert.equal(f.map.has(H.RECOVERY_COPY),false);
  assert.equal((await f.host.resumeRecovery(true)).status,'resumed');
  assert.equal(f.map.has(H.RECOVERY),false);assert.equal(f.map.get(H.ARCHIVE),raw);
  assert.equal(JSON.parse(f.map.get(H.RECOVERY_COPY)).archiveRaw,raw);
  assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,60*MIN);
  assert.equal(f.map.get(H.DRAFT),DRAFT);assert.equal(f.map.get(H.LEGACY),LEGACY);
});
test('unreadable or missing archive and unrecognized marker never unlock',async()=>{
  for(const [raw,marker,expected] of [['{invalid','pending-v1','unreadable'],[null,'pending-v1','missing_archive'],[null,'unknown','unknown_marker']]){
    const f=fixture();if(raw!==null)f.map.set(H.ARCHIVE,raw);f.map.set(H.RECOVERY,marker);
    assert.equal((await f.host.inspectRecovery()).status,expected);
    assert.equal((await f.host.resumeRecovery(true)).status,expected);
    const e=await f.host.exportRecovery(true);assert.equal(e.payload.archiveRaw,raw);assert.equal(e.payload.marker,marker);
    assert.equal(f.map.get(H.RECOVERY),marker);assert.equal(f.map.has(H.RECOVERY_COPY),false);assert.deepEqual(f.writes,[]);
  }
});
test('recovery requires explicit consent and grant, and denial reads no archive',async()=>{
  const f=fixture();f.map.set(H.ARCHIVE,'{invalid');f.map.set(H.RECOVERY,'pending-v1');f.deny();
  assert.equal((await f.host.exportRecovery(false)).status,'confirmation_required');
  for(const r of [await f.host.inspectRecovery(),await f.host.exportRecovery(true),await f.host.resumeRecovery(true)])assert.equal(r.status,'denied');
  assert.ok(!f.reads.includes(H.ARCHIVE));assert.deepEqual(f.writes,[]);
});
test('preservation copy cannot be overwritten by a different interrupted archive',async()=>{
  const f=fixture();await f.host.sync(true);f.map.set(H.RECOVERY,'pending-v1');f.map.set(H.RECOVERY_COPY,'old-preserved-copy');const raw=f.map.get(H.ARCHIVE);
  assert.equal((await f.host.resumeRecovery(true)).status,'recovery_copy_conflict');
  assert.equal(f.map.get(H.RECOVERY_COPY),'old-preserved-copy');assert.equal(f.map.get(H.ARCHIVE),raw);assert.equal(f.map.get(H.RECOVERY),'pending-v1');
  assert.equal((await f.host.exportRecovery(true)).payload.preservedCopy,'old-preserved-copy');
});
test('failed copy write or readback never removes the recovery marker',async()=>{
  for(const mode of ['throw','wrong']){
    const f=fixture();await f.host.sync(true);const raw=f.map.get(H.ARCHIVE);f.map.set(H.RECOVERY,'pending-v1');
    const set=f.storage.set;f.storage.set=(k,v)=>{if(k===H.RECOVERY_COPY){if(mode==='throw')throw Error('quota');return set(k,'wrong')}return set(k,v)};
    assert.equal((await f.host.resumeRecovery(true)).status,'recovery_required');assert.equal(f.map.get(H.RECOVERY),'pending-v1');assert.equal(f.map.get(H.ARCHIVE),raw);
  }
});
test('revocation after preservation does not unlock; confirmed retry uses the same copy',async()=>{
  const f=fixture();await f.host.sync(true);f.map.set(H.RECOVERY,'pending-v1');const raw=f.map.get(H.ARCHIVE),set=f.storage.set;
  f.storage.set=(k,v)=>{set(k,v);if(k===H.RECOVERY_COPY)f.deny()};
  assert.equal((await f.host.resumeRecovery(true)).status,'denied');assert.equal(f.map.get(H.RECOVERY),'pending-v1');
  assert.equal(JSON.parse(f.map.get(H.RECOVERY_COPY)).archiveRaw,raw);f.grant();assert.equal((await f.host.resumeRecovery(true)).status,'resumed');
  assert.equal(f.map.get(H.ARCHIVE),raw);assert.equal(f.map.has(H.RECOVERY),false);
});
test('external archive change between permission checks leaves marker and copy untouched',async()=>{
  const f=fixture();await f.host.sync(true);f.map.set(H.RECOVERY,'pending-v1');let checks=0;
  f.bridge.status=async()=>{if(++checks===2)f.map.set(H.ARCHIVE,'changed');return {status:'available',exercise:true}};
  assert.equal((await f.host.resumeRecovery(true)).status,'interrupted');assert.equal(f.map.get(H.ARCHIVE),'changed');assert.equal(f.map.get(H.RECOVERY),'pending-v1');assert.equal(f.map.has(H.RECOVERY_COPY),false);
});

test('HC4 identifies pending observations without changing archive or exposing them after denial',async()=>{
  const f=fixture(); await f.host.sync(true);
  const d=(await f.host.getPending(ANCHOR)).decisions[0];
  assert.equal(d.start,NOW-120*MIN);assert.equal(d.end,NOW-60*MIN);
  assert.equal(d.startOffset,-180);assert.equal(d.bulkEligible,true);
  f.deny();assert.equal((await f.host.getPending(ANCHOR)).decisions,undefined);untouched(f);
});
test('HC4 bulk review checks all unique pairs and commits only on explicit confirmation',async()=>{
  const f=fixture();
  f.batch.events.push(event({recordId:'fixture-2',start:NOW-DAY-120*MIN,end:NOW-DAY-60*MIN,modifiedAt:NOW-DAY-60*MIN}));
  await f.host.sync(true);
  const ds=(await f.host.getPending(ANCHOR)).decisions;
  assert.equal(ds.length,2);assert.ok(ds.every(d=>d.bulkEligible));
  const commands=ds.map(d=>({key:d.key,token:d.token,localId:d.candidates[0].id}));
  const before=f.map.get(H.ARCHIVE);
  assert.equal((await f.host.applySuggested(ANCHOR,commands,false)).ok,false);
  assert.equal((await f.host.applySuggested(ANCHOR,[commands[0],{...commands[1],token:'stale'}],true)).ok,false);
  assert.equal(f.map.get(H.ARCHIVE),before);
  const result=await f.host.applySuggested(ANCHOR,commands,true);
  assert.equal(result.ok,true);assert.equal(result.count,2);
  assert.equal(f.archive().review.links.length,2);assert.equal(f.archive().items.length,2);
  assert.equal((await f.host.applySuggested(ANCHOR,commands,true)).ok,false);untouched(f);
});
test('HC5 enrichment context is fresh, read-only, and hidden on revoked permission',async()=>{
  const f=fixture();await f.host.sync(true);const d=(await f.host.getPending(ANCHOR)).decisions[0];
  await f.host.applyReview(ANCHOR,{...d,action:'link',localId:'workout:target',confirmed:true});
  const before=f.writes.length,c=await f.host.getEnrichmentContext(ANCHOR);
  assert.equal(c.ok,true);assert.equal(c.review.links[0].localId,'workout:target');assert.equal(c.locals.length,2);assert.equal(f.writes.length,before);
  f.deny();const denied=await f.host.getEnrichmentContext(ANCHOR);assert.equal(denied.status,'denied');assert.equal(denied.items,undefined);untouched(f);
});

const lesson=id=>({id,day:ANCHOR,duration:50,activities:[{name:'Jab'}]});
test('Muay Thai and strength on one day remain individually selectable with no invented interval',async()=>{
  const f=fixture();f.getState().muay.sessions.push(lesson('a'),lesson('b'));
  const before=JSON.stringify(f.getState());
  f.batch.events.push(event({recordId:'mt',kind:'martial_arts',sourceType:'MARTIAL_ARTS',start:NOW-50*MIN,end:NOW-5*MIN,modifiedAt:NOW}));
  await f.host.sync(true);
  const rows=(await f.host.getPending(ANCHOR)).decisions,d=rows.find(x=>x.kind==='martial_arts');
  assert.deepEqual(d.candidates.map(x=>x.id),['muay:a','muay:b']);assert.equal(d.bulkEligible,false);
  assert.deepEqual(rows.find(x=>x.kind==='strength').candidates.map(x=>x.id),['workout:target']);
  const cmd={...d,action:'link',confirmed:true,localId:'muay:b'};
  assert.equal((await f.host.applyReview(ANCHOR,cmd)).status,'reviewed');
  assert.equal((await f.host.applyReview(ANCHOR,cmd)).status,'stale_or_invalid_review');
  await f.host.sync(true);assert.equal(f.archive().review.links.length,1);
  assert.equal((await f.host.getEnrichmentContext(ANCHOR)).review.links[0].localId,'muay:b');
  const week=(await f.host.getWeekly(ANCHOR)).summary;
  assert.equal(week.elapsedMs,105*MIN);assert.equal(week.byKind.martial_arts,45*MIN);assert.equal(week.byKind.strength,60*MIN);
  assert.equal(JSON.stringify(f.getState()),before);untouched(f);
});
test('Muay Thai fallback requires an explicit Samsung decision and never enters bulk review',async()=>{
  const f=fixture();f.getState().muay.sessions.push(lesson('a'));
  f.batch.events=[event({kind:'other',sourceType:'0'})];await f.host.sync(true);
  const d=(await f.host.getPending(ANCHOR)).decisions[0];
  assert.equal(d.reason,'confirm_muay');assert.equal(d.bulkEligible,false);
  assert.deepEqual(d.candidates.map(x=>x.id),['muay:a']);
  const cmd={...d,action:'link',confirmed:true,localId:'muay:a'};
  assert.equal((await f.host.applyReview(ANCHOR,cmd)).ok,false);
  assert.equal((await f.host.applyReview(ANCHOR,{...cmd,confirmMuay:true})).status,'reviewed');
  assert.equal((await f.host.getWeekly(ANCHOR)).summary.byKind.martial_arts,60*MIN);
  assert.equal(f.archive().items[0].kind,'other');assert.equal((await f.host.getPending(ANCHOR)).decisions.length,0);
  const undo=(await f.host.getPending(ANCHOR)).undo[0];
  assert.equal((await f.host.applyReview(ANCHOR,{...undo,confirmed:true})).status,'reviewed');
  assert.equal((await f.host.getWeekly(ANCHOR)).summary.byKind.other,60*MIN);
  assert.equal((await f.host.getWeekly(ANCHOR)).summary.elapsedMs,60*MIN);untouched(f);
});
test('Muay Thai rejects foreign fallback, unknown offset, overlapping sources and a different date',async()=>{
  for(const opts of [{origin:'com.example.other'},{startOffset:null},{duplicate:true},{differentDay:true}]){
    const f=fixture();f.getState().muay.sessions.push({...lesson('a'),day:opts.differentDay?'2026-12-13':ANCHOR});
    f.batch.events=[event({kind:'other',sourceType:'0',...opts})];
    if(opts.duplicate)f.batch.events.push(event({recordId:'dup'}));
    await f.host.sync(true);const p=await f.host.getPending(ANCHOR);
    assert.ok(p.decisions.length);assert.ok(p.decisions.every(d=>!d.candidates.length));untouched(f);
  }
});
test('attached cardio is addressed separately and cannot consume the strength link',async()=>{
 const f=fixture();f.getState().sessions[1].cardio=[{type:'esteira',minutes:10}];
 const before=JSON.stringify(f.getState());
 f.batch.events.push(event({kind:'cardio',sourceType:'running',recordId:'treadmill',start:NOW-25*MIN,end:NOW-15*MIN,modifiedAt:NOW}));
 await f.host.sync(true);
 for(const [kind,id] of [['cardio','cardio:target'],['strength','workout:target']]){
  const d=(await f.host.getPending(ANCHOR)).decisions.find(x=>x.kind===kind);
  assert.deepEqual(d.candidates.map(x=>x.id),[id]);
  assert.equal((await f.host.applyReview(ANCHOR,{...d,action:'link',confirmed:true,localId:id})).status,'reviewed');
 }
 assert.equal(f.archive().review.links.length,2);assert.equal(JSON.stringify(f.getState()),before);untouched(f);
});

test('near Samsung workout links once to strength, leaves sets alone and respects undo',async()=>{
  const f=fixture();
  f.getState().sessions[1].timestamp=new Date(NOW-55*MIN).toISOString();
  const before=JSON.stringify(f.getState());
  f.batch.events=[event({kind:'other',sourceType:'58'})];await f.host.sync(true);
  assert.equal((await f.host.linkNearby(ANCHOR)).count,1);
  assert.equal((await f.host.linkNearby(ANCHOR)).count,0);
  assert.equal(f.archive().review.links[0].localId,'workout:target');
  const [u]=(await f.host.getPending(ANCHOR)).undo;
  assert.ok((await f.host.applyReview(ANCHOR,{...u,confirmed:true,skipRelink:true})).ok);
  assert.equal((await f.host.linkNearby(ANCHOR)).count,0);
  assert.equal(JSON.stringify(f.getState()),before);
});
test('distant, missing, competing and revoked observations cannot auto-link',async()=>{
  for(const mode of ['distant','missing','duplicate','denied']){
    const f=fixture();
    if(mode!=='missing')f.getState().sessions[1].timestamp=new Date(NOW-(mode==='distant'?44:59)*MIN).toISOString();
    if(mode==='duplicate')f.getState().sessions.push({...f.getState().sessions[1],id:'duplicate'});
    await f.host.sync(true);
    if(mode==='denied')f.deny();
    await f.host.linkNearby(ANCHOR);
    assert.equal(f.archive().review.links.length,0);
  }
});

test('previous day matches only its own saved workout',async()=>{
  const f=fixture(),end=NOW-86400000-60*MIN;
  f.getState().sessions[0].timestamp=new Date(end+MIN).toISOString();
  const before=JSON.stringify(f.getState());
  f.batch.events=[event({kind:'other',sourceType:'58',start:end-60*MIN,end,modifiedAt:end})];
  await f.host.sync(true);
  assert.equal((await f.host.linkNearby(ANCHOR)).count,1);
  assert.equal(f.archive().review.links[0].localId,'workout:wrong-day');
  assert.equal(JSON.stringify(f.getState()),before);
});

test('delayed workout save matches unique attached cardio only with corroborating duration',async()=>{
 for(const minutes of [10,20]){
   const f=fixture(),row=f.getState().sessions[1];
   row.cardio=[{type:'esteira',minutes}];
   row.timestamp=new Date(NOW-MIN).toISOString();
   f.batch.events=[event({kind:'cardio',sourceType:'running',start:NOW-72*MIN,end:NOW-61*MIN})];
   await f.host.sync(true);
   assert.equal((await f.host.linkNearby(ANCHOR)).count,minutes===10?1:0);
 }
});
