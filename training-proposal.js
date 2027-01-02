// Lote 4. Read-only proposal. See docs/geracao-ficha-lote4.md for scope and heuristics.
(function(root) {
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const equipment=node?require('./training-equipment.js'):root.ForjaTrainingEquipment;
  const onboarding=node?require('./consultive-onboarding.js'):root.ForjaConsultiveOnboarding;
  const anatomy=node?require('./exercise-anatomy.js'):root.ForjaExerciseAnatomy;
  const register=(node?require('./evidence-library.js'):root.ForjaEvidence)?.register;
  const prescription=node?require('./consultive-prescription.js'):root.ForjaConsultivePrescription;
  const data=node?require('./data.js'):root.AcademiaData;
  const flex=node?require('./flex.js'):root.ForjaFlex;
  const metadata=new Map([...flex.catalog,...data.exercises].map(x=>[x.id,x]));
  const regions=[
    ['quadriceps','hamstrings','adductors','hipAbductors'],['lats','rhomboids','midTraps','upperTraps'],
    ['chest'],['frontDelts','rearDelts','sideDelts'],['abs','obliques'],['calves'],['glutes'],
    ['biceps','triceps','forearms']
  ];
  const patterns=[['knee','hip'],['pull'],['push'],['push'],['trunk'],['calf'],['hip'],[]];
  const week=x=>Array.isArray(x)&&x.length===7&&Array.from(x).every(i=>i===0||i===1);
  const compare=(a,b)=>a<b?-1:a>b?1:0;
  const empty=status=>({status,autoApply:false,sessions:[]});

  // At most 127 nonempty subsets. Sunday and Monday are adjacent.
  function schedule(days,other,count) {
    let best=[],cost=Infinity;
    for(let mask=1;mask<128;mask++){
      const selected=days.flatMap((d,i)=>d && mask&(1<<i)?[i]:[]);
      if(selected.length!==count)continue;
      let score=0;
      selected.forEach((day,i)=>{
        const next=selected[(i+1)%count];
        const gap=(next-day+7)%7||7;
        score+=other[day]*100+(gap===1?20:0)+gap*gap;
      });
      if(score<cost){cost=score;best=selected;}
    }
    return best;
  }

  function generate({answers,sites,location,avoid=[],days,other,prefs=[],catalog}={}){
    if(!equipment||!onboarding||!anatomy||!register)return empty('catalog_pending');
    if(!answers || !week(days)||!week(other)||!days.includes(1)||!Array.isArray(prefs)||
       !Array.from(prefs).every(i=>Number.isInteger(i)&&i>=0&&i<regions.length)||
       !Array.isArray(answers.activities)||answers.activities.includes('martial_arts')!==other.includes(1))
      return empty('context_pending');
    if(!Array.isArray(catalog)||catalog.some(x=>!x||typeof x.id!=='string'))return empty('catalog_pending');
    if(!Array.isArray(avoid)||!Array.isArray(answers.excludeIds??[]))return empty('context_pending');
    const excluded=[...new Set([...avoid,...(answers.excludeIds??[])])];
    const confirmed=equipment.forPlanner(location,sites,excluded);
    if(!confirmed.answers)return empty('equipment_pending');
    const sorted=catalog.slice().sort((a,b)=>compare(a.id,b.id));
    const input={...answers,...confirmed.answers,days:days.filter(Boolean).length,
      priorityPatterns:[...new Set(prefs.flatMap(i=>patterns[i]))]};
    const result=onboarding.recommend({answers:input},sorted,register);
    const plan=result.recommendation;
    if(!['review_draft','partial_draft'].includes(plan.status))return empty(plan.status);
    if(result.input.readiness!=='ready'||result.questions.some(q=>q.required))return empty('context_pending');
    if(plan.concurrentReview)return empty('concurrent_review');

    const stable=plan.foundation||plan.returning||['strength','maintenance'].includes(plan.goal);
    const names=new Map(sorted.map(x=>[x.id,x.name]));
    const families=new Map(register.exerciseReview.families.flatMap(f=>f.exerciseIds.map(id=>[id,f.id])));
    const valid=new Set(confirmed.ids);
    const used=new Set(),seenFamilies=new Set(),covered=new Set(),signatures=new Set(),blocks=[];
    const siteNames=Object.keys(confirmed.answers.access);
    const options=new Map();
    function info(id){
      if(!options.has(id)){
        const needs=siteNames.map(k=>equipment.assess(id,sites[k].items).matched);
        const main=anatomy.describe(id).main;
        options.set(id,{id,name:names.get(id),family:families.get(id),
          size:Math.max(...needs.map(o=>o.length)),
          station:needs.every(o=>o.length===1 && o[0]!=='bar'),
          targets:prefs.filter(i=>regions[i].some(m=>main.includes(m)))});
      }
      return options.get(id);
    }
    function score(x){
      let value=x.targets.length?100:0;
      if(x.targets.some(t=>!covered.has(t)))value+=50;
      if(plan.foundation||plan.returning)value+=x.station?24:0;
      if(stable && used.has(x.id))value+=18;
      if(!stable && seenFamilies.has(x.family))value-=12;
      if(!stable && used.has(x.id))value-=6;
      return value-x.size*(plan.goal==='fat_loss'?5:1);
    }
    for(const session of plan.sessions){
      const exercises=[];
      for(const item of session.exercises){
        const pool=[item.exerciseId,...item.alternatives].filter(id=>valid.has(id)&&names.has(id));
        if(!pool.length)return empty('equipment_pending');
        const ranked=pool.map(info).sort((a,b)=>score(b)-score(a)||compare(a.id,b.id));
        const x=ranked[0];
        exercises.push({id:x.id,name:x.name,pattern:item.pattern,priority:!!x.targets.length,
          alternatives:ranked.slice(1).map(y=>y.id)});
        used.add(x.id);seenFamilies.add(x.family);
        x.targets.forEach(t=>covered.add(t));
      }
      exercises.sort((a,b)=>Number(b.priority)-Number(a.priority));
      const signature=exercises.map(x=>x.id).sort().join('|');
      if(plan.status==='partial_draft' && signatures.has(signature))continue;
      signatures.add(signature);
      blocks.push({structure:session.structure,minutes:session.illustrativeMinutes,exercises});
    }
    const selected=schedule(days,other,blocks.length);
    const sessions=blocks.map((block,i)=>({...block,day:selected[i],overlap:!!other[selected[i]]}));
    const proposal={status:plan.status,autoApply:false,requiresConfirmation:true,goal:plan.goal,
      foundation:plan.foundation,returning:plan.returning,sourceIds:plan.sourceIds,
      sessions,gaps:plan.gaps,unmet:prefs.filter(i=>!covered.has(i)),
      confirmedCount:valid.size,availableDays:input.days,
      consecutive:selected.length>1 && selected.some(d=>selected.includes((d+1)%7))};
    if(answers.contextConfirmed!==true)return proposal;
    const rx=prescription?.prescribe({...result.input,contextConfirmed:true},plan,register,[]);
    if(rx?.status!=='consultive_prescription_ready')return empty(rx?.status||'dose_pending');
    const editor={...proposal,range:rx.heuristic,budget:input.minutes,prefs:prefs.slice(),
      sourceIds:[...new Set([...plan.sourceIds,...rx.evidence.refIds])]};
    for(const block of sessions)for(const ex of block.exercises){
      ex.original=ex.id;
      ex.dose=initialDose(ex.id,editor.range);
    }
    return summarize(editor);
  }

  function initialDose(id,range){
    const meta=metadata.get(id);
    const timed=meta.timeBased===true||meta.mode==='isometric';
    return {timed,side:!!meta.repPerSide,sets:range.setsPerExercise[0],
      target:timed?meta.low:range.reps[1],rir:timed?null:range.rir[1],rest:range.restSec[1]};
  }
  function limits(plan,ex){
    const meta=metadata.get(ex.id),r=plan.range;
    return {sets:r.setsPerExercise,target:ex.dose.timed?[meta.low,meta.high]:r.reps,
      rir:ex.dose.timed?null:r.rir,rest:r.restSec};
  }
  function summarize(plan){
    const counts=new Map();
    for(const block of plan.sessions){
      let seconds=300;
      for(const ex of block.exercises){
        const d=ex.dose, main=anatomy.describe(ex.id).main;
        ex.priority=plan.prefs.some(i=>regions[i].some(m=>main.includes(m)));
        main.forEach(m=>counts.set(m,(counts.get(m)||0)+d.sets));
        seconds+=120+d.sets*(d.timed?d.target:60)*(d.side?2:1)+(d.sets-1)*d.rest;
      }
      block.minutes=Math.ceil(seconds/60);
      block.overBudget=block.minutes>plan.budget;
    }
    plan.unmet=plan.prefs.filter(i=>!regions[i].some(m=>counts.has(m)));
    plan.muscles=[...counts].map(([id,total])=>({id,total,level:Math.ceil(3*total/Math.max(...counts.values()))}));
    return plan;
  }
  // Never accept an exercise object or arbitrary dose from the UI.
  function edit(plan,day,index,field,value){
    if(!plan?.range || !Number.isInteger(index))return plan;
    const copy=structuredClone(plan),block=copy.sessions.find(s=>s.day===day);
    const ex=block?.exercises[index];
    if(!ex)return plan;
    if(field==='replace'||field==='reset'){
      const id=field==='reset'?ex.original:value;
      if(!metadata.has(id)||block.exercises.some((x,i)=>i!==index&&x.id===id))return plan;
      if(id!==ex.id){
        if(!ex.alternatives.includes(id))return plan;
        ex.alternatives=ex.alternatives.map(x=>x===id?ex.id:x);
        ex.id=id;
        ex.name=metadata.get(id).name;
      } else if(field!=='reset')return plan;
      ex.dose=initialDose(id,copy.range);
    } else {
      const bounds=limits(copy,ex);
      if(!Object.hasOwn(bounds,field)||!bounds[field]||!Number.isInteger(value))return plan;
      const [lo,hi]=bounds[field];
      if(value<lo||value>hi)return plan;
      ex.dose[field]=value;
    }
    return summarize(copy);
  }
  const api=Object.freeze({generate,edit,limits});
  if(node)module.exports=api;
  else root.ForjaTrainingProposal=api;
})(typeof window==='undefined'?globalThis:window);
