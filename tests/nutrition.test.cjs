const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../nutrition.js');

const source = {name:'Synthetic example',reference:'test-only',license:'CC0'};
const nutrients = {energyKcal:120,proteinG:10,carbsG:18,fatG:2};
const food = (id='food-1') => ({id,name:'Alimento sintético',preparation:'cooked',nutrientsPer100g:nutrients,source});
const item = (id='item-1') => ({id,foodId:'food-1',label:'Alimento sintético',
  quantity:150,unit:'g',grams:null,nutrientsPer100g:nutrients,source});
const entry = (id='meal-1', date='2026-11-14') =>
  ({id,date,mealType:'lunch',time:null,items:[item()],notes:''});

test('backups v1 anteriores ao módulo continuam válidos sem refeições inventadas',()=>{
  assert.equal(N.validArchive(undefined),true);
  const original={version:1, sessions:[{id:'strength-1'}]};
  assert.equal(N.ensureArchive(original),true);
  assert.equal(N.ensureArchive(original),false);
  assert.deepEqual(original.sessions,[{id:'strength-1'}]);
  assert.deepEqual(original.nutrition,N.archive());
  assert.equal(original.nutrition.entries.length,0);
});

test('valida catálogos e registros, datas reais, quantidades e IDs únicos',()=>{
  const a=N.archive(); a.foods=[food()];a.entries=[entry()];
  assert.equal(N.validArchive(a),true);
  assert.equal(N.dateOk('2026-02-30'),false);
  assert.equal(N.dateOk('2026-11-14'),true);
  assert.equal(N.validArchive({...a,entries:[entry(),entry()]}),false);
  assert.equal(N.validArchive({...a,entries:[entry('a','2026-02-30')]}),false);
  assert.equal(N.validArchive({...a,entries:[{...entry(),items:[{...item(),quantity:-2}]}]}),false);
  assert.equal(N.validArchive({...a,foods:[{...food(),nutrientsPer100g:{...nutrients,energyKcal:NaN}}]}),false);
  assert.equal(N.validArchive({...a,entries:[{...entry(),items:[{...item(),source:null}]}]}),false);
});

test('reimportação é idempotente e registros do aparelho têm prioridade',()=>{
  const own=N.archive(); own.foods=[food()];own.entries=[entry()];
  const backup=N.archive(); backup.foods=[{...food(),name:'Substituição antiga'},food('food-2')];
  backup.entries=[{...entry(),notes:'Backup antigo'},entry('meal-2','2026-11-13')];
  const result=N.merge(own,backup);
  assert.equal(result.foods.length,2);
  assert.equal(result.entries.length,2);
  assert.equal(result.foods[0].name,'Alimento sintético');
  assert.equal(result.entries[0].notes,'');
  assert.deepEqual(N.merge(result,backup),result);
  assert.deepEqual(N.merge(undefined,own),own);
  assert.equal(N.validArchive(result),true);
});

test('estimativas só são exibidas quando cada alimento tem valor e porção em gramas',()=>{
  const first=N.observedTotals([entry()], '2026-11-14');
  assert.equal(first.mealsRecorded,1);
  assert.equal(first.observedOnly,true);
  assert.equal(first.totals.energyKcal,180);
  assert.equal(first.totals.proteinG,15);
  assert.equal(N.observedTotals([], '2026-11-14').totals.proteinG,null);
  const unknown={...item('other'),unit:'portion',quantity:1,grams:null};
  const incomplete={...entry(),items:[item(),unknown]};
  const measured=N.observedTotals([incomplete],'2026-11-14');
  assert.equal(measured.totals.proteinG,null);
  assert.equal(measured.itemsRecorded,2);
  const noProtein={...item(),nutrientsPer100g:{...nutrients,proteinG:null}};
  const partial=N.observedTotals([{...entry(),items:[noProtein]}],'2026-11-14');
  assert.equal(partial.totals.proteinG,null);
  assert.equal(partial.totals.energyKcal,180);
});


