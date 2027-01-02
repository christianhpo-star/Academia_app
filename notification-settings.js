/* FORJA: painel "Avisos no celular". Só desenha e calcula a nova preferência;
 * permissão, gravação e agendamento ficam com o app.
 */
(function(root){
  'use strict';
  const H=root.ForjaNotificationHeroes||(typeof require==='function'?require('./notification-heroes.js'):null);
  const P=root.ForjaNotificationPlan||(typeof require==='function'?require('./notification-plan.js'):null);
  const TYPES=[
    ['rest','Descanso','Ao fim do cronômetro'],
    ['meals','Refeições','No horário, se ainda não registrou'],
    ['recovery','Recuperação','24 h após treino de joelho sem resposta'],
    ['routine','Rotina pessoal','Nos horários de cada item da Rotina']
  ];
  const MEALS=[['breakfast','Café da manhã'],['lunch','Almoço'],['snack','Lanche'],['dinner','Jantar'],['supper','Ceia']];
  const enabled=(prefs,type)=>type==='meals'?prefs.meals.enabled:prefs[type]===true;
  const icon=slug=>'<span class="ui-pair-ico" style="--ui-ico-sz:26px" aria-hidden="true">'+
    ['dark','light'].map(theme=>'<img class="ui-ico-'+theme+'" src="./assets/brand/ui-'+slug+'-'+theme+'.webp" alt="" width="26" height="26" loading="lazy" decoding="async">').join('')+'</span>';
  const face=(hero,size)=>hero
    ?'<span class="nf-face" style="--s:'+size+'px"><img src="./assets/brand/heroes/forja_hero_'+hero.file+'.webp" alt="" loading="lazy" decoding="async"></span>'
    :'<span class="nf-face is-surprise" style="--s:'+size+'px" aria-hidden="true">?</span>';
  const test=type=>'<div class="nf-link"><span></span><button type="button" class="button-inline" data-action="notif-test" data-type="'+type+'">Testar aviso</button></div>';

  function heroCard(prefs,open){
    const hero=H.byId(prefs.hero);
    const head='<div class="nf-hero-row">'+face(hero,56)+'<div><strong>Herói dos avisos</strong><p class="tiny muted">'+
      (hero?hero.name+' · '+hero.profile+' · '+hero.tone:'Surpresa · alterna entre os 12')+'</p></div>'+
      '<button type="button" class="secondary small-button" data-action="notif-hero-open" aria-expanded="'+Boolean(open)+'">'+(open?'Fechar':'Trocar')+'</button></div>';
    const sample=hero?'<p class="nf-sample small">“'+H.render(hero.id,'rest').body+'”</p>':'';
    const option=(id,name,h)=>'<button type="button" data-action="notif-hero" data-hero="'+id+'" aria-pressed="'+(prefs.hero===id)+'">'+face(h,48)+name+'</button>';
    const grid=open?'<div class="nf-grid" role="group" aria-label="Escolher herói">'+option(H.SURPRISE,'Surpresa',null)+
      H.HEROES.map(h=>option(h.id,h.name,h)).join('')+'</div>':'';
    return '<section class="card reminder-settings" aria-label="Herói dos avisos">'+head+sample+grid+'</section>';
  }

  function mealRows(prefs){
    return MEALS.map(([meal,name])=>{
      const slot=prefs.meals.slots[meal];
      return '<div class="nf-meal"><label><input type="checkbox" data-notif-meal="'+meal+'"'+(slot.on?' checked':'')+'>'+name+'</label>'+
        '<input type="time" data-notif-time="'+meal+'" value="'+slot.time+'" aria-label="Horário: '+name+'"'+(slot.on?'':' disabled')+'></div>';
    }).join('')+'<p class="tiny muted mb-0">Sem avisos entre 22h e 7h.</p>';
  }

  function typeRow(prefs,granted,[type,title,subtitle]){
    const on=granted&&enabled(prefs,type);
    let details='';
    if(on){
      if(type==='rest')details+='<div class="nf-link"><span class="tiny muted">Alarme exato (tela bloqueada)</span>'+
        '<button type="button" class="button-inline" data-action="reminder-exact-alarm">Configurar</button></div>';
      if(type==='meals')details+=mealRows(prefs);
      details+=test(type);
    }
    return '<div class="nf-type"><div class="nf-head"><div><strong>'+title+'</strong><span class="tiny muted">'+subtitle+'</span></div>'+
      (on?'<span class="pill green">Ligado</span>':'')+
      '<button type="button" class="secondary small-button" data-action="notif-type" data-type="'+type+'" data-on="'+!on+'" aria-pressed="'+on+'">'+
      (on?'Desativar':'Ativar')+'</button></div>'+details+'</div>';
  }

  function render(prefs,{granted,denied,open}={}){
    // Antes de perguntar, "bloqueadas" seria falso: só depois de uma recusa ou com um tipo que a pessoa ligou.
    const blocked=!granted&&(denied||prefs.meals.enabled||prefs.recovery||prefs.routine);
    const warning=blocked?'<div class="callout warn nf-blocked"><strong>Notificações bloqueadas no Android.</strong>'+
      '<p class="small">Para liberar: Ajustes do Android › Apps › FORJA › Notificações.</p>'+
      '<button type="button" class="secondary small-button" data-action="reminder-native-permission">Tentar ativar</button></div>':'';
    return heroCard(prefs,open)+
      '<section class="card reminder-settings" aria-label="Avisos no celular"><div class="fi-label">'+icon('notificacao-push')+'<strong>Avisos no celular</strong></div>'+
      '<p class="tiny muted mt-8 mb-0">Chegam mesmo com o app fechado. Valem só neste aparelho.</p>'+warning+
      TYPES.map(row=>typeRow(prefs,granted===true,row)).join('')+'</section>';
  }

  function apply(prefs,action,data={}){
    const next=P.normalize(prefs);
    if(action==='notif-type'){
      const {type}=data;
      if(!TYPES.some(([id])=>id===type))return {error:'Tipo de aviso inválido.'};
      const on=data.on===undefined?!enabled(next,type):String(data.on)==='true';
      if(type==='meals')next.meals.enabled=on;else next[type]=on;
    }else if(action==='notif-meal'||action==='notif-time'){
      const slot=Object.hasOwn(next.meals.slots,data.meal)?next.meals.slots[data.meal]:null;
      if(!slot)return {error:'Refeição inválida.'};
      if(action==='notif-meal')slot.on=!slot.on;
      else{
        if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time||''))return {error:'Informe um horário válido.'};
        if(P.isQuiet(data.time))return {error:'Refeições não avisam entre 22h e 7h. Escolha outro horário.'};
        slot.time=data.time;
      }
    }else if(action==='notif-hero'){
      if(data.hero!==H.SURPRISE&&!H.byId(data.hero))return {error:'Herói inválido.'};
      next.hero=data.hero;
    }else return {error:'Ação inválida.'};
    return {prefs:next};
  }

  const api={TYPES,render,apply};
  root.ForjaNotificationSettings=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
