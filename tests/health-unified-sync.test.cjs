'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const UI=require('../health-session-ui.js');
const settle=()=>new Promise(r=>setImmediate(r));
function fixture(overrides={}){
  const calls=[];let step='checking',states={weight:'checking',bodyFat:'checking',basal:'checking',sleep:'checking'},day='2026-12-14';
  const steps={getStatus:()=>step,refresh:async options=>{calls.push(['steps',options]);step='denied';return false;}};
  const metrics={getStates:()=>({...states}),refresh:async options=>{calls.push(['metrics',options]);states={weight:'conflict',bodyFat:'denied',basal:'error',sleep:'empty'};return true;}};
  const host={sync:async c=>{calls.push(['sessions',c]);return {ok:false,status:'partial'};},getPending:async()=>({ok:true,decisions:[{kind:'cardio',candidates:[],canIgnore:true}],undo:[]}),getWeekly:async()=>({ok:true,summary:{}}),invalidate(){}};
  const ui=UI.create({host,steps,metrics,today:()=>day,allowed:()=>true,render(){},notify(){},confirmAction(){throw Error('unexpected prompt')},saveFile(){},...overrides});
  return {ui,calls,click:()=>ui.handleAction({dataset:{cp4Action:'hc3-sync'}}),setDay:v=>day=v};
}
test('unifies independent authorized reads, reports partial and preserves review',async()=>{
  const f=fixture();assert.match(f.ui.renderSettings(),/Sincronizar agora/);
  f.click();f.click();await settle();
  assert.deepEqual(f.calls,[['steps',{interactive:false,force:true}],['metrics',{interactive:false,force:true}],['sessions',true]]);
  const html=f.ui.renderSettings();
  assert.match(html,/data-state="failed"><summary aria-label="Peso e medidas/);
  assert.match(html,/Passos<\/span><strong>Sem permissão/);
  assert.match(html,/Peso<\/span><strong>Registro manual preservado/);
  assert.match(html,/Gordura corporal<\/span><strong>Sem permissão/);
  assert.match(html,/Metabolismo basal<\/span><strong>Falha na leitura/);
  assert.match(html,/Sono<\/span><strong>Sem novos dados/);
  assert.match(html,/Sessões de treino<\/span><strong>Leitura incompleta/);
  assert.match(html,/Histórico de vínculos/);assert.match(html,/anteriormente salvas preservadas/);
  f.ui.invalidate();assert.doesNotMatch(f.ui.renderSettings(),/Resultado por fonte|sessões para revisar/);
});
test('busy or skipped bridges cannot turn old successful states into fresh success',async()=>{
  const f=fixture({steps:{getStatus:()=> 'ok',refresh:async()=>false},metrics:{getStates:()=>({weight:'ok',bodyFat:'empty',basal:'conflict',sleep:'ok'}),refresh:async()=>false}});
  f.click();await settle();const html=f.ui.renderSettings();
  assert.equal((html.match(/data-state="waiting"/g)||[]).length,3);
  assert.doesNotMatch(html,/data-state="received"/);
  assert.match(html,/Passos. Atualização não confirmada/);
});
test('a thrown steps bridge does not prevent other independent reads',async()=>{
  const f=fixture({steps:{getStatus:()=> 'checking',refresh:async()=>{throw Error('synthetic failure')}}});
  f.click();await settle();assert.deepEqual(f.calls.map(c=>c[0]),['metrics','sessions']);assert.match(f.ui.renderSettings(),/Passos<\/span><strong>Falha na leitura/);
});
test('invalidation stops later sources and keeps report private',async()=>{
  let finish;const f=fixture({steps:{getStatus:()=> 'checking',refresh:()=>new Promise(r=>finish=r)}});
  f.click();f.ui.invalidate();finish(true);await settle();assert.deepEqual(f.calls,[]);assert.doesNotMatch(f.ui.renderSettings(),/Resultado por fonte|Leitura concluída/);
});
test('civil day change stops later sources and avoids success status',async()=>{
  let finish;const f=fixture({steps:{getStatus:()=> 'checking',refresh:()=>new Promise(r=>finish=r)}});
  f.click();f.setDay('2026-12-15');finish(true);await settle();assert.deepEqual(f.calls,[]);assert.doesNotMatch(f.ui.renderSettings(),/Resultado por fonte|Leitura concluída/);
});
test('absent metric adapter preserves existing sessions-only flow',async()=>{
  const f=fixture({metrics:null});assert.match(f.ui.renderSettings(),/Sincronizar sessões/);f.click();await settle();assert.deepEqual(f.calls,[['sessions',true]]);
});
test('successful sessions report does not claim complete coverage',async()=>{
  const f=fixture({host:{sync:async()=>({ok:true,received:0}),getPending:async()=>({ok:true,decisions:[],undo:[]}),getWeekly:async()=>({ok:true,summary:{}}),invalidate(){}}});
  f.click();await settle();const html=f.ui.renderSettings();assert.match(html,/Última tentativa/);assert.match(html,/Sessões de treino<\/span><strong>Leitura concluída/);assert.match(html,/Período: últimos 28 dias/);assert.doesNotMatch(html,/treino zero|sem treino/i);
});
test('autoSync runs once, respects cooldown, and supports force refresh',async()=>{
  const f=fixture();
  await f.ui.autoSync();await settle();
  assert.equal(f.calls.length,3);
  const skipped=await f.ui.autoSync();
  assert.equal(skipped.status,'recent');
  assert.equal(f.calls.length,3);
  await f.ui.autoSync(true);await settle();
  assert.equal(f.calls.length,6);
});
test('autoSync skips when not in unified mode',async()=>{
  const f=fixture({metrics:null});
  const res=await f.ui.autoSync();
  assert.equal(res.status,'skipped');
  assert.equal(f.calls.length,0);
});
test('isStepsAutoConnected mirrors live Health Connect status',()=>{
  assert.equal(fixture({steps:{getStatus:()=>'ok',refresh:async()=>true}}).ui.isStepsAutoConnected(),true);
  assert.equal(fixture({steps:{getStatus:()=>'empty',refresh:async()=>true}}).ui.isStepsAutoConnected(),true);
  assert.equal(fixture({steps:{getStatus:()=>'denied',refresh:async()=>false}}).ui.isStepsAutoConnected(),false);
  assert.equal(fixture({steps:{getStatus:()=>'unavailable',refresh:async()=>false}}).ui.isStepsAutoConnected(),false);
  assert.equal(fixture({steps:null}).ui.isStepsAutoConnected(),false);
});
test('dailyEnergySummary and renderDailyEnergy delegate cleanly and fail closed when absent',()=>{
  const f=fixture();
  assert.equal(f.ui.dailyEnergySummary('2026-12-14'),null);
  assert.equal(f.ui.renderDailyEnergy('2026-12-14'),'');
  const enriched=fixture({enrichment:{
    diaryProjection:()=>null,historyMetrics:()=>'',renderSettings:()=>'',handleAction:()=>false,handleFile:()=>false,invalidate(){},syncFromParent:async()=>({ok:true}),isBusy:()=>false,
    dailyEnergySummary:d=>({day:d,totalKcal:790,items:[{id:'workout:1',label:'Musculação',kcal:310,minutes:55},{id:'muay:2',label:'Muay Thai',kcal:480,minutes:52}]}),
    renderDailyEnergy:()=>'<details class="home-energy-sessions"><summary>Gasto por sessão</summary></details>'
  }});
  assert.equal(enriched.ui.dailyEnergySummary('2026-12-14').totalKcal,790);
  assert.match(enriched.ui.renderDailyEnergy('2026-12-14'),/Gasto por sessão/);
});

test('discarded health data can refresh immediately on return, then cooldown resumes',async()=>{
  const f=fixture();
  await f.ui.autoSync();
  f.ui.invalidate();
  await f.ui.autoSync();
  assert.equal(f.calls.length,6);
  assert.equal((await f.ui.autoSync()).status,'recent');
});

test('returning while automatic sync is paused does not start any reads',async()=>{
  const original=globalThis.localStorage;
  try{
    globalThis.localStorage={getItem:()=> '0'};
    const f=fixture();
    f.ui.invalidate();
    assert.equal((await f.ui.autoSync()).status,'disabled');
    assert.equal(f.calls.length,0);
  }finally{if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});

test('cold start syncs without pageshow and does not repeat an existing sync',async()=>{
  const f=fixture();
  await f.ui.syncOnLaunch();
  assert.equal(f.calls.length,3);
  await f.ui.syncOnLaunch();
  await f.ui.autoSync();
  assert.equal(f.calls.length,3);
});
test('blocked launch reads calories once when the screen becomes available',async()=>{
  let visible=false,reads=0;
  const f=fixture({allowed:()=>visible,enrichment:{
    async refreshEnergy(){reads++;},dailyEnergySummary:()=>({totalKcal:410}),
    async syncFromParent(){return {ok:true};}
  }});
  await f.ui.syncOnLaunch();
  assert.equal(reads,0);
  visible=true;
  await f.ui.resumePending();
  await f.ui.resumePending();
  assert.equal(reads,1);
  assert.equal(f.calls.length,3);
});
test('foreground during invalidated read restarts once after it settles',async()=>{
  let release,reads=0;
  const f=fixture({enrichment:{
    invalidate(){},dailyEnergySummary:()=>null,
    async refreshEnergy(){if(++reads===1)await new Promise(r=>{release=r;});},
    async syncFromParent(){return {ok:true};}
  }});
  const first=f.ui.autoSync();
  f.ui.invalidate();
  await f.ui.autoSync();
  await f.ui.autoSync();
  release();await first;await settle();
  assert.equal(reads,2);
  assert.equal(f.calls.length,3);
});
