/* Curated, optional routines. No personal loads or changes to the active plan. */
(function(root){
  'use strict';
  const dep=(name,path)=>root[name]||require(path);
  const body=dep('ForjaMuscleBody','./muscle-body.js');
  const anatomy=dep('ForjaExerciseAnatomy','./exercise-anatomy.js');
  const flex=dep('ForjaFlex','./flex.js');
  const free=dep('ForjaFreeWorkout','./free-workout.js');
  const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const item=(id,sets,target)=>({id,sets,target});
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
    const peak=Math.max(...rows.map(r=>r.total));
    for(const r of rows)r.level=r.total?Math.ceil(3*r.total/peak):0;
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
  function hint(block,id){
    const i=block.groups.findIndex(g=>g.some(x=>x.id===id));
    if(i<0)return '';
    const group=block.groups[i],entry=group.find(x=>x.id===id);
    return (group.length>1?'Dupla '+(i+1)+' · ':'')+entry.sets+' × '+entry.target;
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
    const plan=[...plans,...custom].find(p=>p.id===draft.templateId);
    return plan?.blocks.find(b=>b.id===draft.templateBlock);
  }
  function view(p,block,existing,header){
    const {rows,items,count}=volume(block?[block]:p.blocks);
    const positive=rows.filter(r=>r.total);
    const names=n=>positive.filter(r=>r.total===n).map(r=>r.label).join(', ');
    const label=(id,name)=>'<button type="button" data-model-block="'+id+'" aria-pressed="'+(id===(block?.id||''))+'">'+name+'</button>';
    const art=['front','back'].map(view=>body.figure({view,rows,planned:true})).join('');
    const details=rows.map(r=>'<li><span>'+esc(r.label)+'</span><b>'+r.total+'</b><span>'+r.assist+'</span></li>').join('');
    const pairs=b=>b.groups.map((g,i)=>'<div class="model-pair">'+g.map(x=>'<div><span>'+esc(flex.prepareCatalog(x.id,existing).exercise.name)+'</span><b>'+x.sets+' × '+esc(x.target)+'</b></div>').join('<small>＋</small>')+'</div>').join('');
    return header(p.name,true)+(p.blocks.length===1&&block?'':'<div class="model-tabs">'+label('','Ficha inteira')+p.blocks.map(b=>label(b.id,b.id)).join('')+'</div>')+
      '<h3>'+(block?esc(block.name):'Distribuição muscular')+'</h3><p class="small muted">'+items.length+' exercícios · '+count+' séries por '+(block?'treino':'ciclo')+'</p>'+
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
       '<footer><button class="primary full" data-model-start>Iniciar treino '+block.id+'</button></footer>':
       '<h3>Escolha um treino</h3>'+p.blocks.map(b=>{
         const icons=muscleIcons(b.groups.flat(),3);
         return '<button class="model-link model-block-card" data-model-block="'+b.id+'" aria-label="Treino '+b.id+': '+esc(b.name)+'"><span class="model-block-left"><strong class="model-block-letter">'+b.id+'</strong><span class="model-block-muscles">'+icons+'</span></span><span>›</span></button>';
       }).join(''));
  }
  const search=dep('ForjaExerciseSearch','./exercise-search.js');
  function valid(list,existing){
    if(!Array.isArray(list)||list.length>100)return false;
    const known=new Set(anatomy.coveredIds.filter(id=>flex.prepareCatalog(id,existing)));
    const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[\r\n]/.test(s);
    return list.every((p,i)=>p&&/^custom-[a-z0-9-]{1,60}$/.test(p.id)&&typeof p.id==='string'&&
      list.findIndex(x=>x?.id===p.id)===i&&text(p.name,48)&&Array.isArray(p.blocks)&&p.blocks.length>0&&p.blocks.length<=7&&
      p.blocks.every((b,j)=>b&&b.id==='ABCDEFG'[j]&&text(b.name,40)&&Array.isArray(b.groups)&&b.groups.length>0&&b.groups.length<=30&&
        b.groups.every(g=>Array.isArray(g)&&g.length===1&&known.has(g[0]?.id)&&Number.isInteger(g[0].sets)&&g[0].sets>=1&&g[0].sets<=12&&text(g[0].target,24))&&
        new Set(b.groups.map(g=>g[0].id)).size===b.groups.length));
  }
  function merge(current=[],incoming=[]){
    const merged=current.slice();
    for(const plan of incoming){
      const found=merged.find(x=>x.id===plan.id);
      if(!found)merged.push(plan);
      else if(JSON.stringify(found)!==JSON.stringify(plan)){
        const same=merged.some(x=>x.name===plan.name&&JSON.stringify(x.blocks)===JSON.stringify(plan.blocks));
        if(!same)merged.push({...plan,id:'custom-'+crypto.randomUUID()});
      }
    }
    return merged;
  }
  function open(existing,start,personal=[],save){
    const dialog=document.createElement('dialog');
    dialog.className='model-dialog';
    dialog.setAttribute('aria-labelledby','model-title');
    const catalog=flex.options(existing).filter(x=>anatomy.coveredIds.includes(x.id));
    const byId=new Map(catalog.map(x=>[x.id,x]));
    let saved=personal,plan=null,block=null,edit=null,index=0,dirty=false;
    const header=(name,back=false)=>'<header>'+(back?'<button class="model-back" data-cmd="back">‹ Fichas</button>':'<span class="section-eyebrow">MUSCULAÇÃO</span>')+
      '<button data-cmd="close" aria-label="Fechar">×</button></header><h2 id="model-title" tabindex="-1">'+esc(name)+'</h2>';
    const cards=list=>list.map(p=>{
      const {count,items}=volume(p.blocks);
      return '<button class="model-link" data-pick="'+p.id+'"><div><strong>'+esc(p.name)+'</strong><small>'+p.blocks.length+(p.blocks.length===1?' treino':' treinos')+' · '+items.length+' exercícios · '+count+' séries</small></div><span aria-hidden="true">›</span></button>';
    }).join('');
    function home(){
      return header('Minhas fichas')+'<button class="primary full" data-cmd="new">＋ Criar do zero</button>'+
        (saved.length?'<h3>Salvas neste aparelho</h3>'+cards(saved):'')+
        '<h3>Fichas prontas</h3><p class="small muted">Veja o mapa muscular e escolha um treino para começar.</p>'+cards(plans);
    }
    function editor(){
      const b=edit.blocks[index];
      const controls=b.groups.map(([x],i)=>'<section class="model-edit-row"><strong>'+esc(byId.get(x.id).name)+'</strong>'+
        '<div><label>Séries<input type="number" min="1" max="12" step="1" inputmode="numeric" data-sets="'+i+'" value="'+x.sets+'"></label>'+
        '<label>Reps ou tempo<input maxlength="24" data-reps="'+i+'" value="'+esc(x.target)+'"></label></div>'+
        '<div><button data-up="'+i+'" '+(i?'':'disabled')+'>↑ Subir</button><button data-remove="'+i+'">Retirar</button></div></section>').join('');
      return header('Montar ficha',true)+'<label>Nome da ficha<input data-name maxlength="48" placeholder="Ex.: Minha rotina" value="'+esc(edit.name)+'"></label>'+
        '<div class="model-edit-tabs">'+edit.blocks.map((x,i)=>'<button data-tab-model="'+i+'" aria-pressed="'+(i===index)+'">'+x.id+'</button>').join('')+
        (edit.blocks.length<7?'<button data-cmd="add">＋ Treino</button>':'')+'</div>'+
        '<label>Treino '+b.id+'<input data-block-name maxlength="40" placeholder="Ex.: Pernas" value="'+esc(b.name)+'"></label>'+
        '<label>Adicionar exercícios<input type="search" placeholder="Buscar no catálogo" data-query></label>'+
        '<div class="model-results"></div><h3>Exercícios ('+b.groups.length+')</h3>'+controls+
        (edit.blocks.length>1?'<button class="button-inline" data-cmd="drop">Retirar treino '+b.id+'</button>':'')+
        '<p class="small muted">Confira as séries e repetições antes de salvar. Você escolhe as cargas durante o treino.</p>'+
        '<footer><p role="alert"></p><button class="primary full" data-cmd="save">Salvar e ver mapa</button></footer>';
    }
    function results(){
      const q=dialog.querySelector('[data-query]').value.trim();
      const group=edit.blocks[index].groups;
      const choices=(q?search.search({exercises:catalog,query:q}).map(x=>x.exercise):catalog)
        .filter(x=>!group.some(g=>g[0].id===x.id));
      dialog.querySelector('.model-results').innerHTML=choices.map(x=>'<button data-add="'+esc(x.id)+'">'+esc(x.name)+'<b>＋</b></button>').join('')||'<p class="small">Nenhum exercício disponível.</p>';
    }
    function paint(keep=false){
      const top=dialog.scrollTop;
      dialog.innerHTML=edit?editor():plan?view(plan,block,existing,header)+(saved.includes(plan)?'<button class="secondary full mt-12" data-cmd="edit">Editar ficha</button>':''):home();
      if(edit)results();
      dialog.scrollTop=keep?top:0;
      if(!keep)dialog.querySelector('#model-title')?.focus({preventScroll:true});
    }
    const blank=()=>({id:'A',name:'',groups:[]});
    const discard=()=>!dirty||confirm('Sair sem salvar as alterações da ficha?');
    dialog.oncancel=e=>{if(!discard())e.preventDefault();};
    dialog.oninput=e=>{
      if(!edit)return;
      const el=e.target,d=el.dataset,b=edit.blocks[index];
      if('query' in d)return results();
      dirty=true;
      if('name' in d)edit.name=el.value;
      if('blockName' in d)b.name=el.value;
      if('sets' in d)b.groups[d.sets][0].sets=Number(el.value);
      if('reps' in d)b.groups[d.reps][0].target=el.value;
    };
    dialog.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      const d=btn.dataset,b=edit?.blocks[index];
      if(d.cmd==='close'){if(discard())dialog.close();return;}
      if(d.cmd==='back'){
        if(!discard())return;
        if(edit)edit=null;else plan=null;
        block=plan?.blocks.length===1?plan.blocks[0]:null;dirty=false;
      }else if('pick' in d){
        plan=[...saved,...plans].find(p=>p.id===d.pick);
        block=plan.blocks.length===1?plan.blocks[0]:null;
      }else if('modelBlock' in d){
        block=plan.blocks.find(b=>b.id===d.modelBlock);
      }else if('modelStart' in d){
        dialog.close();start(plan,block);
        return;
      }else if(d.cmd==='new'||d.cmd==='edit'){
        edit=plan?JSON.parse(JSON.stringify(plan)):{id:'custom-'+crypto.randomUUID(),name:'',blocks:[blank()]};
        dirty=false;index=0;
      }else if('tabModel' in d)index=Number(d.tabModel);
      else if(d.cmd==='add'){
        dirty=true;index=edit.blocks.length;edit.blocks.push({...blank(),id:'ABCDEFG'[index]});
      }else if(d.cmd==='drop'){
        if(b.groups.length&&!confirm('Retirar o treino '+b.id+' desta ficha?'))return;
        dirty=true;edit.blocks.splice(index,1);edit.blocks.forEach((x,i)=>x.id='ABCDEFG'[i]);index=0;
      }else if('add' in d){
        const x=byId.get(d.add);
        if(b.groups.length>=30){dialog.querySelector('[role=alert]').textContent='Limite de 30 exercícios por treino.';return;}
        dirty=true;
        b.groups.push([item(x.id,Number(x.sets),x.low+(x.low===x.high?'':'–'+x.high)+(x.timeBased?' s':''))]);
        paint(true);dialog.querySelector('[data-query]').focus({preventScroll:true});return;
      }else if('remove' in d||'up' in d){
        dirty=true;
        if('remove' in d)b.groups.splice(Number(d.remove),1);
        else {const i=Number(d.up);b.groups.splice(i-1,0,b.groups.splice(i,1)[0]);}
        paint(true);return;
      }else if(d.cmd==='save'){
        const warn=msg=>{dialog.querySelector('[role=alert]').textContent=msg;};
        edit.name=edit.name.trim();
        if(!edit.name)return warn('Dê um nome à ficha.');
        if(saved.some(x=>x.id!==edit.id&&search.norm(x.name)===search.norm(edit.name)))return warn('Já existe uma ficha com esse nome.');
        for(const part of edit.blocks){
          part.name=part.name.trim()||'Treino '+part.id;
          if(!part.groups.length)return warn('Adicione exercícios ao treino '+part.id+'.');
          if(!valid([{...edit,blocks:[{...part,id:'A'}]}],existing))return warn('Confira o treino '+part.id+'. Use de 1 a 12 séries e informe as repetições ou o tempo.');
        }
        const next=[edit,...saved.filter(x=>x.id!==edit.id)];
        if(!valid(next,existing)||!save(next))return warn('Não foi possível salvar a ficha neste aparelho.');
        saved=next;plan=edit;edit=null;dirty=false;block=plan.blocks.length===1?plan.blocks[0]:null;
      }else return;
      paint();
    };
    dialog.onclose=()=>dialog.remove();
    paint();document.body.append(dialog);dialog.showModal();
  }
  const api={open,valid,merge,plans,volume,prepare,hint,title,selected,muscleIcons};
  root.ForjaTemplates=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
