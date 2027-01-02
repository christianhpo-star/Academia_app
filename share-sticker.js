/* FORJA transparent workout sticker; rendered entirely on device. */
(function installShareSticker(root) {
  'use strict';
  const WIDTH = 1080, HEIGHT = 880;
  const COLORS = Object.freeze({lime:'#F2797D', brand:'#A61E22', blue:'#E09A9D', white:'#F3EDE3', muted:'#C7BEB7'});
  function options(value={}) {
    return {style:['conquest','muscles','highlight'].includes(value.style) ? value.style : 'conquest',
      tone: value.tone === 'light' ? 'light' : 'dark',
      view: value.view === 'back' ? 'back' : 'front',
      phrase: String(value.phrase || 'HOJE EU FIZ A MINHA PARTE.').trim().slice(0, 66),
      showMuscles:value.showMuscles!==false, showWeek:value.showWeek!==false,
      showCardio:value.showCardio!==false, highlightMode:value.highlightMode || 'load',
      highlightKey:value.highlightKey || ''};
  }
  function choose(model,config) {
    const row = model.loadChoices?.find(item => item.key === config.highlightKey);
    if (config.highlightMode === 'load') {
      const candidate = row || model.largest;
      if (candidate) return {kicker:'MAIOR CARGA REGISTRADA',name:candidate.name,value:
        (candidate.bodyweight && candidate.load === 0 ? 'Peso do corpo' :
          Number(candidate.load).toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+candidate.unit) +
        ' × '+candidate.reps+(candidate.repPerSide?' rep./lado':' rep.')};
    }
    if (config.highlightMode === 'cardio' && model.cardioTop)
      return {kicker:'CARDIO DO DIA', name:model.cardioTop.label,
        value:Number(model.cardioTop.minutes).toLocaleString('pt-BR',{maximumFractionDigits:1})+' min'+
          (model.cardioTop.pace ? ' · '+model.cardioTop.pace : '')};
    if (config.highlightMode === 'week' && model.weekDays > 0)
      return {kicker:'CONSTÂNCIA',name:'Nesta semana',value:model.weekDays+
        (model.weekDays===1?' dia com treino registrado':' dias com treino registrado')};
    return {kicker:'CONQUISTA',name:'Treino concluído',value:'Um treino de cada vez.'};
  }
  function loadSVG(svg) {
    return new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    });
  }
  function imageAt(src){
    return new Promise(resolve=>{
      const img=new Image();
      const resolved=new URL(src,document.baseURI);
      if(['http:','https:'].includes(resolved.protocol)&&resolved.origin!==location.origin)img.crossOrigin='anonymous';
      img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;
    });
  }
  const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="FORJA: F em ascensao">  <rect width="128" height="128" rx="27" fill="#A61E22"/>  <g fill="#F3EDE3">    <path d="M43.4 33.5H86.7L75.4 46.6H54.6L50.3 56.9H66.1L55.6 69H45.5L37.3 89.1H22.6Z"/>    <path d="M62.6 81.8L82.4 61.7H72.8L85 49.2H101.6V65.7L89.3 78.4V68.1L73.5 84.4Z"/>  </g></svg>';
  function resolveHero(muay,choice,profile){
    const key=!choice||choice==='auto'?profile:choice;
    if(['m','f','both'].includes(key))return key;
    return 'none';
  }
  const heroArt=Object.freeze({
    pr:['pr','pr-f','pr-dupla'],muaythai:['muaythai','muaythai-f'],
    alimentacao:['alimentacao-m','alimentacao'],convite:['convite-m','convite'],
    recuperacao:['recuperacao-m','recuperacao'],offline:['offline','offline-f']
  });
  function heroSources(kind,mode){
    if(!Object.hasOwn(heroArt,kind))return [];
    const [m,f,pair]=heroArt[kind];
    const names=mode==='both'?(pair?[pair]:[m,f]):mode==='m'?[m]:mode==='f'?[f]:[];
    return names.map(name=>'./assets/brand/forja-mascote-'+name+'.webp');
  }
  async function renderSocial(canvas,m,s){
    const story=s.format==='story',full=s.density==='full',light=s.tone==='light';
    canvas.width=1080;canvas.height=story?1920:880;
    const ctx=canvas.getContext('2d'),ink=light?COLORS.white:'#181717',accent=light?'#F2797D':'#A61E22';
    const hero=m.metrics.find(x=>x.key===s.metric)||m.metrics[0];
    const rows=m.metrics.filter(x=>x!==hero&&x.key!=='load').slice(0,full?6:2);
    const badges=full?m.badges.slice(0,3):[];
    function svg(value){
      return loadSVG(value.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" style="color:'+accent+';stroke:'+accent+';stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;fill:none" '));
    }
    const mascotMode=story?resolveHero(m.muay,s.hero,s.profileHero):'none';
    const sources=heroSources(m.muay?'muaythai':'pr',mascotMode);
    const [logo,mascots,icons,media]=await Promise.all([
      loadSVG(mark),Promise.all(sources.map(imageAt)),
      Promise.all(rows.map(x=>x.icon==='strike'?imageAt('./assets/muay/strikes/muay-soco.webp'):svg(m.icon(x.icon)))),Promise.all(badges.map(x=>x.img?imageAt(x.img):null))
    ]);
    function line(str,x,y,size,width,color=ink,italic=true){
      ctx.fillStyle=color;
      ctx.font=(italic?'italic 900 ':'bold ')+size+'px Arial, sans-serif';
      ctx.fillText(str,x,y,width);
    }
    if(story){
      const bg=ctx.createLinearGradient(0,0,1080,1920);
      bg.addColorStop(0,light?'#181717':'#fff');bg.addColorStop(1,light?'#37191b':'#f3ede3');
      ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
      if(mascots.length&&mascots.every(Boolean)){
        ctx.fillStyle='#A61E22';ctx.beginPath();ctx.moveTo(740,300);ctx.lineTo(1080,300);ctx.lineTo(1080,710);ctx.lineTo(560,710);ctx.fill();
        if(mascots.length===2){
          ctx.drawImage(mascots[0],538,390,320,320);
          ctx.drawImage(mascots[1],758,390,320,320);
        }else if(mascotMode==='both'){
          ctx.drawImage(mascots[0],510,334,564,376);
        }else ctx.drawImage(mascots[0],550,200,510,510);
        line(dateLabel(m.day),60,455,43,405,accent,false);
        ctx.translate(0,600);
      }else{
        ctx.translate(0,full?495:590);
        line(dateLabel(m.day),665,100,43,365,accent,false);
      }
    }else{
      ctx.shadowColor=light?'rgba(0,0,0,.55)':'rgba(255,255,255,.6)';
      ctx.shadowBlur=8;ctx.shadowOffsetY=3;
    }
    if(logo)ctx.drawImage(logo,58,38,86,86);
    line('FORJA LAB',158,107,62,390);
    line(m.title,54,245,110,962);
    line(hero.label.toUpperCase()+(hero.detail?' · '+hero.detail:''),60,326,46,960,accent,false);
    const size=hero.value.length>7?125:178;
    line(hero.value,48,503,size,hero.unit?690:965);
    const offset=Math.min(ctx.measureText(hero.value).width,690);
    line(hero.unit,78+offset,503,hero.unit.length>4?74:94,930-offset);
    if(rows.length||badges.length){
      ctx.fillStyle=accent;ctx.fillRect(60,551,960,5);
    }
    const cols=rows.length>4?3:Math.min(2,rows.length);
    rows.forEach((x,i)=>{
      const w=960/cols,left=60+i%cols*w,y=650+Math.floor(i/cols)*85;
      if(icons[i])ctx.drawImage(icons[i],left,y-51,56,56);
      const suffix=x.key==='volume'?' no total':'';
      line(x.value+' '+x.unit+suffix,left+68,y,50,w-112);
    });
    badges.forEach((x,i)=>{
      const left=60+i*320;
      if(media[i])ctx.drawImage(media[i],left,771,75,75);
      line(x.label,left+(media[i]?84:0),827,41,media[i]?209:275,ink,false);
    });
    return canvas;
  }
  function dateLabel(day){
    return day?day.split('-').reverse().join('/'):'';
  }
  const render=renderSocial;
  function blob(canvas) {
    return new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Falha ao gerar PNG')),'image/png'));
  }
  const filename=model=>'forja-conquista-'+(/^\d{4}-\d{2}-\d{2}$/.test(model?.day||'')?model.day:'treino')+'.png';
  const api=Object.freeze({WIDTH,HEIGHT,options,choose,resolveHero,heroSources,render,blob,filename});
  root.ForjaShareSticker=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
