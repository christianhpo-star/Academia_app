'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../activity.js'),create=require('../native/android-1.0.1/forja-health.js');
const day='2026-12-13',yesterday='2026-12-12',epochMillis=Date.parse(day+'T12:00:00Z');
const batch=(rows=[])=>({status:'ok',day,epochMillis,rows});
function setup(plugin,initial=[],fail=false){
 let rows=initial,commits=0,updates=0;
 const controller=create(plugin,A).attach({today:()=>day,blocked:()=>false,getRows:()=>rows,commit:next=>{commits++;if(fail)return false;rows=next;return true;},onUpdate:()=>updates++});
 return {controller,rows:()=>rows,commits:()=>commits,updates:()=>updates};
}
test('automatic refresh never requests permission; empty and denied preserve local data',async()=>{
 const manual=A.upsertSteps([],day,5000).items;let prompted=0;
 const s=setup({connect:async()=>{prompted++;return {status:'granted'};},readSteps:async()=>({status:'denied'})},manual);
 assert.equal(await s.controller.refresh({force:true}),false);assert.equal(prompted,0);assert.equal(s.commits(),0);assert.equal(s.controller.getStatus(),'denied');
 assert.match(s.controller.widget('home'),/Registro manual preservado/);assert.match(s.controller.widget('home'),/Conectar/);
});
test('explicit permission and aggregate commit; missing data does not erase a saved zero',async()=>{
 let prompted=0,rows=[{date:day,steps:0,closedWindow:false},{date:yesterday,steps:7000,closedWindow:true}];
 const s=setup({connect:async()=>{prompted++;return {status:'granted'};},readSteps:async()=>batch(rows)});
 assert.equal(await s.controller.refresh({interactive:true,force:true}),true);assert.equal(prompted,1);assert.equal(s.rows().length,2);assert.match(s.controller.widget('home'),/0 passos/);
 rows=[];assert.equal(await s.controller.refresh({force:true}),true);assert.equal(s.rows().length,2);assert.equal(s.commits(),1);assert.match(s.controller.widget('home'),/desatualizado/);
});
test('manual conflict needs explicit selection and a fresh permission check',async()=>{
 const manual=A.upsertSteps([],day,5000).items;let grant=true;
 const s=setup({readSteps:async()=>batch([{date:day,steps:7000,closedWindow:false}]),status:async()=>({status:grant?'granted':'denied'})},manual);
 await s.controller.refresh({force:true});assert.equal(s.rows()[0].steps,5000);assert.match(s.controller.widget('settings'),/Usar total do Health Connect/);
 grant=false;assert.equal(await s.controller.choose(day),false);assert.equal(s.rows()[0].steps,5000);
 grant=true;await s.controller.refresh({force:true});assert.equal(await s.controller.choose(day),true);assert.equal(s.rows()[0].steps,7000);
});
test('failed storage never reports a successful synchronization',async()=>{
 const s=setup({readSteps:async()=>batch([{date:day,steps:7000,closedWindow:false}])},[],true);
 assert.equal(await s.controller.refresh({force:true}),false);assert.equal(s.controller.getStatus(),'error');assert.deepEqual(s.rows(),[]);
});
test('parallel refresh is ignored and an unavailable bridge never reads',async()=>{
 let release;const s=setup({readSteps:()=>new Promise(r=>{release=r;})});const p=s.controller.refresh({force:true});
 assert.equal(await s.controller.refresh({force:true}),false);release(batch());assert.equal(await p,true);
 const missing=setup(null);assert.equal(await missing.controller.refresh({force:true}),false);assert.equal(missing.controller.getStatus(),'unavailable');
});
