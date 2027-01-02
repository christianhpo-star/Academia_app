/* U1C.1 - side editor candidate. The host owns all durable writes. */
(function(root){
 'use strict';
 const U=root.ForjaUnilateralSets||(typeof require==='function'?require('./unilateral-sets.js'):null);
 const A=root.ForjaUnilateralEntry||(typeof require==='function'?require('./unilateral-entry.js'):null);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const fail=error=>({ok:false,error});
 const sides=['left','right'];
 const empty=()=>({status:'pending',load:null,result:null,rir:null,warmup:false});
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const blank=s=>equal(s,empty());
 const shared=r=>r.left.status==='pending'&&r.right.status==='pending'&&equal(r.left,r.right);
 const number=raw=>{
  if(raw===null||raw==='')return null;
  if(typeof raw==='number')return Number.isFinite(raw)&&raw>=0?raw:NaN;
  if(typeof raw!=='string'||!/^\d+(?:[.,]\d+)?$/.test(raw.trim()))return NaN;
  return Number(raw.replace(',','.'));
 };
 function edit(entry,command){
  const q=A?.inspect(entry,'draft');if(!q?.ok||q.mode!=='side'||!command||typeof command!=='object')return fail('invalid_entry');
  const next=clone(entry),{action,slotId,side}=command;
  const index=next.sideSeries.findIndex(r=>r.slotId===slotId),r=next.sideSeries[index];
  if(action==='add'){
   if(next.sideSeries.length>=12||index>=0)return fail('slot_limit_or_conflict');
   const row=U.create(q.context,slotId);if(!row)return fail('invalid_slot');next.sideSeries.push(row);
  }else if(!r)return fail('slot_missing');
  else if(action==='remove'){
   if(next.sideSeries.length<=1||!sides.every(k=>blank(r[k])))return fail('preserve_record');
   next.sideSeries.splice(index,1);
  }else{
   let result;
   if(action==='fields'){
    if(!command.values||typeof command.values.warmup!=='boolean')return fail('invalid_fields');
    const values={status:'pending',load:number(command.values.load),result:number(command.values.result),rir:number(command.values.rir),warmup:command.values.warmup};
    if([values.load,values.result,values.rir].some(Number.isNaN))return fail('invalid_fields');
    const targets=side==='both'&&shared(r)?sides:sides.includes(side)&&r[side].status==='pending'?[side]:[];
    if(!targets.length)return fail('preserve_record');
    let updated=r;
    for(const k of targets){result=U.edit(updated,k,values);if(!result.ok)return result;updated=result.row;}
    result={ok:true,row:updated};
   }else if(action==='confirm'){
    if(command.confirmed!==true)return fail('confirmation_required');
    if(side==='both'&&shared(r))result=U.confirmEqual(r,r.left,true);
    else if(sides.includes(side)&&r[side].status==='pending')result=U.edit(r,side,{...r[side],status:'performed'},true);
    else return fail('preserve_record');
   }else if(action==='copy')result=U.copyPending(r,side,command.confirmed===true);
   else if(action==='reopen'){
    if(!sides.includes(side)||r[side].status==='pending'||command.confirmed!==true)return fail('confirmation_required');
    result=U.edit(r,side,{...r[side],status:'pending'},true);
   }else if(action==='skip'){
    if(!sides.includes(side)||r[side].status!=='pending'||command.confirmed!==true)return fail('confirmation_required');
    result=U.edit(r,side,{...empty(),status:'skipped'},true);
   }else return fail('unknown_action');
   if(!result?.ok)return result||fail('invalid_action');next.sideSeries[index]=result.row;
  }
  const checked=A.inspect(next,'draft');return checked.ok?{ok:true,entry:next}:fail(checked.error);
 }
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=v=>v===null?'':String(v).replace('.',',');
 const label=(c,k)=>c.sideMeaning==='direction'?'Direção '+(k==='left'?'esquerda':'direita'):c.sideMeaning==='alternating'?'Referência '+(k==='left'?'esquerda':'direita'):k==='left'?'Esquerdo':'Direito';
 const state=s=>s.status==='performed'?'Confirmado':s.status==='skipped'?'Pulado':'Pendente';
 const slotState=r=>sides.every(k=>r[k].status==='performed')?'Confirmada':sides.some(k=>r[k].status==='performed')?'Parcial':sides.every(k=>r[k].status==='skipped')?'Pulada':'Pendente';
 const errors={invalid_fields:'Confira os números informados.',invalid_side:'Confira carga, repetições ou tempo e RIR.',invalid_side_row:'Confira os valores: RIR deve ser inteiro.',side_conflict:'Os lados têm valores diferentes. Nenhum dado foi substituído.',preserve_record:'Preserve o registro existente; use Corrigir.',slot_limit_or_conflict:'Limite de 12 séries ou identificação repetida.',confirmation_required:'Confirme a ação antes de continuar.',save_failed:'Não foi possível guardar o rascunho. Corrija ou tente novamente.',review_pending_values:'Há valores ainda não confirmados.'};
 function mount(host,{entry,commit,onReview,ask=message=>root.confirm(message),guardConfirm,name='Exercício unilateral',embedded=false,sideIcon,badge,icon,liveIcon,viewState=null}={}){
  if(!host||typeof commit!=='function'||!A?.inspect(entry,'draft').ok||!Array.isArray(entry.sideSeries))return fail('invalid_mount');
  const pending=x=>sides.some(k=>x[k].status==='pending');
  const locked=x=>embedded&&sides.every(k=>blank(x[k]))&&current.sideSeries.slice(0,current.sideSeries.indexOf(x)).some(pending);
  let current=clone(entry),selected=current.sideSeries.find(pending)?.slotId||current.sideSeries[0].slotId;
  if(current.sideSeries.some(r=>r.slotId===viewState?.selected&&!locked(r)))selected=viewState.selected;
  let separated=viewState?.separated===true,collapsed=false,dirty=false,disposed=false;
  const row=()=>current.sideSeries.find(r=>r.slotId===selected);
  const announce=(message,error=false)=>{const n=host.querySelector('[data-u-status]');if(n){n.textContent=message;n.classList.toggle('u-error',error);}};
  function persist(command){
   let q={ok:true,entry:current};
   // Validate both sides before the single storage write.
   for(const step of Array.isArray(command)?command:[command]){
     q=edit(q.entry,{slotId:selected,...step});
     if(!q.ok)break;
   }
   if(!q.ok){announce(errors[q.error]||'Revise os valores antes de continuar.',true);return false;}
   if(equal(current,q.entry))return true;
   let accepted=false;try{accepted=commit(clone(q.entry),clone(current))===true;}catch(_){}
   if(!accepted){announce(errors.save_failed,true);return false;}
   current=q.entry;return true;
  }
  const warmupSlot=x=>sides.some(k=>x[k].warmup)&&!sides.some(k=>x[k].status==='performed'&&!x[k].warmup);
  const slotLabel=(x,i)=>'Série '+(i+1)+(warmupSlot(x)?' de aquecimento':'')+': '+slotState(x);
  const slotBadge=(x,i)=>badge?badge(current.sideSeries.slice(0,i).filter(r=>!warmupSlot(r)).length,warmupSlot(x)):warmupSlot(x)?'W':String(i+1).padStart(2,'0');
  function updateProgress(){
   const stats=A.counts(current,'draft');const n=host.querySelector('[data-u-count]');if(n)n.textContent=stats.completePairs+' '+(stats.completePairs===1?'completa':'completas')+' · '+stats.partialPairs+' '+(stats.partialPairs===1?'parcial':'parciais');
   const copy=host.querySelector('[data-u-action="copy"]');if(copy){const r=row(),k=copy.dataset.side,to=k==='left'?'right':'left',q=U.copyPending(r,k,true);copy.hidden=!q.ok||equal(r[to],q.row[to]);}
  }
  function fields(s,k,c){
   const cap=k==='both'?'Os dois lados':label(c,k), result=c.resultKind==='seconds'?'Tempo (s)':'Repetições';
   if(s.status!=='pending')return '<section class="u-side"><div class="u-line"><strong>'+(sideIcon?sideIcon(k)+' ':'')+esc(cap)+'</strong><span class="u-tag">'+state(s)+'</span></div><p class="u-values">'+(s.status==='skipped'?'Sem execução':esc(fmt(s.load)+' '+c.unit+' × '+s.result+(c.resultKind==='seconds'?' s':' rep.')+(s.rir===null?'':' · RIR '+s.rir)+(s.warmup?' · Aquecimento':'')))+'</p><button type="button" class="u-quiet" data-u-action="reopen" data-side="'+k+'">Corrigir</button></section>';
   const field=(key,title,value,mode)=>'<label>'+esc(title)+'<input type="text" inputmode="'+mode+'" autocomplete="off" data-field="'+key+'" aria-label="'+esc(cap+' — '+title)+'" value="'+esc(fmt(value))+'" placeholder="—"></label>';
   return '<section class="u-side" data-u-fields="'+k+'"><div class="u-line"><strong>'+(sideIcon?sideIcon(k)+' ':'')+esc(cap)+'</strong><span class="u-tag">Pendente</span></div><div class="u-fields">'+field('load','Carga ('+c.unit+')',s.load,'decimal')+field('result',result,s.result,'numeric')+field('rir','RIR (opcional)',s.rir,'numeric')+'</div><label class="u-check"><input type="checkbox" data-field="warmup" '+(s.warmup?'checked':'')+'> Aquecimento</label><div class="u-actions"><button type="button" class="u-primary" data-u-action="confirm" data-side="'+k+'">'+(k==='both'?'Confirmar os dois lados':'Confirmar '+esc(cap.toLowerCase()))+'</button>'+(k==='both'?'':'<button type="button" class="u-quiet" data-u-action="skip" data-side="'+k+'">Pular</button>')+'</div></section>';
  }
  const glyph=key=>icon?.(key,'fi-sm')||'';
  const hasValues=s=>[s.load,s.result,s.rir].some(v=>v!=null);
  const targets=r=>sides.filter(k=>r[k].status==='pending'&&hasValues(r[k]));
  function confirmText(r){
   const keys=targets(r);
   return keys.length===1&&sides.every(k=>r[k].status==='pending')?'Confirmar '+label(r.context,keys[0]).toLowerCase():'Concluir série';
  }
  function sideLine(r,k){
   const s=r[k],c=r.context,cap=label(c,k);
   const pic='<span class="u-side-label">'+(sideIcon?.(k)||'')+'<b aria-hidden="true">'+(k==='left'?'E':'D')+'</b></span>';
   if(s.status!=='pending')return '<div class="u-line u-done">'+pic+'<span class="u-values">'+(s.status==='skipped'?'Pulado':esc(fmt(s.load)+' '+c.unit+' × '+s.result+(c.resultKind==='seconds'?' s':'')+(s.rir==null?'':' · RIR '+s.rir)))+'</span><button type="button" class="u-quiet" data-u-action="reopen" data-side="'+k+'" aria-label="Corrigir '+esc(cap)+'">Corrigir</button></div>';
   const field=(key,title)=>'<input type="text" inputmode="'+(key==='load'?'decimal':'numeric')+'" autocomplete="off" data-field="'+key+'" aria-label="'+esc(cap+' — '+title)+'" value="'+esc(fmt(s[key]))+'" placeholder="—">';
   return '<div class="execution-fields u-pair-row" data-u-fields="'+k+'">'+pic+field('load','Carga '+c.unit)+field('result',c.resultKind==='seconds'?'Tempo em segundos':'Repetições')+field('rir','RIR opcional')+'</div>';
  }
  function embeddedList(){
   const rows=current.sideSeries,done=rows.filter(x=>!pending(x)).length;
   return '<div class="execution-progress"><progress max="'+rows.length+'" value="'+done+'"></progress><span data-u-count></span></div>'+rows.map((x,i)=>{
     const open=!collapsed&&x.slotId===selected,blocked=locked(x),complete=!pending(x),c=x.context,timed=c.resultKind==='seconds';
     const status=blocked?'Aguardando':warmupSlot(x)?'Aquecimento':slotState(x)==='Pendente'?'Efetiva':slotState(x);
     const head='<div class="mixed-summary-row"><button type="button" class="series-heading mixed-series-heading" data-u-action="select" data-slot="'+esc(x.slotId)+'" aria-pressed="'+open+'" aria-expanded="'+open+'" aria-label="'+slotLabel(x,i)+'" '+(blocked?'disabled':'')+'><span class="focused-series-lead"><strong>'+slotBadge(x,i)+'</strong><small>'+status+'</small></span><span class="focused-series-tail">'+(blocked?'<span class="set-lock-ico">'+glyph('lock')+'</span>':((open||complete?liveIcon?.(complete)||'':'')+'<span class="expand-sec-ico'+(open?' is-open':'')+'">'+glyph('expandSec')+'</span>'))+'</span></button>'+
       (open&&sides.every(k=>x[k].status==='pending')?'<button type="button" class="secondary small-button serie-tipo-badge" aria-label="Aquecimento" aria-pressed="'+warmupSlot(x)+'" data-u-action="warmup">'+(warmupSlot(x)?glyph('warmup'):slotBadge(x,i))+'</button>':'')+'</div>';
     const labels='<div class="execution-fields execution-labels u-pair-row" aria-hidden="true"><span></span><span class="exec-lbl-ico">'+glyph('carga')+esc(c.unit)+'</span><span class="exec-lbl-ico">'+glyph(timed?'clock':'repeat')+(timed?'s':'Reps')+'</span><span class="exec-lbl-ico">'+glyph('rirGauge')+'RIR</span></div>';
     const tools='<details class="u-side-tools"><summary>Opções por lado <span class="fold-local" aria-hidden="true"></span></summary>'+sides.map(k=>x[k].status==='pending'?'<button type="button" class="u-quiet" data-u-action="skip" data-side="'+k+'">Pular '+esc(label(c,k).toLowerCase())+'</button>':x[k].status==='performed'?'<button type="button" class="u-quiet" data-u-action="copy" data-side="'+k+'">Copiar para o outro lado</button>':'').join('')+'</details>';
     return '<section class="execution-series'+(blocked?' is-locked':'')+(open?' is-open':'')+(complete?' is-performed':'')+(warmupSlot(x)?' is-warmup':'')+'">'+head+(open?((complete?'':labels)+sides.map(k=>sideLine(x,k)).join('')+(complete?'':'<div class="complete-drop-row"><button type="button" class="primary complete-main-btn" data-u-action="confirm">'+confirmText(x)+'</button></div>'+tools)):'')+'</section>';
   }).join('');
  }
  function render(focusAction=null){
   const r=row(),c=r.context,both=shared(r)&&!separated,idx=current.sideSeries.indexOf(r);
   host.innerHTML=(embedded?embeddedList():'<div class="u-header">'+(embedded?'':'<span class="u-eyebrow">LANÇAMENTO POR LADO</span><h2>'+esc(name)+'</h2>')+'<p data-u-count></p></div><div class="u-series" role="group" aria-label="Selecionar série">'+current.sideSeries.map((x,i)=>'<button type="button" data-u-action="select" '+(locked(x)?'disabled ':'')+'data-slot="'+esc(x.slotId)+'" aria-pressed="'+(x.slotId===selected)+'" aria-label="'+slotLabel(x,i)+'"><strong>'+slotBadge(x,i)+'</strong><small>'+(locked(x)?(glyph('lock')||'Aguardando'):slotState(x))+'</small></button>').join('')+'</div><div class="u-line u-title"><h3>Série '+(idx+1)+'</h3>'+(both?'<button type="button" class="u-quiet" data-u-action="split">Separar lados</button>':shared(r)?'<button type="button" class="u-quiet" data-u-action="join">Valores iguais</button>':'')+'</div>'+(both?fields(r.left,'both',c):fields(r.left,'left',c)+fields(r.right,'right',c))+( !both&&sides.some(k=>r[k].status==='performed'&&r[k==='left'?'right':'left'].status==='pending')?'<button type="button" class="u-quiet u-copy" data-u-action="copy" data-side="'+(r.left.status==='performed'?'left':'right')+'">Copiar valores para o lado pendente</button>':''))+ '<p class="u-status" data-u-status role="status" aria-live="polite">'+(embedded?'':slotState(r)==='Parcial'?'Série parcial preservada.':'Confirme somente o que executou.')+'</p><div class="u-footer"><button type="button" class="u-secondary" data-u-action="add" '+(current.sideSeries.length>=12?'disabled':'')+'>+ Série</button><button type="button" class="u-quiet" data-u-action="remove" '+(current.sideSeries.length<=1||!sides.every(k=>blank(r[k]))?'disabled':'')+'>Retirar vazia</button>'+(embedded?'':'<button type="button" class="u-secondary" data-u-action="review">Revisar treino</button>')+'</div>';
   updateProgress();
   if(focusAction){const target=host.querySelector('[data-u-action="'+focusAction+'"]')||host.querySelector('[aria-pressed="true"]');target?.focus({preventScroll:true});}
  }
  function syncFields(panel){
   const values=Object.fromEntries([...panel.querySelectorAll('[data-field]')].map(n=>[n.dataset.field,n.type==='checkbox'?n.checked:n.value.trim()]));
   if(embedded)values.warmup=row()[panel.dataset.uFields].warmup;
   const ok=persist({action:'fields',side:panel.dataset.uFields,values});panel.classList.toggle('u-unsaved',!ok);dirty=!!host.querySelector('.u-unsaved');
   if(ok){
     const tab=host.querySelector('[data-u-action="select"][aria-pressed="true"]');
     if(tab){
       const x=row(),i=current.sideSeries.indexOf(x);
       if(tab.getAttribute('aria-label')!==slotLabel(x,i)){
         tab.setAttribute('aria-label',slotLabel(x,i));
         tab.querySelector('strong').innerHTML=slotBadge(x,i);
       }
     }
     updateProgress();
     if(embedded){const btn=host.querySelector('[data-u-action="confirm"]');if(btn)btn.textContent=confirmText(row());}
     announce(dirty?'Revise o outro preenchimento pendente.':embedded?'':'Rascunho atualizado. Confirme após executar.',dirty);}
   return ok;
  }
  function input(event){const panel=event.target.closest('[data-u-fields]');if(panel&&event.target.matches('[data-field]'))syncFields(panel);}
  function click(event){
   const button=event.target.closest('[data-u-action]');if(!button||!host.contains(button)||disposed)return;
   const action=button.dataset.uAction,k=button.dataset.side;
   if(dirty){for(const panel of host.querySelectorAll('.u-unsaved'))if(!syncFields(panel))return;if(dirty)return;}
   if(action==='select'){
     if(button.disabled)return;
     collapsed=embedded&&button.dataset.slot===selected&&!collapsed;
     selected=button.dataset.slot;separated=false;render();
     [...host.querySelectorAll('[data-u-action="select"]')].find(el=>el.dataset.slot===selected)?.focus({preventScroll:true});
     return;
   }
   if(action==='split'||action==='join'){separated=action==='split';render(action==='split'?'join':'split');return;}
   if(action==='review'){const q=A.finalize(current,false);if(!q.ok){announce(errors[q.error]||'Revise os registros antes de concluir.',true);return;}if(typeof onReview==='function')onReview(clone(q));announce('Revisão pronta. A conclusão depende do salvamento do treino.');return;}
   if(embedded&&action==='warmup'){
     const r=row(),warmup=!warmupSlot(r);
     if(persist(sides.map(side=>({action:'fields',side,values:{...r[side],warmup}}))))render('warmup');
     return;
   }
   let command={action,side:k,confirmed:true};
   if(embedded&&action==='confirm'){
     const keys=targets(row());
     if(!keys.length)return announce('Preencha carga e repetições ou tempo.',true);
     command=keys.map(side=>({action,side,confirmed:true}));
   }
   if(action==='add'){let n=1;while(current.sideSeries.some(r=>r.slotId==='slot-'+n))n++;command.slotId='slot-'+n;}
   if(action==='reopen'&&!ask('Corrigir este lado? A execução deixará de estar confirmada até confirmar novamente.'))return;
   if(action==='skip'&&!blank(row()[k])&&!ask('Pular este lado e descartar os valores pendentes?'))return;
   if(action==='confirm'&&typeof guardConfirm==='function'){
     const checkSides=Array.isArray(command)?command.map(c=>c.side):(k==='both'?['left','right']:[k]);
     if(guardConfirm(clone(current),selected,checkSides)===false)return;
   }
   if(!persist(command))return;
   collapsed=false;
   if(embedded&&(action==='confirm'||action==='skip')&&!pending(row())){
     const next=current.sideSeries.find(pending);
     if(next)selected=next.slotId;
   }
   if(action==='add'&&!locked(current.sideSeries.at(-1))){selected=command.slotId;separated=false;}
   if(action==='remove'){selected=current.sideSeries[0].slotId;separated=false;}
   render(action==='confirm'||action==='skip'?'review':action==='reopen'?'confirm':'select');
  }
  host.addEventListener('input',input);host.addEventListener('click',click);render();
  return {ok:true,snapshot:()=>clone(current),hasUnsavedInput:()=>dirty,viewState:()=>({selected,separated}),dispose(){disposed=true;host.removeEventListener('input',input);host.removeEventListener('click',click);}};
 }
 const api=Object.freeze({edit,mount});root.ForjaUnilateralEditor=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
