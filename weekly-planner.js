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
      return days[0]===start&&object(w)&&Object.keys(w).every(k=>['availableDays','muayDays','muayEffort'].includes(k))&&
        [w.availableDays,w.muayDays].every(a=>Array.isArray(a)&&a.length<=7&&unique(a)&&a.every(d=>days.includes(d)))&&
        (w.muayEffort===undefined||object(w.muayEffort)&&Object.entries(w.muayEffort).every(([d,n])=>
          w.muayDays.includes(d)&&Number.isInteger(n)&&n>=1&&n<=10));
    });
  }
  function mergeAvailability(local={},incoming={}){
    if(!validAvailability(local)||!validAvailability(incoming))return null;
    const weeks={...incoming,...local};
    if(!validAvailability(weeks))return null;
    const conflict=Object.keys(local).some(k=>incoming[k]&&(local[k].muayDays.some(d=>local[k].muayEffort?.[d]!==incoming[k].muayEffort?.[d])||['availableDays','muayDays'].some(field=>
      [...local[k][field]].sort().join()!==[...incoming[k][field]].sort().join())));
    return {weeks,conflict};
  }
  // Planning preferences, not a measurement of recovery. Keep actual sessions
  // separate from estimates; a past appointment does not imply attendance.
  function recoveryContext({asOf,planned={},recorded=[],checkin,trained={},healthSignals=null}){
    const levels={},actual=new Set();
    for(const [d,n] of Object.entries(planned)){
      if(d>=asOf&&day(d))levels[d]=n>=9?2:n>=7?1:0;
    }
    for(const s of recorded){
      if(!day(s.day)||s.day>asOf||s.day<shift(asOf,-1))continue;
      const level=s.fatigue==='alta'||Number(s.intensity)>=9||Number(s.kneePain)>0?2:
        s.fatigue==='moderada'||Number(s.intensity)>=7?1:0;
      levels[s.day]=Math.max(actual.has(s.day)?levels[s.day]:0,level);
      actual.add(s.day);
    }
    const healthRest=healthSignals?.sleepLevel==='low';
    const rest=checkin?.energy==='baixa'||checkin?.fatigue==='alta'||
      healthRest||[...actual].some(d=>levels[d]===2);
    return {levels,actual,trained,rest,healthRest,healthSignals,checkin};
  }
  function recoveryCost(ctx,date,profile,previous,asOf){
    if(!ctx)return [];
    const reasons=[],yesterday=shift(date,-1);
    const muscles=profile?.muscles||[];
    const prior=[...(ctx.trained[yesterday]||[]),...(previous?.muscles||[])];
    if(muscles.some(m=>prior.includes(m)))reasons.push('mesmo grupo muscular em dias seguidos');
    if(profile?.lower){
      if(ctx.levels[date]>=1)reasons.push('pernas e Muay Thai intenso no mesmo dia');
      else if(ctx.levels[yesterday]>=1||ctx.levels[shift(date,1)]>=1)
        reasons.push('pernas perto de Muay Thai intenso');
      if(date===asOf&&ctx.checkin?.fatigue==='moderada')reasons.push('fadiga moderada hoje');
      if(date===asOf&&ctx.healthSignals?.activityLevel==='high')reasons.push('volume elevado de passos recentes');
    }
    if(date===asOf&&ctx.healthSignals?.sleepLevel==='moderate')reasons.push('sono moderado na noite anterior');
    return reasons;
  }
  // Simulate one pending round. Never infer a missed session from an empty date.
  function suggestWeek({weekStart,asOf,availability,queue,hasDraft,occupied=[],blocksByDay,recovery,profiles={}}){
    if(!day(asOf)||![weekDates(asOf)[0],weekDates(asOf,1)[0]].includes(weekStart)||
       !validAvailability({[weekStart]:availability})||!object(queue))return result('invalid_week');
    if(hasDraft)return result('preserve_draft');
    if(queue.sideReviewRequired)return result('review_sides');
    if(!Array.isArray(queue.pending)||queue.pending.length>7||!unique(queue.pending)||
       !Array.isArray(occupied)||!object(blocksByDay))return result('invalid_week');
    const {availableDays,muayDays}=availability;
    const pending=queue.pending.slice();
    const protectedDays=availableDays.filter(d=>d>=asOf&&(
      (d===asOf&&(queue.rest||recovery?.rest))||recovery?.levels[d]===2));
    const dates=weekDates(weekStart).filter(d=>d>=asOf&&availableDays.includes(d)&&
      !occupied.includes(d)&&!protectedDays.includes(d));
    if(queue.id&&pending.includes(queue.id)&&dates.includes(asOf))
      pending.unshift(...pending.splice(pending.indexOf(queue.id),1));
    // Prefer more pending blocks, then fewer recovery conflicts, then
    // fewer shared dates. Include the prior block in the memoization key.
    const memo=new Map();
    function best(i,mask,prior){
      if(i===dates.length)return {rows:[],shared:0,cost:0};
      const key=[i,mask,prior].join(':');
      if(memo.has(key))return memo.get(key);
      const date=dates[i],muay=muayDays.includes(date)||Boolean(recovery?.actual.has(date));
      let winner=null;
      for(let j=0;j<=pending.length;j++){
        const blockId=pending[j];
        if(blockId&&((mask&(1<<j))||!blocksByDay[date]?.includes(blockId)||
           (date===asOf&&queue.id&&blockId!==queue.id)))continue;
        const tail=best(i+1,blockId?mask|(1<<j):mask,blockId);
        const previous=prior&&dates[i-1]===shift(date,-1)?profiles[dates[i-1]]?.[prior]:null;
        const reasons=blockId?recoveryCost(recovery,date,profiles[date]?.[blockId],previous,asOf):[];
        const option=blockId?{rows:[{date,blockId,muay,...(reasons.length?{reasons}:{})},...tail.rows],cost:tail.cost+reasons.length,shared:tail.shared+Number(muay)}:tail;
        if(!winner||option.rows.length>winner.rows.length||
          (option.rows.length===winner.rows.length&&(option.cost<winner.cost||option.cost===winner.cost&&option.shared<winner.shared)))winner=option;
      }
      memo.set(key,winner);
      return winner;
    }
    const {rows}=best(0,0);
    return result('review_week',{rows,protectedDays,unplacedIds:pending.filter(id=>!rows.some(r=>r.blockId===id))});
  }
  // Actual sets stay separate from the simulated schedule. Missing primary
  // work is not absence of indirect work or a recommendation to add sets.
  function muscleReview({month,recent,week,previous=[],targets,planned,asOf,caution=false}){
    if(!month?.validToday||!recent?.validToday||!week?.validToday||
       month.completedSessions<3||month.coverage==null||month.coverage<.8||
       month.sideCoveragePartial||recent.sideCoveragePartial||
       (recent.totalSets>0&&!(recent.coverage>=.8)))
      return result('insufficient_history',{rows:[]});
    const rows=[];
    for(const id of targets){
      const m=month.byId[id],r=recent.byId[id],w=week.byId[id];
      if(!m||!r||!w)continue;
      const prior=previous.map(h=>h.validToday&&h.coverage>=.8&&!h.sideCoveragePartial?h.byId[id]?.directSets:null);
      const decline=prior.length===3&&prior.every(n=>n>r.directSets);
      const lastDirect=(m.exercises||[]).filter(e=>e.directSets>0).map(e=>e.lastDay).sort().at(-1);
      if(!decline&&(r.directSets>0||(m.directSets>2&&(!lastDirect||lastDirect>shift(asOf,-21)))))continue;
      const blocks=planned.filter(b=>b.direct[id]>0);
      const projected=blocks.reduce((n,b)=>n+b.direct[id],0);
      const review=caution||Boolean(r.lastDay&&r.lastDay>=shift(asOf,-1))||
        blocks.some(b=>b.review);
      rows.push({id,trend:decline?prior:null,label:m.label,direct30:m.directSets,direct7:r.directSets,
        indirect7:r.indirectSets,weekDirect:w.directSets,projected,
        blocks:blocks.map(b=>b.id),review});
    }
    rows.sort((a,b)=>Number(a.projected>0)-Number(b.projected>0)||
      a.direct30-b.direct30||a.indirect7-b.indirect7);
    return result('review_muscles',{rows});
  }
  // Alternatives are independent, each conserving the weekly working-set count.
  function adjustmentOptions({report,planned,catalog,recent,month,recovery,asOf}){
    const finish=(reason,options=[])=>result(reason,{options});
    if(report?.status!=='review_muscles'||!report.rows.length)return finish('no_evidence');
    const c=recovery.checkin;
    if(recovery.rest||c?.energy==='baixa'||['alta','moderada'].includes(c?.fatigue)||
      Number(c?.kneePain)>0)return finish('recovery');
    const eligible=planned.filter(b=>!b.review&&b.date>=asOf&&
      !recovery.actual.has(b.date)&&recovery.levels[b.date]===undefined);
    if(!eligible.length)return finish('no_slot');
    const near=(d,e)=>Math.abs(Date.parse(d)-Date.parse(e))===86400000;
    const fits=(ex,b)=>{
      if(!ex.safe||!ex.main.length)return false;
      if(ex.lower&&[shift(b.date,-1),shift(b.date,1)].some(d=>recovery.levels[d]>=1))return false;
      return !ex.main.some(m=>recovery.trained[shift(b.date,-1)]?.includes(m)||
        planned.some(p=>near(p.date,b.date)&&p.direct[m]>0));
    };
    const options=[];
    const used=new Set();
    const targets=report.rows.filter(r=>!r.review);
    const missing=targets.filter(r=>!r.projected);
    for(const r of missing){
      const choices=catalog.filter(e=>e.main.includes(r.id)&&!used.has(e.id)&&
        !planned.some(b=>b.items.some(x=>x.id===e.id)));
      const pairs=eligible.flatMap(b=>choices.filter(ex=>fits(ex,b)).map(ex=>({b,ex})));
      pairs.sort((a,b)=>Number(!!b.ex.familiar)-Number(!!a.ex.familiar)||
        Number(b.ex.group===b.b.id)-Number(a.ex.group===a.b.id)||a.b.total-b.b.total);
      if(!pairs.length)continue;
      let option;
      for(const {b,ex} of pairs){
        const donor=b.items.find(x=>x.safe&&x.sets>=2&&x.main.length&&x.main.every(m=>
          !ex.main.includes(m)&&!report.rows.some(row=>row.id===m)&&
          recent.byId[m]?.directSets>=6&&month.byId[m]?.directSets>=9&&
          b.items.some(y=>y.id!==x.id&&y.sets>0&&y.main.includes(m))));
        if(!donor)continue;
        option={kind:'swap',region:r.label,date:b.date,block:b.id,target:ex,source:donor};
        break;
      }
      const {b,ex}=pairs[0];
      option??={kind:'exercise',region:r.label,date:b.date,block:b.id,target:ex};
      used.add(option.target.id);
      options.push(option);
    }
    // A split only moves one existing working set from a longer day.
    for(const r of targets.filter(x=>x.projected)){
      for(const from of eligible){
        const target=from.items.find(x=>x.safe&&x.sets>=2&&x.main.includes(r.id)&&!used.has(x.id));
        if(!target)continue;
        const to=eligible.filter(b=>b!==from&&from.total-b.total>=2&&fits(target,b)&&
          !target.main.some(m=>b.direct[m]>0)).sort((a,b)=>a.total-b.total)[0];
        if(!to)continue;
        options.push({kind:'move',region:r.label,target,block:from.id,date:from.date,
          to:to.id,toDate:to.date,fromTotal:from.total,toTotal:to.total});
        used.add(target.id);
        break;
      }
    }
    const selected=['swap','move','exercise'].map(k=>options.find(x=>x.kind===k)).filter(Boolean);
    return finish(selected.length?'review_options':'no_safe_change',selected);
  }
  // The overlay never changes the library or the exercise catalog.
  function validChanges(changes){
    return object(changes)&&Object.keys(changes).length<=1040&&Object.entries(changes).every(([start,x])=>{
      const dates=weekDates(start);
      return dates[0]===start&&object(x)&&['swap','move','exercise'].includes(x.kind)&&
        [x.source,x.target,x.block,x.to].every(id)&&dates.includes(x.date)&&dates.includes(x.toDate)&&
        Number.isInteger(x.before)&&x.before>=2&&x.before<=12&&
        (x.kind==='move'?x.source===x.target&&x.block!==x.to&&x.date!==x.toDate:
          x.source!==x.target&&x.block===x.to&&x.date===x.toDate);
    });
  }
  function makeChange(option,planned,sourceId){
    const from=planned.find(p=>p.id===option.block&&p.date===option.date);
    const moving=option.kind==='move';
    const to=moving?planned.find(p=>p.id===option.to&&p.date===option.toDate):from;
    const source=from?.items.find(x=>x.id===(moving?option.target.id:option.source?.id||sourceId));
    if(!source?.safe||!option.target.safe||from.review||!to||to.review||to.items.length>=30||
       to.items.some(x=>x.id===option.target.id)||source.sets<2)return null;
    const change={kind:option.kind,source:source.id,target:option.target.id,before:source.sets,
      block:from.id,date:from.date,to:to.id,toDate:to.date};
    return validChanges({[weekDates(from.date)[0]]:change})?change:null;
  }
  function changeFor(changes,date,block){
    if(!changes||!day(date))return null;
    const x=changes[weekDates(date)[0]];
    if(!x)return null;
    const remove=x.date===date&&x.block===block,add=x.toDate===date&&x.to===block;
    return remove||add?{change:x,remove,add}:null;
  }
  function changeSets(sets,role){
    if(!role)return sets;
    const working=sets.filter(s=>!s.warmup);
    if(role==='add'){
      const first=working[0]||{load:'',warmup:false};
      return [...sets.filter(s=>s.warmup),first].map(s=>({...s,reps:'',rir:''}));
    }
    if(working.length<2)return sets;
    const index=sets.lastIndexOf(working.at(-1));
    return sets.filter((_,i)=>i!==index);
  }
  root.ForjaWeeklyPlanner={validChanges,makeChange,changeFor,changeSets,adjustmentOptions,muscleReview,recoveryContext,suggestWeek,weekDates,validAvailability,mergeAvailability,previewTemplate,previewWeek,previewForDay};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaWeeklyPlanner;
})(typeof globalThis!=='undefined'?globalThis:this);
