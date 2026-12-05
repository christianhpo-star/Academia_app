const test=require('node:test');
const assert=require('node:assert/strict');
require('../nutrition.js');
require('../nutrition-catalog.js');
const {recentFoodChoices,rankFoodSearch}=require('../nutrition-ui.js');
const item=(foodId,quantity,id,unit='g',grams=null,label=foodId||'Manual')=>({foodId,quantity,id,label,unit,grams});
const meal=(id,date,mealType,items)=>({id,date,mealType,items});
test('habits use distinct days, exact portions and meal type without changing history',()=>{
 const entries=[
 meal('a','2026-11-15','lunch',[item('rice',121.5,'a1'),item('rice',121.5,'a2')]),
 meal('split','2026-11-15','lunch',[item('rice',121.5,'a3')]),
 meal('b','2026-11-16','lunch',[item('rice',121.5,'b1'),item('beans',90,'b2')]),
 meal('c','2026-11-17','lunch',[item('rice',150,'c1')]),
 meal('d','2026-11-18','dinner',[item('rice',200,'d1'),item('chicken',130,'d2')]),
 meal('future','2026-11-21','lunch',[item('rice',999,'f1')])];
 const original=JSON.stringify(entries),rows=recentFoodChoices(entries,'2026-11-20','lunch');
 assert.deepEqual(rows.map(r=>r.i.foodId),['rice','beans','chicken']);
 assert.equal(rows[0].i.quantity,121.5);
 assert.equal(rows[0].latest.i.quantity,150);
 assert.equal(rows[0].mealCount,3);
 assert.equal(rows[0].portionDays,2);
 assert.equal(rows[0].habitual,true);
 assert.equal(rows[2].mealCount,0);
 assert.equal(recentFoodChoices(entries,'2026-11-20','dinner')[0].i.quantity,200);
 assert.deepEqual(recentFoodChoices(entries,'2026-11-14','lunch'),[]);
 assert.equal(JSON.stringify(entries),original);
});
test('search retains every catalogue match and prioritizes history',()=>{
 const found=Array.from({length:12},(_,i)=>({id:'food'+i,name:'Pão '+i}));
 const entries=[meal('a','2026-11-15','breakfast',[item('food9',50,'a1'),item('food1',20,'a2')]),
 meal('b','2026-11-16','breakfast',[item('food9',50,'b1'),item(null,70,'b2','g',null,'Pão caseiro'),item('other',30,'b3','g',null,'Banana')])];
 const ranked=rankFoodSearch(found,recentFoodChoices(entries,'2026-11-20','breakfast'),'pao');
 assert.equal(ranked[0].food.id,'food9');
 assert.equal(ranked[0].history.i.quantity,50);
 assert.equal(ranked.filter(r=>r.food).length,12);
 assert.deepEqual(new Set(ranked.filter(r=>r.food).map(r=>r.food.id)),new Set(found.map(f=>f.id)));
 assert.equal(ranked.length,13);
 assert.ok(ranked.some(r=>!r.food&&r.history.i.label==='Pão caseiro'));
 assert.deepEqual(rankFoodSearch(found,[],'pao').map(r=>r.food),found);
});