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
function fixture(options={}){
  const map=new Map([['legacy','unchanged']]),state={nutrition:{entries:[local]}};
  let grants={status:'available',exercise:true,nutrition:true,distance:true,speed:true},readStatus='ok',writes=0;
  const plugin={status:async()=>({...grants}),read:async opt=>{
    if(readStatus!=='ok')return {status:readStatus};
    if(opt.kind==='nutrition')return {status:'ok',items:[meal],readAt:T+2*M,windowStart:T-D,windowEnd:T+2*M};
    return {...opt,status:'ok',rows:opt.kind==='distance'?[{origin,recordId:'d1',start:event.start,end:T,meters:6000}]:[{origin,recordId:'v1',time:T-M,metersPerSecond:2}]};
  },connect:async()=>{throw Error('not requested')}};
  const c=U.create({plugin,host:{getEnrichmentContext:async()=>({ok:true,items,locals,review})},storage:{get:k=>map.get(k)??null,set:(k,v)=>{assert.equal(k,U.KEY);writes++;map.set(k,v)}},exclusive:fn=>fn(),allowed:()=>true,today:()=>local.date,getState:()=>state,render(){},confirmAction:()=>true,now:()=>T,...options});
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
test('HC5 backup round trip, idempotent restore, conflicting version and permission denial',async()=>{
  let raw;const f=fixture({saveFile:async(name,text)=>{raw=text;return true;}});
  await f.c.syncFromParent();f.click('keep-external',f.attrs(f.c.renderSettings()));await settle();
  f.click('backup');await settle();assert.equal(JSON.parse(raw).type,'forja-hc5');
  const dest=fixture(),restore=async text=>{dest.c.handleFile({files:[{size:text.length,text:async()=>text}]});await settle();};
  const orphan=JSON.parse(raw);orphan.archive.choices[0].key='unknown';
  await restore(JSON.stringify(orphan));assert.equal(dest.writes(),0);assert.match(dest.c.renderSettings(),/incompatível/);
  await restore(raw);assert.equal(dest.map.get(U.KEY),f.map.get(U.KEY));assert.equal(dest.writes(),1);
  await restore(raw);assert.equal(dest.writes(),1);
  await restore(raw.replace('synthetic food','changed food'));assert.equal(dest.writes(),1);assert.match(dest.c.renderSettings(),/divergente/);
  await restore('{"type":"invalid"}');assert.equal(dest.writes(),1);
  dest.deny();await restore(raw);assert.match(dest.c.renderSettings(),/Permissão necessária/);assert.equal(dest.map.get('legacy'),'unchanged');
});
test('Muay Thai history uses the exact namespace and day and preserves declared duration',()=>{
  const m=require('../muay.js'),prev=global.ForjaHealthSessionUI;
  try{
    global.ForjaHealthSessionUI={get:()=>({historyMetrics:(id,day)=>id==='muay:m1'&&day===local.date?'<p>Sensor 45 min</p>':''})};
    const s={id:'m1',day:local.date,duration:50,activities:[],kind:'aula',place:'academia'};
    const html=m.historySection([s]);assert.match(html,/Sensor 45 min/);assert.match(html,/50 min/);
    assert.doesNotMatch(m.historySection([{...s,id:'m2'}]),/Sensor/);
  }finally{global.ForjaHealthSessionUI=prev;}
});
test('multi-match UI selects by version and indices without exposing IDs',async()=>{
  const f=fixture();f.state.nutrition.entries.push({...local,id:'second-private'});
  await f.c.syncFromParent();const html=f.c.renderSettings();
  assert.match(html,/Confirmar seleção/);assert.doesNotMatch(html,/second-private/);
  f.c.handleAction({dataset:{cp4Action:'hc5-group',...f.attrs(html)},closest:()=>({querySelectorAll:()=>[{dataset:{choice:'external'},value:'0'}]})});
  await settle();const p=f.c.diaryProjection(f.state.nutrition.entries);
  assert.equal(p.external.length,1);assert.equal(p.localEntries.length,0);assert.equal(f.state.nutrition.entries.length,2);
});
for(const exercise of [true,false])test('exercise='+exercise+': dailyEnergySummary reads and deduplicates daily activeCalories even without linked workouts today',async()=>{
  const map=new Map(),state={nutrition:{entries:[]}};
  const plugin={status:async()=>({status:'available',exercise,nutrition:exercise,activeCalories:true}),read:async opt=>{
    if(opt.kind==='nutrition')return {status:'ok',items:[],readAt:T,windowStart:T-D,windowEnd:T};
    if(opt.kind==='activeCalories')return {status:'ok',kind:'activeCalories',rows:[{origin,recordId:'ac1',start:T-2*M,end:T-M,kcal:180},{origin,recordId:'ac1',start:T-2*M,end:T-M,kcal:180},{origin,recordId:'ac2',start:T-M,end:T,kcal:125.4}]};
    return {status:'ok',rows:[]};
  },connect:async()=>{throw Error('not requested')}};
  const c=U.create({plugin,host:{getEnrichmentContext:async()=>({ok:true,items:[],locals:[],review:R.empty()})},storage:{get:k=>map.get(k)??null,set:(k,v)=>map.set(k,v)},exclusive:fn=>fn(),allowed:()=>true,today:()=>'2026-12-20',getState:()=>state,render(){},confirmAction:()=>true,now:()=>T});
  await c.syncFromParent();
  const s=c.dailyEnergySummary('2026-12-20');
  assert.equal(s.totalKcal,305.4);
  assert.equal(s.items.length,1);
  assert.match(s.items[0].label,/Atividade diária/);
});

test('one selected read request, partial grant and no automatic retry',async()=>{
  const calls=[];
  const plugin={connectSelected:async selected=>{calls.push(selected);return {status:'available'};},
    status:async()=>({status:'available',steps:false,activeCalories:true})};
  const {c}=fixture({plugin});
  assert.doesNotMatch(c.permissionPicker(),/ checked/);
  const choices=['steps','activeCalories'].map(healthRead=>({dataset:{healthRead}}));
  c.handleAction({dataset:{cp4Action:'hc5-selected'},closest:()=>({querySelectorAll:()=>choices})});
  await settle();
  assert.deepEqual(calls,[{steps:true,activeCalories:true}]);
  assert.match(c.renderSettings(),/1 de 2 permitidos/);
  assert.doesNotMatch(c.permissionPicker(),/data-health-read="activeCalories"/);
  assert.match(c.permissionPicker(),/data-health-read="steps"/);
});

test('daily platform total accepts phone data independently of Samsung sessions',async()=>{
  const calls=[];
  const plugin={status:async()=>({status:'available',activeCalories:true,exercise:false,nutrition:false}),
    read:async opt=>{calls.push(opt);return {status:'ok',totalKcal:153.2,rows:[{kcal:200}]};}};
  const {c}=fixture({plugin});
  await c.syncFromParent();
  assert.equal(calls.length,1);
  assert.equal(calls[0].origin,undefined);
  const summary=c.dailyEnergySummary(local.date);
  assert.equal(summary.totalKcal,153.2);
  assert.match(summary.items[0].label,/Health Connect/);
  c.invalidate();
  assert.equal(c.dailyEnergySummary(local.date),null);
});

test('watch total is separate from active energy and never assigned to an ambiguous interval',async()=>{
  const watch={origin,start:event.start,end:event.end,kcal:432};
  let rows=[watch];
  const plugin={status:async()=>({status:'available',exercise:true,totalCalories:true,activeCalories:true}),
    read:async opt=>opt.kind==='totalCalories'?{status:'ok',origin,rows}:{status:'ok',totalKcal:123}};
  const {c}=fixture({plugin,host:{getEnrichmentContext:async()=>({ok:true,items,locals:[],review:R.empty()})}});
  await c.syncFromParent();
  assert.match(c.renderTrainingTotals(local.date),/432 kcal/);
  assert.equal(c.dailyEnergySummary(local.date).totalKcal,123);
  rows=[watch,watch];
  await c.syncFromParent();
  assert.equal(c.renderTrainingTotals(local.date),'');
});

test('daily total includes activity once, watch disclosure starts closed',async()=>{
  const plugin={status:async()=>({status:'available',exercise:true,totalCalories:true,activeCalories:true}),
    read:async opt=>opt.aggregateDay?{status:'ok',totalKcal:2100}:opt.kind==='activeCalories'?{status:'ok',totalKcal:300}:
      {status:'ok',origin,rows:[{origin,start:event.start,end:event.end,kcal:432}]}};
  const {c}=fixture({plugin});
  await c.syncFromParent();
  const summary=c.dailyEnergySummary(local.date);
  assert.equal(summary.totalKcal,2100);
  assert.equal(summary.activeKcal,300);
  assert.ok(Number.isFinite(summary.readAt));
  assert.equal(summary.fullDay,true);
  assert.match(c.renderTrainingTotals(local.date),/^<details [^>]*><summary>.*60 min/);
  assert.doesNotMatch(c.renderTrainingTotals(local.date),/<details[^>]* open/);
  assert.match(c.historyMetrics(locals[0].id,local.date),/432 kcal/);
});

test('linked workout exposes elapsed time, watch energy and sampled heart rate together',async()=>{
  const plugin={status:async()=>({status:'available',exercise:true,totalCalories:true,heartRate:true}),
    read:async opt=>opt.aggregateDay?{status:'ok',totalKcal:1900}:opt.kind==='heartRate'?
      {...opt,status:'ok',rows:[{origin,recordId:'pulse',time:event.start+M,bpm:124},{origin,recordId:'pulse',time:event.start+2*M,bpm:142}]}:
      {status:'ok',origin,rows:[{origin,start:event.start,end:event.end,kcal:401}]}};
  const {c}=fixture({plugin});
  await c.syncFromParent();
  const html=c.historyMetrics(locals[0].id,local.date);
  for(const label of ['60 min','401 kcal','133 bpm','142 bpm'])assert.ok(html.includes(label),label);
  assert.deepEqual(c.sessionSummary(locals[0].id,local.date),{minutes:60,bpm:133,kcal:401});
  assert.equal(c.sessionSummary(locals[0].id,'2026-12-19'),null);
  const cards=[];
  c.renderTrainingTotals(local.date,()=>'',row=>{cards.push(row);return 'metrics';});
  assert.equal(cards[0].sessions,1);
  assert.equal(cards[1].bpm,133);
  assert.equal(cards[1].id,locals[0].id);
  c.invalidate();
  assert.equal(c.sessionSummary(locals[0].id,local.date),null);
});

test('Sunday calories enrich history without leaking into Monday or the new week',async()=>{
  const reads=[],plugin={status:async()=>({status:'available',exercise:true,totalCalories:true}),
    read:async opt=>{reads.push(opt);return opt.aggregateDay?{status:'ok',totalKcal:1900}:
      {status:'ok',origin,rows:[{origin,start:event.start,end:event.end,kcal:401}]}}};
  const {c}=fixture({plugin,today:()=> '2026-12-21',now:()=>T+D});
  await c.syncFromParent();
  assert.ok(reads.some(r=>r.sessionHistory));
  assert.equal(c.sessionSummary(locals[0].id,local.date).kcal,401);
  assert.deepEqual(c.weeklyEnergy({window:{start:T-D,end:T+1}}),{count:1,kcal:401});
  assert.deepEqual(c.weeklyEnergy({window:{start:T+1,end:T+D}}),{count:0,kcal:null});
  assert.equal(c.renderTrainingTotals('2026-12-21'),'');
});

test('share preview reads only selected duration and loses access on invalidation',async()=>{
 let history=true;
 const {c}=fixture({allowed:()=>history,canViewShareDuration:(id,day)=>id===locals[0].id&&day===local.date});
 await c.syncFromParent();
 history=false;
 assert.deepEqual(c.sessionSummary(locals[0].id,local.date),{minutes:60});
 assert.equal(c.sessionSummary('workout:another',local.date),null);
 assert.equal(c.sessionSummary(locals[0].id,'2026-11-19'),null);
 assert.equal(c.historyMetrics(locals[0].id,local.date),'');
 c.invalidate();
 assert.equal(c.sessionSummary(locals[0].id,local.date),null);
});
