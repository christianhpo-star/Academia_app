/* Evidence-informed starting estimates, not measured expenditure. See docs/nutrition-goals.md. */
(function(root){
  'use strict';
  const CARDIO=root.ForjaCardio||(typeof require==='function'?require('./cardio.js'):null);
  const KEYS=['energyKcal','proteinG','carbsG','fatG','fiberG'];
  const range=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
  const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
  const profileKeys={heightCm:[100,250],age:[18,100],weightKg:[30,350],activity:[1.2,1.9]};
  function validProfile(p){
    return p&&typeof p==='object'&&!Array.isArray(p)&&Object.entries(profileKeys).every(([k,r])=>p[k]==null||range(p[k],...r))&&
      (p.age==null||Number.isInteger(p.age))&&['','male','female'].includes(p.sex)&&
      ['recomposition','loss','maintain','gain'].includes(p.goal)&&typeof p.adultScope==='boolean'&&date(p.confirmedAt);
  }
  function validTarget(t){return t&&typeof t==='object'&&typeof t.id==='string'&&/^[\w:-]{1,100}$/.test(t.id)&&date(t.from)&&
    ['suggested','manual','professional'].includes(t.source)&&
    KEYS.every(k=>t.values?.[k]===null||range(t.values?.[k],1,k==='energyKcal'?10000:1000))&&
    (t.profile==null||validProfile(t.profile))&&typeof t.formula==='string'&&t.formula.length<80;}
  const validTargetTombstone=t=>t&&typeof t==='object'&&!Array.isArray(t)&&typeof t.id==='string'&&/^[\w:-]{1,100}$/.test(t.id)&&
    (typeof t.deletedAt==='number'&&Number.isFinite(t.deletedAt)&&t.deletedAt>0);
  const validTargetTombstones=list=>Array.isArray(list)&&list.length<=1000&&list.every(validTargetTombstone)&&
    new Set(list.map(t=>t.id)).size===list.length;
  function mergeTargetTombstones(a,b){
    const map=new Map();
    for(const list of [a,b]){
      if(!Array.isArray(list))continue;
      for(const t of list){
        if(!validTargetTombstone(t))continue;
        const prev=map.get(t.id);
        if(!prev||t.deletedAt>prev.deletedAt)map.set(t.id,{id:t.id,deletedAt:t.deletedAt});
      }
    }
    return [...map.values()].sort((x,y)=>x.id.localeCompare(y.id));
  }
  function recordTargetDeletions(before,after,existing=[],at=Date.now()){
    const afterIds=new Set((Array.isArray(after)?after:[]).map(t=>t?.id).filter(Boolean));
    const map=new Map((Array.isArray(existing)?existing:[]).filter(validTargetTombstone).map(t=>[t.id,{id:t.id,deletedAt:t.deletedAt}]));
    for(const id of afterIds)map.delete(id);
    for(const t of Array.isArray(before)?before:[]){
      if(t?.id&&!afterIds.has(t.id)&&/^[\w:-]{1,100}$/.test(t.id))map.set(t.id,{id:t.id,deletedAt:at});
    }
    return [...map.values()].sort((x,y)=>x.id.localeCompare(y.id)).slice(-1000);
  }
  function validSettings(s){return (s.closeDayHour===undefined||s.closeDayHour===null||(Number.isInteger(s.closeDayHour)&&s.closeDayHour>=0&&s.closeDayHour<=23))&&
    (s.profile===undefined||validProfile(s.profile))&&
    (s.targets===undefined||(Array.isArray(s.targets)&&s.targets.length<=1000&&s.targets.every(validTarget)&&new Set(s.targets.map(t=>t.id)).size===s.targets.length))&&
    (s.targetTombstones===undefined||validTargetTombstones(s.targetTombstones));}
  function estimate(p){
    if(!validProfile(p)||!p.adultScope||Object.keys(profileKeys).some(k=>p[k]==null)||!p.sex)
      return {error:'Confirme altura, idade adulta, peso, atividade e parâmetro da fórmula. Metas manuais continuam disponíveis.'};
    const resting=10*p.weightKg+6.25*p.heightCm-5*p.age+(p.sex==='male'?5:-161);
    const maintenance=resting*p.activity;
    const factor={loss:.9,recomposition:1,maintain:1,gain:1.05}[p.goal];
    const energyKcal=Math.round(maintenance*factor/10)*10;
    const proteinG=Math.round(p.weightKg*1.8),fatG=Math.round(energyKcal*.25/9);
    const carbsG=Math.round((energyKcal-4*proteinG-9*fatG)/4);
    if(resting<=0||carbsG<=0||energyKcal<resting)return {error:'O perfil produziu uma estimativa inconsistente. Revise os dados ou use metas profissionais.'};
    return {values:{energyKcal,proteinG,carbsG,fatG,fiberG:25},resting:Math.round(resting),maintenance:Math.round(maintenance),
      formula:'mifflin-1990-forja-v1',warnings:[
        'Estimativa inicial: atividade inclui a rotina e os treinos; não somamos calorias de sessões novamente.',
        '1,8 g/kg de proteína, 25% de gordura e ajuste de energia são escolhas iniciais editáveis, não valores ótimos medidos.',
        ...(carbsG/p.weightKg<3?['Carboidratos abaixo de 3 g/kg: confira energia e desempenho se houver treinos exigentes.']:[])]};
  }
  // A professional reference is selected exclusively from valid, dated local
  // records. The historic priorPrescriptionTarget may exist in older backups.
  // Nothing is created, applied or rewritten during loading.
  function professionalReference(settings,day){
    if(!date(day))return null;
    const list=Array.isArray(settings?.targets)?settings.targets:[];
    const candidates=[...list,settings?.priorPrescriptionTarget].filter(t=>
      validTarget(t)&&t.source==='professional'&&t.from<=day&&KEYS.some(k=>t.values[k]!=null));
    return candidates.sort((a,b)=>b.from.localeCompare(a.from))[0]||null;
  }
  function professionalTarget(from,reference){
    if(!date(from)||!validTarget(reference)||reference.source!=='professional'||
      reference.from>from||!KEYS.some(k=>reference.values[k]!=null))return null;
    const target={id:'professional-'+from,from,source:'professional',
      values:Object.fromEntries(KEYS.map(k=>[k,reference.values[k]])),
      profile:reference.profile==null?null:JSON.parse(JSON.stringify(reference.profile)),
      formula:reference.formula};
    return validTarget(target)?target:null;
  }
  // Mifflin-St Jeor predicts resting energy expenditure (REE/RMR), not a measured BMR
  // or total daily expenditure. Latest dated diary weight takes priority over an old profile.
  function restingFromState(state,day){
    const p=state?.nutrition?.settings?.profile;
    const weights=(state?.weights||[])
      .filter(w=>w&&date(w.date)&&w.date<=day&&range(Number(w.weight),30,350))
      .sort((a,b)=>b.date.localeCompare(a.date));
    const weightRecord=weights[0]||null;
    const weightKg=weightRecord?Number(weightRecord.weight):p?.weightKg;
    const missing=[];
    if(!range(weightKg,30,350))missing.push('peso');
    if(!range(p?.heightCm,100,250))missing.push('altura');
    if(!range(p?.age,18,100)||!Number.isInteger(p?.age))missing.push('idade');
    if(!['male','female'].includes(p?.sex))missing.push('parâmetro da fórmula');
    if(missing.length)return {valueKcal:null,missing,weightKg:range(weightKg,30,350)?weightKg:null,
      weightDate:weightRecord?.date||null,formula:'mifflin-st-jeor-1990'};
    const kcal=Math.round(10*weightKg+6.25*p.heightCm-5*p.age+(p.sex==='male'?5:-161));
    return {valueKcal:kcal,missing:[],weightKg,weightDate:weightRecord?.date||null,
      formula:'mifflin-st-jeor-1990'};
  }
  function active(settings,day){return (settings.targets||[]).filter(t=>t.from<=day).sort((a,b)=>b.from.localeCompare(a.from))[0]||null;}
  function difference(v){return KEYS.slice(0,4).some(k=>v[k]==null)?null:Math.round(v.energyKcal-4*v.proteinG-4*v.carbsG-9*v.fatG);}
  function context(state,day){
    const strengthRows=(state.sessions||[]).filter(s=>!CARDIO?.isStandalone?.(s));
    const cardioRows=(state.sessions||[]).filter(s=>CARDIO?.isStandalone?.(s));
    const dateOf=s=>s.day||s.date||s.timestamp?.slice(0,10);
    const strength=strengthRows.filter(s=>dateOf(s)===day).length;
    const cardio=cardioRows.filter(s=>dateOf(s)===day).length;
    const muay=(state.muay?.sessions||[]).filter(s=>(s.day||s.date)===day).length;
    const weights=(state.weights||[]).filter(w=>!w.initial&&w.date<=day).sort((a,b)=>a.date.localeCompare(b.date));
    const cutoff=new Date(day+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-28);
    const recent=weights.filter(w=>w.date>=cutoff.toISOString().slice(0,10));
    const measurements=(state.bodyMeasurements||[]).filter(m=>m.date<=day).sort((a,b)=>a.date.localeCompare(b.date));
    const measures=measurements.length;
    const abdomen=measurements.filter(m=>m.date>=cutoff.toISOString().slice(0,10)&&Number.isFinite(m.values?.abdomen));
    const abdomenChange=abdomen.length>=2&&Date.parse(abdomen.at(-1).date)-Date.parse(abdomen[0].date)>=14*86400000?Math.round((abdomen.at(-1).values.abdomen-abdomen[0].values.abdomen)*10)/10:null;
    const week=new Date(day+'T12:00:00Z');week.setUTCDate(week.getUTCDate()-6);const weekStart=week.toISOString().slice(0,10);
    const inWeek=d=>d>=weekStart&&d<=day;
    const weeklyStrength=strengthRows.filter(s=>inWeek(dateOf(s))).length;
    const weeklyCardio=cardioRows.filter(s=>inWeek(dateOf(s))).length;
    const weeklyMuay=(state.muay?.sessions||[]).filter(s=>inWeek(s.day||s.date)).length;
    return {strength,muay,cardio,measures,abdomenChange,weeklyStrength,weeklyMuay,weeklyCardio,recentWeights:recent.length,
      weightChange:recent.length>=2&&Date.parse(recent.at(-1).date)-Date.parse(recent[0].date)>=14*86400000?Math.round((recent.at(-1).weight-recent[0].weight)*10)/10:null};
  }
  const api={KEYS,validProfile,validTarget,validTargetTombstones,mergeTargetTombstones,recordTargetDeletions,validSettings,estimate,active,difference,context,professionalReference,professionalTarget,restingFromState};root.ForjaNutritionGoals=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
