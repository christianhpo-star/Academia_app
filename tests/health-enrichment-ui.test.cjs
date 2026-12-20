'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const H=require('../health-sessions.js'),R=require('../health-session-review.js'),U=require('../health-enrichment-ui.js');
const T=Date.parse('2026-12-20T15:00:00Z'),M=60000,D=86400000,origin='com.sec.android.app.shealth';
const meal={origin,recordId:'synthetic-meal',start:T,end:T+M,modifiedAt:T+M,startOffset:-180,endOffset:-180,mealType:'lunch',name:'<synthetic food>',nutrients:{energyKcal:400,proteinG:20,carbsG:30,fatG:10,fiberG:null}};
const event={op:'upsert',origin,recordId:'synthetic-session',kind:'strength',sourceType:'strength',start:T-60*M,end:T,modifiedAt:T,startOffset:-180,endOffset:-180};
const items=H.applyBatch(undefined,{status:'ok',events:[event],readAt:T+M,windowStart:T-D,windowEnd:T+M}).items;
const locals=[{id:'workout:synthetic',kind:'strength',day:'2026-12-20',start:null,end:null}],d=R.review(items,locals,R.empty()).decisions[0],review=R.change(items,locals,R.empty(),{...d,action:'link',localId:locals[0].id,confirmed:true}).next;
const local={id:'manual',date:'2026-12-20',mealType:'lunch',time:'12:00',items:[{id:'i',label:'Manual',quantity:1,unit:'portion',grams:null,nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},source:null}]};
const settle=()=>new Promise(r=>setImmediate(r));
function fixture(){
  const map=new Map([['legacy','unchanged']]),state={nutrition:{entries:[local]}};
  let grants={status:'available',exercise:true,nutrition:true,distance:true,speed:true},readStatus='ok',writes=0;
  const plugin={status:async()=>({...grants}),read:async opt=>{
    if(readStatus!=='ok')return {status:readStatus};
    if(opt.kind==='nutrition')return {status:'ok',items:[meal],readAt:T+2*M,windowStart:T-D,windowEnd:T+2*M};
    return {...opt,status:'ok',rows:opt.kind==='distance'?[{origin,recordId:'d1',start:event.start,end:T,meters:6000}]:[{origin,recordId:'v1',time:T-M,metersPerSecond:2}]};
  },connect:async()=>{throw Error('not requested')}};
  const c=U.create({plugin,host:{getEnrichmentContext:async()=>({ok:true,items,locals,review})},storage:{get:k=>map.get(k)??null,set:(k,v)=>{assert.equal(k,U.KEY);writes++;map.set(k,v)}},exclusive:fn=>fn(),allowed:()=>true,today:()=>local.date,getState:()=>state,render(){},confirmAction:()=>true,now:()=>T});
  const click=(action,more={})=>c.handleAction({dataset:{cp4Action:'hc5-'+action,...more}});
  const attrs=html=>({hc5Index:html.match(/data-hc5-index="(\d+)"/)[1],hc5Version:html.match(/data-hc5-version="(\d+)"/)[1]});
  return {c,map,state,click,attrs,deny:()=>{grants.nutrition=false;grants.distance=false;grants.speed=false},partial:()=>readStatus='partial',complete:()=>readStatus='ok',writes:()=>writes};
}
test('central import stores sidecar only, compare and reverse without changing local diary',async()=>{
  const f=fixture(),before=JSON.stringify(f.state);assert.equal((await f.c.syncFromParent()).ok,true);
  let html=f.c.renderSettings();assert.match(html,/&lt;synthetic food&gt;/);assert.doesNotMatch(html,/synthetic-meal|synthetic-session/);assert.match(html,/Usar Samsung Health/);
  f.click('keep-external',f.attrs(html));await settle();html=f.c.renderSettings();assert.equal(JSON.parse(f.map.get(U.KEY)).choices[0].keep,'external');
  f.click('keep-local',f.attrs(html));await settle();assert.equal(JSON.parse(f.map.get(U.KEY)).choices[0].keep,'local');assert.equal(JSON.stringify(f.state),before);assert.equal(f.map.get('legacy'),'unchanged');
});
test('linked workout distance, speed and pace persist; partial read does not erase',async()=>{
  const f=fixture();f.click('consult');await settle();
  f.click('workout',f.attrs(f.c.renderSettings()));await settle();let html=f.c.renderSettings();assert.match(html,/6 km/);assert.match(html,/10:00 \/km/);assert.match(html,/Velocidade média das amostras/);
  const before=JSON.parse(f.map.get(U.KEY)).workouts[0].summary;f.partial();f.click('workout',f.attrs(html));await settle();assert.deepEqual(JSON.parse(f.map.get(U.KEY)).workouts[0].summary,before);
  f.c.invalidate();f.deny();f.click('consult');await settle();html=f.c.renderSettings();assert.doesNotMatch(html,/6 km|10:00|synthetic food/);
});
test('partial nutrition and active draft prevent writes and keep previous archive',async()=>{
  const f=fixture();await f.c.syncFromParent();const before=f.map.get(U.KEY),w=f.writes();f.partial();assert.equal((await f.c.syncFromParent()).status,'partial');assert.equal(f.writes(),w);assert.equal(f.map.get(U.KEY),before);f.complete();f.state.nutrition.draft={entry:{}};assert.equal((await f.c.syncFromParent()).status,'blocked');assert.equal(f.map.get(U.KEY),before);
});
test('optional enrichment initialization failure keeps the established sessions UI',()=>{
  const parent=require('../health-session-ui.js');
  const mock={Capacitor:{getPlatform:()=> 'android',isPluginAvailable:()=>true,Plugins:{ForjaHealthEnrichment:{}}},ForjaHealthSessionHost:{webLock:()=>async fn=>fn(),installHost:()=>({invalidate(){}})},ForjaHealthSessionsBridge:{},ForjaHealthEnrichmentUI:{create(){throw Error('synthetic extension failure')}},localStorage:{getItem(){return null}},document:{addEventListener(){},querySelectorAll(){return []}},addEventListener(){}};
  const prev=Object.fromEntries(Object.keys(mock).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try{
    for(const [k,v] of Object.entries(mock))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
    const ui=parent.install({today:()=>local.date,allowed:()=>true,getState:()=>({}),render(){},notify(){},confirmAction:()=>true,saveFile(){}});
    assert.ok(ui);assert.match(ui.renderSettings(),/Sincronizar sessões/);
  }finally{for(const [k,v] of Object.entries(prev))if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}
});
test('diary renders effective source once and reverses safely after a local edit',async()=>{
  const N=require('../nutrition.js');require('../nutrition-catalog.js');const UI=require('../nutrition-ui.js');
  const f=fixture(),a=N.archive();a.entries=f.state.nutrition.entries;
  const prev=global.ForjaHealthSessionUI;global.ForjaHealthSessionUI={get:()=>f.c};
  try{
    await f.c.syncFromParent();
    const before=JSON.stringify(a);
    assert.equal(UI.diaryView(a,local.date).totals.totals.energyKcal,null);
    f.click('keep-external',f.attrs(f.c.renderSettings()));await settle();
    assert.equal(UI.importedMatches(a,'synthetic food').length,1);const v=UI.diaryView(a,local.date);assert.equal(v.totals.totals.energyKcal,400);assert.equal(v.totals.mealsRecorded,1);assert.equal(v.totals.totals.fiberG,null);
    const html=UI.render({archive:a,date:local.date});assert.match(html,/Samsung Health/);assert.doesNotMatch(html,/<synthetic food>|synthetic-meal|data-nd="edit"/);
    assert.equal(JSON.stringify(a),before);
    a.entries=[{...local,notes:'edited'}];assert.equal(UI.diaryView(a,local.date).pending,1);assert.equal(UI.diaryView(a,local.date).external.length,0);
    f.c.invalidate();assert.equal(UI.diaryView(a,local.date).pending,0);
  }finally{global.ForjaHealthSessionUI=prev;}
});
test('large external meal totals stay distinct from serving limits and date filters',()=>{
  const UI=require('../nutrition-ui.js');
  const x={date:local.date,nutrients:{energyKcal:1400,carbsG:160,fiberG:null,proteinG:0,fatG:null}};
  const t=UI.diaryTotals([],local.date,[x,{...x,date:'2026-12-19'}]);
  assert.equal(t.totals.carbsG,160);assert.equal(t.totals.energyKcal,1400);assert.equal(t.totals.proteinG,0);assert.equal(t.totals.fatG,null);
});
test('history metrics apply only to matching date and linked workout and disappear on invalidate',async()=>{
  const f=fixture();f.click('consult');await settle();f.click('workout',f.attrs(f.c.renderSettings()));await settle();
  assert.match(f.c.historyMetrics(locals[0].id,local.date),/10:00/);
  assert.equal(f.c.historyMetrics(locals[0].id,'2026-12-19'),'');f.c.invalidate();assert.equal(f.c.historyMetrics(locals[0].id,local.date),'');
});
