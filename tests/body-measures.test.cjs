const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../body-measures.js');
test('valida aferições por data com 12 regiões, decimais e limites',()=>{
 const values={neck:43,chest:104,armRight:37,armLeft:37,forearmRight:30,forearmLeft:30,
   abdomen:91,hip:106,thighRight:66,thighLeft:67,calfRight:40,calfLeft:39};
 const result=M.upsert([],'2026-11-14',values);
 assert.equal(result.error,undefined);
 assert.equal(Object.keys(result.item.values).length,12);
 assert.equal(result.item.values.abdomen,91);
 assert.equal(result.item.values.thighRight,66);
 assert.equal(result.item.values.thighLeft,67);
 assert.ok(M.validRecords(result.items));
 assert.equal(M.validRecords(undefined),true);
 assert.equal(M.upsert([],'2026-02-30',values).error,'Data inválida.');
 assert.ok(M.upsert([],'2026-11-14',{chest:0}).error);
 assert.ok(M.upsert([],'2026-11-14',{chest:301}).error);
 assert.ok(M.upsert([],'2026-11-14',{}).error);
 assert.ok(!M.validRecords([{...result.item,values:{other:35}}]));
});
test('corrige data existente e não duplica medições da mesma data',()=>{
 const one=M.upsert([],'2026-11-14',{chest:104,abdomen:91}).items;
 const amended=M.upsert(one,'2026-11-14',{chest:104,abdomen:'90,5',hip:106}).items;
 assert.equal(amended.length,1);
 assert.equal(amended[0].id,one[0].id);
 assert.equal(amended[0].values.abdomen,90.5);
 const older=M.upsert([],'2026-11-07',{chest:103,abdomen:92}).items;
 const combined=M.merge(amended,[...one,...older]);
 assert.equal(combined.length,2);
 assert.equal(combined[0].values.abdomen,90.5);
 assert.equal(M.diff(combined[0],combined[1],'abdomen'),-1.5);
 assert.equal(M.diff(combined[0],combined[1],'neck'),null);
 assert.equal(M.recent(combined)[0].date,'2026-11-14');
 assert.equal(M.recent(combined)[1].date,'2026-11-07');
});

test('body overview preserves dated observations, partial measurements and same-reading partition',()=>{
  const B=require('../body-measures.js');require('../health-import.js');
  const day='2026-11-22',state={settings:{startWeight:90},weights:[{date:'2026-11-21',weight:90,initial:true}],bodyMeasurements:[
    {id:'a',date:'2026-11-01',values:{abdomen:95,chest:99}},{id:'b',date:'2026-11-21',values:{abdomen:92}}],
    bioimpedance:[{id:'bia-2026-11-01',source:'galaxy-watch-manual',date:'2026-11-01',values:{bodyFatPercent:20,weightKg:80,skeletalMuscleKg:33}},
    {id:'bia-2026-11-21',source:'galaxy-watch-manual',date:'2026-11-21',values:{bodyFatPercent:19,bodyWaterKg:45}}]};
  const before=JSON.stringify(state),a=B.overview(state,day,30);
  assert.equal(a.weight,null);assert.equal(a.height,null);assert.equal(a.metrics.bodyFatPercent.value,19);
  assert.equal(a.measures.find(r=>r.id==='abdomen').delta,-3);
  assert.equal(a.measures.find(r=>r.id==='chest').latest.date,'2026-11-01');
  assert.equal(a.measures.find(r=>r.id==='chest').delta,null);
  assert.equal(a.partition.date,'2026-11-01');assert.equal(a.partition.fat,16);assert.equal(a.partition.lean,64);
  assert.equal(B.overview(state,day,7).measures.find(r=>r.id==='abdomen').delta,null);
  assert.equal(JSON.stringify(state),before);
  const empty=B.overview({},day);
  assert.equal(empty.partition,null);assert.equal(empty.metrics.bodyFatPercent,null);
  assert.ok(empty.measures.every(r=>r.latest===null&&r.delta===null));
});
test('anthropometry mirrors sides for posterior view',()=>{
  const B=require('../body-measures.js');
  for(const f of B.FIELDS){const p=B.anchor(f.id),b=B.anchor(f.id,'back');assert.ok(p.x>=0&&p.x<=260&&p.y>=0&&p.y<=564);assert.equal(p.x+b.x,260);assert.equal(p.y,b.y);}
  assert.ok(B.anchor('armRight').x<B.anchor('armLeft').x);
});
test('HC2 composition requires matching origin and timestamp; manual conflict is retained',()=>{
  const B=require('../body-measures.js');require('../health-import.js');
  const day='2026-11-22',at=Date.parse(day+'T13:00:00Z'),row={id:'hc-bodyFat-'+day,kind:'bodyFat',date:day,value:22,source:'health-connect',origin:'com.example.health',recordId:'f1',measuredAt:at,syncedAt:at+1000};
  const state={weights:[{id:'hc-weight-'+day,date:day,weight:80,source:'health-connect',origin:row.origin,recordId:'w1',measuredAt:at-500,syncedAt:at+1000}],healthReadings:[row]};
  assert.equal(B.overview(state,day).partition,null);
  state.weights[0].measuredAt=at;
  assert.equal(B.overview(state,day).partition.fat,17.6);
  assert.equal(B.overview(state,day).partition.lean,62.4);
  state.bioimpedance=[{id:'bia-'+day,date:day,source:'galaxy-watch-manual',values:{bodyFatPercent:21}}];
  const result=B.overview(state,day);
  assert.equal(result.metrics.bodyFatPercent.value,21);assert.equal(result.metrics.bodyFatPercent.alternative.value,22);
});