test('resumo indicativo combina valores conferidos e estimados sem ocultar o almoço',()=>{
  const C=require('../nutrition-catalog.js');
  let index=0;const id=kind=>kind+'-'+(++index);
  const date='2026-11-15';
  const known=C.makeItem('taco:2011:346','custom',121,id);
  const sweet=C.makeItem('recipe:brigadeiro-morango','custom',80,id);
  const meals=[
    {id:'lunch-check',date,mealType:'lunch',items:[known]},
    {id:'snack-check',date,mealType:'snack',items:[sweet]},
  ];
  const strict=N.observedTotals(meals,date);
  assert.equal(strict.totals.energyKcal,null,'modo estrito deve manter a separação');
  const summary=N.recordedBreakdown(meals,date);
  assert.equal(summary.counts.energyKcal.confirmed,1);
  assert.equal(summary.counts.energyKcal.estimated,1);
  assert.equal(summary.counts.energyKcal.unknown,0);
  assert.ok(Math.abs(summary.totals.energyKcal-(234.74+315*0.8))<0.12);
  assert.ok(summary.ranges.energyKcal.low<summary.totals.energyKcal);
  assert.ok(summary.ranges.energyKcal.high>summary.totals.energyKcal);
  assert.equal(N.recordedBreakdown(meals,'2026-11-14').totals.energyKcal,null);
});
test('composição desconhecida não zera subtotal e continua explicitamente incompleta',()=>{
  const C=require('../nutrition-catalog.js');
  let n=0,id=k=>k+'-'+(++n),date='2026-11-15';
  const known=C.makeItem('photo:itambe-zero-morango-200g','pack',1,id);
  const unknown=C.makeItem('growth:whey-unknown','dose',1,id);
  const meals=[{id:'m-aggregate',date,mealType:'breakfast',items:[known,unknown]}];
  const out=N.recordedBreakdown(meals,date);
  assert.equal(out.totals.energyKcal,52);
  assert.equal(out.totals.proteinG,6);
  assert.equal(out.totals.fiberG,null);
  assert.equal(out.counts.energyKcal.unknown,1);
  assert.equal(out.counts.fiberG.unknown,2);
  assert.equal(N.observedTotals(meals,date).totals.energyKcal,null);
  assert.equal(N.recordedBreakdown([],date).totals.energyKcal,null);
  assert.equal(N.recordedBreakdown([{id:'m-zero',date,mealType:'snack',
    items:[{...known,id:'zero',nutrientsPerServing:{...known.nutrientsPerServing,energyKcal:0}}]}],date).totals.energyKcal,0);
});

test('estimativa parcial por foto preserva ausência, subtotal e faixa não quantificada',()=>{
  const empty={energyKcal:null,proteinG:null,carbsG:null,fatG:null};
  const e={confidence:'low',servingLabel:'1 g',assumptions:'Peso visual estimado, sem faixa.',
    low:{...empty},central:{...empty,energyKcal:1.5,proteinG:0.25},high:{...empty}};
  const photo={...item('photo-item'),quantity:120,estimate:e,nutrientsPer100g:{...empty}};
  const meal={...entry(),items:[photo]};
  assert.ok(N.validEntry(meal));
  const t=N.recordedBreakdown([meal],meal.date);
  assert.equal(t.totals.energyKcal,180);assert.equal(t.totals.proteinG,30);
  assert.equal(t.totals.carbsG,null);assert.equal(t.counts.carbsG.unknown,1);
  assert.deepEqual(t.ranges.energyKcal,{low:null,central:180,high:null});
  assert.equal(N.estimatedTotals([meal],meal.date).totals.central.carbsG,null);
  assert.equal(N.estimatedTotals([meal],meal.date).totals.low.energyKcal,null);
  assert.equal(N.observedTotals([meal],meal.date).totals.energyKcal,null);
  assert.equal(N.observedTotals([{...meal,items:[{...photo,nutrientsPer100g:nutrients}]}],meal.date).totals.proteinG,null);
  const mixed={...meal,items:[photo,item('known-item')]};
  assert.equal(N.recordedBreakdown([mixed],meal.date).totals.energyKcal,360);
  assert.equal(N.recordedBreakdown([mixed],meal.date).totals.carbsG,27);
  assert.equal(N.recordedBreakdown([mixed],meal.date).counts.carbsG.unknown,1);
  assert.equal(N.validEstimate({...e,low:{...empty,energyKcal:1}}),false);
  assert.equal(N.validEstimate({...e,central:{...empty}}),false);
  assert.equal(N.validEstimate({...e,central:{...e.central,proteinG:-1}}),false);
  assert.equal(N.validEstimate({...e,central:{...e.central,fatG:undefined}}),false);
  assert.equal(N.validEstimate({...e,low:{...empty,energyKcal:2},high:{...empty,energyKcal:3}}),false);
  const archive={...N.archive(),entries:[meal],draft:{editId:null,entry:meal}};
  const roundtrip=JSON.parse(JSON.stringify(archive));
  assert.deepEqual(N.merge(undefined,roundtrip).entries,archive.entries);
  assert.ok(N.validDraft(roundtrip.draft));
});

