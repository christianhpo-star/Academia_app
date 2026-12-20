/* HC5/HC4.4 proposal contract. Pure functions: no native IO, storage or permission changes. */
(function(root){
  'use strict';
  const R=root.ForjaHealthSessionReview||(typeof require==='function'?require('./health-session-review.js'):null);
  const N=root.ForjaNutrition||(typeof require==='function'?require('./nutrition.js'):null);
  const MEALS=new Set(['breakfast','lunch','snack','dinner','supper','other']);
  const NUTRIENTS=['energyKcal','proteinG','carbsG','fatG','fiberG'];
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const instant=x=>Number.isSafeInteger(x)&&x>=0&&x<8640000000000000;
  const num=(x,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max;
  const identity=x=>obj(x)&&typeof x.origin==='string'&&x.origin.length<=255&&/^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/.test(x.origin)&&typeof x.recordId==='string'&&x.recordId.length>0&&x.recordId.length<=200&&x.recordId.trim()===x.recordId;
  const key=x=>JSON.stringify([x.origin,x.recordId]);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const error=code=>({error:code});
  const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const validRange=x=>instant(x.start)&&instant(x.end)&&x.end>x.start;
  const unique=(rows,getKey,valid,max)=>Array.isArray(rows)&&rows.length<=max&&rows.every(valid)&&new Set(rows.map(getKey)).size===rows.length;
  const canonicalMeal=x=>({origin:x.origin,recordId:x.recordId,modifiedAt:x.modifiedAt,start:x.start,end:x.end,startOffset:x.startOffset,endOffset:x.endOffset,mealType:x.mealType,name:x.name,nutrients:Object.fromEntries(NUTRIENTS.map(k=>[k,x.nutrients[k]]))});
  const offset=x=>x===null||Number.isInteger(x)&&Math.abs(x)<=1080;
  const validMeal=x=>identity(x)&&validRange(x)&&instant(x.modifiedAt)&&offset(x.startOffset)&&offset(x.endOffset)&&MEALS.has(x.mealType)&&(x.name===null||typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<=120)&&obj(x.nutrients)&&NUTRIENTS.every(k=>x.nutrients[k]===null||num(x.nutrients[k],k==='energyKcal'?100000:10000));
  const dayAt=(t,o)=>{if(o===null)return null;const d=new Date(t+o*60000);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):null;};
  const minuteAt=(t,o)=>new Date(t+o*60000).toISOString().slice(11,16);
  const minuteValue=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  // Partial/denied/empty reads never imply deletion. No identity, no import.
  function stageMeals(current,batch){
    if(!unique(current,key,validMeal,10000)||!obj(batch))return error('invalid_state_or_batch');
    if(['partial','denied','unavailable','error','busy'].includes(batch.status))return {status:batch.status,items:clone(current),changed:0};
    if(batch.status!=='ok'||!instant(batch.readAt)||!instant(batch.windowStart)||!instant(batch.windowEnd)||batch.windowEnd<=batch.windowStart||batch.windowEnd>batch.readAt||batch.windowEnd-batch.windowStart>29*86400000||!unique(batch.items,key,x=>validMeal(x)&&x.start<batch.windowEnd&&x.end>batch.windowStart&&x.end<=batch.readAt&&x.modifiedAt<=batch.readAt,500))return error('invalid_batch');
    const next=new Map(current.map(x=>[key(x),canonicalMeal(x)]));let changed=0;
    for(const raw of batch.items){
      const item=canonicalMeal(raw),old=next.get(key(item));
      if(old&&old.modifiedAt>item.modifiedAt)continue;
      if(old&&old.modifiedAt===item.modifiedAt){if(!exact(old,item))return error('ambiguous_revision');continue;}
      next.set(key(item),item);changed++;
    }
    return next.size<=10000?{status:'ok',items:clone([...next.values()]),changed}:error('archive_limit');
  }
  // Separate observation projection: never force meal totals into a serving or a
  // 100g nutrient snapshot, invent a food, or mutate the user's diary.
  function reviewMeals(items,entries,choices=[]){
    if(!unique(items,key,validMeal,10000)||!N||!unique(entries,x=>x.id,N.validEntry,10000)||!unique(choices,x=>x.key,x=>obj(x)&&typeof x.key==='string'&&typeof x.token==='string'&&(['local','external'].includes(x.keep)||x.keep==='group'&&Array.isArray(x.selected)&&Array.isArray(x.retained)),10000))return error('invalid_review_state');
    const candidates=new Map(),days=new Map();
    for(const x of items){
      const day=dayAt(x.start,x.startOffset),endDay=dayAt(x.end-1,x.endOffset);
      days.set(key(x),day&&day===endDay&&N.dateOk(day)?day:null);
      const time=day?minuteAt(x.start,x.startOffset):null;
      const rows=day&&day===endDay?entries.filter(e=>e.date===day&&(e.mealType===x.mealType||e.mealType==='other'||x.mealType==='other'||(e.time&&Math.abs(minuteValue(e.time)-minuteValue(time))<=60))):[];
      candidates.set(key(x),rows);
    }
    const byChoice=new Map(choices.map(x=>[x.key,x])),byDay=new Map(),byKey=new Map(items.map(x=>[key(x),x]));
    const groups=[],decisions=[],excluded=new Set(),external=[];
    for(const x of items){
      const day=days.get(key(x));
      if(!day){decisions.push({key:key(x),day:null,action:'review_timezone',localIds:[],token:''});continue;}
      if(!byDay.has(day))byDay.set(day,[]);
      byDay.get(day).push(x);
    }
    for(const [day,bucket] of byDay){
      // Partition by connected overlap, including two observations sharing a manual entry.
      const remaining=new Set(bucket);
      while(remaining.size){
        const group=[remaining.values().next().value];remaining.delete(group[0]);
        const locals=new Map();
        for(const x of group){
          for(const e of candidates.get(key(x)))locals.set(e.id,e);
          for(const y of remaining){
            if(x.mealType===y.mealType||x.mealType==='other'||y.mealType==='other'||x.start<y.end&&y.start<x.end||candidates.get(key(y)).some(e=>locals.has(e.id))){
              remaining.delete(y);group.push(y);
            }
          }
        }
        const keys=group.map(key).sort(),ids=[...locals.keys()].sort(),leader=keys[0];
        const multiple=keys.length>1||ids.length>1;
        const ordered=ids.map(id=>locals.get(id));
        const token=JSON.stringify(multiple?[keys.map(k=>canonicalMeal(byKey.get(k))),ordered]:[canonicalMeal(group[0]),ordered,false]);
        const c=byChoice.get(leader),fresh=c?.token===token;
        const resolved=multiple&&fresh&&c.keep==='group'&&validSelection(c,keys,ids);
        if(multiple)groups.push({key:leader,keys,ids,day,token,resolved,selected:resolved?c.selected:[],retained:resolved?c.retained:ids});
        if(resolved)for(const id of ids)if(!c.retained.includes(id))excluded.add(id);
        for(const k of keys){
          let action=ids.length?'review_conflict':'import_observation';
          if(multiple)action=resolved?(c.selected.includes(k)?'group_included':'group_excluded'):'review_external';
          else if(ids.length&&fresh&&['external','local'].includes(c.keep))action=c.keep==='external'?'prefer_external':'prefer_local';
          if(action==='prefer_external')excluded.add(ids[0]);
          if(['import_observation','prefer_external','group_included'].includes(action))external.push({day,record:canonicalMeal(byKey.get(k))});
          decisions.push({key:k,day,action,localIds:ids,token,groupKey:multiple?leader:null});
        }
      }
    }
    return {decisions,groups,external:clone(external),localEntries:clone(entries.filter(e=>!excluded.has(e.id))),coverage:'unknown'};
  }
  function validSelection(c,keys,ids){
    const subset=(values,all)=>Array.isArray(values)&&new Set(values).size===values.length&&values.every(v=>all.includes(v));
    return subset(c.selected,keys)&&subset(c.retained,ids)&&(c.selected.length>0||c.retained.length===ids.length);
  }
  function chooseGroup(items,entries,choices,command){
    const r=reviewMeals(items,entries,choices);if(r.error)return r;
    const g=r.groups.find(x=>x.key===command?.key);
    if(!g||command.confirmed!==true||command.token!==g.token||!validSelection(command,g.keys,g.ids))return error('stale_or_ambiguous_review');
    const next=choices.filter(c=>!g.keys.includes(c.key));
    next.push({keep:'group',key:g.key,token:g.token,selected:[...command.selected],retained:[...command.retained]});
    return {choices:next,projection:reviewMeals(items,entries,next)};
  }
  function chooseMeal(items,entries,choices,command){
    if(command?.confirmed!==true||!['local','external'].includes(command.keep))return error('confirmation_required');
    const r=reviewMeals(items,entries,choices);if(r.error)return r;
    const d=r.decisions.find(x=>x.key===command.key);
    if(!d||d.token!==command.token||!['review_conflict','prefer_external','prefer_local'].includes(d.action)||d.localIds.length!==1)return error('stale_or_ambiguous_review');
    const next=[...choices.filter(x=>x.key!==d.key),{key:d.key,token:d.token,keep:command.keep}];
    return {choices:next,projection:reviewMeals(items,entries,next)};
  }
  // Training metrics are attached only to a current confirmed HC3 link. No data
  // crossing the exercise boundary, from another origin, or from stale revisions.
  function workoutEnrichment(items,locals,review,metricBatches,grants){
    const r=R.review(items,locals,review);if(r.error)return r;
    if(grants?.exercise!==true)return {status:'denied',workouts:[]};
    if(!Array.isArray(metricBatches)||metricBatches.length>500)return error('invalid_metric_batches');
    const workouts=[];
    for(const d of r.decisions.filter(x=>x.action==='linked')){
      const s=items.find(x=>key(x)===d.key),localId=d.linkedLocalId;
      const exactBatch=metricBatches.filter(b=>obj(b)&&b.sessionKey===d.key&&b.sessionModifiedAt===s.modifiedAt&&b.start===s.start&&b.end===s.end&&b.origin===s.origin);
      const out={localId,elapsedMs:s.end-s.start,source:'health-connect',coverage:'recorded_interval_only',heartRate:null,activeCaloriesKcal:null,activeCaloriesCoverage:'unknown',distanceMeters:null,distanceCoverage:'unknown',speed:null,elapsedPaceSecondsPerKm:null,elapsedSpeedKmh:null};
      for(const kind of ['heartRate','activeCalories','distance','speed']){
        if(grants[kind]!==true)continue;
        const matching=exactBatch.filter(b=>b.kind===kind);
        if(matching.length!==1||matching[0].status!=='ok')continue;
        const rows=matching[0].rows;
        if(kind==='heartRate'){
          if(!unique(rows,x=>x.time,x=>identity(x)&&x.origin===s.origin&&instant(x.time)&&x.time>=s.start&&x.time<s.end&&num(x.bpm,300)&&x.bpm>0,10000)||!rows.length)continue;
          const values=rows.map(x=>x.bpm);
          out.heartRate={minBpm:Math.min(...values),maxBpm:Math.max(...values),meanSampleBpm:values.reduce((a,b)=>a+b,0)/values.length,sampleCount:values.length};
        }else if(kind==='speed'){
          if(!unique(rows,x=>x.time,x=>identity(x)&&x.origin===s.origin&&instant(x.time)&&x.time>=s.start&&x.time<s.end&&num(x.metersPerSecond,100),10000)||!rows.length)continue;
          const values=rows.map(x=>x.metersPerSecond*3.6);
          out.speed={meanSampleKmh:values.reduce((a,b)=>a+b,0)/values.length,maxKmh:Math.max(...values),sampleCount:values.length};
        }else{
          const field=kind==='distance'?'meters':'kcal';
          if(!unique(rows,key,x=>identity(x)&&x.origin===s.origin&&validRange(x)&&x.start>=s.start&&x.end<=s.end&&num(x[field],kind==='distance'?1000000:100000),500)||!rows.length)continue;
          const sorted=rows.slice().sort((a,b)=>a.start-b.start);
          if(sorted.some((x,i)=>i>0&&x.start<sorted[i-1].end))continue;
          if(kind==='activeCalories'){
            out.activeCaloriesKcal=sorted.reduce((a,b)=>a+b.kcal,0);out.activeCaloriesCoverage='recorded_only';
          }else{
            out.distanceMeters=sorted.reduce((a,b)=>a+b.meters,0);
            const continuous=sorted[0].start===s.start&&sorted.at(-1).end===s.end&&sorted.every((x,i)=>!i||x.start===sorted[i-1].end);
            out.distanceCoverage=continuous?'session_interval':'recorded_only';
            // Elapsed pace includes pauses; never infer moving pace or extrapolate gaps.
            if(continuous&&out.distanceMeters>0){
              out.elapsedPaceSecondsPerKm=(s.end-s.start)/out.distanceMeters;
              out.elapsedSpeedKmh=out.distanceMeters*3600/(s.end-s.start);
            }
          }
        }
      }
      workouts.push(out);
    }
    return {status:'observed',workouts};
  }
  const api=Object.freeze({stageMeals,reviewMeals,chooseMeal,chooseGroup,workoutEnrichment});
  root.ForjaHealthEnrichment=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
