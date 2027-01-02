/* FORJA: quais avisos existem nos próximos dias.
 * Puro: recebe o estado e as preferências do aparelho e devolve a lista que a ponte Android agenda.
 * As preferências ficam só neste aparelho, fora do backup e da sincronização.
 */
(function(root){
  'use strict';
  const H=root.ForjaNotificationHeroes||(typeof require==='function'?require('./notification-heroes.js'):null);
  const ROUTINE=root.ForjaDailyRoutine||(typeof require==='function'?require('./daily-routine.js'):null);
  const KEY='forja.notifications.v1',HORIZON_DAYS=14,DAY_MS=86400000;
  const MEAL_SLOTS=['breakfast','lunch','snack','dinner','supper'];
  // Mesmo limite do Android (NotificationPolicy.MAX_LATE_MS).
  const MAX_LATE_MS=7200000;
  const defaults=()=>({
    version:1,hero:H.SURPRISE,rest:true,
    meals:{enabled:false,slots:{
      breakfast:{on:true,time:'09:00'},lunch:{on:true,time:'13:00'},snack:{on:false,time:'16:30'},
      dinner:{on:true,time:'20:00'},supper:{on:false,time:'21:30'}}},
    recovery:false,routine:false
  });
  const timeOK=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const isQuiet=t=>{const h=Number(String(t).slice(0,2));return h<7||h>=22;};
  const bool=(value,fallback)=>typeof value==='boolean'?value:fallback;
  function normalize(raw){
    const out=defaults();
    if(!raw||typeof raw!=='object'||raw.version!==1)return out;
    if(H.byId(raw.hero))out.hero=raw.hero;
    out.rest=bool(raw.rest,out.rest);
    out.recovery=bool(raw.recovery,out.recovery);
    out.routine=bool(raw.routine,out.routine);
    out.meals.enabled=bool(raw.meals?.enabled,out.meals.enabled);
    for(const meal of MEAL_SLOTS){
      const saved=raw.meals?.slots?.[meal],slot=out.meals.slots[meal];
      slot.on=bool(saved?.on,slot.on);
      if(timeOK(saved?.time)&&!isQuiet(saved.time))slot.time=saved.time;
    }
    return out;
  }
  function load(storage){
    try{return normalize(JSON.parse(storage.getItem(KEY)));}catch(_){return defaults();}
  }
  function store(storage,prefs){
    try{storage.setItem(KEY,JSON.stringify(normalize(prefs)));return true;}catch(_){return false;}
  }
  // 24 h depois do treino; dentro do silêncio, vai para as próximas 7h.
  function recoveryAt(timestampMs){
    const due=timestampMs+DAY_MS,d=new Date(due),h=d.getHours();
    if(h>=7&&h<22)return due;
    return new Date(d.getFullYear(),d.getMonth(),d.getDate()+(h>=22?1:0),7,0).getTime();
  }
  const pad=n=>String(n).padStart(2,'0');
  const dayString=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  function entries(state,prefs,now,kneePending){
    const out=[],base=new Date(now);
    const logged=new Set((state?.nutrition?.entries||[]).map(e=>e&&e.date+'|'+e.mealType));
    // Começa na véspera: o que já passou não é agendado, mas diz qual herói falou por último.
    for(let i=-1;i<HORIZON_DAYS;i++){
      const date=new Date(base.getFullYear(),base.getMonth(),base.getDate()+i),day=dayString(date);
      const msAt=time=>new Date(date.getFullYear(),date.getMonth(),date.getDate(),
        Number(time.slice(0,2)),Number(time.slice(3,5))).getTime();
      if(prefs.meals.enabled)for(const meal of MEAL_SLOTS){
        const slot=prefs.meals.slots[meal];
        if(!slot.on)continue;
        const ms=msAt(slot.time),done=logged.has(day+'|'+meal);
        if(ms>now&&done)continue;
        out.push({ms,done,id:'meal-'+day+'-'+meal,type:'meal',meal,when:day+'T'+slot.time,route:'meal:'+meal});
      }
      if(prefs.routine&&ROUTINE){
        const times=new Map();
        for(const item of ROUTINE.status(state?.dailyRoutine,day).items){
          if(!item.time)continue;
          times.set(item.time,(times.get(item.time)||false)||!item.confirmed);
        }
        for(const [time,open] of times){
          const ms=msAt(time);
          if(ms>now&&!open)continue;
          out.push({ms,done:!open,id:'routine-'+day+'-'+time.replace(':',''),type:'routine',when:day+'T'+time,route:'routine'});
        }
      }
    }
    if(prefs.recovery){
      const due=(kneePending||[]).map(s=>({id:s?.id,ms:recoveryAt(Date.parse(s?.timestamp))}))
        .filter(s=>s.id&&Number.isFinite(s.ms)&&s.ms>now-DAY_MS&&s.ms<now+HORIZON_DAYS*DAY_MS)
        .sort((a,b)=>a.ms-b.ms);
      const next=due.find(s=>s.ms>now);
      for(const s of due.filter(s=>s.ms<=now).concat(next?[next]:[]))
        out.push({ms:s.ms,id:'recovery-'+s.id,type:'recovery',at:s.ms,route:'knee:'+s.id});
    }
    return out.sort((a,b)=>a.ms-b.ms||a.id.localeCompare(b.id));
  }
  function build({state,prefs,now,kneePending}){
    const settings=normalize(prefs),out=[];
    let previous='';
    for(const entry of entries(state,settings,now,kneePending)){
      const heroId=H.pick(settings.hero,entry.id,previous);
      previous=heroId;
      // O alarme é inexato: o recém-vencido segue na lista, senão um recálculo o apagaria antes de aparecer.
      // O Android não repete o que já mostrou (só exibe o que venceu depois do último disparo).
      if(entry.done||entry.ms<now-MAX_LATE_MS)continue;
      const {ms,meal,done,...item}=entry;
      out.push({...item,...H.render(heroId,item.type,meal),hero:H.byId(heroId).file});
    }
    return out;
  }
  // Sugestões emitidas ao abrir o app: o texto delas cita peso, sono e joelho, então não vai para a tela bloqueada.
  function lockSafe(preview,prefs){
    if(!preview?.items?.length)return preview;
    const settings=normalize(prefs),items=[];
    let generic=false;
    for(const item of preview.items){
      // Com Recuperação ligada, o joelho já tem aviso agendado e o sono fala pela voz do herói.
      if(settings.recovery&&item.id==='knee-pending')continue;
      if(settings.recovery&&item.id==='recovery-sleep'){
        items.push({...item,...H.render(H.pick(settings.hero,String(item.signature)),'recovery')});
      }else if(!generic){
        generic=true;
        items.push({...item,title:'FORJA',body:'Há uma sugestão de revisão esperando.'});
      }
    }
    return {...preview,items};
  }
  const api={KEY,HORIZON_DAYS,defaults,normalize,load,store,isQuiet,recoveryAt,build,lockSafe};
  root.ForjaNotificationPlan=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
