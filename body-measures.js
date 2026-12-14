(function installBodyMeasures(root) {
  'use strict';
  // Values are stored only in local browser data or private backup exports.
  // NEVER add a person's measurements to the public source defaults.
  const FIELDS=Object.freeze([
    {id:'neck',label:'Pescoço',x:25,y:17},
    {id:'chest',label:'Peitoral',x:50,y:27},
    {id:'armRight',label:'Braço direito',x:17,y:32},
    {id:'armLeft',label:'Braço esquerdo',x:83,y:32},
    {id:'forearmRight',label:'Antebraço direito',x:14,y:43},
    {id:'forearmLeft',label:'Antebraço esquerdo',x:86,y:43},
    {id:'abdomen',label:'Abdômen (umbigo)',x:50,y:39},
    {id:'hip',label:'Quadril',x:50,y:52},
    {id:'thighRight',label:'Coxa direita',x:33,y:65},
    {id:'thighLeft',label:'Coxa esquerda',x:67,y:65},
    {id:'calfRight',label:'Panturrilha direita',x:33,y:83},
    {id:'calfLeft',label:'Panturrilha esquerda',x:67,y:83},
  ]);
  const IDS=new Set(FIELDS.map(f=>f.id));
  const validDate=s=>{
    if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
    const date=new Date(s+'T12:00:00Z');
    return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===s;
  };
  function validRecord(item){
    if(!item||typeof item!=='object'||Array.isArray(item)||
      !validDate(item.date)||typeof item.id!=='string'||item.id.length>100||
      !item.values||typeof item.values!=='object'||Array.isArray(item.values))return false;
    const pairs=Object.entries(item.values);
    return pairs.length>0&&pairs.length<=FIELDS.length&&pairs.every(([key,value])=>
      IDS.has(key)&&typeof value==='number'&&Number.isFinite(value)&&value>0&&value<=300);
  }
  function validRecords(items){
    if(items===undefined)return true; // FORJA v1 backups did not include body measurements
    if(!Array.isArray(items)||items.length>2500)return false;
    const days=new Set(),ids=new Set();
    return items.every(item=>{
      if(!validRecord(item)||days.has(item.date)||ids.has(item.id))return false;
      days.add(item.date);ids.add(item.id);return true;
    });
  }
  const recent=items=>(items||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
  const findDay=(items,date)=>(items||[]).find(item=>item.date===date)||null;
  function upsert(items,date,values){
    if(!validDate(date)||!values||typeof values!=='object')return {error:'Data inválida.'};
    const cleaned={};
    for(const field of FIELDS){
      const value=values[field.id];
      if(value===undefined||value===null||value==='')continue;
      const n=typeof value==='string'?Number(value.replace(',','.')):value;
      if(!Number.isFinite(n)||n<=0||n>300)return {error:'Confira a medida de '+field.label+'.'};
      cleaned[field.id]=n;
    }
    if(!Object.keys(cleaned).length)return {error:'Informe pelo menos uma medida.'};
    const previous=findDay(items,date);
    const item={...previous,id:previous?.id||'body-'+date,date,values:cleaned};
    if(!validRecord(item))return {error:'Medidas inválidas.'};
    const rows=previous?items.map(x=>x.date===date?item:x):[...items,item];
    return validRecords(rows)?{items:rows,item}:{error:'Histórico incompatível.'};
  }
  function merge(current,incoming){
    const result=[...(current||[])],days=new Set(result.map(x=>x.date)),ids=new Set(result.map(x=>x.id));
    for(const item of incoming||[]){
      if(!days.has(item.date)&&!ids.has(item.id)){
        result.push(item);days.add(item.date);ids.add(item.id);
      }
    }
    return result;
  }
  function diff(current,previous,id){
    const a=current?.values?.[id],b=previous?.values?.[id];
    return Number.isFinite(a)&&Number.isFinite(b)?Math.round((a-b)*10)/10:null;
  }
  // Optional manual Galaxy Watch bioimpedance readings. Estimates, not clinical diagnosis.
  const BIO_FIELDS=Object.freeze([
    {id:'bodyFatPercent',label:'Gordura corporal',unit:'%',min:1,max:75},
    {id:'skeletalMuscleKg',label:'Músculo esquelético',unit:'kg',min:1,max:200},
    {id:'fatMassKg',label:'Massa de gordura',unit:'kg',min:.1,max:250},
    {id:'bodyWaterKg',label:'Água corporal',unit:'kg',min:1,max:250},
    {id:'basalMetabolicRateKcal',label:'Metabolismo basal do relógio',unit:'kcal',min:400,max:5000},
    {id:'bmi',label:'IMC do relógio',unit:'kg/m²',min:10,max:80},
    {id:'weightKg',label:'Peso registrado no relógio',unit:'kg',min:20,max:350},
  ]);
  const BIO_BY_ID=Object.fromEntries(BIO_FIELDS.map(field=>[field.id,field]));
  function validBioRecord(record){
    if(!record||typeof record!=='object'||Array.isArray(record)||!validDate(record.date)||
       record.id!=='bia-'+record.date||record.source!=='galaxy-watch-manual'||
       !record.values||typeof record.values!=='object'||Array.isArray(record.values))return false;
    const pairs=Object.entries(record.values);
    return pairs.length>0&&pairs.length<=BIO_FIELDS.length&&pairs.every(([key,value])=>{
      const field=BIO_BY_ID[key];
      return field&&typeof value==='number'&&Number.isFinite(value)&&value>=field.min&&value<=field.max;
    });
  }
  function validBioRecords(rows){
    if(rows===undefined)return true;
    if(!Array.isArray(rows)||rows.length>2500)return false;
    const dates=new Set();
    return rows.every(row=>{
      if(!validBioRecord(row)||dates.has(row.date))return false;
      dates.add(row.date);return true;
    });
  }
  function upsertBio(rows,date,values){
    if(!validDate(date)||!Array.isArray(rows)||!values||typeof values!=='object')
      return {error:'Confira a data da leitura.'};
    const cleaned={};
    for(const field of BIO_FIELDS){
      const raw=values[field.id];
      if(raw===undefined||raw===null||String(raw).trim()==='')continue;
      const value=typeof raw==='string'?Number(raw.trim().replace(',','.')):raw;
      if(!Number.isFinite(value)||value<field.min||value>field.max)
        return {error:'Confira '+field.label+' ('+field.unit+').'};
      cleaned[field.id]=value;
    }
    if(!Object.keys(cleaned).length)return {error:'Informe pelo menos um valor da bioimpedância.'};
    const item={id:'bia-'+date,date,source:'galaxy-watch-manual',values:cleaned};
    const next=rows.some(r=>r.date===date)?rows.map(r=>r.date===date?item:r):[...rows,item];
    return validBioRecords(next)?{items:next,item}:{error:'Histórico de bioimpedância inválido.'};
  }
  function mergeBio(current,incoming){
    if(!validBioRecords(current)||!validBioRecords(incoming))throw new Error('Dados de bioimpedância incompatíveis.');
    const result=(current||[]).slice(),dates=new Set(result.map(r=>r.date));
    for(const item of incoming||[])if(!dates.has(item.date)){
      result.push(item);dates.add(item.date);
    }
    return result;
  }
  const recentBio=recent;

  // Coordinates in the shared 260 × 564 SVG. Sides are the person's sides.
  const ANCHORS=Object.freeze({neck:[130,82],chest:[130,124],armRight:[62,160],armLeft:[198,160],forearmRight:[47,224],forearmLeft:[213,224],abdomen:[130,210],hip:[130,298],thighRight:[101,365],thighLeft:[159,365],calfRight:[99,460],calfLeft:[161,460]});
  function anchor(id,view='front'){
    const p=ANCHORS[id];return p?{x:view==='back'?260-p[0]:p[0],y:p[1]}:null;
  }
  const known=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const rounded=v=>Math.round(v*10)/10;
  // Global composition indicators. The same unit and observation method are
  // required for a delta; the UI never treats these as regional anatomy.
  const COMPOSITION_FIELDS=Object.freeze([
    {id:'bodyFatPercent',label:'Gordura corporal',short:'Gordura',unit:'%',deltaUnit:'p.p.'},
    {id:'fatMassKg',label:'Massa de gordura',short:'Massa gorda',unit:'kg'},
    {id:'leanMassKg',label:'Massa livre de gordura',short:'Massa livre',unit:'kg'},
    {id:'skeletalMuscleKg',label:'Músculo esquelético',short:'Músculo',unit:'kg'},
    {id:'bodyWaterKg',label:'Água corporal',short:'Água corporal',unit:'kg'},
    {id:'basalMetabolicRateKcal',label:'Metabolismo basal',short:'Metabolismo',unit:'kcal/dia'},
  ]);
  function compositionSeries(bio,partitions,hc,from){
    const manualSource='Galaxy Watch · manual',hcSource='Health Connect';
    const manual=(r,id)=>({date:r.date,value:r.values[id],source:manualSource,method:'informado',key:'manual:informado'});
    const connected=r=>({date:r.date,value:r.value,source:hcSource,origin:r.origin,method:'sincronizado',key:'hc:'+r.origin+':sincronizado'});
    const calculated=(p,value,method)=>({date:p.date,value,source:p.source,...(p.origin?{origin:p.origin}:{}),method,key:(p.source===hcSource?'hc:'+p.origin:'manual')+':'+method});
    return COMPOSITION_FIELDS.map(field=>{
      const id=field.id;
      const history=bio.filter(r=>Object.hasOwn(r.values,id)).map(r=>manual(r,id));
      const kind=id==='bodyFatPercent'?'bodyFat':id==='basalMetabolicRateKcal'?'basal':null;
      if(kind)history.push(...hc(kind).map(connected));
      if(id==='fatMassKg')for(const p of partitions){
        if(p.source===manualSource&&!p.derivedFat)continue; // already present as a manual observation
        history.push(calculated(p,p.fat,'peso × percentual'));
      }
      if(id==='leanMassKg')for(const p of partitions){
        history.push(calculated(p,p.lean,p.derivedFat?'diferença · gordura calculada':'diferença · gordura informada'));
      }
      // Preserve alternate same-day records without treating them as changes.
      // A manual observation takes priority over a synchronized observation on
      // the same date, then a reported value over a calculated one.
      const rank=r=>(r.source===manualSource?2:0)+(r.method==='informado'?1:0);
      history.sort((a,b)=>b.date.localeCompare(a.date)||rank(b)-rank(a)||a.key.localeCompare(b.key));
      const latest=history[0]||null;
      const alternatives=latest?history.filter(r=>r!==latest&&r.date===latest.date):[];
      // Use the currently displayed observation's method and source. Do not
      // silently substitute another source to produce a more attractive delta.
      const seen=new Set();
      const comparableHistory=latest?history.filter(r=>{
        if(r.key!==latest.key||seen.has(r.date))return false;
        seen.add(r.date);return true;
      }):[];
      const window=comparableHistory.filter(r=>r.date>=from);
      const last=window[0]||null,first=window.at(-1)||null;
      return {...field,deltaUnit:field.deltaUnit||field.unit,latest,alternatives,history,comparableHistory,first,last,
        delta:window.length>=2?rounded(last.value-first.value):null};
    });
  }
  // Read-only projection. No new stored observations, inferred regional
  // composition, or joining of independent readings by date alone.
  function overview(state,day,days=30){
    state=state||{};
    const until=validDate(day)?day:'';
    const fromDate=new Date(until+'T12:00:00Z');
    const period=[7,30,90].includes(days)?days:30;
    const from=until?(fromDate.setUTCDate(fromDate.getUTCDate()+1-period),fromDate.toISOString().slice(0,10)):'';
    const records=recent((state.bodyMeasurements||[]).filter(r=>validRecord(r)&&r.date<=until));
    const bio=recentBio((state.bioimpedance||[]).filter(r=>validBioRecord(r)&&r.date<=until));
    const weights=(state.weights||[]).filter(r=>r&&validDate(r.date)&&r.date<=until&&!r.initial&&known(Number(r.weight),30,350)).slice().sort((a,b)=>b.date.localeCompare(a.date)||Number(b.source!=='health-connect')-Number(a.source!=='health-connect'));
    const health=root.ForjaHealthImport;
    const hc=kind=>health?.metricHistory(state,kind,until)||[];
    const weight=weights.length?{value:Number(weights[0].weight),date:weights[0].date,source:weights[0].source==='health-connect'?'Health Connect':weights[0].source==='manual'||!weights[0].source?'Registro local':'Histórico importado',origin:weights[0].origin||null}:null;
    const profile=state.nutrition?.settings?.profile;
    const height=known(profile?.heightCm,100,250)?{value:profile.heightCm,date:validDate(profile.confirmedAt)&&profile.confirmedAt<=until?profile.confirmedAt:null,source:'Perfil'}:null;
    function metric(id,kind){
      const manual=bio.find(r=>Object.hasOwn(r.values,id)),auto=kind?hc(kind)[0]:null;
      const a=manual?{value:manual.values[id],date:manual.date,source:'Galaxy Watch · manual'}:null;
      const b=auto?{value:auto.value,date:auto.date,source:'Health Connect',origin:auto.origin}:null;
      if(a&&b&&a.date===b.date)return {...a,alternative:a.value===b.value?null:b};
      return !b||a&&a.date>b.date?a:b;
    }
    const metrics={bodyFatPercent:metric('bodyFatPercent','bodyFat'),skeletalMuscleKg:metric('skeletalMuscleKg'),fatMassKg:metric('fatMassKg'),bodyWaterKg:metric('bodyWaterKg'),basalMetabolicRateKcal:metric('basalMetabolicRateKcal','basal')};
    const partitions=[];
    for(const r of bio){
      const {weightKg:w,bodyFatPercent:p,fatMassKg:f}=r.values;
      if(!known(w,20,350))continue;
      const explicit=known(f,.1,w),pct=known(p,1,75);
      if((!explicit&&!pct)||(f!=null&&!explicit))continue;
      if(explicit&&pct&&Math.abs(f/w*100-p)>1)continue;
      const fat=explicit?f:w*p/100;
      if(fat<0||fat>w)continue;
      const total=rounded(w),fatDisplay=rounded(fat);
      partitions.push({date:r.date,source:'Galaxy Watch · manual',weight:total,fat:fatDisplay,lean:rounded(total-fatDisplay),percent:fat/w*100,derivedFat:!explicit});
    }
    for(const f of hc('bodyFat')){
      const w=weights.find(r=>r.source==='health-connect'&&r.date===f.date&&r.origin===f.origin&&r.measuredAt===f.measuredAt&&Number.isSafeInteger(r.measuredAt));
      if(!w)continue;
      const total=rounded(Number(w.weight)),fat=rounded(Number(w.weight)*f.value/100);
      partitions.push({date:f.date,source:'Health Connect',origin:f.origin,weight:total,fat,lean:rounded(total-fat),percent:f.value,derivedFat:true});
    }
    partitions.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.source!=='Health Connect')-Number(a.source!=='Health Connect'));
    const measures=FIELDS.map(field=>{
      const history=records.filter(r=>Object.hasOwn(r.values,field.id)).map(r=>({date:r.date,value:r.values[field.id]}));
      const inPeriod=history.filter(r=>r.date>=from&&r.date<=until),first=inPeriod.at(-1)||null,last=inPeriod[0]||null;
      return {id:field.id,label:field.label,latest:history[0]||null,history,first,last,delta:inPeriod.length>=2?rounded(last.value-first.value):null};
    });
    return {weight,height,metrics,partition:partitions[0]||null,composition:compositionSeries(bio,partitions,hc,from),measures,period,from,day:until};
  }

  // Visual comparison against the first actual record for each variable.
  // Ratios are bounded display heuristics, NOT anthropometric predictions.
  function silhouette(state,day,days=30,simulation={}){
    const model=overview(state,day,days),now={},before={};
    const factor=(a,b,gain,limit)=>known(a,.1,350)&&known(b,.1,350)?1+Math.max(-limit,Math.min(limit,(a/b-1)*gain)):1;
    const weights=(state?.weights||[]).filter(r=>r&&!r.initial&&validDate(r.date)&&r.date<=day&&known(Number(r.weight),30,350)).slice().sort((a,b)=>a.date.localeCompare(b.date));
    const w0=Number(weights[0]?.weight),w1=model.weight?.value;
    const visual=(id,value)=>known(value,.1,350)&&known(simulation[id],.1,350)?simulation[id]:value;
    const wp=weights.find(r=>r.date>=model.from);
    now.weight=factor(visual('weight',w1),w0,.28,.055);
    before.weight=wp?factor(Number(wp.weight),w0,.28,.055):now.weight;
    for(const m of model.measures){
      const base=m.history.at(-1)?.value;
      now[m.id]=factor(visual(m.id,m.latest?.value),base,.75,.13);
      before[m.id]=m.first&&m.last&&m.first.date!==m.last.date?factor(m.first.value,base,.75,.13):now[m.id];
    }
    return {now,before,changed:Object.values(now).some(v=>Math.abs(v-1)>1e-6),comparable:Object.keys(now).some(k=>Math.abs(now[k]-before[k])>1e-6)};
  }
  function evaluationDates(state,day){
    return [...new Set([...(state?.weights||[]).filter(r=>r&&!r.initial&&known(Number(r.weight),30,350)),...(state?.bodyMeasurements||[]).filter(validRecord),...(state?.bioimpedance||[]).filter(validBioRecord),...(state?.healthReadings||[]).filter(r=>r?.kind==='bodyFat'||r?.kind==='basal')].map(r=>r.date).filter(d=>validDate(d)&&d<=day))].sort().reverse();
  }

  // Independent display-only axes; null means unavailable, not zero tissue.
  // Fixed illustrative ranges are not clinical thresholds or body-type scores.
  function compositionVisual(model,simulation=null){
    const axis=(id,lo,hi)=>{
      const reading=model?.metrics?.[id];
      const simulated=simulation!==null&&Object.hasOwn(simulation,id);
      const value=simulated?simulation[id]:reading?.value;
      const field=BIO_BY_ID[id];
      if(!known(value,field.min,field.max))return {value:null,level:null,date:null,source:null};
      return {value,level:Math.max(0,Math.min(1,(value-lo)/(hi-lo))),date:simulated?null:reading.date||null,source:simulated?'Simulação':reading.source||null};
    };
    const fat=axis('bodyFatPercent',5,50),muscle=axis('skeletalMuscleKg',15,60);
    return {fat,muscle,illustrative:true,simulated:simulation!==null};
  }

  // Only complete, actual manual readings provide both tissue axes in HC2.
  // Keep both endpoints in the requested period; do not fill missing values
  // from another date or use separate imported fat readings as a pair.
  function compositionPair(state,day,days=30){
    if(!validDate(day))return null;
    const period=[7,30,90].includes(days)?days:30;
    const start=new Date(day+'T12:00:00Z');start.setUTCDate(start.getUTCDate()+1-period);
    const from=start.toISOString().slice(0,10);
    const rows=recentBio((state?.bioimpedance||[]).filter(r=>validBioRecord(r)&&r.date>=from&&r.date<=day&&Object.hasOwn(r.values,'bodyFatPercent')&&Object.hasOwn(r.values,'skeletalMuscleKg')));
    const unique=[...new Map(rows.map(r=>[r.date,r])).values()];
    if(unique.length<2)return null;
    const endpoint=r=>({date:r.date,visual:compositionVisual({metrics:Object.fromEntries(['bodyFatPercent','skeletalMuscleKg'].map(id=>[id,{value:r.values[id],date:r.date,source:'Galaxy Watch · manual'}]))})});
    return {first:endpoint(unique.at(-1)),last:endpoint(unique[0])};
  }

  const fmt=value=>typeof value==='number' ? new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(value)+' cm':'—';
  root.ForjaBodyMeasures={FIELDS,validDate,validRecord,validRecords,recent,findDay,upsert,merge,diff,fmt,BIO_FIELDS,validBioRecord,validBioRecords,upsertBio,mergeBio,recentBio,anchor,overview,silhouette,evaluationDates,COMPOSITION_FIELDS,compositionVisual,compositionPair};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaBodyMeasures;
})(typeof window!=='undefined'?window:globalThis);
