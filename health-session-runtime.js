/* HC3.3 candidate: isolated runtime orchestrator with serialized write queue,
 * tombstone protection, conflict-safe backup/restore and retention.
 * Does not modify live FORJA keys, workout plans, goals or active drafts. */
(function (root) {
  'use strict';

  const A = root.ForjaHealthSessionArchive || (typeof require === 'function' ? require('./health-session-archive.js') : null);
  const S = root.ForjaHealthSessionStore || (typeof require === 'function' ? require('./health-session-store.js') : null);

  const DEFAULT_ARCHIVE_KEY = 'forja_hc3_sessions_v1';
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);

  function createRuntime(opts) {
    if (!obj(opts) || !opts.storage) {
      throw new Error('storage_adapter_required');
    }
    const storage = opts.storage;
    const archiveKey = typeof opts.archiveKey === 'string' && opts.archiveKey ? opts.archiveKey : DEFAULT_ARCHIVE_KEY;
    const draftKey = typeof opts.draftKey === 'string' && opts.draftKey ? opts.draftKey : undefined;
    const legacyKey = typeof opts.legacyKey === 'string' && opts.legacyKey ? opts.legacyKey : undefined;
    const CARDIO = opts.CARDIO;

    let queue = Promise.resolve();
    const serialize = fn => {
      const run = queue.then(fn, fn);
      queue = run.catch(() => {});
      return run;
    };

    /** Import an HC3 batch under explicit adapter permission without resurrecting tombstones. */
    function importBatch(batch, permissionGranted) {
      return serialize(() => {
        const cur = S.readArchive(storage, archiveKey);
        if (!cur.ok) return { ok: false, error: cur.error };
        const staged = A.stageImport(cur.archive, batch, permissionGranted === true);
        if (staged.error) return { ok: false, error: staged.error };
        if (staged.status === 'denied' || staged.changed === 0) {
          return { ok: true, status: staged.status, changed: 0, conflicts: staged.conflicts || [], archive: cur.archive };
        }
        const tx = S.commitTransaction(storage, { archiveKey, draftKey, next: staged.next });
        if (!tx.ok) return { ok: false, error: tx.error, rolledBack: tx.rolledBack };
        return { ok: true, status: staged.status, changed: staged.changed, conflicts: staged.conflicts || [], archive: tx.archive };
      });
    }

    /** Apply an explicit user link/ignore/unlink review decision inside a bounded civil window. */
    function applyReview(state, window, command) {
      return serialize(() => {
        const cur = S.readArchive(storage, archiveKey);
        if (!cur.ok) return { ok: false, error: cur.error };
        if (cur.archive === undefined) return { ok: false, error: 'archive_missing' };
        const staged = A.stageReview(cur.archive, state, window, CARDIO, command);
        if (staged.error) return { ok: false, error: staged.error };
        const tx = S.commitTransaction(storage, { archiveKey, draftKey, next: staged.next });
        if (!tx.ok) return { ok: false, error: tx.error, rolledBack: tx.rolledBack };
        return { ok: true, archive: tx.archive, review: staged.review };
      });
    }

    /** Stage all explicitly confirmed unique links before committing the archive once. */
    function applySuggested(state, window, commands) {
      return serialize(() => {
        const cur = S.readArchive(storage, archiveKey);
        if (!cur.ok || cur.archive === undefined) return {ok:false,error:cur.error||'archive_missing'};
        if (!Array.isArray(commands)||!commands.length||commands.length>500) return {ok:false,error:'invalid_commands'};
        let next=cur.archive;
        for(const command of commands){
          if(command?.action!=='link'||command.confirmed!==true)return {ok:false,error:'invalid_commands'};
          const projection=S.projectWindowed(state,next,window,CARDIO);
          const decision=projection.review?.decisions.find(d=>d.key===command.key&&d.token===command.token);
          if(!projection.ok||!['suggest_link','review_match'].includes(decision?.action)||decision.candidateIds.length!==1||
             decision.candidateIds[0]!==command.localId||
             projection.review.decisions.filter(d=>d.candidateIds.includes(command.localId)).length!==1)return {ok:false,error:'stale_review'};
          const staged=A.stageReview(next,state,window,CARDIO,command);
          if(staged.error)return {ok:false,error:staged.error};
          next=staged.next;
        }
        const tx=S.commitTransaction(storage,{archiveKey,draftKey,next});
        return tx.ok?{ok:true,archive:tx.archive}:{ok:false,error:tx.error,rolledBack:tx.rolledBack};
      });
    }

    /** Project local sessions and HC3 review decisions for UI consumption (read-only). */
    function getProjection(state, window) {
      const cur = S.readArchive(storage, archiveKey);
      if (!cur.ok) return { ok: false, error: cur.error };
      return S.projectWindowed(state, cur.archive, window, CARDIO);
    }

    /** Export legacy backup with optional HC3 archive attached. */
    function exportBackup(baseBackup, includeHealth) {
      return S.exportBackupEnvelope(storage, archiveKey, baseBackup, includeHealth === true);
    }

    /** Restore backup envelope atomically with conflict detection and rollback. */
    function restoreBackup(incoming, confirmed, writeLegacy) {
      return serialize(() => S.restoreBackupEnvelope(storage, {
        archiveKey,
        draftKey,
        legacyKey,
        incoming,
        confirmed: confirmed === true,
        writeLegacy
      }));
    }

    /** Prune unreferenced old tombstones strictly before cutoffDay. */
    function runRetention(cutoffDay) {
      return serialize(() => {
        const cur = S.readArchive(storage, archiveKey);
        if (!cur.ok) return { ok: false, error: cur.error };
        const res = S.pruneTombstones(cur.archive, cutoffDay);
        if (!res.ok) return res;
        if (res.pruned === 0) return { ok: true, pruned: 0, archive: cur.archive };
        const tx = S.commitTransaction(storage, { archiveKey, draftKey, next: res.next });
        if (!tx.ok) return { ok: false, error: tx.error, rolledBack: tx.rolledBack };
        return { ok: true, pruned: res.pruned, archive: tx.archive };
      });
    }

    /** Voluntarily delete the isolated HC3 archive with explicit confirmation. */
    function clearArchive(confirmed) {
      return serialize(() => S.deleteArchive(storage, archiveKey, confirmed === true));
    }

    return {
      archiveKey,
      importBatch,
      applyReview,
      applySuggested,
      getProjection,
      exportBackup,
      restoreBackup,
      runRetention,
      clearArchive
    };
  }

  const api = { DEFAULT_ARCHIVE_KEY, createRuntime };
  root.ForjaHealthSessionRuntime = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
