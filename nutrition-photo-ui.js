/* Transient, local photo review in the existing meal editor.
 * No model/provider, upload, persistence or invented recognition in this release.
 */
(function installMealPhotoUI(root){
  'use strict';
  const N=root.ForjaNutrition,CAT=root.ForjaNutritionCatalog,P=root.ForjaNutritionPhoto;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=v=>v==null?'—':new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(v);
  const num=v=>String(v??'').trim()===''?null:Number(String(v).replace(',','.'));
  const camera='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
  const gallery='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 5 5 3-3 5 5"/></svg>';
  const allowed=['image/jpeg','image/png','image/webp'];
  // Re-encode pixels rather than retain the original file or EXIF metadata.
  // Check type and file size before decoding; bound decoded and output dimensions.
  async function sanitizeImage(file){
    if(!file||!allowed.includes(file.type)||file.size<1||file.size>15*1024*1024)throw Error('Escolha uma imagem JPG, PNG ou WebP de até 15 MB.');
    const source=root.URL.createObjectURL(file),image=new root.Image();
    try{
      await new Promise((resolve,reject)=>{
        const timer=root.setTimeout(()=>{image.onload=image.onerror=null;reject(Error('Não foi possível abrir a imagem.'));},12000);
        image.onload=()=>{root.clearTimeout(timer);resolve();};
        image.onerror=()=>{root.clearTimeout(timer);reject(Error('Imagem inválida ou não suportada.'));};
        image.src=source;
      });
      const w=image.naturalWidth,h=image.naturalHeight;
      if(!w||!h||w*h>32000000)throw Error('Imagem muito grande. Escolha uma imagem de menor resolução.');
      const scale=Math.min(1,1280/Math.max(w,h)),canvas=root.document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw Error('Não foi possível preparar a foto neste aparelho.');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
      if(!blob||blob.type!=='image/jpeg'||!blob.size)throw Error('Não foi possível preparar a imagem.');
      return blob;
    }finally{root.URL.revokeObjectURL(source);image.src='';}
  }
  function eligible(food){
    return food&&!food.estimate&&!food.nutrientsPerMl&&N.validFood(food)&&
      (food.nutrientsPer100g.energyKcal!==null||food.nutrientsPer100g.proteinG!==null);
  }
  function create({onApply,onClose,remaining}){
    let host=null,active=false,previewURL=null,busy=false,epoch=0,rows=[],query='',chosen=null,amount='100',message='';
    const button=(action,label,cls='secondary',attrs='')=>'<button type="button" class="'+cls+'" data-photo-action="'+action+'" '+attrs+'>'+label+'</button>';
    function clearImage(){if(previewURL){root.URL.revokeObjectURL(previewURL);previewURL=null;}}
    function reset(){
      epoch++;active=false;busy=false;clearImage();rows=[];query='';chosen=null;amount='100';message='';
      if(host){host.hidden=true;host.innerHTML='';}
    }
    function out(){
      let n=0;
      return rows.length?P.prepare(rows.map(r=>({...r,grams:num(r.grams)})),k=>'photo-preview-'+k+'-'+(++n)):null;
    }
    function totals(){
      const result=out(),summary=result?.items.length?N.recordedBreakdown([{id:'photo-preview',date:'2026-12-08',mealType:'other',items:result.items}],'2026-12-08'):null;
      const text=(key,unit)=>summary?.totals[key]!=null?'≈ '+fmt(summary.totals[key])+' '+unit:'— '+unit;
      return {result,kcal:text('energyKcal','kcal'),protein:text('proteinG','g')};
    }
    function updateTotals(){
      if(!host||!active||!previewURL)return;
      const t=totals();
      host.querySelector('#nd-photo-kcal').textContent=t.kcal;
      host.querySelector('#nd-photo-protein').textContent=t.protein;
      host.querySelector('[data-photo-action="apply"]').disabled=busy||!!chosen||!t.result?.items.length||!!t.result.unresolved.length||rows.length>remaining();
    }
    function setStatus(value){message=value||'';const el=host?.querySelector('#nd-photo-status');if(el)el.textContent=message;}
    function results(){
      const el=host?.querySelector('#nd-photo-results');if(!el)return;
      if(chosen){const food=CAT.find(chosen);if(!eligible(food)){chosen=null;return results();}
        el.innerHTML='<div class="nd-photo-choice"><strong>'+esc(food.name)+'</strong><div class="field"><label for="nd-photo-amount">Peso estimado (g)</label><input id="nd-photo-amount" type="text" inputmode="decimal" maxlength="12" value="'+esc(amount)+'"></div><div class="nd-photo-actions">'+button('add','Adicionar alimento','primary')+button('unpick','Cancelar','ghost')+'</div></div>';return;
      }
      if(!query.trim()){el.innerHTML='';return;}
      const matches=CAT.search(query).filter(eligible).slice(0,8);
      el.innerHTML=matches.length?matches.map(f=>button('pick',esc(f.name),'nd-photo-result','data-food="'+esc(f.id)+'"')).join(''):'<p class="small muted">Sem correspondência por peso. Use o registro manual.</p>';
    }
    function render(){
      if(!host)return;
      host.hidden=!active;if(!active){host.innerHTML='';return;}
      const ready=!!previewURL;
      host.innerHTML='<div class="row-between"><h3 id="nd-photo-heading" tabindex="-1">Foto da refeição</h3>'+button('close','Voltar','ghost')+'</div>'+
        (ready?'<img id="nd-photo-image" class="nd-photo-image" alt="Prévia da foto selecionada">':'')+
        '<div class="nd-photo-actions">'+button('camera',camera+' '+(ready?'Nova foto':'Tirar foto'),'primary',busy?'disabled':'')+
        button('gallery',gallery+' Galeria','secondary',busy?'disabled':'')+'</div>'+
        '<input id="nd-photo-camera" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden>'+
        '<input id="nd-photo-gallery" type="file" accept="image/jpeg,image/png,image/webp" hidden>'+
        '<p id="nd-photo-status" class="small muted" role="status" aria-live="polite">'+esc(message||(busy?'Preparando imagem…':''))+'</p>'+
        (ready?'<p class="small muted">Reconhecimento automático ainda não conectado. A imagem permanece no aparelho. Você pode revisar porções manualmente.</p>'+
          '<div class="nd-photo-totals"><div><small>Calorias estimadas</small><strong id="nd-photo-kcal">— kcal</strong></div><div><small>Proteínas estimadas</small><strong id="nd-photo-protein">— g</strong></div></div>'+
          '<div id="nd-photo-rows">'+rows.map((r,i)=>'<div class="nd-photo-row"><strong>'+esc(r.label)+'</strong><div class="field"><label for="nd-photo-grams-'+i+'">Peso (g)</label><input id="nd-photo-grams-'+i+'" data-photo-row="'+i+'" type="text" inputmode="decimal" maxlength="12" value="'+esc(r.grams)+'"></div>'+button('remove','×','ghost','data-row="'+i+'" aria-label="Retirar '+esc(r.label)+'"')+'</div>').join('')+'</div>'+
          '<div class="field"><label for="nd-photo-search">Identificar alimento no catálogo</label><input id="nd-photo-search" type="search" placeholder="Nome do alimento ou preparo" autocomplete="off" value="'+esc(query)+'"></div><div id="nd-photo-results"></div>'+
          button('apply','Adicionar estimativas à refeição','primary full','disabled')+
          '<p class="small muted">Estimativas por peso visual. Revise preparo, óleo e quantidade antes de salvar.</p>':
          '<p class="small muted">Selecione uma foto do prato. Nenhuma imagem é enviada ou salva no diário.</p>');
      if(ready){host.querySelector('#nd-photo-image').src=previewURL;results();updateTotals();}
    }
    async function selectFile(file){
      if(!active||!file)return;
      if(rows.length&&!root.confirm('Trocar a foto e descartar as porções ainda não adicionadas?'))return;
      const version=++epoch;busy=true;setStatus('Preparando imagem…');render();
      try{
        const clean=await sanitizeImage(file);
        if(!active||version!==epoch)return;
        clearImage();previewURL=root.URL.createObjectURL(clean);rows=[];chosen=null;query='';amount='100';message='';
      }catch(err){if(active&&version===epoch)message=String(err.message||'Não foi possível abrir a foto.');}
      finally{if(active&&version===epoch){busy=false;render();host?.querySelector('#nd-photo-heading')?.focus({preventScroll:true});}}
    }
    function click(e){
      const b=e.target.closest('[data-photo-action]');if(!b||!active)return;
      const action=b.dataset.photoAction;
      if(action==='close'){if((rows.length||chosen)&&!root.confirm('Descartar os alimentos ainda não adicionados da foto?'))return;reset();onClose();return;}
      if(busy)return;
      if(action==='camera'||action==='gallery'){host.querySelector('#nd-photo-'+action).click();return;}
      if(action==='pick'){chosen=b.dataset.food;amount='100';results();updateTotals();host.querySelector('#nd-photo-amount')?.focus();return;}
      if(action==='unpick'){chosen=null;results();updateTotals();host.querySelector('#nd-photo-search')?.focus();return;}
      if(action==='add'){
        const food=CAT.find(chosen),grams=num(amount);
        if(!eligible(food)||!Number.isFinite(grams)||grams<.001||grams>10000){setStatus('Revise o alimento e o peso entre 0,001 e 10.000 g.');return;}
        if(rows.length>=remaining()){setStatus('Limite de 30 alimentos por refeição.');return;}
        rows.push({label:food.name,catalogId:food.id,grams:String(grams)});chosen=null;query='';message='';render();host.querySelector('#nd-photo-search')?.focus();return;
      }
      if(action==='remove'){const index=Number(b.dataset.row);if(Number.isInteger(index)&&index>=0&&index<rows.length){rows.splice(index,1);render();host.querySelector('#nd-photo-search')?.focus();}return;}
      if(action==='apply'){
        if(chosen||!rows.length||rows.length>remaining())return;
        let n=0;const result=P.prepare(rows.map(r=>({...r,grams:num(r.grams)})),k=>k+'-'+(root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))+'-'+(++n));
        if(!result?.items.length||result.unresolved.length){setStatus('Revise todas as quantidades antes de adicionar.');return;}
        if(onApply(result.items)){reset();onClose();}
      }
    }
    function input(e){
      const el=e.target;
      if(el.id==='nd-photo-search'){query=el.value;chosen=null;results();updateTotals();}
      if(el.id==='nd-photo-amount')amount=el.value;
      if(el.dataset.photoRow!==undefined&&rows[Number(el.dataset.photoRow)]){rows[Number(el.dataset.photoRow)].grams=el.value;updateTotals();}
    }
    function change(e){if(e.target.type==='file'&&e.target.files?.length)selectFile(e.target.files[0]);}
    function mount(element){host=element;if(!host)return;host.addEventListener('click',click);host.addEventListener('input',input);host.addEventListener('change',change);render();}
    return {mount,open(){active=true;render();host?.querySelector('#nd-photo-heading')?.focus({preventScroll:true});},reset,isActive:()=>active,hasWork:()=>active&&(!!previewURL||busy)};
  }
  root.ForjaMealPhotoUI=Object.freeze({camera,create,sanitizeImage});
})(typeof globalThis!=='undefined'?globalThis:this);
