'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),create=require('../native/android-1.0.1/forja-health-metrics.js');
const day='2026-12-13',grants={status:'available',weight:true,bodyFat:false,basal:true,sleep:false};
const batch=kind=>({status:'ok',kind,day,epochMillis:Date.parse(day+'T15:00:00Z'),rows:[]});
function setup(plugin,commit=()=>({received:1,conflicts:[]})){
 const calls=[];const controller=create(plugin).attach({today:()=>day,blocked:()=>false,commit:b=>{calls.push(b.kind);return commit(b);},onUpdate(){}});
 return {controller,calls};
}
test('automatic refresh never requests permission and denied types do not block others',async()=>{
 let prompted=0,reads=[];const s=setup({connect:async()=>{prompted++;return grants;},status:async()=>grants,readMetric:async({kind})=>{reads.push(kind);return batch(kind);}});
 assert.equal(await s.controller.refresh({force:true}),true);assert.equal(prompted,0);
 assert.deepEqual(reads,['weight','basal']);assert.deepEqual(s.calls,reads);assert.equal(s.controller.getStates().sleep,'denied');
});
test('explicit permission allows partial grants; permission revoked during reading prevents commit',async()=>{
 let prompted=0,first=true;const s=setup({connect:async()=>{prompted++;return grants;},status:async()=>({...grants,weight:false}),readMetric:async({kind})=>batch(kind)});
 assert.equal(await s.controller.refresh({force:true,interactive:true}),true);assert.equal(prompted,1);assert.deepEqual(s.calls,['basal']);
 assert.equal(s.controller.getStates().weight,'denied');
});
test('malformed type, failure and conflicts are not successful records',async()=>{
 const s=setup({status:async()=>grants,readMetric:async({kind})=>kind==='weight'?batch('sleep'):batch(kind)},()=>({error:'storage'}));
 assert.equal(await s.controller.refresh({force:true}),false);assert.deepEqual(s.calls,['basal']);assert.equal(s.controller.getStates().weight,'error');assert.equal(s.controller.getStates().basal,'error');
});
test('simultaneous refresh is ignored and missing plugin does not read',async()=>{
 let finish;const s=setup({status:async()=>grants,readMetric:({kind})=>kind==='weight'?new Promise(r=>{finish=r;}):Promise.resolve(batch(kind))});
 const pending=s.controller.refresh({force:true});await Promise.resolve();assert.equal(await s.controller.refresh({force:true}),false);finish(batch('weight'));assert.equal(await pending,true);
 const missing=setup(null);assert.equal(await missing.controller.refresh({force:true}),false);assert.equal(missing.controller.getStates().sleep,'unavailable');
});
