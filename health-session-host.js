/* H1B.2: shared HC3/H1 host. No automatic installation, native access or UI.
 * All participating consumers must use the same exclusive lock and host. */
(function (root) {
  'use strict';
  const R = root.ForjaHealthSessionRuntime || (typeof require === 'function' ? require('./health-session-runtime.js') : null);
  const S = root.ForjaHealthSessionStore || (typeof require === 'function' ? require('./health-session-store.js') : null);
  const W = root.ForjaHealthWeeklyTraining || (typeof require === 'function' ? require('./health-weekly-training.js') : null);
  const C = root.ForjaHealthWeeklyConnection || (typeof require === 'function' ? require('./health-weekly-connection.js') : null);
  const CARDIO = root.ForjaCardio || (typeof require === 'function' ? require('./cardio.js') : null);
  const ARCHIVE = 'forja_hc3_sessions_v1';
  const DRAFT = 'forja.academia.draft.v1';
  const LEGACY = 'forja.academia.v1';
  const RECOVERY = 'forja_hc3_recovery_v1';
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
    const connection = C.createConnection({bridge, runtime:{importBatch:(batch,granted) => transaction(() => runtime.importBatch(batch,granted))},
      readArchive, weekly:W, now, timezone, allowed:scope});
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
        const candidates = linkActions.includes(d.action) && sourceWindowCovered && !overlap && !['other','unknown'].includes(a.kind)
          ? d.candidateIds.map(id=>locals.get(id)).filter(b=>b && b.kind===a.kind && (!d.linkedLocalId || d.linkedLocalId===b.id) && (!claimed.has(b.id)||claimed.get(b.id)===d.key))
              .map(b=>({id:b.id,kind:b.kind,day:b.day})) : [];
        decisions.push({key:d.key,token:d.token,kind:a.kind,action:d.action,candidates,canIgnore:!d.linkedLocalId});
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
    return Object.freeze({checkPermission:()=>run(()=>connection.checkPermission()), connect:c=>run(()=>connection.connect(c)),
      sync:c=>run(()=>connection.sync(c)), getWeekly:day=>run(()=>connection.getWeekly(day)), getPending, applyReview, exportHealth, restoreHealth, invalidate});
  }
  // Production shell will install once per boot and inject the same host into
  // CP4 and H1. Do not expose the raw runtime or create it per render.
  let installed;
  function installHost(options) {
    if (installed) throw new Error('host_already_installed');
    installed = createHost(options); return installed;
  }
  const api = Object.freeze({createHost,installHost,getHost:()=>installed,webLock,ARCHIVE,DRAFT,LEGACY,RECOVERY,LOCK});
  root.ForjaHealthSessionHost = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