test('silhouette reacts only to recorded changes and historical cutoff, with bounded ratios',()=>{
  const B=require('../body-measures.js');const day='2026-11-22';
  const s={weights:[{date:'2026-11-01',weight:80},{date:'2026-11-20',weight:88}],bodyMeasurements:[{id:'x',date:'2026-11-01',values:{abdomen:90,armRight:35}},{id:'y',date:'2026-11-20',values:{abdomen:100,armRight:38}}]};
  const saved=JSON.stringify(s),a=B.silhouette(s,day,30),past=B.silhouette(s,'2026-11-01');
  assert.ok(a.now.abdomen>1&&a.now.armRight>1&&a.now.weight>1);assert.equal(a.now.armLeft,1);assert.ok(a.comparable);assert.ok(!past.changed);assert.equal(JSON.stringify(s),saved);
  assert.deepEqual(B.evaluationDates(s,day),['2026-11-20','2026-11-01']);
  assert.equal(B.silhouette({},day).changed,false);
});

test('simulated silhouette is ephemeral and requires a measured reference',()=>{
  const B=require('../body-measures.js'),day='2026-11-22';
  const state={weights:[{date:day,weight:80}],bodyMeasurements:[{id:'x',date:day,values:{abdomen:90}}]};
  const saved=JSON.stringify(state);
  const sim=B.silhouette(state,day,30,{weight:85,abdomen:95,armLeft:40});
  assert.ok(sim.now.weight>1&&sim.now.abdomen>1);assert.equal(sim.now.armLeft,1);
  assert.equal(B.silhouette(state,day).changed,false);assert.equal(JSON.stringify(state),saved);
});

test('composition history compares matching sources, methods, dates and units without mutation',()=>{
 const B=require('../body-measures.js');require('../health-import.js');
 const reading=(date,values)=>({id:'bia-'+date,date,source:'galaxy-watch-manual',values});
 const day='2026-11-22',state={bioimpedance:[
  reading('2026-11-01',{weightKg:80,bodyFatPercent:25,skeletalMuscleKg:30,bodyWaterKg:44}),
  reading('2026-11-20',{weightKg:80,bodyFatPercent:20,skeletalMuscleKg:32}),
  reading('2026-11-23',{bodyFatPercent:10})]};
 const before=JSON.stringify(state),model=B.overview(state,day,30),m=Object.fromEntries(model.composition.map(r=>[r.id,r]));
 assert.equal(m.bodyFatPercent.delta,-5);assert.equal(m.bodyFatPercent.deltaUnit,'p.p.');
 assert.equal(m.skeletalMuscleKg.delta,2);assert.equal(m.skeletalMuscleKg.unit,'kg');
 assert.equal(m.fatMassKg.delta,-4);assert.equal(m.leanMassKg.delta,4);
 assert.equal(m.bodyWaterKg.delta,null);assert.equal(m.bodyWaterKg.latest.date,'2026-11-01');
 assert.equal(m.bodyFatPercent.last.date,'2026-11-20');assert.equal(m.bodyFatPercent.first.date,'2026-11-01');
 assert.equal(B.overview(state,day,7).composition.find(r=>r.id==='bodyFatPercent').delta,null);
 assert.equal(B.overview(state,'2026-11-01').composition.find(r=>r.id==='bodyFatPercent').latest.value,25);
 assert.equal(JSON.stringify(state),before);
 const empty=B.overview({},day);assert.ok(empty.composition.every(r=>r.latest===null&&r.delta===null&&r.history.length===0));
});

