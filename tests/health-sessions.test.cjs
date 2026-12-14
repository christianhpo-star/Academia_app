'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../health-sessions.js');
const M=60000,D=86400000,T=Date.parse('2026-12-13T12:00:00Z');
const row=(o={})=>({op:'upsert',origin:'com.example.health',recordId:'r1',sourceType:'STRENGTH_TRAINING',kind:'strength',start:T-60*M,end:T,modifiedAt:T,startOffset:-180,endOffset:-180,...o});
const batch=(events,readAt=T+M,o={})=>({status:'ok',windowStart:T-28*D,windowEnd:readAt,readAt,events,...o});
const stored=(events=[row()])=>H.applyBatch(undefined,batch(events)).items;
const local=(o={})=>({id:'local-1',kind:'strength',day:'2026-12-13',start:T-59*M,end:T-M,...o});
const action=(items,locals=[],links=[])=>H.reconcile(items,locals,links).decisions[0].action;
const link=(a,b)=>({origin:a.origin,recordId:a.recordId,localId:b.id,sourceType:a.sourceType,kind:a.kind,start:a.start,end:a.end,localKind:b.kind,localDay:b.day,localStart:b.start,localEnd:b.end});
test('new observation is separate, normalized, and preserves source and offsets',()=>{
 const items=stored([row({unneeded:123})]);assert.equal(items.length,1);assert.equal(items[0].end-items[0].start,60*M);assert.equal(items[0].origin,'com.example.health');assert.equal(items[0].startOffset,-180);assert.equal(items[0].unneeded,undefined);assert.equal(action(items),'import_observation');
});
test('same batch is idempotent; later unchanged read advances freshness but does not duplicate',()=>{
 const a=stored(),b=H.applyBatch(a,batch([row()]));assert.deepEqual(b.items,a);assert.equal(b.changed,0);
 const c=H.applyBatch(a,batch([row()],T+2*M));assert.equal(c.items.length,1);assert.equal(c.items[0].readAt,T+2*M);
});
test('newer source correction replaces only observation; input immutable',()=>{
 const a=stored(),before=structuredClone(a);const b=H.applyBatch(a,batch([row({end:T-M,modifiedAt:T+M})],T+2*M));assert.equal(b.items[0].end,T-M);assert.deepEqual(a,before);
});
test('stale read cannot overwrite or delete after a later successful reread',()=>{
 const a=H.applyBatch(stored(),batch([row()],T+4*M)).items;
 for(const e of [row({end:T-M,modifiedAt:T+M}),{op:'delete',origin:'com.example.health',recordId:'r1'}])assert.deepEqual(H.applyBatch(a,batch([e],T+2*M)).items,a);
});
test('older source revision cannot overwrite a newer one',()=>{
 const a=H.applyBatch(stored(),batch([row({end:T-M,modifiedAt:T+M})],T+2*M)).items;assert.deepEqual(H.applyBatch(a,batch([row()],T+3*M)).items,a);
});
test('same revision with different values fails atomically',()=>{
 const a=stored(),before=structuredClone(a);const b=H.applyBatch(a,batch([row({recordId:'r2'}),row({end:T-M})],T+2*M));assert.equal(b.error,'ambiguous_revision');assert.deepEqual(a,before);assert.equal(b.items,undefined);
});
test('denied, unavailable, partial, error and empty preserve data',()=>{
 const a=stored();for(const status of ['denied','unavailable','partial','error'])assert.deepEqual(H.applyBatch(a,{status}).items,a);assert.deepEqual(H.applyBatch(a,batch([],T+2*M)).items,a);
});
test('explicit source removal keeps minimal tombstone; source reappearance needs review',()=>{
 const a=stored(),l=local(),confirmed=link(a[0],l);const b=H.applyBatch(a,batch([{op:'delete',origin:a[0].origin,recordId:a[0].recordId}],T+2*M));assert.equal(b.items[0].status,'removed');assert.equal(b.items[0].start,undefined);assert.equal(H.reconcile(b.items,[l],[confirmed]).missingLinks[0].action,'review_missing_source');const c=H.applyBatch(b.items,batch([row({modifiedAt:T+3*M})],T+4*M));assert.equal(c.conflicts[0].reason,'removed_reappeared');assert.deepEqual(c.items,b.items);
});
test('invalid interval, future, invalid origin/offset, duplicate and outside window reject',()=>{
 for(const events of [[row({end:T-61*M})],[row({end:T+2*M})],[row({origin:'invalid'})],[row({startOffset:9999})],[row(),row()],[row({start:T-30*D,end:T-29*D})]])assert.equal(H.applyBatch(undefined,batch(events)).error,'invalid_batch');
});
test('same record ID from different origin is not silently fused',()=>{
 const items=stored([row(),row({origin:'com.example.other'})]);assert.equal(items.length,2);assert.ok(H.reconcile(items,[]).decisions.every(x=>x.action==='review_external_overlap'));
});
test('unique compatible mutual overlap suggests link, without modifying either input',()=>{
 const items=stored(),locals=[local()],before=structuredClone({items,locals});assert.equal(action(items,locals),'suggest_link');assert.deepEqual({items,locals},before);
});
test('legacy end-only and date-only are review-only; unknown offset conservative',()=>{
 const a=stored();assert.equal(action(a,[local({start:null})]),'review_match');assert.equal(action(a,[local({start:null,end:null})]),'review_match');assert.equal(action(stored([row({startOffset:null,endOffset:null})]),[local({start:null,end:null,day:'2026-12-12'})]),'review_match');
});
test('distinct nonoverlapping sessions stay separate',()=>assert.equal(action(stored(),[local({start:T+M,end:T+60*M})]),'import_observation'));
test('type conflict and generic classification need review',()=>{
 assert.equal(action(stored(),[local({kind:'martial_arts'})]),'review_overlap');assert.equal(action(stored([row({kind:'other'})]),[local({kind:'other'})]),'review_overlap');
});
test('partial overlap and multiple local candidates do not link automatically',()=>{
 assert.equal(action(stored(),[local({start:T-10*M,end:T+10*M})]),'review_match');assert.equal(action(stored(),[local(),local({id:'local-2'})]),'review_match');
});
test('mutual uniqueness prevents claiming one local session twice',()=>{
 const a=stored([row({start:T-60*M,end:T-30*M}),row({recordId:'r2',start:T-30*M,end:T})]);const x=H.reconcile(a,[local({start:T-60*M,end:T})]);assert.ok(x.decisions.every(d=>d.action==='review_match'));
});
test('explicit confirmed link remains linked; changes to either side require review',()=>{
 const a=stored(),b=local(),l=link(a[0],b);assert.equal(action(a,[b],[l]),'linked');assert.equal(action(a,[{...b,end:T}],[l]),'review_link');const corrected=H.applyBatch(a,batch([row({end:T-M,modifiedAt:T+M})],T+2*M)).items;assert.equal(action(corrected,[b],[l]),'review_link');
});
test('links cannot reuse a local ID, and invalid local dates fail closed',()=>{
 const a=stored(),b=local(),l=link(a[0],b);assert.equal(H.reconcile(a,[b],[l,{...l,recordId:'r2'}]).error,'invalid_reconciliation_inputs');assert.equal(H.reconcile(a,[local({day:'2026-12-32'})]).error,'invalid_reconciliation_inputs');
});
test('cross-midnight elapsed time uses instants, not day subtraction',()=>{
 const start=Date.parse('2026-12-13T02:30:00Z'),end=start+60*M;const a=stored([row({start,end})]);assert.equal(a[0].end-a[0].start,60*M);assert.equal(action(a,[local({day:'2026-12-12',start:start+M,end:end-M})]),'suggest_link');
});
test('legacy empty store and reordered object properties are valid; extra fields rejected',()=>{
 assert.equal(H.validItems(undefined),true);const a=stored();const reversed=Object.fromEntries(Object.entries(a[0]).reverse());assert.equal(H.validItems([reversed]),true);assert.equal(H.validItems([{...a[0],secret:'unexpected'}]),false);assert.equal(H.validItems([a[0],a[0]]),false);
});
