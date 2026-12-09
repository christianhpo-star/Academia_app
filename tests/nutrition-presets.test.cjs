const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const N=require('../nutrition.js'),CAT=require('../nutrition-catalog.js');
const RAW=require('../nutrition-prescription-data.js'),PLAN=require('../nutrition-presets.js'),UI=require('../nutrition-ui.js');
const json=JSON.parse(fs.readFileSync(path.join(__dirname,'../nutrition-prescription.json'),'utf8'));
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/synthetic-meal-plan.json'),'utf8'));
const raw=JSON.stringify(fixture),LOCAL=PLAN.fromLocalPlan(raw);
let n=0;const id=x=>x+'-'+(++n),day='2026-11-16';

test('public runtime contains no personal plan and keeps JSON/JS parity',()=>{
 assert.deepEqual(RAW,json);
 assert.deepEqual(json,{schemaVersion:2,meals:{}});
 assert.equal(PLAN.recipes.length,0);
 assert.equal(PLAN.documentForArchive(N.archive()),null);
 assert.equal(PLAN.makeEntry('fixture-wrap',day,id),null);
 assert.equal(LOCAL.recipes.length,5);
 assert.equal(LOCAL.find('fixture-shake').groups[3].choices.length,52);
 assert.deepEqual(JSON.parse(PLAN.documentForArchive({...N.archive(),localMealPlan:raw})),fixture);
});
test('variants never mix mutually exclusive foods and missing quantity blocks logging',()=>{
 const dinner=LOCAL.find('fixture-wrap');
 const choices=LOCAL.choicesFor(dinner,[1,1,1]);
 assert.deepEqual(choices.map(c=>c.name),['Base B','Recheio B','Sem complemento']);
 const entry=LOCAL.makeEntry('fixture-wrap',day,id,[1,1,1]);
 assert.ok(entry&&N.validEntry(entry));
 assert.deepEqual(entry.items.map(x=>x.label),['Base B','Recheio B']);
 assert.deepEqual(entry.items.map(x=>x.quantity),[45,75]);
 assert.equal(LOCAL.makeEntry('fixture-plate',day,id),null);
 const adjusted=LOCAL.makeEntry('fixture-plate',day,id,[],[115,85,3,95]);
 assert.ok(adjusted&&N.validEntry(adjusted));
 assert.deepEqual(adjusted.items.map(x=>x.quantity),[115,85,3,95]);
});
test('liquid, catalogue protein, complement and alternatives remain separate',()=>{
 const entry=LOCAL.makeEntry('fixture-shake',day,id);
 assert.ok(entry&&N.validEntry(entry));
 assert.equal(entry.items.length,4);
 assert.deepEqual(entry.items.map(x=>x.quantity),[180,25,15,65]);
 assert.equal(entry.items[0].unit,'ml');
 assert.equal(entry.items[1].foodId,'growth:official:isolate-natural');
 assert.equal(entry.items[1].nutrientsPer100g.proteinG,CAT.find('growth:official:isolate-natural').nutrientsPer100g.proteinG);
});
test('unknown unit portions never become fake grams or zero-energy values',()=>{
 const entry=LOCAL.makeEntry('fixture-units',day,id);
 assert.ok(entry&&N.validEntry(entry));
 assert.equal(entry.items[0].unit,'unit');
 assert.equal(entry.items[0].grams,null);
 assert.equal(entry.items[0].nutrientsPer100g.energyKcal,null);
 assert.equal(entry.items[1].nutrientsPer100g.energyKcal,null);
 assert.ok(N.recordedBreakdown([entry],day).counts.energyKcal.unknown>=2);
});
test('local plan remains optional data and never becomes consumption by rendering',()=>{
 const archive={...N.archive(),localMealPlan:raw};const saved=JSON.stringify(archive);
 const html=UI.render({archive,date:day,balanceDate:day});
 assert.match(html,/data-nd="diet"[^>]*>Minha dieta<\/button>/);
 assert.doesNotMatch(html,/data-plan-choice|data-plan-qty|data-nd="plan-confirm"|Comi outra coisa/);
 assert.equal(JSON.stringify(archive),saved);
 assert.equal(PLAN.forArchive(archive).forMeal('breakfast').length,2);
 assert.equal(PLAN.forArchive(archive).forMeal('dinner').length,2);
 archive.entries.push(LOCAL.makeEntry('fixture-shake',day,id));
 const snapshot=structuredClone(archive);
 const updated=UI.render({archive,date:day,balanceDate:day});
 assert.match(updated,/Ver 4 alimentos/);
 assert.match(updated,/4 itens/);
 assert.doesNotMatch(updated,/data-plan-choice|data-nd="plan-confirm"/);
 assert.deepEqual(archive,snapshot);
});