test('preparação local da foto usa composição do catálogo, quantidade editável e não inventa faixa',()=>{
  const C=require('../nutrition-catalog.js'), P=require('../nutrition-photo.js');
  const B=require('../nutrition-balance.js');
  let n=0;const uid=k=>k+'-'+(++n);
  const rows=[{label:'Bife',grams:121,catalogId:'taco:2011:346'},
    {label:'Prato desconhecido',grams:100,catalogId:'unknown'},
    {label:'Inválido',grams:-5,catalogId:'taco:2011:346'}];
  const original=JSON.stringify(rows);
  const out=P.prepare(rows,uid);
  assert.equal(JSON.stringify(rows),original);
  assert.equal(out.items.length,1);assert.equal(out.unresolved.length,2);
  const photo=out.items[0],date='2026-12-08';
  const meal={id:'photo-meal',date,mealType:'lunch',items:[photo]};
  const ref=C.find('taco:2011:346').nutrientsPer100g;
  let totals=N.recordedBreakdown([meal],date);
  assert.equal(totals.totals.energyKcal,Math.round(ref.energyKcal*1.21*100)/100);
  assert.equal(totals.totals.proteinG,Math.round(ref.proteinG*1.21*100)/100);
  assert.equal(totals.counts.proteinG.estimated,1);
  assert.equal(totals.confirmedTotals.proteinG,null);
  const edit={...meal,items:[{...photo,quantity:100}]};
  assert.equal(N.recordedBreakdown([edit],date).totals.proteinG,Math.round(ref.proteinG*100)/100);
  assert.equal(N.observedTotals([edit],date).totals.energyKcal,null);
  const a={...N.archive(),entries:[meal]};
  assert.ok(B.markReviewed(a,date,'2026-12-09').error);
  const saved=C.makeFavorite(meal,a,'Foto de teste',uid);
  assert.ok(saved);
  a.foods.push(...saved.foodsToAdd);
  const repeated=C.fromFavorite(saved.favorite,date,a,uid);
  assert.deepEqual(repeated.items[0].estimate,photo.estimate);
  assert.equal(N.recordedBreakdown([repeated],date).totals.proteinG,totals.totals.proteinG);
  assert.equal(P.prepare([],uid),null);
  assert.equal(P.prepare(Array(31).fill(rows[0]),uid),null);
  assert.equal(P.prepare([{label:'A',grams:100,catalogId:'taco:2011:346'},{label:'B',grams:100,catalogId:'taco:2011:346'}],()=> 'same'),null);
});

test('contrato Firebase simulado usa Hydrogen, mantém candidatos não confirmados e não cria nutrientes',async()=>{
  const A=require('../integrations/firebase-meal-photo.cjs');
  let calls=0;
  const response=JSON.stringify({items:[{label:'Arroz cozido',preparation:'cozido',grams:100,uncertainty:null},
    {label:'Molho desconhecido',preparation:null,grams:null,uncertainty:'Sem peso visível'}]});
  const sim=A.createSimulation({respond:cfg=>{
    calls++;assert.equal(cfg.model,'gemini-4-hydrogen');
    assert.equal(cfg.backend,'gemini-developer-api');
    assert.equal(cfg.responseMimeType,'application/json');
    assert.equal(cfg.responseSchema.properties.items.maxItems,30);
    assert.equal(Object.hasOwn(cfg,'image'),false);
    return response;
  }});
  const result=await sim.analyze();
  assert.equal(calls,1);assert.equal(result.status,'ok');
  assert.equal(result.requiresReview,true);
  assert.equal(result.candidates[0].catalogId,null);
  assert.equal(result.candidates[1].grams,null);
  assert.equal(Object.hasOwn(result.candidates[0],'energyKcal'),false);
  assert.deepEqual(A.parseResponse('{"items":[]}').candidates,[]);
  assert.throws(()=>A.parseResponse('{"items":[{"label":"x","grams":10}]}'),/invalid-response/);
  assert.throws(()=>A.parseResponse(JSON.stringify({items:[{label:'x',preparation:null,grams:-1,uncertainty:null}]})),/invalid-response/);
  assert.throws(()=>A.parseResponse(JSON.stringify({items:[{label:'<script>',preparation:null,grams:10,uncertainty:null}]})),/invalid-response/);
  assert.throws(()=>A.parseResponse(JSON.stringify({items:[{label:'x',preparation:null,grams:10,uncertainty:null,catalogId:'invented'}]})),/invalid-response/);
  assert.throws(()=>A.parseResponse(' '.repeat(24001)),/invalid-response/);
  assert.equal((await A.createSimulation({respond:()=>{throw Object.assign(Error('quota'),{status:429});}}).analyze()).status,'quota');
  assert.equal((await A.createSimulation({respond:()=>{throw Object.assign(Error('denied'),{status:403});}}).analyze()).status,'access-denied');
  assert.equal((await A.createSimulation({respond:()=>new Promise(()=>{}),timeoutMs:5}).analyze()).status,'timeout');
  assert.equal((await A.createSimulation({respond:()=>'{invalid'}).analyze()).status,'invalid-response');
});
