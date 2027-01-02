/* H1B.2: shared HC3/H1 host. No automatic installation, native access or UI.
 * All participating consumers must use the same exclusive lock and host. */
(function (root) {
  'use strict';
  const Archive = root.ForjaHealthSessionArchive || (typeof require === 'function' ? require('./health-session-archive.js') : null);
  const H = root.ForjaHealthSessions || (typeof require === 'function' ? require('./health-sessions.js') : null);
  const R = root.ForjaHealthSessionRuntime || (typeof require === 'function' ? require('./health-session-runtime.js') : null);
  const S = root.ForjaHealthSessionStore || (typeof require === 'function' ? require('./health-session-store.js') : null);
  const W = root.ForjaHealthWeeklyTraining || (typeof require === 'function' ? require('./health-weekly-training.js') : null);
  const C = root.ForjaHealthWeeklyConnection || (typeof require === 'function' ? require('./health-weekly-connection.js') : null);
  const CARDIO = root.ForjaCardio || (typeof require === 'function' ? require('./cardio.js') : null);
  const ARCHIVE = 'forja_hc3_sessions_v1';
  const DRAFT = 'forja.academia.draft.v1';
  const LEGACY = 'forja.academia.v1';
  const RECOVERY = 'forja_hc3_recovery_v1';
  const RECOVERY_COPY = 'forja_hc3_recovery_copy_v1';
  const LOCK = 'forja-hc3-writer-v1';
  const MARK = 'pending-v1';
  const BACKUP_TYPE = 'forja-health-sessions';
  const fail = status => ({ ok: false, status });
  const key = x => JSON.stringify([x.origin, x.recordId]);
  const same = (a, b) => a == null ? b == null : a === b;
  const sameArchive = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const localDay = t => {const d = new Date(t); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');};
  const pendingActions = ['suggest_link','review_match','review_link','review_overlap','review_external_overlap'];
  const linkActions = ['suggest_link','review_match','review_link'];

  // The browser adapter is fail-closed when Web Locks is unavailable. This
  // coordinates cooperating contexts of one origin, not arbitrary old writers.
  function webLock(locks) {
    if (typeof locks?.request !== 'function') return null;
    return task => locks.request(LOCK, { mode: 'exclusive', ifAvailable: true },
      lease => lease ? task() : fail('busy'));
  }

  function createHost({storage, bridge, exclusive, allowed, getState, now = Date.now,
      timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone} = {}) {
    if (!R || !S || !W || !C || !CARDIO || !storage ||
        !['get','set','remove'].every(k => typeof storage[k] === 'function') ||
        typeof exclusive !== 'function' || typeof allowed !== 'function' ||
        typeof getState !== 'function' || typeof now !== 'function' || typeof timezone !== 'function')
      throw new Error('host_dependencies_required');
    let active = false, held = false, epoch = 0, operationEpoch = -1, fault = false, writing = false;
    const scope = () => active && held && operationEpoch === epoch && !fault && allowed() === true;
    const protectedKeys = new Set([DRAFT, LEGACY]);
    // Compensation is allowed for the HC3 archive only. Never overwrite an
    // unrelated workout/draft even if the underlying store attempts rollback.
    const guardedStorage = {
      get(k) { if (k !== ARCHIVE && !protectedKeys.has(k)) throw new Error('unexpected_key'); return storage.get(k); },
      set(k,v) {
        if (!held || !writing) throw new Error('writer_not_held');
        if (k === ARCHIVE) return storage.set(k,v);
        if (protectedKeys.has(k) && same(storage.get(k),v)) return;
        throw new Error('protected_key');
      },
      remove(k) {
        if (!held || !writing) throw new Error('writer_not_held');
        if (k === ARCHIVE) return storage.remove(k);
        if (protectedKeys.has(k) && storage.get(k) == null) return;
        throw new Error('protected_key');
      }
    };
    const runtime = R.createRuntime({storage:guardedStorage, archiveKey:ARCHIVE, draftKey:DRAFT, legacyKey:LEGACY, CARDIO});
    const readArchive = () => S.readArchive(guardedStorage, ARCHIVE);
    const recovery = () => { fault = true; return {ok:false,error:'recovery_required',rolledBack:false}; };
    async function transaction(work) {
      if (!scope() || writing) return {ok:false,error:'blocked'};
      const before = readArchive();
      if (!before.ok) return {ok:false,error:before.error};
      try {
        if (storage.get(RECOVERY) != null) return recovery();
        // Durable interruption marker, not a journal or automatic repair.
        storage.set(RECOVERY, MARK);
        if (storage.get(RECOVERY) !== MARK) return recovery();
        if (!scope()) {
          storage.remove(RECOVERY);
          if (storage.get(RECOVERY) != null) return recovery();
          return {ok:false,error:'blocked'};
        }
        writing = true;
        const result = await work();
        writing = false;
        const after = readArchive();
        if (!after.ok || result?.rolledBack === false ||
            (result?.ok === true ? !sameArchive(after.archive,result.archive) : !same(after.raw,before.raw))) return recovery();
        if (storage.get(RECOVERY) !== MARK) return recovery();
        storage.remove(RECOVERY);
        if (storage.get(RECOVERY) != null) return recovery();
        return result;
      } catch (_) { return recovery(); }
      finally { writing = false; }
    }
    const newConnection = () => C.createConnection({bridge, runtime:{importBatch:(batch,granted) => transaction(() => runtime.importBatch(batch,granted))},
      readArchive, weekly:{summarize(input){
        if(!input.archive?.review?.links?.some(l=>l.kind==='other'&&l.localKind==='martial_arts'))return W.summarize(input);
        const window=S.civilWindow(input.anchorDay,27);
        const projection=window.error?null:Archive.projectLocal(getState(),window,CARDIO);
        return W.summarize({...input,projection});
      }}, now, timezone, allowed:scope});
    let connection = newConnection();
    const invalidate = () => { epoch++; connection.invalidate(); };
    async function run(work) {
      if (active) return fail('busy');
      if (fault) return fail('recovery_required');
      active = true; operationEpoch = epoch;
      try {
        return await exclusive(async () => {
          held = true;
          try {
            if (!scope()) return fail('blocked');
            // A prior process may have stopped between archive write and readback.
            if (storage.get(RECOVERY) != null) { fault = true; return fail('recovery_required'); }
            const result = await work();
            if (fault) return fail('recovery_required');
            return scope() ? result : fail('interrupted');
          } finally { held = false; }
        });
      } catch (_) { return fail(fault ? 'recovery_required' : 'error'); }
      finally { active = false; }
    }
    function project(anchorDay) {
      const anchor = localDay(now());
      if (anchorDay !== anchor) return fail('invalid_review_day');
      const window = S.civilWindow(anchorDay,27);
      if (window.error) return fail('invalid_review_day');
      const state = getState(); // Fresh app state, never a captured old render.
      const stored = readArchive();
      if (!stored.ok) return fail('archive_unavailable');
      const result = runtime.getProjection(state,window);
      if (!result?.ok || !result.projection?.ready) return fail('local_review_required');
      const start = new Date(window.fromDay+'T00:00:00').getTime();
      const end = now();
      const items = new Map((stored.archive?.items||[]).map(x=>[key(x),x]));
      const locals = new Map(result.projection.locals.map(x=>[x.id,x]));
      const claimed = new Map((stored.archive?.review.links||[]).map(x=>[x.localId,key(x)]));
      const ignored = new Set((stored.archive?.review.ignored||[]).map(key));
      const decisions = [];
      for (const d of result.review.decisions) {
        const a = items.get(d.key);
        if (!a || a.status !== 'live' || a.start >= end || a.end <= start || !pendingActions.includes(d.action)) continue;
        const sourceDay = (t,offset) => new Date(t+offset*60000).toISOString().slice(0,10);
        const sourceWindowCovered = a.startOffset!==null && a.endOffset!==null &&
          [sourceDay(a.start,a.startOffset),sourceDay(a.end-1,a.endOffset)].every(day=>day>=window.fromDay && day<=window.toDay);
        const overlap = d.action==='review_link' && [...items.values()].some(b=>b.status==='live' && key(b)!==d.key && !ignored.has(key(b)) && a.start<b.end && b.start<a.end);
        const manual=d.action==='review_overlap'||(d.action==='review_link'&&a.kind==='other');
        const candidates = (manual||linkActions.includes(d.action)) && sourceWindowCovered && !overlap
          ? d.candidateIds.map(id=>locals.get(id)).filter(b=>b && (manual?H.manualPair(a,b):b.kind===a.kind&&!['other','unknown'].includes(a.kind)) && (!d.linkedLocalId || d.linkedLocalId===b.id) && (!claimed.has(b.id)||claimed.get(b.id)===d.key))
              .map(b=>({id:b.id,kind:b.kind,day:b.day})) : [];
        // Save time is a hint only. Never invent start/end times for local entries.
        // Generic Samsung workouts are strength suggestions, not ordinary Muay pairs.
        if(a.kind==='other'&&a.sourceType==='58'&&!d.linkedLocalId){
          for(let i=candidates.length-1;i>=0;i--)if(candidates[i].kind!=='strength')candidates.splice(i,1);
        }
        const delta=c=>{
          const prefix=c.id.indexOf(':');
          const records=c.id.startsWith('muay:')?state.muay?.sessions:state.sessions;
          const saved=Date.parse(records?.find(x=>String(x.id)===c.id.slice(prefix+1))?.timestamp);
          return Number.isFinite(saved)?Math.abs(saved-a.end):Infinity;
        };
        candidates.sort((x,y)=>delta(x)-delta(y));
        const nearest=candidates.length&&delta(candidates[0])<=30*60000&&
          (candidates.length===1||delta(candidates[1])-delta(candidates[0])>=5*60000);
        if(nearest)candidates[0].nearMinutes=Math.round(delta(candidates[0])/60000);
        // Attached cardio may precede the save of the entire workout.
        const cardioMatches=c=>{
          if(!c.id.startsWith('cardio:')||a.kind!=='cardio')return false;
          const row=state.sessions.find(x=>String(x.id)===c.id.slice(7));
          if(row?.cardio?.length!==1)return false;
          const mins=Number(row.cardio[0].minutes),delay=Date.parse(row.timestamp)-a.end;
          return mins>=5&&delay>=0&&delay<=90*60000&&
            Math.abs((a.end-a.start)/60000-mins)<=Math.min(3,mins*0.2);
        };
        // Only a unique, typed close-out within the current session archive can be linked by the sync policy.
        const muayWindow=candidates[0]?.kind==='martial_arts'&&delta(candidates[0])<=90*60000;
        const autoEligible=!!(candidates.length===1&&!d.linkedLocalId&&
          candidates[0].day>=window.fromDay&&candidates[0].day<=anchorDay&&(delta(candidates[0])<=15*60000||muayWindow||cardioMatches(candidates[0]))&&
          (a.kind===candidates[0].kind||a.kind==='other'&&a.sourceType==='58'&&['strength','martial_arts'].includes(candidates[0].kind))&&
          ![...items.values()].some(b=>b.status==='live'&&key(b)!==d.key&&!ignored.has(key(b))&&a.start<b.end&&b.start<a.end));
        // Expose only the display fields needed to identify this observation, under
        // the same foreground permission checks; never put source identifiers in DOM.
        decisions.push({key:d.key,token:d.token,kind:a.kind,action:d.action,autoEligible,candidates,canIgnore:!d.linkedLocalId,
          start:a.start,end:a.end,startOffset:a.startOffset,endOffset:a.endOffset,
          reason:!sourceWindowCovered?'source_window_unconfirmed':manual&&candidates.length?(a.kind==='other'?(candidates[0].kind==='strength'?'confirm_strength':'confirm_muay'):'same_day'):d.action,
          bulkEligible:['suggest_link','review_match'].includes(d.action)&&d.candidateIds.length===1&&candidates.length===1&&
            result.review.decisions.filter(other=>other.candidateIds.includes(d.candidateIds[0])).length===1});
      }
      // Reversal includes old/missing-source links and ignored observations. It
      // never reconstructs or deletes the underlying workout or external row.
      const currentReview = stored.archive?.review || {links:[],ignored:[]};
      const reviewed = new Map([...result.review.decisions,...result.review.missingLinks].map(d=>[d.key,d]));
      const undo = [];
      for (const link of currentReview.links) {
        const d = reviewed.get(key(link));
        if (d) undo.push({key:d.key,token:d.token,action:'unlink',kind:link.kind,day:link.localDay});
      }
      for (const d of result.review.ignored) {
        const a = items.get(d.key);
        if (a) undo.push({key:d.key,token:d.token,action:'unignore',kind:a.kind||'unknown',day:a.status==='live'?localDay(a.start):null});
      }
      return {ok:true,state,window,decisions,undo};
    }
    async function getPending(anchorDay) {
      return run(async () => {
        const permission = await connection.checkPermission();
        if (!permission.ok) return permission;
        const p = project(anchorDay);
        if (!p.ok) return p;
        const after = await connection.checkPermission();
        return after.ok ? {ok:true,decisions:p.decisions,undo:p.undo} : after;
      });
    }
    async function getEnrichmentContext(anchorDay) {
      return run(async () => {
        const permission=await connection.checkPermission();if(!permission.ok)return permission;
        const p=project(anchorDay);if(!p.ok)return p;
        const stored=readArchive();if(!stored.ok)return fail('archive_unavailable');
        const result=runtime.getProjection(p.state,p.window);
        if(!result?.ok||!result.projection?.ready)return fail('local_review_required');
        const after=await connection.checkPermission();
        if(!after.ok)return after;
        return {ok:true,items:stored.archive?.items||[],locals:result.projection.locals,review:stored.archive?.review||{links:[],ignored:[]}};
      });
    }
    async function applyReview(anchorDay,command) {
      if (command?.confirmed!==true || !['link','ignore','unlink','unignore'].includes(command.action)) return fail('confirmation_required');
      return run(async () => {
        const permission = await connection.checkPermission();
        if (!permission.ok) return permission;
        const p = project(anchorDay);
        if (!p.ok) return p;
        const reversing = ['unlink','unignore'].includes(command.action);
        const d = (reversing?p.undo:p.decisions).find(x=>x.key===command.key && x.token===command.token);
        if (!d || (reversing?d.action!==command.action:command.action==='link'?!d.candidates.some(b=>b.id===command.localId):!d.canIgnore)) return fail('stale_or_invalid_review');
        const result = await transaction(()=>runtime.applyReview(p.state,p.window,command));
        if (!result?.ok) return fail(fault?'recovery_required':'review_failed');
        const after = await connection.checkPermission();
        return after.ok ? {ok:true,status:'reviewed'} : after;
      });
    }
    // No caller-supplied pair. Recompute under the foreground lock and never
    // take an existing link, a disputed observation or an ambiguous candidate.
    function linkNearby(anchorDay){
      return run(async()=>{
        const permission=await connection.checkPermission();
        if(!permission.ok)return permission;
        let count=0;
        for(;;){
          const p=project(anchorDay);
          if(!p.ok)return p;
          const d=p.decisions.find(x=>x.autoEligible&&p.decisions.filter(other=>
            other.candidates.some(c=>c.id===x.candidates[0].id)).length===1);
          if(!d)return {ok:true,count};
          const result=await transaction(()=>runtime.applyReview(p.state,p.window,{
            key:d.key,token:d.token,localId:d.candidates[0].id,action:'link',
            confirmed:true,confirmStrength:d.reason==='confirm_strength'
          }));
          if(!result?.ok)return fail('review_failed');
          count++;
          const after=await connection.checkPermission();
          if(!after.ok)return after;
        }
      });
    }
    // Confirm mutually unique candidates as one atomic review, only after explicit
    // inspection of dates and modalities. Ambiguous and overlapping rows remain pending.
    async function applySuggested(anchorDay,commands,confirmed) {
      if(confirmed!==true || !Array.isArray(commands) || !commands.length || commands.length>500 ||
         new Set(commands.map(c=>c?.key)).size!==commands.length) return fail('confirmation_required');
      const requested=commands.map(c=>({key:c?.key,token:c?.token,localId:c?.localId,action:'link',confirmed:true}));
      return run(async()=>{
        const permission=await connection.checkPermission();
        if(!permission.ok)return permission;
        const p=project(anchorDay);
        if(!p.ok)return p;
        if(!requested.every(c=>p.decisions.some(d=>d.key===c.key&&d.token===c.token&&
          d.bulkEligible===true&&d.candidates.length===1&&d.candidates[0].id===c.localId)))return fail('stale_or_invalid_review');
        const result=await transaction(()=>runtime.applySuggested(p.state,p.window,requested));
        if(!result?.ok)return fail(fault?'recovery_required':'review_failed');
        const after=await connection.checkPermission();
        return after.ok?{ok:true,status:'reviewed',count:requested.length}:after;
      });
    }
    // HC3 has a separate optional backup. The legacy JSON and AI export keep
    // their current schema; this envelope is never merged into the primary key.
    async function exportHealth(confirmed) {
      if (confirmed!==true) return fail('confirmation_required');
      return run(async()=>{
        const permission=await connection.checkPermission();
        if (!permission.ok) return permission;
        const result=runtime.exportBackup({type:BACKUP_TYPE,version:1},true);
        if (!result?.ok) return fail('archive_unavailable');
        if (!result.included) return fail('not_synced');
        const after=await connection.checkPermission();
        return after.ok?{ok:true,payload:result.payload}:after;
      });
    }
    async function restoreHealth(incoming,confirmed) {
      if (confirmed!==true) return fail('confirmation_required');
      if (!incoming || typeof incoming!=='object' || Array.isArray(incoming) || Object.keys(incoming).length!==3 ||
          incoming.type!==BACKUP_TYPE || incoming.version!==1 || !Object.hasOwn(incoming,'healthSessions') ||
          !incoming.healthSessions || typeof incoming.healthSessions!=='object') return fail('invalid_backup');
      // Freeze caller input before awaiting permission; the canonical store
      // validates and merges the archive, with conflicts never overwritten.
      let payload;
      try { payload=JSON.parse(JSON.stringify(incoming)); } catch (_) {return fail('invalid_backup');}
      return run(async()=>{
        const permission=await connection.checkPermission();
        if (!permission.ok) return permission;
        const stored=readArchive();
        if (!stored.ok) return fail('archive_unavailable');
        // Validate and stage conflicts before writing the durable marker. A
        // rejected proposal is not a failed transaction requiring recovery.
        const A=root.ForjaHealthSessionArchive || (typeof require==='function'?require('./health-session-archive.js'):null);
        const proposal=A?.restoreCandidate(stored.archive,payload.healthSessions,true);
        if (!proposal || proposal.error) return fail(proposal?.error||'invalid_backup');
        const result=await transaction(()=>runtime.restoreBackup(payload,true));
        if (!result?.ok) return fail(fault?'recovery_required':'restore_failed');
        const after=await connection.checkPermission();
        return after.ok?{ok:true,status:'restored'}:after;
      });
    }
    // Recovery bypasses the latched transaction fault, never the permission,
    // foreground or exclusive-writer checks. It must not mutate the archive.
    async function recoveryAccess(work) {
      if (active) return fail('busy');
      active=true; const token=epoch;
      const current=()=>token===epoch && allowed()===true;
      try {
        return await exclusive(async()=>{
          if(!current())return fail('blocked');
          if(typeof bridge?.status!=='function')return fail('unavailable');
          const permission=C.permissionOf(await bridge.status());
          if(!current())return fail('interrupted');
          if(permission!=='granted')return fail(permission);
          const marker=storage.get(RECOVERY),raw=storage.get(ARCHIVE),copy=storage.get(RECOVERY_COPY);
          if([marker,raw,copy].some(v=>v!=null&&typeof v!=='string'))return fail('archive_unavailable');
          const info={marker:marker??null,raw:raw??null,copy:copy??null};
          const validated=readArchive();
          const unchanged=()=>current()&&same(storage.get(RECOVERY),info.marker)&&same(storage.get(ARCHIVE),info.raw)&&same(storage.get(RECOVERY_COPY),info.copy);
          const recheck=async()=>{const p=C.permissionOf(await bridge.status());return p==='granted'&&unchanged();};
          return await work(info,validated,recheck,current);
        });
      }catch(_){return fail('recovery_required');}
      finally{active=false;}
    }
    const recoveryState=(info,validated)=>info.marker===null?(validated.ok?'healthy':'unreadable'):
      info.marker!==MARK?'unknown_marker':!validated.ok?'unreadable':validated.archive===undefined?'missing_archive':'valid_interrupted';
    function inspectRecovery(){
      return recoveryAccess(async(info,validated,recheck)=>{
        if(!await recheck())return fail('interrupted');
        return {ok:true,status:recoveryState(info,validated),hasCopy:info.copy!==null};
      });
    }
    function exportRecovery(confirmed){
      if(confirmed!==true)return Promise.resolve(fail('confirmation_required'));
      return recoveryAccess(async(info,validated,recheck)=>{
        if(!await recheck())return fail('interrupted');
        if(info.marker===null&&validated.ok&&info.copy===null)return fail('not_synced');
        // Raw values stay local. This envelope is for assistance, not the
        // normal health restore or main backup; never parse/repair the bytes.
        return {ok:true,payload:{type:'forja-health-recovery',version:1,marker:info.marker,archiveRaw:info.raw,preservedCopy:info.copy}};
      });
    }
    function resumeRecovery(confirmed){
      if(confirmed!==true)return Promise.resolve(fail('confirmation_required'));
      return recoveryAccess(async(info,validated,recheck,current)=>{
        const status=recoveryState(info,validated);
        if(status!=='valid_interrupted')return fail(status);
        const capsule=JSON.stringify({type:'forja-health-recovery-copy',version:1,marker:info.marker,archiveRaw:info.raw});
        if(info.copy!==null&&info.copy!==capsule)return fail('recovery_copy_conflict');
        if(!await recheck())return fail('interrupted');
        // Write the preservation copy before clearing the marker. If storage
        // fails or the readback disagrees, leave the archive and marker intact.
        if(info.copy===null)storage.set(RECOVERY_COPY,capsule);
        if(storage.get(RECOVERY_COPY)!==capsule||!same(storage.get(ARCHIVE),info.raw)||storage.get(RECOVERY)!==MARK)return fail('recovery_required');
        const p=C.permissionOf(await bridge.status());
        if(p!=='granted'||!current())return fail(p==='granted'?'interrupted':p);
        if(storage.get(RECOVERY_COPY)!==capsule||!same(storage.get(ARCHIVE),info.raw)||storage.get(RECOVERY)!==MARK)return fail('recovery_required');
        storage.remove(RECOVERY);
        if(storage.get(RECOVERY)!=null)return fail('recovery_required');
        // Recreate the controller to reset its independent fault latch.
        fault=false;connection=newConnection();
        return {ok:true,status:'resumed'};
      });
    }
    return Object.freeze({checkPermission:()=>run(()=>connection.checkPermission()), connect:c=>run(()=>connection.connect(c)),
      sync:c=>run(()=>connection.sync(c)), getWeekly:day=>run(()=>connection.getWeekly(day)), getPending, getEnrichmentContext, linkNearby, applyReview, applySuggested, exportHealth, restoreHealth,
      inspectRecovery,exportRecovery,resumeRecovery,invalidate});
  }
  // Production shell will install once per boot and inject the same host into
  // CP4 and H1. Do not expose the raw runtime or create it per render.
  let installed;
  function installHost(options) {
    if (installed) throw new Error('host_already_installed');
    installed = createHost(options); return installed;
  }
  const api = Object.freeze({createHost,installHost,getHost:()=>installed,webLock,ARCHIVE,DRAFT,LEGACY,RECOVERY,RECOVERY_COPY,LOCK});
  root.ForjaHealthSessionHost = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
