/* FORJA: preview of a flexible template and explicit weekly availability.
 * Isolated domain experiment: no storage, prescription, history or runtime changes. */
(function(root){
  'use strict';
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const id=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=200;
  const unique=a=>a.every(id)&&new Set(a).size===a.length;
  const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&
    x.slice(0,4)>='1900'&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&
    new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
  const shift=(x,n)=>new Date(Date.parse(x+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
  const result=(status,extra={})=>({status,consultiveOnly:true,autoApply:false,...extra});
  // A block is a preview label and existing exercise identities, not a new
  // persisted planId or a copy of prescriptions. Repeated IDs across blocks
  // are intentional; within one block they would be ambiguous.
  function previewTemplate(blocks,exercises){
    if(!Array.isArray(blocks)||blocks.length<1||blocks.length>7||
       !Array.isArray(exercises)||exercises.length>200||
       !exercises.every(e=>object(e)&&id(e.id))||!unique(exercises.map(e=>e.id)))
      return result('invalid_template');
    const known=new Set(exercises.map(e=>e.id));
    if(!blocks.every(b=>object(b)&&id(b.id)&&id(b.title)&&Array.isArray(b.exerciseIds)&&
      b.exerciseIds.length>0&&b.exerciseIds.length<=200&&unique(b.exerciseIds)&&
      b.exerciseIds.every(e=>known.has(e)))||!unique(blocks.map(b=>b.id)))
      return result('invalid_template');
    return result('review_template',{blocks:blocks.map(b=>({id:b.id,title:b.title,exerciseIds:[...b.exerciseIds]}))});
  }
  // Shift only explicit planned/missed occurrences within the same civil week.
  // One occurrence per day, no merging or compensation. Dates marked for
  // concurrent/recovery review are never chosen by this mechanical preview.
  // An unknown past occurrence is not silently classified as a missed session.
  function previewWeek(input,template){
    if(!object(input)||template?.status!=='review_template'||!Array.isArray(template.blocks)||
      !template.blocks.every(b=>object(b)&&id(b.id))||!unique(template.blocks.map(b=>b.id))||
      !day(input.weekStart)||!day(input.asOf)||
      new Date(input.weekStart+'T12:00:00Z').getUTCDay()!==1)
      return result('invalid_week');
    const days=Array.from({length:7},(_,i)=>shift(input.weekStart,i));
    const within=x=>days.includes(x);
    const validDays=a=>Array.isArray(a)&&a.length<=7&&unique(a)&&a.every(within);
    const {availableDays,reviewDays,occurrences}=input;
    if(!within(input.asOf)||!validDays(availableDays)||!validDays(reviewDays)||
      !Array.isArray(occurrences)||occurrences.length>7)
      return result('invalid_week');
    const blockIds=new Set(template.blocks.map(b=>b.id));
    const statuses=['planned','missed','completed','in_progress','unknown'];
    if(!occurrences.every(o=>object(o)&&id(o.id)&&blockIds.has(o.blockId)&&within(o.day)&&
      statuses.includes(o.status)&&(!(o.status==='missed'||o.status==='completed'||o.status==='in_progress')||o.day<=input.asOf))||
      !unique(occurrences.map(o=>o.id))||!unique(occurrences.map(o=>o.day)))
      return result('invalid_week');
    const review=new Set(reviewDays);
    const allowed=new Set(availableDays.filter(d=>d>=input.asOf&&!review.has(d)));
    const occupied=new Set();
    const rows=[], movable=[];
    const emit=(o,proposedDay,reason)=>rows.push({id:o.id,blockId:o.blockId,originalDay:o.day,status:o.status,proposedDay,reason});
    // Protect completed/active/unknown/past unconfirmed records first.
    for(const o of occurrences){
      if(['completed','in_progress','unknown'].includes(o.status)||o.status==='planned'&&o.day<input.asOf){
        occupied.add(o.day);
        emit(o,o.day,o.status==='completed'?'completed_preserved':o.status==='in_progress'?'active_preserved':'confirmation_required');
      }else if(o.status==='planned'&&allowed.has(o.day)){
        occupied.add(o.day);emit(o,o.day,'unchanged');
      }else movable.push(o);
    }
    // Keep unaffected appointments. Offer nearest free date for displaced
    // appointments, preferring later dates on ties. This is a scheduling
    // heuristic only: no inference about training load or recovery.
    for(const o of [...movable].sort((a,b)=>a.day.localeCompare(b.day))){
      const candidates=[...allowed].filter(d=>!occupied.has(d)&&!(o.status==='missed'&&d===o.day));
      candidates.sort((a,b)=>Math.abs(days.indexOf(a)-days.indexOf(o.day))-Math.abs(days.indexOf(b)-days.indexOf(o.day))||b.localeCompare(a));
      const proposed=candidates[0]??null;
      if(proposed)occupied.add(proposed);
      emit(o,proposed,proposed?'reschedule_review':'unplaced_review');
    }
    rows.sort((a,b)=>a.originalDay.localeCompare(b.originalDay));
    return result('review_week',{weekStart:input.weekStart,weekEnd:days[6],rows,
      requiresReview:rows.some(r=>r.reason!=='unchanged'&&r.reason!=='completed_preserved'),
      unplacedIds:rows.filter(r=>r.proposedDay===null).map(r=>r.id)});
  }
  // Resolve a preview for one civil day. A saved draft retains its own
  // snapshot across date changes; this resolver never rewrites it.
  function previewForDay(input,exercises){
    if(!object(input)||!day(input.date)||typeof input.hasDraft!=='boolean')
      return result('invalid_context');
    if(input.hasDraft)return result('preserve_draft');
    const base=previewTemplate(input.base,exercises);
    if(base.status!=='review_template')return result('invalid_base');
    const temp=input.temporary;
    if(temp==null)return {...base,source:'base'};
    if(!object(temp)||!day(temp.start)||!day(temp.end)||temp.end<temp.start)
      return result('invalid_interval');
    if(input.date<temp.start||input.date>temp.end)return {...base,source:'base'};
    const candidate=previewTemplate(temp.blocks,exercises);
    if(candidate.status!=='review_template')return result('invalid_temporary');
    return {...candidate,source:'temporary',through:temp.end};
  }
  function weekDates(date,offset=0){
    if(!day(date)||![0,1].includes(offset))return [];
    const monday=shift(date,7*offset-(new Date(date+'T12:00:00Z').getUTCDay()+6)%7);
    return Array.from({length:7},(_,i)=>shift(monday,i));
  }
  function validAvailability(weeks){
    return object(weeks)&&Object.keys(weeks).length<=1040&&Object.entries(weeks).every(([start,w])=>{
      const days=weekDates(start);
      return days[0]===start&&object(w)&&Object.keys(w).length===2&&
        [w.availableDays,w.muayDays].every(a=>Array.isArray(a)&&a.length<=7&&unique(a)&&a.every(d=>days.includes(d)));
    });
  }
  function mergeAvailability(local={},incoming={}){
    if(!validAvailability(local)||!validAvailability(incoming))return null;
    const weeks={...incoming,...local};
    if(!validAvailability(weeks))return null;
    const conflict=Object.keys(local).some(k=>incoming[k]&&['availableDays','muayDays'].some(field=>
      [...local[k][field]].sort().join()!==[...incoming[k][field]].sort().join()));
    return {weeks,conflict};
  }
  // Simulate one pending round. Never infer a missed session from an empty date.
  function suggestWeek({weekStart,asOf,availability,queue,hasDraft,occupied=[],blocksByDay}){
    if(!day(asOf)||![weekDates(asOf)[0],weekDates(asOf,1)[0]].includes(weekStart)||
       !validAvailability({[weekStart]:availability})||!object(queue))return result('invalid_week');
    if(hasDraft)return result('preserve_draft');
    if(queue.sideReviewRequired)return result('review_sides');
    if(!Array.isArray(queue.pending)||queue.pending.length>7||!unique(queue.pending)||
       !Array.isArray(occupied)||!object(blocksByDay))return result('invalid_week');
    const {availableDays,muayDays}=availability;
    const pending=queue.pending.slice();
    const dates=weekDates(weekStart).filter(d=>d>=asOf&&availableDays.includes(d)&&
      !occupied.includes(d)&&!(d===asOf&&queue.rest));
    if(queue.id&&pending.includes(queue.id)&&dates.includes(asOf))
      pending.unshift(...pending.splice(pending.indexOf(queue.id),1));
    // At most 7 dates x 128 masks. Maximize placed blocks, then minimize
    // shared days. Iteration order breaks ties by earlier date and queue order.
    const memo=new Map();
    function best(i,mask){
      if(i===dates.length)return {rows:[],shared:0};
      const key=i*128+mask;
      if(memo.has(key))return memo.get(key);
      const date=dates[i],muay=muayDays.includes(date);
      let winner=null;
      for(let j=0;j<=pending.length;j++){
        const blockId=pending[j];
        if(blockId&&((mask&(1<<j))||!blocksByDay[date]?.includes(blockId)||
           (date===asOf&&queue.id&&blockId!==queue.id)))continue;
        const tail=best(i+1,blockId?mask|(1<<j):mask);
        const option=blockId?{rows:[{date,blockId,muay},...tail.rows],shared:tail.shared+Number(muay)}:tail;
        if(!winner||option.rows.length>winner.rows.length||
          (option.rows.length===winner.rows.length&&option.shared<winner.shared))winner=option;
      }
      memo.set(key,winner);
      return winner;
    }
    const {rows}=best(0,0);
    return result('review_week',{rows,unplacedIds:pending.filter(id=>!rows.some(r=>r.blockId===id))});
  }
  root.ForjaWeeklyPlanner={suggestWeek,weekDates,validAvailability,mergeAvailability,previewTemplate,previewWeek,previewForDay};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaWeeklyPlanner;
})(typeof globalThis!=='undefined'?globalThis:this);
