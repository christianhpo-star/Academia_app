'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const N=require('../nutrition.js'),CAT=require('../nutrition-catalog.js'),UI=require('../nutrition-ui.js');
const source={name:'Rótulo sintético',reference:'Somente fixture'};
const unknown={energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null};
const food=(id,name)=>({id,name,preparation:'other',nutrientsPer100g:{...unknown},source});
const item=(id,label,foodId=null)=>({id,label,foodId,quantity:1,unit:'unit',grams:null,nutrientsPer100g:{...unknown},source:null});
const find=(a,q)=>UI.mealFoodSearch(a,'2026-12-20','supper',q);
test('search includes saved custom foods without historical meals and recognizes esfirra/esfiha',()=>{
  const a=N.archive();a.foods.push(food('personal-bis','Bis'),food('personal-esfiha','Esfiha de frango'),food('personal-burger','Hambúrguer caseiro'));
  assert.equal(find(a,'bis').personal[0].food.id,'personal-bis');
  assert.equal(find(a,'esfirra').personal[0].food.id,'personal-esfiha');
  assert.equal(find(a,'hamburger').personal[0].food.id,'personal-burger');
  assert.deepEqual(find(a,'Bis').personal[0].item.nutrientsPer100g,unknown);
});
test('history search finds manual labels even if meal date selected is earlier than a saved entry',()=>{
  const a=N.archive();a.entries.push({id:'meal1',date:'2026-12-19',mealType:'snack',items:[item('i1','Esfirra de frango')]});
  assert.equal(find(a,'esfiha').ranked[0].history.i.id,'i1');
  assert.equal(UI.mealFoodSearch(a,'2026-12-18','supper','esfiha de frango').ranked.length,0);
});
test('saved favorite provides its exact portion and composition, no mutation or duplicated history ID',()=>{
  const a=N.archive();a.foods.push(food('personal-bis','Bis'),food('other','Outro'));
  a.mealTemplates.push({id:'favorite',name:'Dois itens',mealType:'snack',items:[{id:'p1',foodId:'personal-bis',quantity:3,unit:'unit',grams:15},{id:'p2',foodId:'other',quantity:1,unit:'g',grams:null}]});
  const prior=JSON.stringify(a);const row=find(a,'bis').personal[0];
  assert.equal(row.item.quantity,3);assert.equal(row.item.grams,15);assert.equal(row.item.unit,'unit');assert.equal(JSON.stringify(a),prior);
  a.entries.push({id:'m1',date:'2026-12-19',mealType:'snack',items:[item('i1','Bis','personal-bis')]});
  assert.equal(find(a,'bis').personal.length,0);assert.equal(find(a,'bis').ranked[0].history.i.foodId,'personal-bis');
});
test('missing foods do not get fabricated and the existing hamburgão remains discoverable',()=>{
  const a=N.archive();assert.deepEqual(find(a,'não existe 123'),{ranked:[],personal:[]});
  assert.ok(find(a,'hamburgao').ranked.some(r=>r.food?.id==='recipe:hamburgao-assado-carne-presunto-2026'));
});
test('personal and manual search match reordered words, accents and spelling without merging unrelated foods',()=>{
  const a=N.archive();a.foods.push(food('custom','Esfiha de frango'),food('other','Esfiha de carne'));
  a.entries.push({id:'meal',date:'2026-12-18',mealType:'snack',items:[item('old','Hambúrguer artesanal de frango')]});
  assert.deepEqual(find(a,'frango esfirra').personal.map(r=>r.food.id),['custom']);
  assert.equal(find(a,'hamburger frango').ranked[0].history.i.id,'old');
  assert.equal(find(a,'frango bis').personal.length,0);
});
