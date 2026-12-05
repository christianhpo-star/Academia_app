const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../nutrition.js');
require('../nutrition-catalog.js');
const {dayCloseSuggestions,closeDayHour}=require('../nutrition-ui.js');
const food=(id,label,quantity)=>({id,foodId:label,label,quantity,unit:'g',grams:quantity,nutrientsPer100g:{energyKcal:100,proteinG:10,carbsG:10,fatG:2},source:{name:'Sintético'}});
const meal=(id,date,mealType,items)=>({id,date,mealType,items,time:null,notes:''});
test('suggests actual combinations from comparable days, prioritizes recent history and excludes recorded meals',()=>{
 const a=N.archive();
 a.entries=[
 meal('a','2026-11-14','lunch',[food('a1','rice',100),food('a2','beans',80)]),
 meal('b','2026-11-21','lunch',[food('b1','rice',100),food('b2','beans',80)]),
 meal('c','2026-11-20','lunch',[food('c1','chicken',150)]),
 meal('d','2026-11-22','breakfast',[food('d1','bread',50)]),
 meal('e','2026-11-23','dinner',[food('e1','future',50)])];
 const before=JSON.stringify(a),rows=dayCloseSuggestions(a,'2026-11-22');
 assert.equal(rows.length,1);assert.equal(rows[0].mealType,'lunch');assert.equal(rows[0].sameKind,true);
 assert.equal(rows[0].days,2);assert.deepEqual(rows[0].items.map(i=>i.quantity),[100,80]);
 rows[0].items[0].quantity=150;assert.equal(JSON.stringify(a),before);
 a.draft={entry:a.entries[0]};assert.deepEqual(dayCloseSuggestions(a,'2026-11-22'),[]);
 delete a.draft;a.balance={reviewedDays:[{date:'2026-11-22'}]};
 assert.deepEqual(dayCloseSuggestions(a,'2026-11-22'),[]);
});
test('empty history and configuration',()=>{
 assert.deepEqual(dayCloseSuggestions(N.archive(),'2026-11-22'),[]);
 assert.equal(closeDayHour({}),20);assert.equal(closeDayHour({closeDayHour:null}),null);
 assert.equal(closeDayHour({closeDayHour:0}),0);assert.equal(closeDayHour({closeDayHour:25}),20);
});