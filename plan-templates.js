/* Curated, optional routines and user-saved custom plans. No personal loads or silent changes to the active plan. */
(function(root){
  'use strict';
  const dep=(name,path)=>root[name]||require(path);
  const body=dep('ForjaMuscleBody','./muscle-body.js');
  const anatomy=dep('ForjaExerciseAnatomy','./exercise-anatomy.js');
  const flex=dep('ForjaFlex','./flex.js');
  const free=dep('ForjaFreeWorkout','./free-workout.js');
  const search=dep('ForjaExerciseSearch','./exercise-search.js');
  const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const WEEK=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  const item=(id,sets,target,extra=null)=>{
    const row={id,sets,target};
    if(extra&&Number.isInteger(extra.rir))row.rir=extra.rir;
    if(extra&&Number.isInteger(extra.rest))row.rest=extra.rest;
    return row;
  };
  const plans=[{id:'feminina-abc',name:'Feminina ABC',blocks:[
    {id:'A',name:'Pernas e glúteos',groups:[
      [item('agachamento-hack',4,'reps a definir'),item('stiff',4,'10 · barra reta')],
      [item('bulgaro',3,'10 por perna'),item('afundo-estatico',3,'12 por perna')],
      [item('gluteo-cabo',3,'12 por perna')],
      [item('abdutora-inclinada',3,'10'),item('flexora-c',3,'10')],
      [item('panturrilha-hack',3,'15'),item('abdominal-solo',3,'20 · com carga')]
    ],note:'Búlgaro e afundo: faça os dois com a mesma perna antes de trocar de lado.'},
    {id:'B',name:'Superiores e core',groups:[
      [item('puxada-estribo',4,'15 / 15 / 10–12 / 8–10')],
      [item('desenvolvimento-halter',3,'10–12'),item('triceps-polia-w',3,'10–12')],
      [item('voador',3,'12'),item('remada-curvada-pronada',3,'12')],
      [item('pullover-polia',3,'12'),item('elevacao-lateral',3,'12')],
      [item('remada-baixa-triangulo',3,'10'),item('rosca-w',3,'10')],
      [item('elevacao-frontal-polia',3,'12'),item('prancha-frontal',3,'tempo máximo · segundos')]
    ]},
    {id:'C',name:'Pernas e abdômen',groups:[
      [item('agachamento-livre',3,'10'),item('avanco-halteres',3,'10')],
      [item('extensora-unilateral',3,'12 por perna'),item('agachamento-goblet',3,'10')],
      [item('leg-press',4,'10')],
      [item('agachamento-sumo-halter',4,'10'),item('abdominal-inverso',3,'20')],
      [item('cadeira-adutora',3,'12'),item('panturrilha-em-pe',3,'12')]
    ],note:'No par sumô e abdominal, a quarta série é apenas de sumô.'}
  ]}];
  const isTimedMeta=ex=>Boolean(ex&&(ex.timeBased===true||ex.mode==='isometric'));
  const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\r\n]/.test(s);
  const newId=()=>'custom-'+(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2,10));
  const clone=x=>JSON.parse(JSON.stringify(x));
  const blockTitleByStructure={upper:'Superiores',lower:'Inferiores',full_body_candidate:'Corpo inteiro'};
  function resolveMeta(id,existing){
    return flex.prepareCatalog(id,existing||[])?.exercise||null;
  }
  function volume(blocks){
    const rows=body.regions.map(({id,label})=>({id,label,total:0,assist:0}));
    const items=blocks.flatMap(b=>b.groups.flat());
    for(const {id,sets} of items){
      const info=anatomy.describe(id);
      for(const row of rows){
        if(info.main.includes(row.id))row.total+=sets;
        else if(info.assist.includes(row.id))row.assist+=sets;
      }
    }
    const peak=Math.max(0,...rows.map(r=>r.total));
    for(const r of rows)r.level=r.total&&peak?Math.ceil(3*r.total/peak):0;
    rows.sort((a,b)=>b.total-a.total||b.assist-a.assist);
    return {rows,items,count:items.reduce((n,i)=>n+i.sets,0)};
  }
  function prepare(block,existing,day){
    let draft=free.create({day});
    if(draft.error)return draft;
    const additions=[];
    for(const entry of block.groups.flat()){
      const found=flex.prepareCatalog(entry.id,existing);
      if(!found)return {error:'Exercício indisponível no catálogo.'};
      const result=free.add(draft,found.exercise);
      if(result.error)return result;
      draft=result.draft;
      const en=draft.entries[entry.id];
      en.sets=Array.from({length:entry.sets},()=>({...en.sets[0]}));
      if(found.isNew)additions.push({...found.exercise,active:false});
    }
    if(existing.length+additions.length>200)return {error:'Não há espaço no catálogo pessoal para este bloco.'};
    return {draft,additions};
  }
  function formatEntryMeta(entry){
    const parts=[entry.sets+' × '+entry.target];
    if(Number.isInteger(entry.rir))parts.push('RIR '+entry.rir);
    if(Number.isInteger(entry.rest))parts.push(entry.rest+'s');
    return parts.join(' · ');
  }
  function hint(block,id){
    const i=block.groups.findIndex(g=>g.some(x=>x.id===id));
    if(i<0)return '';
    const group=block.groups[i],entry=group.find(x=>x.id===id);
    return (group.length>1?'Dupla '+(i+1)+' · ':'')+formatEntryMeta(entry);
  }
  const title=(p,b)=>p.name+' · '+b.id+' · '+b.name;
  const UPPER_FRONT=new Set(['chest','frontDelts','sideDelts','biceps','forearms','abs','obliques']);
  const UPPER_BACK=new Set(['lats','upperTraps','midTraps','rhomboids','rearDelts','triceps']);
  const LOWER_FRONT=new Set(['quadriceps','adductors']);
  const LOWER_BACK=new Set(['glutes','hamstrings','hipAbductors','calves']);
  function regionSvg(view,rows,viewBox){
    const raw=body.figure({view,rows,planned:true});
    const start=raw.indexOf('</defs>')+7,end=raw.lastIndexOf('</svg>');
    const inner=raw.slice(start,end)
      .replace(/<ellipse[^>]*\/>/g,'')
      .replace(/fill="url\(#[^"]+-skin\)"/g,'fill="currentColor" fill-opacity="0.10"')
      .replace(/fill="url\(#[^"]+-unmapped\)"/g,'fill="currentColor" fill-opacity="0.06"')
      .replace(/fill="#C5F56B"/g,'fill="currentColor" fill-opacity="0.92"')
      .replace(/fill="#76D6E3"/g,'fill="currentColor" fill-opacity="0.72"')
      .replace(/fill="#487AA4"/g,'fill="currentColor" fill-opacity="0.48"')
      .replace(/fill="#[0-9a-fA-F]{3,8}"/g,'fill="currentColor" fill-opacity="0.13"')
      .replace(/stroke="#111A22"/g,'stroke="currentColor" stroke-opacity="0.34"')
      .replace(/stroke="#638096"/g,'stroke="currentColor" stroke-opacity="0.48"')
      .replace(/stroke="#[0-9a-fA-F]{3,8}"/g,'stroke="currentColor" stroke-opacity="0.28"');
    return '<svg class="muscle-region-svg" viewBox="'+viewBox+'" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>';
  }
  function muscleIcons(exerciseIds,max=2){
    const ids=(Array.isArray(exerciseIds)?exerciseIds:[]).map(x=>typeof x==='string'?x:x?.id).filter(Boolean);
    if(!ids.length)return '';
    const counts=new Map();
    for(const id of ids){
      const info=anatomy.describe(id);
      if(!info?.main?.length)continue;
      for(const r of info.main)counts.set(r,(counts.get(r)||0)+1);
    }
    if(!counts.size)return '';
    const slots=[
      {view:'front',set:UPPER_FRONT,viewBox:'24 62 212 212'},
      {view:'back',set:UPPER_BACK,viewBox:'24 62 212 212'},
      {view:'front',set:LOWER_FRONT,viewBox:'24 252 212 296'},
      {view:'back',set:LOWER_BACK,viewBox:'24 252 212 296'}
    ];
    return slots.map(s=>{
      let score=0;const rows=[];
      for(const [id,n] of counts)if(s.set.has(id)){score+=n;rows.push({id,total:n,level:3});}
      return {...s,score,rows};
    }).filter(s=>s.score>0).sort((a,b)=>b.score-a.score).slice(0,max)
      .map(s=>regionSvg(s.view,s.rows,s.viewBox)).join('');
  }
  function selected(draft,custom=[]){
    const plan=[...plans,...(Array.isArray(custom)?custom:[])].find(p=>p.id===draft.templateId);
    return plan?.blocks.find(b=>b.id===draft.templateBlock);
  }
  function validEntry(entry,known,existing){
    if(!entry||!known.has(entry.id)||!Number.isInteger(entry.sets)||entry.sets<1||entry.sets>12||!text(entry.target,24))return false;
    if(Object.hasOwn(entry,'rir')&&entry.rir!==null&&entry.rir!==undefined){
      const meta=resolveMeta(entry.id,existing);
      if(isTimedMeta(meta))return false;
      if(!Number.isInteger(entry.rir)||entry.rir<0||entry.rir>10)return false;
    }
    if(Object.hasOwn(entry,'rest')&&entry.rest!==null&&entry.rest!==undefined){
      if(!Number.isInteger(entry.rest)||entry.rest<15||entry.rest>600)return false;
    }
    return true;
  }
  function valid(list,existing){
    if(!Array.isArray(list)||list.length>100)return false;
    const known=new Set(anatomy.coveredIds.filter(id=>flex.prepareCatalog(id,existing)));
    const validMeta=p=>{
      if(Object.hasOwn(p,'origin')&&!['proposal','manual'].includes(p.origin))return false;
      if(Object.hasOwn(p,'sourceKey')&&!text(p.sourceKey,120))return false;
      if(Object.hasOwn(p,'createdAt')&&!text(p.createdAt,40))return false;
      if(Object.hasOwn(p,'updatedAt')&&!text(p.updatedAt,40))return false;
      return true;
    };
    return list.every((p,i)=>p&&typeof p.id==='string'&&/^custom-[a-z0-9-]{1,60}$/.test(p.id)&&
      list.findIndex(x=>x?.id===p.id)===i&&text(p.name,48)&&validMeta(p)&&Array.isArray(p.blocks)&&p.blocks.length>0&&p.blocks.length<=7&&
      p.blocks.every((b,j)=>b&&b.id==='ABCDEFG'[j]&&text(b.name,40)&&
        (!Object.hasOwn(b,'day')||b.day===null||(Number.isInteger(b.day)&&b.day>=0&&b.day<=6))&&
        Array.isArray(b.groups)&&b.groups.length>0&&b.groups.length<=30&&
        b.groups.every(g=>Array.isArray(g)&&g.length===1&&validEntry(g[0],known,existing))&&
        new Set(b.groups.map(g=>g[0].id)).size===b.groups.length));
  }
  function fingerprint(blocks){
    const canonical=(Array.isArray(blocks)?blocks:[]).map(b=>({
      id:b.id,
      day:Number.isInteger(b.day)?b.day:null,
      items:(b.groups||[]).flat().map(x=>[x.id,x.sets,String(x.target||'').trim(),
        Number.isInteger(x.rir)?x.rir:null,Number.isInteger(x.rest)?x.rest:null])
    }));
    const raw=JSON.stringify(canonical);
    let h=2166136261;
    for(let i=0;i<raw.length;i++){h^=raw.charCodeAt(i);h=Math.imul(h,16777619);}
    return 'p1-'+(h>>>0).toString(36)+'-'+raw.length.toString(36);
  }
  function defaultName(goalLabel='Personalizada',existingTemplates=[]){
    const clean=String(goalLabel||'Personalizada').trim().replace(/[\r\n]+/g,' ').slice(0,34)||'Personalizada';
    const base=('Rotina '+clean).slice(0,44);
    const list=Array.isArray(existingTemplates)?existingTemplates:[];
    if(!list.some(x=>search.norm(x?.name||'')===search.norm(base)))return base;
    for(let n=2;n<=99;n++){
      const candidate=(base+' '+n).slice(0,48);
      if(!list.some(x=>search.norm(x?.name||'')===search.norm(candidate)))return candidate;
    }
    return base.slice(0,48);
  }
  function targetLabelForDose(dose){
    if(dose.timed)return dose.side?dose.target+' s por lado':dose.target+' s';
    return dose.side?dose.target+' por lado':String(dose.target);
  }
  // Strictly converts only a complete, confirmed proposal into a named custom template copy.
  // Never persists symptoms, age, readiness, avoided IDs or loads.
  function fromProposal(proposal,{name,existing=[],saved=[],avoid=[],id=null,now=new Date().toISOString()}={}){
    if(!proposal||proposal.status!=='review_draft'||proposal.requiresConfirmation!==true||!proposal.range||
       !Array.isArray(proposal.sessions)||!proposal.sessions.length||proposal.sessions.length>7)
      return {ok:false,error:'proposal_incomplete',message:'Proposta parcial ou triagem pendente não pode ser salva como ficha pronta.'};
    const trimmed=String(name||'').trim().replace(/\s+/g,' ');
    if(!text(trimmed,48))return {ok:false,error:'invalid_name',message:'Dê um nome à ficha (até 48 caracteres).'};
    const blocked=new Set(Array.isArray(avoid)?avoid:[]);
    const blocks=[];
    for(let i=0;i<proposal.sessions.length;i++){
      const s=proposal.sessions[i];
      if(!s||!Array.isArray(s.exercises)||!s.exercises.length||s.exercises.length>30)
        return {ok:false,error:'invalid_session',message:'A proposta possui um bloco inválido.'};
      const blockId='ABCDEFG'[i];
      const day=Number.isInteger(s.day)&&s.day>=0&&s.day<=6?s.day:null;
      const groups=[];
      const seen=new Set();
      for(const ex of s.exercises){
        const d=ex?.dose;
        if(!ex||typeof ex.id!=='string'||blocked.has(ex.id)||seen.has(ex.id)||!d||
           !Number.isInteger(d.sets)||d.sets<1||d.sets>12||!Number.isInteger(d.target)||d.target<1||
           !Number.isInteger(d.rest)||d.rest<15||d.rest>600)
          return {ok:false,error:'invalid_exercise',message:'Revise os exercícios e doses antes de salvar.'};
        const meta=resolveMeta(ex.id,existing);
        if(!meta)return {ok:false,error:'unknown_exercise',message:'Exercício indisponível no catálogo.'};
        const timed=isTimedMeta(meta);
        if(Boolean(d.timed)!==timed)return {ok:false,error:'invalid_mode',message:'Modo de execução incompatível no exercício '+meta.name+'.'};
        if(timed&&d.rir!==null&&d.rir!==undefined)return {ok:false,error:'invalid_rir',message:'Exercícios isométricos não usam RIR.'};
        if(!timed&&d.rir!==null&&d.rir!==undefined&&(!Number.isInteger(d.rir)||d.rir<0||d.rir>10))
          return {ok:false,error:'invalid_rir',message:'Confira o RIR antes de salvar.'};
        const target=targetLabelForDose({timed,side:Boolean(d.side||meta.repPerSide),target:d.target});
        const extra={rest:d.rest};
        if(!timed&&Number.isInteger(d.rir))extra.rir=d.rir;
        groups.push([item(ex.id,d.sets,target,extra)]);
        seen.add(ex.id);
      }
      const block={id:blockId,name:blockTitleByStructure[s.structure]||('Treino '+blockId),groups};
      if(day!==null)block.day=day;
      blocks.push(block);
    }
    const sourceKey=fingerprint(blocks);
    const list=Array.isArray(saved)?saved:[];
    const duplicateOf=list.find(x=>(x.sourceKey||fingerprint(x.blocks))===sourceKey)||null;
    const sameName=list.find(x=>search.norm(x.name)===search.norm(trimmed))||null;
    if(sameName)return {ok:false,error:'duplicate_name',duplicateOf:sameName,message:'Já existe uma ficha com esse nome.'};
    const stamp=typeof now==='string'&&now.length<=40?now:new Date().toISOString();
    const template={
      id:id&&/^custom-[a-z0-9-]{1,60}$/.test(id)?id:newId(),
      name:trimmed,
      origin:'proposal',
      sourceKey,
      createdAt:stamp,
      updatedAt:stamp,
      blocks
    };
    if(!valid([template],existing))return {ok:false,error:'invalid_template',message:'Não foi possível validar a ficha gerada.'};
    return {ok:true,template,duplicateOf};
  }
  function validTombstones(list){
    if(list===undefined)return true;
    if(!Array.isArray(list)||list.length>500)return false;
    return list.every((t,i)=>t&&typeof t.id==='string'&&/^custom-[a-z0-9-]{1,60}$/.test(t.id)&&
      list.findIndex(x=>x?.id===t.id)===i&&text(t.deletedAt,40)&&Number.isFinite(Date.parse(t.deletedAt)));
  }
  function parseTs(value){
    if(typeof value==='number'&&Number.isFinite(value))return value;
    if(typeof value==='string'){const ms=Date.parse(value);if(Number.isFinite(ms))return ms;}
    return 0;
  }
  function mergeTombstones(local=[],cloud=[]){
    const map=new Map();
    for(const row of [...(Array.isArray(cloud)?cloud:[]),...(Array.isArray(local)?local:[])]){
      if(!row||typeof row.id!=='string'||!row.deletedAt)continue;
      const prev=map.get(row.id);
      if(!prev||parseTs(row.deletedAt)>parseTs(prev.deletedAt))map.set(row.id,{id:row.id,deletedAt:row.deletedAt});
    }
    return [...map.values()].sort((a,b)=>parseTs(b.deletedAt)-parseTs(a.deletedAt)).slice(0,500);
  }
  function recordDeletions(prevList=[],nextList=[],existingTombstones=[],now=new Date().toISOString()){
    const nextIds=new Set((Array.isArray(nextList)?nextList:[]).map(x=>x?.id).filter(Boolean));
    const added=(Array.isArray(prevList)?prevList:[])
      .filter(x=>x?.id&&!nextIds.has(x.id))
      .map(x=>({id:x.id,deletedAt:now}));
    const revived=mergeTombstones(existingTombstones,added).filter(t=>!nextIds.has(t.id));
    return revived;
  }
  // Daily cloud sync merge (distinct from backup import `merge`):
  // - Honors tombstones so deleted templates never resurrect silently.
  // - Resolves edits by same ID using updatedAt/createdAt without creating duplicate UUIDs.
  // - Preserves true simultaneous edits as explicit conflict records (never loses data).
  function syncMerge(localList=[],cloudList=[],{localTombstones=[],cloudTombstones=[],now=new Date().toISOString()}={}){
    const tombstones=mergeTombstones(localTombstones,cloudTombstones);
    const delMap=new Map(tombstones.map(t=>[t.id,parseTs(t.deletedAt)]));
    const localMap=new Map((Array.isArray(localList)?localList:[]).filter(x=>x?.id).map(x=>[x.id,x]));
    const cloudMap=new Map((Array.isArray(cloudList)?cloudList:[]).filter(x=>x?.id).map(x=>[x.id,x]));
    const ids=[...new Set([...localMap.keys(),...cloudMap.keys()])];
    const templates=[],conflicts=[];
    const contentKey=p=>{
      if(!p)return '';
      const {updatedAt:_u,...rest}=p;
      return JSON.stringify(rest);
    };
    for(const id of ids){
      const loc=localMap.get(id)||null,cld=cloudMap.get(id)||null;
      const locTs=parseTs(loc?.updatedAt||loc?.createdAt);
      const cldTs=parseTs(cld?.updatedAt||cld?.createdAt);
      const delTs=delMap.get(id)||0;
      const maxEditTs=Math.max(locTs,cldTs);
      if(delTs>0&&delTs>=maxEditTs)continue;
      if(loc&&!cld){templates.push(clone(loc));continue;}
      if(cld&&!loc){templates.push(clone(cld));continue;}
      if(contentKey(loc)===contentKey(cld)){
        templates.push(clone(locTs>=cldTs?loc:cld));
        continue;
      }
      if(locTs>cldTs){templates.push(clone(loc));continue;}
      if(cldTs>locTs){templates.push(clone(cld));continue;}
      // Equal or missing timestamps with divergent contents -> real conflict!
      // Keep local version under original ID and record cloud version explicitly.
      templates.push(clone(loc));
      conflicts.push({id,detectedAt:now,cloudVersion:clone(cld)});
    }
    return {templates,tombstones,conflicts};
  }
  function merge(current=[],incoming=[]){
    const merged=Array.isArray(current)?current.slice():[];
    for(const plan of (Array.isArray(incoming)?incoming:[])){
      const found=merged.find(x=>x.id===plan.id);
      if(!found)merged.push(clone(plan));
      else if(JSON.stringify(found)!==JSON.stringify(plan)){
        const same=merged.some(x=>x.name===plan.name&&JSON.stringify(x.blocks)===JSON.stringify(plan.blocks));
        if(!same)merged.push({...clone(plan),id:newId()});
      }
    }
    return merged;
  }
  function view(p,block,existing,header,meta={}){
    const {rows,items,count}=volume(block?[block]:p.blocks);
    const positive=rows.filter(r=>r.total);
    const names=n=>positive.filter(r=>r.total===n).map(r=>r.label).join(', ');
    const label=(id,name)=>'<button type="button" data-model-block="'+id+'" aria-pressed="'+(id===(block?.id||''))+'">'+name+'</button>';
    const art=['front','back'].map(v=>body.figure({view:v,rows,planned:true})).join('');
    const details=rows.map(r=>'<li><span>'+esc(r.label)+'</span><b>'+r.total+'</b><span>'+r.assist+'</span></li>').join('');
    const pairs=b=>b.groups.map((g,i)=>'<div class="model-pair">'+g.map(x=>'<div><span>'+esc(flex.prepareCatalog(x.id,existing).exercise.name)+'</span><b>'+esc(formatEntryMeta(x))+'</b></div>').join('<small>＋</small>')+'</div>').join('');
    const badges=[];
    if(meta.isActive)badges.push('<span class="model-badge model-badge-active">Ativa</span>');
    if(p.origin==='proposal')badges.push('<span class="model-badge model-badge-copy">Cópia personalizada</span>');
    const dayTag=b=>Number.isInteger(b.day)?'<span class="model-badge model-badge-day">'+WEEK[b.day]+'</span>':'';
    return header(p.name,true)+
      (badges.length?'<div class="model-badges">'+badges.join('')+'</div>':'')+
      (meta.isActive&&meta.temporaryActive?'<p class="callout warn small">Ficha temporária/Personal em vigor até '+esc(meta.temporaryActive.end)+'. Esta ficha continua preservada.</p>':'')+
      (p.blocks.length===1&&block?'':'<div class="model-tabs">'+label('','Ficha inteira')+p.blocks.map(b=>label(b.id,b.id)).join('')+'</div>')+
      '<h3>'+(block?esc(block.name)+(Number.isInteger(block.day)?' · '+WEEK[block.day]:''):'Distribuição muscular')+'</h3><p class="small muted">'+items.length+' exercícios · '+count+' séries por '+(block?'treino':'ciclo')+'</p>'+
      '<div class="model-art" aria-hidden="true">'+art+'</div>'+
      '<div class="model-scale">'+['Sem foco','Menor','Médio','Maior'].map((l,i)=>'<span><i style="background:'+body.PALETTE[i]+'"></i>'+l+'</span>').join('')+'</div>'+
      (positive.length===0?'<p class="small">Sem foco direto mapeado.</p>':
       positive[0].total===positive.at(-1).total?'<p class="small">'+positive[0].total+' séries diretas por região em foco.</p>':
       '<p class="small"><strong>Mais séries diretas</strong> · '+names(positive[0].total)+' ('+positive[0].total+')</p>'+
       '<p class="small"><strong>Menos séries diretas</strong> · '+names(positive.at(-1).total)+' ('+positive.at(-1).total+')</p>')+
      '<details class="hc-subfold"><summary>Séries por músculo</summary><div class="hc-subfold-body"><p class="small muted">A cor compara séries como músculo principal nesta seleção. Uma série pode envolver vários músculos. Auxiliares ficam fora da cor. Zero indica ausência de foco direto, sem medir esforço ou ativação.</p>'+
      '<ul class="model-list"><li><b>Região</b><b>Diretas</b><b>Aux.</b></li>'+details+'</ul></div></details>'+
      (block?'<p class="small muted">'+(block.groups.some(g=>g.length>1)?'O sinal + indica exercícios em dupla. ':'')+esc(block.note||'')+'</p>'+pairs(block)+
       '<p class="small muted">Abre um treino livre com séries em branco. Sua ficha atual e a sequência habitual ficam preservadas.</p>'+
       '<footer><button type="button" class="primary full" data-model-start>Iniciar treino '+block.id+'</button></footer>':
       '<h3>Escolha um treino</h3>'+p.blocks.map(b=>{
         const icons=muscleIcons(b.groups.flat(),3);
         return '<button type="button" class="model-link model-block-card" data-model-block="'+b.id+'" aria-label="Treino '+b.id+': '+esc(b.name)+'"><span class="model-block-left"><strong class="model-block-letter">'+b.id+'</strong><span class="model-block-muscles">'+icons+'</span><span class="model-block-meta">'+esc(b.name)+(dayTag(b)?' '+dayTag(b):'')+'</span></span><span>›</span></button>';
       }).join(''));
  }
  function open(existing,start,personal=[],save,options={}){
    const dialog=document.createElement('dialog');
    dialog.className='model-dialog';
    dialog.setAttribute('aria-labelledby','model-title');
    const catalog=flex.options(existing).filter(x=>anatomy.coveredIds.includes(x.id));
    const byId=new Map(catalog.map(x=>[x.id,x]));
    const hasDraftFn=()=>typeof options.hasDraft==='function'?Boolean(options.hasDraft()):Boolean(options.hasDraft);
    let activeId=options.activeId||null;
    const temporaryActive=options.temporaryActive||null;
    let saved=Array.isArray(personal)?clone(personal):[];
    let plan=options.focusId?saved.find(p=>p.id===options.focusId)||plans.find(p=>p.id===options.focusId)||null:null;
    let block=plan?.blocks.length===1?plan.blocks[0]:null;
    let edit=null,index=0,dirty=false,confirmMode=null,busy=false,statusMsg='';
    const header=(name,back=false)=>'<header>'+(back?'<button type="button" class="model-back" data-cmd="back">‹ Fichas</button>':'<span class="section-eyebrow">MUSCULAÇÃO</span>')+
      '<button type="button" data-cmd="close" aria-label="Fechar">×</button></header><h2 id="model-title" tabindex="-1">'+esc(name)+'</h2>';
    const cards=list=>list.map(p=>{
      const {count,items}=volume(p.blocks);
      const isAct=p.id===activeId;
      const tags=(isAct?'<span class="model-badge model-badge-active">Ativa</span>':'')+(p.origin==='proposal'?'<span class="model-badge model-badge-copy">Cópia</span>':'');
      return '<button type="button" class="model-link'+(isAct?' is-active-plan':'')+'" data-pick="'+esc(p.id)+'"><div><strong>'+esc(p.name)+(tags?' '+tags:'')+'</strong><small>'+p.blocks.length+(p.blocks.length===1?' treino':' treinos')+' · '+items.length+' exercícios · '+count+' séries</small></div><span aria-hidden="true">›</span></button>';
    }).join('');
    function home(){
      return header('Minhas fichas')+
        (temporaryActive?'<p class="callout warn small">Ficha temporária/Personal em vigor até '+esc(temporaryActive.end)+'. Suas fichas salvas ficam preservadas.</p>':'')+
        (statusMsg?'<p class="model-status" role="status">'+esc(statusMsg)+'</p>':'')+
        '<button type="button" class="primary full" data-cmd="new">＋ Criar do zero</button>'+
        (saved.length?'<h3>Salvas neste aparelho</h3>'+cards(saved):'')+
        '<h3>Fichas prontas</h3><p class="small muted">Veja o mapa muscular e escolha um treino para começar.</p>'+cards(plans);
    }
    function confirmPanel(){
      if(!confirmMode||!plan)return '';
      const blocked=hasDraftFn();
      if(confirmMode==='activate'){
        return '<section class="model-confirm-panel" role="region" aria-label="Confirmar ativação">'+
          '<h3>Ativar «'+esc(plan.name)+'»?</h3>'+
          (blocked?'<p class="gap">Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.</p>':
            '<p class="small muted">Esta ficha passará a aparecer em destaque na aba Treinos. Sua ficha habitual, a ficha do Personal, a temporária, cargas, histórico, PRs e demais fichas salvas continuam preservados.</p>')+
          (temporaryActive?'<p class="small muted">A ficha temporária/Personal continua com prioridade até '+esc(temporaryActive.end)+'.</p>':'')+
          '<p role="alert"></p><div class="model-actions-row">'+
          '<button type="button" class="secondary" data-cmd="cancel-confirm">Cancelar</button>'+
          '<button type="button" class="primary" data-cmd="confirm-activate"'+(blocked||busy?' disabled':'')+'>Confirmar ativação</button></div></section>';
      }
      if(confirmMode==='deactivate'){
        return '<section class="model-confirm-panel" role="region" aria-label="Voltar para ficha habitual">'+
          '<h3>Voltar para a ficha habitual?</h3>'+
          (blocked?'<p class="gap">Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.</p>':
            '<p class="small muted">A ficha «'+esc(plan.name)+'» continuará salva em Minhas fichas. Seu histórico, cargas e PRs ficam preservados.</p>')+
          '<p role="alert"></p><div class="model-actions-row">'+
          '<button type="button" class="secondary" data-cmd="cancel-confirm">Cancelar</button>'+
          '<button type="button" class="primary" data-cmd="confirm-deactivate"'+(blocked||busy?' disabled':'')+'>Confirmar retorno</button></div></section>';
      }
      if(confirmMode==='delete'){
        return '<section class="model-confirm-panel model-confirm-danger" role="region" aria-label="Confirmar exclusão">'+
          '<h3>Excluir «'+esc(plan.name)+'»?</h3>'+
          '<p class="small muted">'+(plan.id===activeId?'Esta ficha está ativa e a aba Treinos voltará para a ficha habitual. ':'')+'Seu histórico de treinos, cargas, PRs, ficha habitual e ficha do Personal permanecem preservados.</p>'+
          '<p role="alert"></p><div class="model-actions-row">'+
          '<button type="button" class="secondary" data-cmd="cancel-confirm">Cancelar</button>'+
          '<button type="button" class="danger-btn" data-cmd="confirm-delete"'+(busy?' disabled':'')+'>Excluir ficha</button></div></section>';
      }
      return '';
    }
    function savedActions(){
      if(!saved.some(p=>p.id===plan?.id))return '';
      const isAct=plan.id===activeId;
      const blocked=hasDraftFn();
      return confirmPanel()+
        '<div class="model-saved-actions">'+
        (statusMsg?'<p class="model-status" role="status">'+esc(statusMsg)+'</p>':'')+
        '<div class="model-actions-row">'+
          (typeof options.onActivate==='function'&&!isAct?'<button type="button" class="primary" data-cmd="ask-activate"'+(blocked?' disabled':'')+'>Ativar ficha</button>':'')+
          (typeof options.onDeactivate==='function'&&isAct?'<button type="button" class="secondary" data-cmd="ask-deactivate"'+(blocked?' disabled':'')+'>Voltar à habitual</button>':'')+
          '<button type="button" class="secondary" data-cmd="edit">Editar ficha</button>'+
        '</div>'+
        (blocked&&(typeof options.onActivate==='function'||typeof options.onDeactivate==='function')?
          '<p class="small muted">Há um treino em andamento. Conclua ou descarte antes de trocar a ficha ativa.</p>':'')+
        '<div class="model-actions-row model-actions-subtle">'+
          '<button type="button" class="button-inline" data-cmd="duplicate">Duplicar cópia</button>'+
          '<button type="button" class="button-inline danger-link" data-cmd="ask-delete">Excluir</button>'+
        '</div></div>';
    }
    function editor(){
      const b=edit.blocks[index];
      const controls=b.groups.map(([x],i)=>{
        const exMeta=byId.get(x.id);
        const timed=isTimedMeta(exMeta);
        return '<section class="model-edit-row"><strong>'+esc(exMeta?.name||x.id)+'</strong>'+
          '<div class="model-edit-grid'+(timed?' is-timed':'')+'">'+
          '<label>Séries<input type="number" min="1" max="12" step="1" inputmode="numeric" data-sets="'+i+'" value="'+x.sets+'"></label>'+
          '<label>Reps ou tempo<input maxlength="24" data-reps="'+i+'" value="'+esc(x.target)+'"></label>'+
          (timed?'':'<label>RIR (opc.)<input type="number" min="0" max="10" step="1" inputmode="numeric" placeholder="–" data-rir="'+i+'" value="'+(Number.isInteger(x.rir)?x.rir:'')+'"></label>')+
          '<label>Pausa (s)<input type="number" min="15" max="600" step="5" inputmode="numeric" placeholder="–" data-rest="'+i+'" value="'+(Number.isInteger(x.rest)?x.rest:'')+'"></label>'+
          '</div>'+
          '<div><button type="button" data-up="'+i+'" '+(i?'':'disabled')+'>↑ Subir</button><button type="button" data-remove="'+i+'">Retirar</button></div></section>';
      }).join('');
      return header(saved.some(x=>x.id===edit.id)?'Editar ficha':'Montar ficha',true)+
        '<label>Nome da ficha<input data-name maxlength="48" placeholder="Ex.: Minha rotina" value="'+esc(edit.name)+'"></label>'+
        '<div class="model-edit-tabs">'+edit.blocks.map((x,i)=>'<button type="button" data-tab-model="'+i+'" aria-pressed="'+(i===index)+'">'+x.id+'</button>').join('')+
        (edit.blocks.length<7?'<button type="button" data-cmd="add">＋ Treino</button>':'')+'</div>'+
        '<label>Treino '+b.id+'<input data-block-name maxlength="40" placeholder="Ex.: Pernas" value="'+esc(b.name)+'"></label>'+
        '<label>Adicionar exercícios<input type="search" placeholder="Buscar no catálogo" data-query></label>'+
        '<div class="model-results"></div><h3>Exercícios ('+b.groups.length+')</h3>'+controls+
        (edit.blocks.length>1?'<button type="button" class="button-inline" data-cmd="drop">Retirar treino '+b.id+'</button>':'')+
        '<p class="small muted">O mesmo exercício pode aparecer em treinos diferentes com séries e metas próprias. Você escolhe as cargas durante o treino.</p>'+
        '<footer><p role="alert"></p><button type="button" class="primary full" data-cmd="save"'+(busy?' disabled':'')+'>Salvar e ver mapa</button></footer>';
    }
    function results(){
      const q=dialog.querySelector('[data-query]').value.trim();
      const group=edit.blocks[index].groups;
      const choices=(q?search.search({exercises:catalog,query:q}).map(x=>x.exercise):catalog)
        .filter(x=>!group.some(g=>g[0].id===x.id));
      dialog.querySelector('.model-results').innerHTML=choices.map(x=>'<button type="button" data-add="'+esc(x.id)+'">'+esc(x.name)+'<b>＋</b></button>').join('')||'<p class="small">Nenhum exercício disponível.</p>';
    }
    function paint(keep=false){
      const top=dialog.scrollTop;
      const viewMeta={isActive:plan?.id===activeId,temporaryActive};
      dialog.innerHTML=edit?editor():plan?view(plan,block,existing,header,viewMeta)+savedActions():home();
      if(edit)results();
      dialog.scrollTop=keep?top:0;
      if(!keep)dialog.querySelector('#model-title')?.focus({preventScroll:true});
    }
    const blank=()=>({id:'A',name:'',groups:[]});
    const discard=()=>!dirty||confirm('Sair sem salvar as alterações da ficha?');
    dialog.oncancel=e=>{
      if(confirmMode){e.preventDefault();confirmMode=null;paint(true);return;}
      if(!discard())e.preventDefault();
    };
    dialog.oninput=e=>{
      if(!edit)return;
      const el=e.target,d=el.dataset,b=edit.blocks[index];
      if('query' in d)return results();
      dirty=true;
      if('name' in d)edit.name=el.value;
      if('blockName' in d)b.name=el.value;
      if('sets' in d)b.groups[d.sets][0].sets=Number(el.value);
      if('reps' in d)b.groups[d.reps][0].target=el.value;
      if('rir' in d){
        const raw=el.value.trim();
        if(raw==='')delete b.groups[d.rir][0].rir;
        else b.groups[d.rir][0].rir=Number(raw);
      }
      if('rest' in d){
        const raw=el.value.trim();
        if(raw==='')delete b.groups[d.rest][0].rest;
        else b.groups[d.rest][0].rest=Number(raw);
      }
    };
    dialog.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn||busy)return;
      const d=btn.dataset,b=edit?.blocks[index];
      const warn=msg=>{const el=dialog.querySelector('[role=alert]');if(el)el.textContent=msg;};
      if(d.cmd==='close'){
        if(confirmMode){confirmMode=null;paint(true);return;}
        if(discard())dialog.close();
        return;
      }
      if(d.cmd==='back'){
        if(confirmMode){confirmMode=null;paint(true);return;}
        if(!discard())return;
        statusMsg='';
        if(edit)edit=null;else plan=null;
        block=plan?.blocks.length===1?plan.blocks[0]:null;dirty=false;
      }else if('pick' in d){
        statusMsg='';confirmMode=null;
        plan=[...saved,...plans].find(p=>p.id===d.pick)||null;
        block=plan?.blocks.length===1?plan.blocks[0]:null;
      }else if('modelBlock' in d){
        confirmMode=null;
        block=plan.blocks.find(x=>x.id===d.modelBlock)||null;
      }else if('modelStart' in d){
        if(hasDraftFn()){warn('Conclua ou guarde o treino em andamento antes de iniciar outro.');return;}
        busy=true;dialog.close();start(plan,block);
        return;
      }else if(d.cmd==='new'||d.cmd==='edit'){
        statusMsg='';confirmMode=null;
        edit=d.cmd==='edit'&&plan?clone(plan):{id:newId(),name:'',origin:'manual',blocks:[blank()]};
        dirty=false;index=0;
      }else if(d.cmd==='duplicate'&&plan){
        statusMsg='';confirmMode=null;
        const baseName=(plan.name+' (cópia)').slice(0,48);
        let candidate=baseName;
        for(let n=2;n<=99&&saved.some(x=>search.norm(x.name)===search.norm(candidate));n++)
          candidate=(plan.name.slice(0,36)+' (cópia '+n+')').slice(0,48);
        edit={...clone(plan),id:newId(),name:candidate,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
        delete edit.sourceKey;
        dirty=true;index=0;
      }else if(d.cmd==='ask-activate'){
        statusMsg='';confirmMode='activate';paint(true);dialog.querySelector('.model-confirm-panel button')?.focus({preventScroll:true});return;
      }else if(d.cmd==='ask-deactivate'){
        statusMsg='';confirmMode='deactivate';paint(true);dialog.querySelector('.model-confirm-panel button')?.focus({preventScroll:true});return;
      }else if(d.cmd==='ask-delete'){
        statusMsg='';confirmMode='delete';paint(true);dialog.querySelector('.model-confirm-panel button')?.focus({preventScroll:true});return;
      }else if(d.cmd==='cancel-confirm'){
        confirmMode=null;paint(true);return;
      }else if(d.cmd==='confirm-activate'&&plan){
        if(hasDraftFn())return warn('Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.');
        busy=true;
        const res=options.onActivate?.(plan.id);
        busy=false;
        if(!res?.ok)return warn(res?.message||'Não foi possível ativar a ficha.');
        activeId=plan.id;confirmMode=null;statusMsg='Ficha ativada na aba Treinos.';
      }else if(d.cmd==='confirm-deactivate'){
        if(hasDraftFn())return warn('Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.');
        busy=true;
        const res=options.onDeactivate?.();
        busy=false;
        if(!res?.ok)return warn(res?.message||'Não foi possível voltar para a ficha habitual.');
        activeId=null;confirmMode=null;statusMsg='Aba Treinos voltou para a ficha habitual.';
      }else if(d.cmd==='confirm-delete'&&plan){
        const next=saved.filter(x=>x.id!==plan.id);
        busy=true;
        const ok=save(next,plan.id===activeId?null:undefined);
        busy=false;
        if(!ok)return warn('Não foi possível excluir a ficha. O estado anterior foi mantido.');
        if(plan.id===activeId)activeId=null;
        saved=next;plan=null;block=null;confirmMode=null;statusMsg='Ficha excluída. Histórico e cargas preservados.';
      }else if('tabModel' in d)index=Number(d.tabModel);
      else if(d.cmd==='add'){
        dirty=true;index=edit.blocks.length;edit.blocks.push({...blank(),id:'ABCDEFG'[index]});
      }else if(d.cmd==='drop'){
        if(b.groups.length&&!confirm('Retirar o treino '+b.id+' desta ficha?'))return;
        dirty=true;edit.blocks.splice(index,1);edit.blocks.forEach((x,i)=>x.id='ABCDEFG'[i]);index=0;
      }else if('add' in d){
        const x=byId.get(d.add);
        if(b.groups.length>=30){warn('Limite de 30 exercícios por treino.');return;}
        dirty=true;
        b.groups.push([item(x.id,Number(x.sets),x.low+(x.low===x.high?'':'–'+x.high)+(x.timeBased?' s':''))]);
        paint(true);dialog.querySelector('[data-query]').focus({preventScroll:true});return;
      }else if('remove' in d||'up' in d){
        dirty=true;
        if('remove' in d)b.groups.splice(Number(d.remove),1);
        else {const i=Number(d.up);b.groups.splice(i-1,0,b.groups.splice(i,1)[0]);}
        paint(true);return;
      }else if(d.cmd==='save'){
        edit.name=edit.name.trim();
        if(!edit.name)return warn('Dê um nome à ficha.');
        if(saved.some(x=>x.id!==edit.id&&search.norm(x.name)===search.norm(edit.name)))return warn('Já existe uma ficha com esse nome.');
        for(const part of edit.blocks){
          part.name=part.name.trim()||'Treino '+part.id;
          if(!part.groups.length)return warn('Adicione exercícios ao treino '+part.id+'.');
          if(!valid([{...edit,blocks:[{...part,id:'A'}]}],existing))
            return warn('Confira o treino '+part.id+'. Use de 1 a 12 séries, reps/tempo válidos, RIR de 0 a 10 (exceto isometria) e pausa de 15 a 600 s.');
        }
        const now=new Date().toISOString();
        const cleaned={...clone(edit),updatedAt:now,createdAt:edit.createdAt||now};
        if(cleaned.sourceKey)cleaned.sourceKey=fingerprint(cleaned.blocks);
        const next=[cleaned,...saved.filter(x=>x.id!==cleaned.id)];
        if(!valid(next,existing))return warn('Confira os dados da ficha antes de salvar.');
        busy=true;
        const ok=save(next);
        busy=false;
        if(!ok)return warn('Não foi possível salvar a ficha neste aparelho. Seus ajustes continuam abertos.');
        saved=next;plan=cleaned;edit=null;dirty=false;confirmMode=null;block=plan.blocks.length===1?plan.blocks[0]:null;
        statusMsg='Ficha salva em Minhas fichas.';
      }else return;
      paint();
    };
    dialog.onclose=()=>dialog.remove();
    paint();document.body.append(dialog);dialog.showModal();
  }
  const api={open,valid,validTombstones,mergeTombstones,recordDeletions,syncMerge,merge,plans,volume,prepare,hint,formatEntryMeta,title,selected,muscleIcons,fingerprint,defaultName,fromProposal};
  root.ForjaTemplates=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
