/* Opt-in local contextual notification bridge; fail-closed outside Capacitor. */
(function (root) {
  'use strict';
  const SENT_KEY = 'forja.notif.sent.v1';

  function plugin() {
    return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.ForjaNotifications;
  }

  async function status() {
    const p = plugin();
    if (!p || typeof p.status !== 'function') return { status: 'unavailable' };
    try { const r=await p.status();granted=r.status==="granted";return r; } catch (_) { return { status: 'unavailable' }; }
  }

  async function requestPermission() {
    const p = plugin();
    if (!p || typeof p.requestPermission !== 'function') return { status: 'unavailable' };
    try { const r=await p.requestPermission();granted=r.status==="granted";return r; } catch (_) { return { status: 'denied' }; }
  }

  function alreadySent(day, item) {
    try {
      const raw = root.sessionStorage && root.sessionStorage.getItem(SENT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return parsed && parsed.day === day && parsed.id === item.id && parsed.signature === item.signature;
    } catch (_) { return false; }
  }

  function markSent(day, item) {
    try {
      if (root.sessionStorage) {
        root.sessionStorage.setItem(SENT_KEY, JSON.stringify({ day, id: item.id, signature: item.signature }));
      }
    } catch (_) {}
  }

  async function syncContextual(preview, day) {
    const p = plugin();
    if (!p || typeof p.showContextual !== 'function') return { status: 'unavailable' };
    if (!preview || preview.disabled || preview.quietHours || !Array.isArray(preview.items) || !preview.items.length) {
      return { status: 'skipped' };
    }
    const st = await status();
    if (st.status !== 'granted') return { status: st.status };
    const top = preview.items[0];
    if (!top || alreadySent(day, top)) return { status: 'deduplicated' };
    try {
      const res = await p.showContextual({ id: top.id, title: top.title, body: top.body });
      if (res && res.status === 'shown') markSent(day, top);
      return res || { status: 'shown' };
    } catch (_) { return { status: 'error' }; }
  }

  let granted=false;
  let generation=0;
  async function cancelRest(){
    generation++;
    try{return await plugin().cancelRest();}catch(_){return {status:'unavailable'};}
  }
  async function scheduleRest(endAt,message){
    const token=++generation;
    try{
      const p=plugin();
      if(!p||typeof p.scheduleRest!=='function')return {status:'unavailable'};
      if(!Number.isFinite(endAt)||endAt<=Date.now())return {status:'expired'};
      const response=await p.scheduleRest({endAt,...message});
      if(token!==generation)return {status:'cancelled'};
      if(response.status==='denied')granted=false;
      if(response.status==='scheduled')granted=true;
      return response;
    }catch(_){return {status:'unavailable'};}
  }

  async function canScheduleExactAlarms(){
    try{
      const p=plugin();
      if(!p||typeof p.canScheduleExactAlarms!=='function')return {status:'unavailable'};
      return await p.canScheduleExactAlarms();
    }catch(_){return {status:'unavailable'};}
  }
  async function openExactAlarmSettings(){
    try{
      const p=plugin();
      if(!p||typeof p.openExactAlarmSettings!=='function')return {status:'unavailable'};
      return await p.openExactAlarmSettings();
    }catch(_){return {status:'unavailable'};}
  }
  const ROUTE=/^(workout|routine|meal:[a-z]+|knee:[A-Za-z0-9_-]{1,80})$/;
  async function call(name,data){
    try{
      const p=plugin();
      if(!p||typeof p[name]!=='function')return {status:'unavailable'};
      return await p[name](data);
    }catch(_){return {status:'unavailable'};}
  }
  const schedulePlan=items=>call('schedulePlan',{items});
  const cancelPlan=()=>call('cancelPlan');
  const testNotification=message=>call('testNotification',message);
  async function consumeRoute(){
    const response=await call('consumeRoute');
    const route=typeof response.route==='string'&&ROUTE.test(response.route)?response.route:'';
    return {...response,route};
  }
  // Toque na notificação com o app já aberto: não há mudança de visibilidade para disparar a leitura.
  function onRoute(handler){
    const p=plugin();
    if(!p||typeof p.addListener!=='function')return false;
    p.addListener('forjaRoute',handler);
    return true;
  }
  const api = { status, requestPermission, syncContextual, scheduleRest, cancelRest, canScheduleExactAlarms, openExactAlarmSettings, isGranted:()=>granted,
    schedulePlan, cancelPlan, testNotification, consumeRoute, onRoute };
  root.ForjaNotificationsBridge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
