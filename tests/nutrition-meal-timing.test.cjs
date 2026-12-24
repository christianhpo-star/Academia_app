const test=require('node:test');
const assert=require('node:assert/strict');
const {mealTiming}=require('../nutrition-ui.js');
const day='2026-12-24';
const at=(hour,mealType='breakfast',date=day,retro=false)=>
  mealTiming({mealType,date},day,new Date(2026,11,24,hour,8),retro);

test('Meal time uses the local clock only inside the current meal period',()=>{
  assert.equal(at(8).time,'08:08');
  assert.equal(at(8).estimatedPeriod,null);
  assert.equal(at(11).time,null);
  assert.equal(at(11,'lunch').time,'11:08');
  assert.equal(at(20,'dinner').time,'20:08');
  assert.equal(at(23,'supper').time,'23:08');
  assert.equal(at(15,'snack').time,'15:08');
});

test('Late, backdated and closing entries keep registration separate from consumption',()=>{
  for(const entry of [at(20),at(8,'breakfast','2026-12-23'),at(8,'breakfast',day,true)]){
    assert.equal(entry.time,null);
    assert.equal(entry.estimatedPeriod,'05:00–11:00');
    assert.ok(Number.isFinite(Date.parse(entry.recordedAt)));
  }
  assert.equal(at(8,'other','2026-12-23').estimatedPeriod,null);
});

const {mealHabit,nextMealType}=require('../nutrition-ui.js');
const history=(times,type='breakfast',dates=[21,22,23,24,25,28,29,30])=>
  times.map((time,i)=>({date:'2026-12-'+dates[i],mealType:type,time}));
const weekday='2026-12-31';
const regular=history(['07:45','08:00','08:00','10:55']);

test('Learn a robust window from distinct dates, without feeding estimates back',()=>{
  assert.deepEqual(mealHabit(regular,'breakfast',weekday),{start:420,center:480,end:540});
  const late=mealTiming({date:weekday,mealType:'breakfast'},weekday,new Date(2026,11,31,20),false,regular);
  assert.equal(late.estimatedPeriod,'07:00–09:00');
  assert.equal(late.time,null);
  assert.equal(late.observedLocalTime,null);
  const few=regular.slice(0,3);
  assert.equal(mealHabit([...few,...few,{...regular[3],...late},{...regular[3],date:weekday},
    {...regular[3],date:'2026-09-01'}],'breakfast',weekday),null);
  assert.equal(mealHabit(history(['05:00','06:00','09:00','10:30']),'breakfast',weekday),null);
});

test('Weekend, weekday and separate diaries learn independently',()=>{
  const weekends=history(Array(4).fill('10:00'),'breakfast',[12,13,19,20]);
  const entries=regular.concat(weekends);
  assert.equal(mealHabit(entries,'breakfast','2026-12-27').center,600);
  assert.equal(mealHabit(entries,'breakfast',weekday).center,480);
  assert.equal(mealHabit([],'breakfast',weekday),null);
  assert.equal(mealHabit(entries,'snack',weekday),null);
});

test('Highlight the current habitual meal only while it is missing',()=>{
  const entries=history(Array(4).fill('12:45'),'lunch');
  const now=new Date(2026,11,31,13);
  assert.equal(nextMealType(entries,[],weekday,now),'lunch');
  assert.equal(nextMealType(entries,[{mealType:'lunch'}],weekday,now),'breakfast');
  assert.equal(nextMealType([],[],weekday,now),'breakfast');
});

test('A new routine can move beyond the default period using actual local observations',()=>{
  const entries=[];
  for(const e of history(Array(4).fill(null))){
    entries.push({...e,...mealTiming(e,e.date,new Date(e.date+'T11:15:00'),false,entries)});
  }
  assert.equal(mealHabit(entries,'breakfast',weekday).center,675);
  const saved=mealTiming({date:weekday,mealType:'breakfast'},weekday,new Date(weekday+'T11:20:00'),false,entries);
  assert.equal(saved.time,'11:20');
  assert.equal(saved.estimatedPeriod,null);
});
