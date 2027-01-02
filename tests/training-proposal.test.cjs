'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {generate}=require('../training-proposal.js');
const E=require('../training-equipment.js');
const {all,synthetic}=require('../scripts/audit_training_catalog.cjs');
const A=require('../exercise-anatomy.js');
const site=(items,confirmedIds=E.ids)=>({confirmed:true,items,confirmedIds});
const gym=site(Object.keys(E.labels));
const base={answers:synthetic,sites:{gym},location:'gym',catalog:all,
  days:[1,0,1,0,1,0,0],other:Array(7).fill(0)};
const run=(answers={},changes={})=>generate({...base,answers:{...synthetic,...answers},...changes});
const ids=p=>p.sessions.flatMap(s=>s.exercises.map(x=>x.id));
test('proposal: safety, adult scope, current context, intensity and modality gates',()=>{
  for(const a of [{adult:'unknown'},{adult:'minor'},{safety:undefined},{safety:['movement_pain']},
    {safety:['urgent_symptoms']},{readiness:'unknown'},{readiness:'fatigued'},{trend:'declining'},
    {activities:['other']},{activities:['running'],effortByActivity:{running:'hard'}},{goal:'conditioning'}]){
    assert.equal(run(a).sessions.length,0,JSON.stringify(a));
  }
  for(const changes of [{days:[1]},{other:[1,0,0,0,0,0,0]},{sites:{}},{sites:{gym:site(['floor'],[])}},
    {avoid:['not-real']},{prefs:[8]},{location:'mixed'}]) assert.deepEqual(run({},changes).sessions,[]);
});
test('proposal: deterministic, read-only, goal and primary muscle matter',()=>{
  const before=JSON.stringify(base);
  const strength=run({goal:'strength'}),mass=run();
  assert.equal(mass.status,'review_draft');
  assert.notDeepEqual(ids(strength),ids(mass));
  assert.deepEqual(run({},{catalog:[...all].reverse()}),mass);
  for(const [i,muscle] of [[2,'chest'],[3,'frontDelts'],[6,'glutes']]){
    const p=run({},{prefs:[i]});
    assert.ok(ids(p).some(id=>A.describe(id).main.includes(muscle)),muscle);
    assert.ok(p.sessions.some(s=>s.exercises[0].priority));
  }
  assert.ok(run({},{prefs:[7]}).unmet.includes(7));
  assert.equal(JSON.stringify(base),before);
});
test('proposal: no pooling across locations, no duplicate floor-only session or invented access',()=>{
  const sites={gym,home:site(['floor'])};
  for(const location of ['mixed','home_none']){
    const p=run({continuity:'returning'},{sites,location});
    assert.equal(p.status,'partial_draft');
    assert.ok(p.gaps.includes('pull'));
    assert.ok(ids(p).every(id=>E.assess(id,['floor']).status==='compatible'));
    assert.equal(new Set(p.sessions.map(s=>s.exercises.map(x=>x.id).sort().join())).size,p.sessions.length);
  }
  const p=run({},{location:'home_none',sites:{home:site(['floor'],['dead-bug'])}});
  assert.deepEqual(ids(p),['dead-bug']);
});
test('proposal: use actual weekdays, avoid Muay overlaps, flag unavoidable conflicts',()=>{
  const answers={activities:['martial_arts'],effortByActivity:{martial_arts:'moderate'},continuity:'returning'};
  const p=run(answers,{other:[0,0,1,0,0,0,0]});
  assert.deepEqual(p.sessions.map(s=>s.day),[0,4]);
  assert.equal(p.returning,true);
  const unavoidable=run(answers,{days:[1,0,0,0,0,0,1],other:[1,0,0,0,0,0,0]});
  assert.equal(unavoidable.consecutive,true);
  assert.equal(unavoidable.sessions[0].overlap,true);
});
test('proposal: 2520 synthetic profiles, exclusions, alternatives, days and modelled minutes',()=>{
  let count=0;
  for(const goal of ['hypertrophy','strength','fat_loss','recomposition','conditioning','maintenance'])
  for(const [experience,continuity,technique] of [['starting','unknown','learning'],['starting','regular','learning'],
    ['months','regular','adequate'],['years','regular','adequate'],['months','returning','learning']])
  for(const minutes of [30,45,60,75])
  for(let n=1;n<=7;n++)
  for(const items of [gym.items,['floor','pair'],['pair','bench','floor']]){
    const days=Array.from({length:7},(_,i)=>Number(i<n));
    const p=run({goal,experience,continuity,technique,minutes,excludeIds:['supino-halteres']},
      {sites:{gym:site(items)},days,avoid:['graviton-barra']});
    count++;
    assert.equal(p.autoApply,false);
    if(goal==='conditioning'){assert.equal(p.status,'modality_review');continue;}
    assert.ok(p.sessions.length>0 && p.sessions.length<=Math.min(n,continuity==='returning'?2:experience==='starting'?3:4));
    assert.equal(new Set(p.sessions.map(s=>s.day)).size,p.sessions.length);
    for(const s of p.sessions){
      assert.ok(days[s.day] && s.minutes<=minutes);
      assert.equal(new Set(s.exercises.map(x=>x.id)).size,s.exercises.length);
      for(const x of s.exercises)for(const id of [x.id,...x.alternatives]){
        assert.ok(!['supino-halteres','graviton-barra'].includes(id));
        assert.equal(E.assess(id,items).status,'compatible');
      }
    }
  }
  assert.equal(count,2520);
});
const {edit,limits}=require('../training-proposal.js');
test('preview: confirmation, bounded editing, recalculated time and weekly direct sets',()=>{
  assert.equal(run().range,undefined);
  const p=run({contextConfirmed:true,goal:'strength',experience:'years'});
  const s=p.sessions[0], x=s.exercises[0], original=JSON.stringify(p);
  const high=limits(p,x).sets[1];
  const changed=edit(p,s.day,0,'sets',high);
  assert.equal(changed.sessions[0].exercises[0].dose.sets,high);
  assert.ok(changed.sessions[0].minutes>s.minutes);
  for(const id of A.describe(x.id).main){
    const total=plan=>plan.muscles.find(row=>row.id===id).total;
    assert.equal(total(changed)-total(p),high-x.dose.sets);
  }
  for(const [k,v] of [['sets',0],['sets',high+1],['sets',1.5],['rest',-1],['target',10000],['rir',20],['id',1],['__proto__',1]])
    assert.equal(edit(p,s.day,0,k,v),p);
  assert.equal(JSON.stringify(p),original);
  assert.deepEqual(edit(changed,s.day,0,'reset'),p);
  assert.ok(!run({contextConfirmed:true,safety:['movement_pain']}).range);
});
test('preview: substitutions stay in scope and update priorities, map and reset',()=>{
  const p=run({contextConfirmed:true},{prefs:[2],avoid:['supino-halteres']});
  const s=p.sessions[0],i=s.exercises.findIndex(x=>x.pattern==='push');
  const x=s.exercises[i],alt=x.alternatives.find(id=>A.describe(id).main.includes('frontDelts'));
  assert.ok(alt);
  for(const id of ['supino-halteres','unknown','stiff',s.exercises.at(-1).id])
    assert.equal(edit(p,s.day,i,'replace',id),p);
  const q=edit(p,s.day,i,'replace',alt);
  assert.equal(q.sessions[0].exercises[i].priority,false);
  assert.notDeepEqual(q.muscles,p.muscles);
  assert.deepEqual(edit(q,s.day,i,'reset'),p);
});
test('preview: timed movement uses catalog seconds and has no RIR',()=>{
  const p=run({contextConfirmed:true},{location:'home_none',sites:{home:site(['floor'],['prancha-frontal','dead-bug'])}});
  const day=p.sessions[0].day;
  const q=edit(p,day,0,'replace','prancha-frontal');
  const d=q.sessions[0].exercises[0].dose;
  assert.equal(d.timed,true);
  assert.equal(d.rir,null);
  assert.equal(d.target,20);
  assert.equal(edit(q,day,0,'rir',2),q);
  assert.equal(edit(q,day,0,'target',40).sessions[0].exercises[0].dose.target,40);
  assert.equal(edit(q,day,0,'replace','dead-bug').sessions[0].exercises[0].dose.side,true);
});