test('composition never compares different HC origins or manual and derived mass as equivalent',()=>{
 const B=require('../body-measures.js');require('../health-import.js');
 const hc=(date,value,origin)=>({id:'hc-bodyFat-'+date,date,value,origin,kind:'bodyFat',source:'health-connect',recordId:'fat-'+date,measuredAt:Date.parse(date+'T13:00Z'),syncedAt:Date.parse(date+'T13:01Z')});
 const reading=(date,values)=>({id:'bia-'+date,date,source:'galaxy-watch-manual',values});
 const day='2026-11-22',state={healthReadings:[hc('2026-11-01',24,'com.example.one'),hc('2026-11-20',22,'com.example.two')]};
 const metric=(s,id)=>B.overview(s,day).composition.find(r=>r.id===id);
 assert.equal(metric(state,'bodyFatPercent').delta,null);
 state.healthReadings.push(hc('2026-11-05',25,'com.example.two'));
 assert.equal(metric(state,'bodyFatPercent').delta,-3);
 state.bioimpedance=[reading('2026-11-20',{bodyFatPercent:21,weightKg:80,fatMassKg:16.8}),reading('2026-11-01',{weightKg:80,bodyFatPercent:25})];
 const fat=metric(state,'bodyFatPercent');assert.equal(fat.latest.value,21);assert.equal(fat.alternatives[0].value,22);assert.equal(fat.delta,-4);
 assert.equal(metric(state,'fatMassKg').delta,null);assert.equal(metric(state,'leanMassKg').delta,null);
 assert.equal(metric(state,'fatMassKg').history.length,2);
});

test('composition illustration keeps fat and muscle independent and missing neutral',()=>{
 const B=require('../body-measures.js');
 const model={metrics:{bodyFatPercent:{value:35,date:'2026-12-01',source:'Galaxy Watch · manual'},skeletalMuscleKg:{value:45,date:'2026-12-02',source:'Galaxy Watch · manual'}}};
 const saved=JSON.stringify(model),both=B.compositionVisual(model);
 assert.ok(both.fat.level>.5&&both.muscle.level>.5);
 for(const f of [8,40])for(const m of [20,55]){
  const x=B.compositionVisual(model,{bodyFatPercent:f,skeletalMuscleKg:m});
  assert.equal(x.fat.level,(f-5)/45);assert.equal(x.muscle.level,(m-15)/45);
  assert.equal(x.fat.date,null);assert.equal(x.simulated,true);
 }
 assert.equal(B.compositionVisual({}).fat.level,null);
 assert.equal(B.compositionVisual(model,{skeletalMuscleKg:NaN}).muscle.level,null);
 assert.equal(B.compositionVisual(model,{bodyFatPercent:75}).fat.level,1);
 assert.equal(JSON.stringify(model),saved);
});


test('visual pair only uses complete distinct manual readings within the chosen window',()=>{
 const B=require('../body-measures.js');
 const row=(date,values)=>({id:'bia-'+date,date,source:'galaxy-watch-manual',values});
 const state={bioimpedance:[row('2026-11-01',{bodyFatPercent:30,skeletalMuscleKg:35}),row('2026-11-10',{bodyFatPercent:28}),row('2026-11-18',{bodyFatPercent:25,skeletalMuscleKg:36}),row('2026-11-20',{skeletalMuscleKg:38}),row('2026-11-23',{bodyFatPercent:20,skeletalMuscleKg:40})]};
 const before=JSON.stringify(state),pair=B.compositionPair(state,'2026-11-22',30);
 assert.equal(pair.first.date,'2026-11-01');assert.equal(pair.last.date,'2026-11-18');
 assert.equal(pair.first.visual.fat.value,30);assert.equal(pair.last.visual.muscle.value,36);
 assert.equal(B.compositionPair(state,'2026-11-22',7),null);
 assert.equal(B.compositionPair(state,'2026-11-10',30),null);
 assert.equal(JSON.stringify(state),before);
});
