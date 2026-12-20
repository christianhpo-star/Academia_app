'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../health-import.js');
const day='2026-12-13',prev='2026-12-12',at=Date.parse(day+'T12:00:00Z');
const r=(date,id,value)=>({date,recordId:id,origin:'com.example.health',measuredAt:Date.parse(date+'T10:00:00Z'),value});
const batch=(kind,rows,epochMillis=at)=>({status:'ok',kind,day,epochMillis,rows});
const empty=()=>({weights:[],nutrition:{settings:{targets:[{synthetic:true}]}}});
test('weight selects latest daily observation and never mutates original',()=>{
 const s=empty(),before=structuredClone(s);
 const out=H.applyMetricBatch(s,batch('weight',[r(day,'old',81),{...r(day,'new',80),measuredAt:at-1}]),day);
 assert.equal(out.weights.length,1);assert.equal(out.weights[0].weight,80);assert.equal(H.validConnectedWeights(out.weights),true);assert.deepEqual(s,before);
});
test('manual and legacy same-day records remain; other dates import',()=>{
 const s={weights:[{id:'manual',date:day,weight:82}]};
 const b=H.applyMetricBatch(s,batch('weight',[r(day,'w',80),r(prev,'p',81)]),day);
 assert.deepEqual(b.weights[0],s.weights[0]);assert.equal(b.weights.length,2);assert.equal(b.conflicts.length,1);
});
test('newer corrected weight allowed; stale and empty reads retain previous observation',()=>{
 const a=H.applyMetricBatch(empty(),batch('weight',[r(day,'w',80)]),day);
 const b=H.applyMetricBatch(a,batch('weight',[r(day,'w',79)],at+1),day);
 assert.equal(b.weights[0].weight,79);
 assert.deepEqual(H.applyMetricBatch(b,batch('weight',[r(day,'w',88)],at),day).weights,b.weights);
 assert.deepEqual(H.applyMetricBatch(b,batch('weight',[],at+3),day).weights,b.weights);
});
test('fat and basal preserve independent origins; legacy and roundtrip merge',()=>{
 const a=H.applyMetricBatch(empty(),batch('bodyFat',[r(day,'fat',22.3)]),day);
 const b=H.applyMetricBatch(a,batch('basal',[{...r(day,'basal',1750),origin:'com.example.other'}]),day);
 assert.deepEqual(b.healthReadings.map(x=>x.kind),['bodyFat','basal']);
 assert.equal(H.validMetrics(undefined),true);
 assert.equal(H.validMetrics(JSON.parse(JSON.stringify(b.healthReadings))),true);
 assert.deepEqual(H.mergeMetrics(b.healthReadings,a.healthReadings),b.healthReadings);
 assert.deepEqual(H.mergeMetrics(undefined,b.healthReadings),b.healthReadings);
 assert.equal(H.validMetrics([...b.healthReadings,b.healthReadings[0]]),false);
});
test('sleep selects principal session rather than summing overlaps; partial stage coverage is unknown',()=>{
 const stage={awake:3600000,light:3*3600000,deep:2*3600000,rem:2*3600000,sleeping:0,unknown:0};
 const full={...r(day,'night',null),start:at-10*3600000,stages:stage};
 const short={...full,recordId:'nap',start:full.measuredAt-3600000,stages:{awake:0,light:3600000,deep:0,rem:0,sleeping:0,unknown:0}};
 const x=H.applyMetricBatch(empty(),batch('sleep',[short,full]),day);
 assert.equal(x.healthReadings[0].recordId,'night');assert.equal(H.sleepSummary(x.healthReadings[0]).sleepMinutes,420);
 const partial=H.applyMetricBatch(empty(),batch('sleep',[{...full,stages:{...stage,light:0}}]),day);
 assert.equal(H.sleepSummary(partial.healthReadings[0]).sleepMinutes,null);
 assert.equal(H.sleepSummary(partial.healthReadings[0]).sessionMinutes,480);
});
test('malformed data, unapproved type, future and duplicates fail atomically',()=>{
 const s=empty(),before=structuredClone(s);
 for(const b of [batch('weight',[r(day,'w',-1)]),batch('weight',[r('2026-12-14','w',80)]),batch('weight',[r(day,'w',80),r(day,'w',81)]),
   {...batch('weight',[]),day:prev},{status:'denied'},batch('heartRate',[]),batch('weight',[{...r(day,'x',80),measuredAt:at+1}])])
  assert.ok(H.applyMetricBatch(s,b,day).error);
 assert.deepEqual(s,before);
});

test('rejects mislabeled local dates in a fresh batch but keeps archived dates on restore',()=>{
 const bad={...r(day,'wrong',80),measuredAt:Date.parse(prev+'T12:00:00Z')};
 assert.ok(H.applyMetricBatch(empty(),batch('weight',[bad]),day).error);
 const saved=H.applyMetricBatch(empty(),batch('bodyFat',[r(day,'fat',20)]),day).healthReadings;
 assert.equal(H.validMetrics(saved),true);
});
