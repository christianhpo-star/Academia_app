/* FORJA — curated original WebP key positions. See assets/muay/SOURCES.md. */
(function installMuayVisuals(root){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const VERSION='20261220-forja110';
  const SOURCE='https://github.com/MarvinNazari/exercise-images/tree/2786aefa4b36a08faeca8114e0d1eb0af3ef6732/images/';
  const FORJA_STRIKES=Object.freeze({
    'jab':{frames:[['forja_3d_muay_guarda.webp','Base e guarda alta'],['forja_3d_muay_jab.webp','Extensão do jab com retorno à guarda']],mistake:'Não abaixe a mão da guarda ao estender o jab.'},
    'cross':{frames:[['forja_3d_muay_guarda.webp','Base firme e guarda fechada'],['forja_3d_muay_cruzado_longo.webp','Rotação de quadril no direto']],mistake:'Não trave o cotovelo nem incline o tronco à frente.'},
    'jab-cross':{frames:[['forja_3d_muay_jab.webp','Jab para abrir distância'],['forja_3d_muay_cruzado_longo.webp','Direto com rotação completa de tronco']],mistake:'Retorne a primeira mão ao queixo antes de soltar a segunda.'},
    'hook':{frames:[['forja_3d_muay_cruzado_start.webp','Preparação curta com cotovelo alinhado'],['forja_3d_muay_cruzado.webp','Cruzado curto com giro de quadril']],mistake:'Evite abrir demais o cotovelo antes do impacto.'},
    'round-kick':{frames:[['forja_3d_muay_chute_start.webp','Abertura do quadril e base no pé de apoio'],['forja_3d_muay_chute.webp','Chute circular com giro de quadril']],mistake:'Gire o pé de apoio para proteger o joelho.'},
    'slow-kick':{frames:[['forja_3d_muay_chute_start.webp','Elevação controlada da perna'],['forja_3d_muay_chute.webp','Extensão controlada e retorno à base']],mistake:'Não deixe a perna cair sem controle na volta.'},
    'knees':{frames:[['forja_3d_muay_guarda.webp','Guarda alta e postura firme'],['forja_3d_muay_joelhada.webp','Projeção de quadril e joelho à frente']],mistake:'Não curve as costas para trás sem controle.'},
    'knee-time':{frames:[['forja_3d_muay_guarda.webp','Ritmo estável na base'],['forja_3d_muay_joelhada.webp','Joelhadas alternadas contínuas']],mistake:'Mantenha a respiração contínua e a guarda alta.'},
    'elbow':{frames:[['forja_3d_muay_guarda.webp','Distância curta com guarda fechada'],['forja_3d_muay_clinch.webp','Entrada curta e controle de postura']],mistake:'Execute no ar sem impacto nem extensão forçada.'},
    'stance':{frames:[['forja_3d_muay_guarda.webp','Base equilibrada, queixo protegido e guarda alta']],mistake:'Evite cruzar os pés ou elevar os ombros.'},
    'check':{frames:[['forja_3d_muay_guarda.webp','Leitura na base de guarda'],['forja_3d_muay_bloqueio.webp','Bloqueio alto unindo joelho e cotovelo']],mistake:'Mantenha o pé de apoio firme e evite saltos.'},
    'punch-time':{frames:[['forja_3d_muay_soco.webp','Sequência contínua de socos'],['forja_3d_muay_upper.webp','Alternância de ângulos sem perder a guarda']],mistake:'Priorize ritmo sustentável em vez de força máxima.'},
    'shadow':{frames:[['forja_3d_muay_guarda.webp','Deslocamento em base de guarda'],['forja_3d_muay_gancho.webp','Combinações fluidas na sombra']],mistake:'Mantenha postura e retorno à guarda após cada golpe.'},
    'shadow-tech':{frames:[['forja_3d_muay_guarda.webp','Leitura de distância e postura'],['forja_3d_muay_gancho.webp','Execução técnica limpa na sombra']],mistake:'Não acelere além do controle técnico.'},
    'shadow-interval':{frames:[['forja_3d_muay_soco.webp','Intervalo ativo de alta cadência'],['forja_3d_muay_chute.webp','Transição entre socos e chutes']],mistake:'Use os 40 s de pausa para recuperar a respiração.'},
    'round-sim':{frames:[['forja_3d_muay_guarda.webp','Início de round em guarda'],['forja_3d_muay_saco.webp','Cadência de round técnico']],mistake:'Preserve a qualidade nos minutos finais.'},
    'bag-jab-cross':{frames:[['forja_3d_muay_jab.webp','Jab para medir distância'],['forja_3d_muay_saco.webp','Impacto controlado com punho alinhado']],mistake:'Não dobre o punho nem empurre o saco sem retorno à guarda.'},
    'bag-kicks':{frames:[['forja_3d_muay_chute_start.webp','Giro do pé de apoio e abertura de quadril'],['forja_3d_muay_chute.webp','Impacto com o terço distal da canela']],mistake:'Evite acertar com o peito do pé ou sem girar o pé de apoio.'},
    'bag-knees':{frames:[['forja_3d_muay_guarda.webp','Postura estável junto ao saco'],['forja_3d_muay_joelhada.webp','Projeção de quadril na joelhada']],mistake:'Não perca o equilíbrio inclinando o tronco para trás.'},
    'bag-combos':{frames:[['forja_3d_muay_guarda.webp','Leitura e respiração na base'],['forja_3d_muay_saco.webp','Round 3:1 com ritmo sustentável']],mistake:'Não acelere além do controle técnico nos rounds finais.'},
    'bag-bursts':{frames:[['forja_3d_muay_soco.webp','Surto curto controlado (20 s)'],['forja_3d_muay_saco.webp','Mantenha alinhamento de punho e guarda']],mistake:'Encerre o surto se perder forma ou sentir dor articular.'}
  });
  const D=Object.freeze({
  "reverse-lunge": {
    "source": "reverse-lunge",
    "labels": [
      "Em pé, posição inicial",
      "Afundo para trás; retorne e alterne"
    ],
    "mistake": "Não force a amplitude se houver desconforto."
  },
  "rope-march": {
    "source": "marching-in-place",
    "labels": [
      "Marcha no lugar: primeiro lado",
      "Marcha no lugar: lado oposto"
    ],
    "mistake": "Referência da variante sem corda. Evite perder a postura ao alternar."
  },
  "thoracic": {
    "source": "thoracic-rotations",
    "labels": [
      "Em quatro apoios, tronco fechado",
      "Abra o tronco confortavelmente; retorne e alterne"
    ],
    "mistake": "Evite forçar a lombar ou o pescoço."
  },
  "leg-raise": {
    "source": "standing-hip-abduction",
    "labels": [
      "Em pé, perna junto ao corpo",
      "Eleve lateralmente; desça com controle"
    ],
    "mistake": "Use apoio próximo, mesmo que não apareça na imagem; não use impulso."
  },
  "adductors": {
    "source": "adductor-rock-backs",
    "labels": [
      "Apoios no chão, uma perna lateral",
      "Desloque o quadril suavemente para trás"
    ],
    "mistake": "Não force a abertura nem insista se houver dor."
  }
});
  function get(id){
    if(Object.hasOwn(FORJA_STRIKES,id)){
      const row=FORJA_STRIKES[id];
      return {id,forjaBrand:true,mistake:row.mistake,
        frames:row.frames.map(([file,label],i)=>({pose:i===0?'start':'end',label,src:'./assets/exercises/'+file}))};
    }
    if(!Object.hasOwn(D,id))return null;
    const row=D[id];
    return {id,source:SOURCE+row.source,author:'Marvin Nazari / exercise-images',license:'CC0 1.0',mistake:row.mistake,
      frames:['start','end'].map((phase,i)=>({pose:phase,label:row.labels[i],src:'./assets/muay/'+id+'-'+phase+'.webp?v='+VERSION}))};
  }
  function thumbnail(row,compact=false){
    const guide=get(row.id);if(!guide)return '';
    const frame=guide.frames.at(-1);
    return '<button type="button" class="muay-visual-thumb'+(compact?' is-compact':'')+'" data-action="muay-visual-open" data-drill="'+esc(row.id)+'" aria-label="Ver demonstração de '+esc(row.name)+'"><img width="80" height="65" loading="lazy" decoding="async" alt="" src="'+esc(frame.src)+'"><span aria-hidden="true">Ver movimento</span></button>';
  }
  let active=null;
  function open(row,invoker){
    const guide=get(row?.id);if(!guide||!root.document)return false;
    if(active)active.close();
    const d=document.createElement('dialog');
    d.className='muay-visual-dialog';d.setAttribute('aria-labelledby','muay-visual-title');
    d.innerHTML='<header><div><p class="tiny muted">GUIA VISUAL · POSIÇÕES INICIAL E FINAL</p><h2 id="muay-visual-title">'+esc(row.name)+'</h2></div><button type="button" class="secondary muay-visual-close" autofocus aria-label="Fechar demonstração">Fechar</button></header>'+
      '<div class="muay-visual-stage"><img alt="" width="320" height="260"><p aria-live="polite" class="muay-visual-caption"></p></div>'+
      (guide.frames.length>1?'<div class="muay-visual-controls"><button type="button" class="secondary" data-step="-1">Anterior</button><button type="button" class="secondary" data-play>Reproduzir</button><button type="button" class="secondary" data-step="1">Próximo</button></div>':'')+
      '<div class="muay-visual-tips"><strong>Como fazer</strong><p>'+esc(row.cue)+'</p><strong>Evite</strong><p>'+esc(guide.mistake)+'</p><small>'+(guide.forjaBrand?'Guia visual FORJA LAB · Posição inicial e execução.':('Sequência de imagens de referência, não vídeo técnico. '+esc(guide.author)+' · <a href="'+esc(guide.source)+'" target="_blank" rel="noopener noreferrer">Fonte</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0 1.0</a>.'))+'</small></div>';
    document.body.appendChild(d);
    let current=0,timer=null;
    const play=d.querySelector('[data-play]'),caption=d.querySelector('.muay-visual-caption'),img=d.querySelector('.muay-visual-stage img');
    const reduced=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):null;
    const paint=()=>{
      const frame=guide.frames[current];img.hidden=false;img.alt=row.name+' — '+frame.label;img.src=frame.src;
      caption.textContent=guide.frames.length>1?(current+1)+'/'+guide.frames.length+' · '+frame.label:frame.label;
    };
    const stop=()=>{if(timer!==null){root.clearInterval(timer);timer=null;}caption.setAttribute('aria-live','polite');if(play){play.textContent='Reproduzir';play.setAttribute('aria-pressed','false');}};
    img.addEventListener('error',()=>{stop();img.hidden=true;caption.textContent='Imagem indisponível. Você pode continuar o treino pela descrição abaixo.';});
    const motion=()=>{stop();if(play){play.disabled=!!reduced?.matches;play.title=reduced?.matches?'Use Anterior e Próximo: movimento reduzido ativado.':'';}};
    const close=()=>{if(d.open)d.close();else cleanup();};
    const visibility=()=>{if(document.hidden)stop();};
    const cleanup=()=>{stop();document.removeEventListener('visibilitychange',visibility);reduced?.removeEventListener?.('change',motion);d.remove();if(active?.dialog===d)active=null;if(invoker?.isConnected)invoker.focus({preventScroll:true});};
    d.querySelector('.muay-visual-close').addEventListener('click',close);
    d.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{stop();current=(current+Number(b.dataset.step)+guide.frames.length)%guide.frames.length;paint();}));
    play?.addEventListener('click',()=>{if(reduced?.matches)return;if(timer!==null){stop();return;}current=0;caption.setAttribute('aria-live','off');paint();play.textContent='Pausar';play.setAttribute('aria-pressed','true');timer=root.setInterval(()=>{current=(current+1)%guide.frames.length;paint();},1200);});
    reduced?.addEventListener?.('change',motion);
    document.addEventListener('visibilitychange',visibility);
    d.addEventListener('close',cleanup,{once:true});paint();motion();
    if(typeof d.showModal!=='function'){cleanup();return false;}
    d.showModal();active={dialog:d,close};return true;
  }
  root.ForjaMuayVisuals=Object.freeze({get,thumbnail,open,ids:Object.freeze([...Object.keys(FORJA_STRIKES),...Object.keys(D)])});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaMuayVisuals;
})(typeof globalThis!=='undefined'?globalThis:this);
