/* FORJA — original, schematic exercise illustrations.
 * No external media, network, autoplay, or simulated anatomical measurements.
 * Poses are identification aids, not a professionally validated technique video.
 */
(function installMuayVisuals(root){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Coordinates: head, shoulder centre, pelvis, far elbow/hand, near elbow/hand,
  // far knee/ankle, near knee/ankle. Side/front oblique instructional silhouettes.
  const P={
    guard:[73,21,75,38,77,72,93,56,90,29,57,55,70,29,57,93,49,116,93,94,105,116],
    jab:[75,21,78,38,77,72,91,56,87,29,100,39,129,38,57,93,49,116,94,94,107,116],
    cross:[83,22,85,39,76,72,106,40,136,38,69,55,76,31,57,94,48,116,95,93,106,116],
    hook:[82,22,84,39,76,72,98,55,90,29,107,40,112,20,59,93,49,116,95,94,106,116],
    chamber:[66,23,68,39,74,71,84,53,82,30,53,54,66,30,69,93,69,116,101,67,93,90],
    teep:[64,25,66,41,74,71,82,54,81,32,50,55,63,32,69,93,69,116,105,67,137,65],
    kick:[65,26,67,43,75,71,84,59,82,34,48,55,61,33,71,93,71,116,105,52,136,43],
    knee:[69,20,71,38,76,72,91,54,89,29,55,55,68,29,70,95,70,116,104,65,87,91],
    elbow:[77,21,80,38,76,72,94,54,92,30,105,35,77,29,57,94,49,116,96,93,105,116],
    check:[76,20,76,39,76,72,92,54,90,30,60,54,72,29,68,94,68,116,96,64,100,87],
    step:[88,21,89,39,91,72,106,55,103,30,71,55,85,30,69,94,60,116,109,94,120,116],
    pivot:[77,21,77,39,77,72,94,54,87,30,60,54,68,30,62,94,56,116,92,93,88,116],
    balance:[78,21,78,39,78,72,93,56,109,61,63,56,47,61,78,93,78,116,97,88,87,106],
    hold:[78,21,78,39,78,72,93,54,88,32,63,54,70,32,78,93,78,116,104,70,104,96],
    calfLow:[76,22,76,40,76,73,92,54,103,46,62,55,53,45,76,94,76,116,91,92,82,107],
    calfHigh:[76,17,76,35,76,68,92,49,103,42,62,50,53,42,76,90,76,111,91,87,82,102],
    lunge:[77,44,78,62,78,89,91,73,88,54,65,73,69,54,53,111,30,116,108,88,108,116],
    march:[79,21,79,39,79,72,94,55,91,32,64,55,68,32,79,94,79,116,102,75,102,100],
    rope:[80,24,80,41,80,73,102,59,117,70,58,59,43,70,71,94,70,116,89,94,90,116],
    ropeUp:[80,17,80,34,80,66,102,52,117,63,58,52,43,63,71,87,70,109,89,87,90,109],
    // Forearms and toes actually meet the floor. The torso and legs form one line.
    plank:[119,75,104,82,64,89,105,113,132,115,103,115,129,115,42,95,18,103,40,97,21,105],
    sidePlank:[120,64,106,72,65,87,99,43,95,20,106,115,134,115,43,98,20,109,43,100,23,112],
    deadStart:[27,104,42,105,80,105,48,83,49,61,55,83,55,61,80,72,112,72,90,73,121,74],
    // Near arm extends with FAR leg, while the other arm/leg remain flexed.
    deadEnd:[27,104,42,105,80,105,48,83,49,61,24,100,7,101,111,101,143,104,90,73,121,74],
    birdStart:[120,66,107,78,63,78,113,99,113,116,105,99,105,116,55,101,34,115,65,102,43,116],
    // Near arm + FAR leg extend, leaving the opposite hand and knee in support.
    birdEnd:[120,66,107,78,63,78,113,99,113,116,131,76,151,74,34,77,8,76,65,102,43,116],
    bridgeLow:[28,104,43,105,78,105,56,112,84,114,51,112,77,115,100,80,124,116,109,81,134,116],
    bridgeHigh:[28,104,43,105,82,80,56,111,84,114,51,112,77,115,107,72,124,116,115,72,134,116],
    hipLeft:[74,48,74,65,77,94,54,86,37,107,92,86,112,107,42,98,37,117,111,102,128,86],
    hipRight:[83,48,83,65,80,94,64,86,43,107,104,86,121,107,47,102,30,86,116,98,121,117],
    ankleStart:[71,25,76,42,74,72,96,45,134,47,94,60,133,61,54,94,39,116,100,93,113,116],
    ankleEnd:[84,26,89,43,82,72,108,45,134,47,109,60,134,61,56,94,39,116,116,90,113,116],
    thoracicStart:[116,65,104,79,63,79,111,99,111,116,104,99,104,116,56,101,35,115,64,103,44,116],
    thoracicEnd:[108,53,104,73,63,79,104,99,104,116,99,43,94,19,56,101,35,115,64,103,44,116],
    sideRaise:[77,21,77,39,77,72,91,55,125,56,63,55,48,50,74,94,74,116,102,82,133,83],
    adductorStart:[111,61,98,76,64,79,113,96,132,116,102,96,121,116,57,101,35,116,36,98,12,116],
    adductorEnd:[94,63,84,77,50,88,103,99,120,116,92,100,110,116,47,105,27,116,27,94,10,116],
    relax:[80,21,80,39,80,72,96,58,97,79,64,58,63,79,68,94,66,116,92,94,94,116],
    reach:[80,21,80,39,80,72,96,33,110,17,64,33,50,17,68,94,66,116,92,94,94,116]
  };
  // Explicit mapping to each catalogue entry. Only poses relevant to that
  // drill are reused. These are key positions, not a continuous motion capture.
  const D={
    warmup:[['relax','reach','relax'],['Início confortável','Mobilize os braços','Retorne'],'Não force a amplitude nem comece em ritmo intenso.'],
    jab:[['guard','jab','guard'],['Guarda','Jab controlado','Retorno'],'Evite travar o cotovelo ou perder a guarda.'],
    cross:[['guard','cross','guard'],['Guarda','Direto controlado','Retorno'],'Evite estender o braço com força máxima no ar.'],
    'jab-cross':[['guard','jab','cross'],['Guarda','Jab','Direto; retorne à guarda'],'Evite perder a base entre os golpes.'],
    hook:[['guard','hook','guard'],['Guarda','Cruzado controlado','Retorno'],'Evite torcer o joelho com o pé preso no chão.'],
    'round-kick':[['guard','chamber','kick'],['Base','Preparação','Chute controlado; retorne à base'],'Não chute alto ou rápido além da amplitude confortável.'],
    teep:[['guard','chamber','teep'],['Base','Elevação do joelho','Extensão controlada; retorne'],'Não trave o joelho nem incline excessivamente o tronco.'],
    knees:[['guard','knee','guard'],['Base','Joelhada controlada','Retorne; alterne o lado'],'Evite perder o equilíbrio ou forçar a lombar.'],
    elbow:[['guard','elbow','guard'],['Guarda','Cotovelada no ar','Retorno'],'Sem impacto; evite girar ou estender à força.'],
    stance:[['guard'],['Mantenha a base e a guarda'],'Evite prender a respiração ou tensionar os ombros.'],
    footwork:[['guard','step','guard'],['Base','Passo curto','Reorganize a base; mude a direção'],'Não cruze os pés durante os deslocamentos.'],
    pivot:[['guard','pivot','guard'],['Base','Giro confortável','Recupere a base'],'Não force a rotação sobre o joelho.'],
    check:[['guard','check','guard'],['Base','Bloqueio elevado','Retorne com controle'],'Evite saltar ou insistir se houver dor.'],
    'single-leg':[['balance'],['Sustente; repita do outro lado'],'Use apoio se houver instabilidade.'],
    'knee-hold':[['hold'],['Sustente o joelho elevado'],'Evite compensar com inclinação do tronco.'],
    'teep-hold':[['chamber'],['Sustente a preparação do teep'],'Use apoio próximo; não force a altura.'],
    'slow-kick':[['guard','chamber','kick'],['Base','Prepare devagar','Estenda e retorne devagar'],'Evite impulso ou perda de controle no retorno.'],
    calf:[['calfLow','calfHigh','calfLow'],['Apoio inicial','Eleve o calcanhar','Desça com controle'],'Não use impulso; mantenha apoio próximo.'],
    'reverse-lunge':[['guard','lunge','guard'],['Em pé','Passo para trás e descida','Retorne; alterne o lado'],'Não force a amplitude se o joelho doer.'],
    'punch-time':[['guard','jab','cross'],['Guarda','Jab','Direto; alterne em ritmo sustentável'],'Evite golpes máximos no ar.'],
    'teep-time':[['guard','chamber','teep'],['Base','Eleve o joelho','Teep; retorne e alterne'],'Não aumente o ritmo à custa do equilíbrio.'],
    'knee-time':[['guard','knee','guard'],['Base','Joelhada','Retorne e alterne'],'Reduza o ritmo se perder a postura.'],
    shadow:[['guard','jab','step'],['Base e guarda','Golpes no ar','Deslocamento'],'Não sacrifique a técnica pela velocidade.'],
    'shadow-tech':[['guard','jab','teep'],['Base','Golpe controlado','Varie a técnica e retorne'],'Evite força máxima, pratique com precisão.'],
    'shadow-interval':[['guard','cross','step'],['Guarda','Esforço controlado','Mude de posição; faça a pausa prescrita'],'Não transforme os intervalos em esforço máximo obrigatório.'],
    'round-sim':[['guard','check','jab'],['Guarda','Defesa controlada','Movimento técnico; retorne à guarda'],'Não ignore o descanso do round.'],
    'rope-march':[['rope','ropeUp','march'],['Corda: posição inicial','Corda: salto baixo opcional','Alternativa sem salto: marcha'],'Prefira marcha se houver desconforto.'],
    plank:[['plank'],['Mantenha apoio de antebraços e pés'],'Evite deixar a lombar cair ou prender a respiração.'],
    'side-plank':[['sidePlank'],['Mantenha o alinhamento lateral'],'Adapte com os joelhos apoiados se necessário.'],
    'dead-bug':[['deadStart','deadEnd','deadStart'],['Braços e pernas elevados','Estenda braço e perna opostos','Retorne e alterne'],'Não arqueie a lombar ao estender.'],
    'bird-dog':[['birdStart','birdEnd','birdStart'],['Quatro apoios','Estenda braço e perna opostos','Retorne e alterne'],'Evite girar o quadril ou arquear a lombar.'],
    bridge:[['bridgeLow','bridgeHigh','bridgeLow'],['Deitado, joelhos flexionados','Eleve o quadril','Desça com controle'],'Evite hiperestender a lombar.'],
    'hip-9090':[['hipLeft','hipRight'],['Vista de cima: pernas dobradas aproximadamente a 90°','Troque de lado com controle; mantenha a amplitude confortável'],'Não force joelhos ou quadril contra o chão.'],
    ankle:[['ankleStart','ankleEnd','ankleStart'],['Pé apoiado','Leve o joelho à frente','Retorne'],'Mantenha o calcanhar no chão; sem dor.'],
    thoracic:[['thoracicStart','thoracicEnd','thoracicStart'],['Quatro apoios','Rotação torácica confortável','Retorne e alterne'],'Não force a região lombar.'],
    'leg-raise':[['sideRaiseStart','sideRaise','sideRaiseStart'],['Vista frontal: em pé com apoio','Eleve a perna para o lado, sem rodar o tronco','Desça devagar'],'Não incline o tronco nem use impulso.'],
    adductors:[['adductorStart','adductorEnd','adductorStart'],['Vista oblíqua: mãos e um joelho apoiados; outra perna lateral','Desloque o quadril suavemente para trás','Retorne e alterne'],'Não force o alongamento.'],
    cooldown:[['relax'],['Reduza o ritmo e respire naturalmente'],'Não interrompa de forma brusca após esforço intenso.']
  };
  const point=(a,i)=>[a[i*2],a[i*2+1]];
  const pt=p=>p.join(',');
  const shift=(p,x,y=0)=>[p[0]+x,p[1]+y];
  const poly=(points,color)=>'<polygon points="'+points.map(pt).join(' ')+'" fill="'+color+'"/>';
  // Use a viewpoint appropriate to the drill rather than forcing a lateral
  // silhouette to depict movements in the frontal/transverse planes.
  const diagram=(body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 130" fill="none" aria-hidden="true"><rect width="160" height="130" rx="12" fill="#11202c"/>'+body+'</svg>';
  const joint=(x,y,r=3.5,color='#b5c9d4')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
  const segment=(points,color='#dce7ed',width=9)=>'<path d="M'+points.map(pt).join(' L')+'" fill="none" stroke="#0b1620" stroke-width="'+(width+3)+'" stroke-linecap="round" stroke-linejoin="round"/><path d="M'+points.map(pt).join(' L')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const head=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="9.5" fill="#e2eaf0" stroke="#304a5c" stroke-width="1.5"/>';
  function hipTop(pose){
    const flip=pose==='hipRight'?' transform="translate(160 0) scale(-1 1)"':'';
    const front=[[72,65],[41,84],[61,116]],rear=[[88,65],[121,77],[133,44]];
    const angle=(p,q,r)=>{
      const v=[p[0]-q[0],p[1]-q[1]],w=[r[0]-q[0],r[1]-q[1]];
      const norm=a=>Math.hypot(...a),u=v.map(n=>n/norm(v)*10),z=w.map(n=>n/norm(w)*10);
      return '<path d="M'+pt([q[0]+u[0],q[1]+u[1]])+' L'+pt([q[0]+u[0]+z[0],q[1]+u[1]+z[1]])+' L'+pt([q[0]+z[0],q[1]+z[1]])+'" stroke="#87c6b0" stroke-width="1.6"/>';
    };
    return diagram('<rect x="15" y="8" width="130" height="114" rx="9" stroke="#3b5262" stroke-dasharray="3 4"/>'+
      '<g'+flip+'>'+segment(rear,'#70899b',12)+segment(front,'#dce7ed',12)+
      joint(41,84,4)+joint(121,77,4,'#91a5b1')+segment([[61,116],[73,117]],'#c5f56b',5)+segment([[133,44],[140,40]],'#718d9d',5)+
      '<ellipse cx="80" cy="65" rx="16" ry="10" fill="#31495b"/><ellipse cx="80" cy="45" rx="16" ry="25" fill="#6e9eaf"/>'+
      segment([[65,37],[47,49],[36,64]],'#dce7ed',8)+segment([[95,37],[113,48],[124,61]],'#70899b',8)+
      joint(36,64,5,'#d6f47e')+joint(124,61,5,'#809bac')+head(80,32)+angle(...front)+angle(...rear)+'</g>'+
      '<text x="80" y="15" text-anchor="middle" fill="#b6cbd8" font-size="7" font-family="sans-serif">VISTA DE CIMA</text>');
  }
  function lateralRaise(pose){
    const raised=pose==='sideRaise',leg=raised?[[86,72],[105,91],[123,111]]:[[86,72],[90,94],[90,116]];
    return diagram('<path d="M10 120 H150 M22 12 V120" stroke="#3b5262" stroke-width="2"/>'+
      segment([[72,72],[69,94],[68,116]],'#70899b',10)+segment(leg,'#dce7ed',10)+joint(leg[1][0],leg[1][1])+
      segment([[68,118],[58,118]],'#718d9d',5)+segment([[leg[2][0],leg[2][1]+2],[leg[2][0]+8,leg[2][1]+2]],'#c5f56b',5)+
      '<path d="M65 37 L93 37 L89 69 L68 69 Z" fill="#6e9eaf"/><rect x="67" y="66" width="24" height="12" rx="4" fill="#31495b"/>'+
      segment([[65,40],[45,51],[24,51]],'#70899b',8)+segment([[93,40],[103,55],[89,66]],'#dce7ed',8)+joint(24,51,5,'#809bac')+joint(89,66,5,'#d6f47e')+head(79,21)+
      (raised?'<path d="M94 113 Q107 110 119 101 M112 100 L119 101 L117 108" stroke="#87c6b0" stroke-width="1.8" stroke-linejoin="round"/>':''));
  }
  function adductorOblique(pose){
    const back=pose==='adductorEnd',hip=back?[72,66]:[82,78],shoulder=back?[89,73]:[86,61],h=back?[102,57]:[96,43];
    return diagram('<path d="M10 120 H150 M20 98 L137 98" stroke="#3b5262" stroke-width="1.2" stroke-dasharray="4 4"/>'+
      segment([[hip[0]-8,hip[1]],[51,99],[30,105]],'#70899b',11)+segment([[hip[0]+8,hip[1]],[114,89],[144,98]],'#dce7ed',11)+
      joint(51,99,4,'#91a5b1')+joint(114,89,4)+segment([[144,98],[150,105]],'#c5f56b',5)+segment([[30,105],[23,110]],'#718d9d',5)+
      segment([hip,shoulder],'#6e9eaf',24)+segment([[hip[0]-9,hip[1]],[hip[0]+9,hip[1]]],'#31495b',10)+
      segment([[shoulder[0]-9,shoulder[1]],[63,90],[58,116]],'#70899b',8)+segment([[shoulder[0]+9,shoulder[1]],[103,91],[109,116]],'#dce7ed',8)+
      joint(58,116,5,'#809bac')+joint(109,116,5,'#d6f47e')+segment([shoulder,h],'#b3c9d4',8)+head(h[0],h[1])+
      (back?'<path d="M85 83 Q69 77 63 67 M63 74 L63 67 L70 67" stroke="#87c6b0" stroke-width="1.8" stroke-linejoin="round"/>':''));
  }
  function figure(pose){
    if(pose==='hipLeft'||pose==='hipRight')return hipTop(pose);
    if(pose==='sideRaise'||pose==='sideRaiseStart')return lateralRaise(pose);
    if(pose==='adductorStart'||pose==='adductorEnd')return adductorOblique(pose);
    const a=P[pose];if(!a)return '';
    const h=point(a,0),s=point(a,1),hip=point(a,2),fe=point(a,3),fw=point(a,4),ne=point(a,5),nw=point(a,6),fk=point(a,7),fa=point(a,8),nk=point(a,9),na=point(a,10);
    const dx=hip[0]-s[0],dy=hip[1]-s[1],len=Math.hypot(dx,dy)||1;
    const across=[dy/len,-dx/len],off=(p,n)=>[p[0]+across[0]*n,p[1]+across[1]*n];
    const limb=(points,far=false,leg=false)=>{
      const width=leg?10:8,inner=far?'#70899b':'#dce7ed';
      const path='M'+points.map(pt).join(' L');
      return '<path d="'+path+'" fill="none" stroke="#0b1620" stroke-width="'+(width+3)+'" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<path d="'+path+'" fill="none" stroke="'+inner+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<circle cx="'+points[1][0]+'" cy="'+points[1][1]+'" r="'+(leg?3.6:3)+'" fill="'+(far?'#91a5b1':'#b5c9d4')+'"/>';
    };
    const hand=(p,far)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="5" fill="'+(far?'#809bac':'#d6f47e')+'" stroke="#101d27" stroke-width="1.5"/>';
    const foot=(p,far)=>{
      let heel=shift(p,-3,2),toe=shift(p,7,2);
      if(pose==='calfHigh'&&far){heel=shift(p,-3,0);toe=shift(p,7,7);}
      if(pose==='plank'||pose==='sidePlank'){heel=shift(p,0,0);toe=[p[0]+1,117];}
      if(pose==='teep'&&!far){heel=shift(p,0,4);toe=shift(p,1,-9);}
      if(pose==='kick'&&!far){heel=shift(p,-2,2);toe=shift(p,8,-3);}
      return '<path d="M'+pt(heel)+' L'+pt(toe)+'" stroke="'+(far?'#718d9d':'#c5f56b')+'" stroke-width="5" stroke-linecap="round"/>';
    };
    const body=poly([off(s,-9),off(s,9),off(hip,8),off(hip,-8)],'#6e9eaf')+
      poly([off(hip,-8),off(hip,8),shift(off(hip,8),0,7),shift(off(hip,-8),0,7)],'#31495b');
    const wall=['ankleStart','ankleEnd'].includes(pose)?'<path d="M140 13 V118" stroke="#6f879a" stroke-width="2" stroke-dasharray="4 4"/>':'';
    const rope=['rope','ropeUp'].includes(pose)?'<path d="M43 70 Q18 95 39 115 Q80 132 121 115 Q142 95 117 70" fill="none" stroke="#87c6b0" stroke-width="1.5"/>':'';
    // Direction markers clarify motion that a single 2D silhouette cannot show.
    const arrows=pose==='step'?'<g stroke="#87c6b0" stroke-width="1.8" stroke-linecap="round"><path d="M24 45 V17 M20 21 L24 17 L28 21 M20 41 L24 45 L28 41 M10 31 H38 M14 27 L10 31 L14 35 M34 27 L38 31 L34 35"/></g>':
      ['pivot','kick'].includes(pose)?'<path d="M42 108 Q27 96 47 89 M41 86 L47 89 L42 95" stroke="#87c6b0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>':'';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 130" fill="none" aria-hidden="true">'+
      '<rect width="160" height="130" rx="12" fill="#11202c"/><path d="M10 120 H150" stroke="#3b5262" stroke-width="1.4"/>'+wall+rope+arrows+
      limb([off(hip,-4),fk,fa],true,true)+foot(fa,true)+limb([off(s,-5),fe,fw],true)+hand(fw,true)+body+
      limb([off(hip,4),nk,na],false,true)+foot(na,false)+limb([off(s,5),ne,nw])+hand(nw,false)+
      '<path d="M'+pt(s)+' L'+pt(h)+'" stroke="#b3c9d4" stroke-width="8" stroke-linecap="round"/><circle cx="'+h[0]+'" cy="'+h[1]+'" r="9.5" fill="#e2eaf0" stroke="#304a5c" stroke-width="1.5"/>'+
      '<circle cx="'+(h[0]+4)+'" cy="'+(h[1]-1)+'" r="1.2" fill="#203443"/></svg>';
  }
  const images=new Map();
  function image(pose){
    if(!images.has(pose))images.set(pose,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(figure(pose)));
    return images.get(pose);
  }
  function get(id){
    if(!Object.hasOwn(D,id))return null;
    const [poses,labels,mistake]=D[id];
    return {id,frames:poses.map((pose,i)=>({pose,label:labels[i],src:image(pose)})),mistake};
  }
  function thumbnail(row,compact=false){
    const guide=get(row.id);if(!guide)return '';
    const index=guide.frames.length>1?Math.min(guide.frames.length-1,guide.frames.length===3?1:0):0;
    // Representative extension/key position, rather than the generic starting guard.
    const frame=guide.frames[guide.frames.length===3&&guide.frames[2].pose!==guide.frames[0].pose?2:index];
    return '<button type="button" class="muay-visual-thumb'+(compact?' is-compact':'')+'" data-action="muay-visual-open" data-drill="'+esc(row.id)+'" aria-label="Ver demonstração de '+esc(row.name)+'"><img width="80" height="65" loading="lazy" decoding="async" alt="" src="'+frame.src+'"><span aria-hidden="true">Ver movimento</span></button>';
  }
  let active=null;
  function open(row,invoker){
    const guide=get(row?.id);if(!guide||!root.document)return false;
    if(active)active.close();
    const d=document.createElement('dialog');
    d.className='muay-visual-dialog';d.setAttribute('aria-labelledby','muay-visual-title');
    d.innerHTML='<header><div><p class="tiny muted">GUIA VISUAL · POSIÇÕES ILUSTRATIVAS</p><h2 id="muay-visual-title">'+esc(row.name)+'</h2></div><button type="button" class="secondary muay-visual-close" autofocus aria-label="Fechar demonstração">Fechar</button></header>'+
      '<div class="muay-visual-stage"><img alt="" width="320" height="260"><p aria-live="polite" class="muay-visual-caption"></p></div>'+
      (guide.frames.length>1?'<div class="muay-visual-controls"><button type="button" class="secondary" data-step="-1">Anterior</button><button type="button" class="secondary" data-play>Reproduzir</button><button type="button" class="secondary" data-step="1">Próximo</button></div>':'')+
      '<div class="muay-visual-tips"><strong>Como fazer</strong><p>'+esc(row.cue)+'</p><strong>Evite</strong><p>'+esc(guide.mistake)+'</p><small>Ilustrações esquemáticas para reconhecer o exercício; não são vídeo técnico nem substituem orientação de um professor.</small></div>';
    document.body.appendChild(d);
    let current=0,timer=null;
    const play=d.querySelector('[data-play]'),caption=d.querySelector('.muay-visual-caption'),img=d.querySelector('.muay-visual-stage img');
    const reduced=typeof root.matchMedia==='function'?root.matchMedia('(prefers-reduced-motion: reduce)'):null;
    const paint=()=>{
      const frame=guide.frames[current];img.src=frame.src;img.alt=row.name+' — '+frame.label;
      caption.textContent=guide.frames.length>1?(current+1)+'/'+guide.frames.length+' · '+frame.label:frame.label;
    };
    const stop=()=>{if(timer!==null){root.clearInterval(timer);timer=null;}caption.setAttribute('aria-live','polite');if(play){play.textContent='Reproduzir';play.setAttribute('aria-pressed','false');}};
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
  root.ForjaMuayVisuals=Object.freeze({get,figure,thumbnail,open,ids:Object.freeze(Object.keys(D))});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ForjaMuayVisuals;
})(typeof globalThis!=='undefined'?globalThis:this);
