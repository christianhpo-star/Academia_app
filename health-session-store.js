/* HC3.2 candidate: persistence transaction, rollback, draft protection,
 * civil-date windowing, retention and legacy backup envelope.
 * Isolated pure module: no direct window.localStorage, Android or live runtime wiring. */
(function (root) {
  'use strict';

  const H = root.ForjaHealthSessions || (typeof require === 'function' ? require('./health-sessions.js') : null);
  const R = root.ForjaHealthSessionReview || (typeof require === 'function' ? require('./health-session-review.js') : null);
  const A = root.ForjaHealthSessionArchive || (typeof require === 'function' ? require('./health-session-archive.js') : null);

  const DAY_MS = 86400000;
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const sorted = x => Array.isArray(x) ? x.map(sorted) : obj(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sorted(x[k])])) : x;
  const equal = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
  const isDay = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x + 'T12:00:00Z')) && new Date(x + 'T12:00:00Z').toISOString().slice(0, 10) === x;
  const isStorage = s => obj(s) && typeof s.get === 'function' && typeof s.set === 'function' && typeof s.remove === 'function';
  const itemKey = x => JSON.stringify([x.origin, x.recordId]);

  /** Read and validate a candidate archive without mutating or repairing corrupt payloads. */
  function readArchive(storage, archiveKey) {
    if (!isStorage(storage) || typeof archiveKey !== 'string' || !archiveKey) {
      return { ok: false, error: 'invalid_storage_args' };
    }
    let raw;
    try { raw = storage.get(archiveKey); } catch (_) { return { ok: false, error: 'storage_read_failed' }; }
    if (raw === null || raw === undefined) {
      return { ok: true, archive: undefined, raw: null };
    }
    if (typeof raw !== 'string') {
      return { ok: false, error: 'corrupt_archive' };
    }
    try {
      const parsed = JSON.parse(raw);
      if (!A.validArchive(parsed)) return { ok: false, error: 'corrupt_archive' };
      return { ok: true, archive: parsed, raw };
    } catch (_) {
      return { ok: false, error: 'corrupt_archive' };
    }
  }

  function rollbackKey(storage, key, prevRaw) {
    try {
      if (prevRaw === null || prevRaw === undefined) storage.remove(key);
      else storage.set(key, prevRaw);
      const actual = storage.get(key);
      return prevRaw == null ? actual == null : actual === prevRaw;
    } catch (_) {
      return false;
    }
  }

  // These helpers require an exclusive synchronous writer; they are not a
  // cross-tab lock or a crash-recovery journal. Verify every compensated key.
  const sameRaw = (a, b) => a == null ? b == null : a === b;
  function compensate(storage, snapshots) {
    let ok = true;
    for (const [key, raw] of snapshots) {
      if (!rollbackKey(storage, key, raw)) ok = false;
    }
    return ok;
  }

  /**
   * Persist a validated HC3 archive with read-back verification, draft protection
   * and automatic rollback to the previous raw value on any failure.
   */
  function commitTransaction(storage, opts) {
    if (!isStorage(storage) || !obj(opts) || typeof opts.archiveKey !== 'string' || !opts.archiveKey) {
      return { ok: false, error: 'invalid_transaction_args', rolledBack: false };
    }
    const { archiveKey, draftKey, next, validateState } = opts;
    if (draftKey && draftKey === archiveKey) {
      return { ok: false, error: 'draft_key_collision', rolledBack: false };
    }
    if (!A.validArchive(next)) {
      return { ok: false, error: 'invalid_archive', rolledBack: false };
    }
    try {
      if (typeof validateState === 'function' && validateState() !== true) {
        return { ok: false, error: 'invalid_state', rolledBack: false };
      }
    } catch (_) { return { ok: false, error: 'invalid_state', rolledBack: false }; }
    const current = readArchive(storage, archiveKey);
    if (!current.ok) return { ok: false, error: current.error, rolledBack: false };
    if (Object.hasOwn(opts, 'expectedRaw') && !sameRaw(current.raw, opts.expectedRaw))
      return { ok: false, error: 'stale_archive', rolledBack: false };
    const prevRaw = current.raw;
    let draftBefore;
    try { draftBefore = draftKey ? storage.get(draftKey) : undefined; }
    catch (_) { return { ok: false, error: 'storage_read_failed', rolledBack: false }; }
    try {
      if (next === undefined) {
        storage.remove(archiveKey);
      } else {
        storage.set(archiveKey, JSON.stringify(next));
      }
      const afterRaw = storage.get(archiveKey);
      if (next === undefined) {
        if (afterRaw !== null && afterRaw !== undefined) {
          throw new Error('remove_verification_failed');
        }
      } else {
        const parsed = JSON.parse(afterRaw);
        if (!A.validArchive(parsed) || !equal(parsed, next)) {
          throw new Error('readback_mismatch');
        }
      }
      if (draftKey && storage.get(draftKey) !== draftBefore) {
        throw new Error('draft_mutated');
      }
      return { ok: true, archive: next === undefined ? undefined : clone(next) };
    } catch (e) {
      const rolledBack = compensate(storage, [[archiveKey, prevRaw], ...(draftKey ? [[draftKey, draftBefore]] : [])]);
      return { ok: false, error: e && e.message ? e.message : 'commit_failed', rolledBack };
    }
  }

  /** Attach an optional HC3 archive to a legacy backup payload without mutating the base. */
  function exportBackupEnvelope(storage, archiveKey, baseBackup, includeHealth) {
    if (!obj(baseBackup)) return { ok: false, error: 'invalid_base_backup' };
    const current = readArchive(storage, archiveKey);
    if (!current.ok) return { ok: false, error: current.error };
    const candidate = A.exportCandidate(current.archive, includeHealth === true);
    if (candidate.error) return { ok: false, error: candidate.error };
    const payload = clone(baseBackup);
    delete payload.healthSessions;
    if (candidate.included) payload.healthSessions = candidate.archive;
    return { ok: true, included: candidate.included, payload };
  }

  /**
   * Restore with compensating rollback across known keys under an exclusive
   * synchronous writer. Not atomic against process death or external writers.
   */
  function restoreBackupEnvelope(storage, opts) {
    if (!isStorage(storage) || !obj(opts) || !obj(opts.incoming)) {
      return { ok: false, error: 'invalid_restore_args', rolledBack: false };
    }
    const { archiveKey, draftKey, legacyKey, incoming, confirmed, writeLegacy, validateLegacy } = opts;
    if (confirmed !== true) return { ok: false, error: 'confirmation_required', rolledBack: false };
    if (typeof archiveKey !== 'string' || !archiveKey || (draftKey && draftKey === archiveKey) || (legacyKey && legacyKey === archiveKey) || (legacyKey && draftKey && legacyKey === draftKey) || (typeof writeLegacy === 'function' && !legacyKey)) {
      return { ok: false, error: 'invalid_key_layout', rolledBack: false };
    }
    if (!A.validArchive(incoming.healthSessions)) {
      return { ok: false, error: 'invalid_archive', rolledBack: false };
    }

    const current = readArchive(storage, archiveKey);
    if (!current.ok) return { ok: false, error: current.error, rolledBack: false };

    let nextArchive = current.archive;
    if (incoming.healthSessions !== undefined) {
      const merged = A.restoreCandidate(current.archive, incoming.healthSessions, true);
      if (merged.error) return { ok: false, error: merged.error, rolledBack: false };
      nextArchive = merged.next;
    }

    const legacyPayload = clone(incoming);
    delete legacyPayload.healthSessions;
    try {
      if (typeof validateLegacy === 'function' && validateLegacy(legacyPayload) !== true)
        return { ok: false, error: 'invalid_legacy', rolledBack: false };
    } catch (_) { return { ok: false, error: 'invalid_legacy', rolledBack: false }; }
    let snapshots;
    try {
      snapshots = [[archiveKey, current.raw], ...(legacyKey ? [[legacyKey, storage.get(legacyKey)]] : []), ...(draftKey ? [[draftKey, storage.get(draftKey)]] : [])];
    } catch (_) { return { ok: false, error: 'storage_read_failed', rolledBack: false }; }
    const before = new Map(snapshots);
    const fail = error => ({ ok: false, error, rolledBack: compensate(storage, snapshots) });
    try {
      if (typeof writeLegacy === 'function') {
        const legacyResult = writeLegacy(legacyPayload);
        if (legacyResult !== true && !(obj(legacyResult) && legacyResult.ok === true))
          return fail('legacy_write_failed');
      }
      if (!sameRaw(storage.get(archiveKey), current.raw) || (draftKey && !sameRaw(storage.get(draftKey), before.get(draftKey))))
        return fail('protected_key_mutated');
      if (incoming.healthSessions === undefined)
        return { ok: true, archive: nextArchive === undefined ? undefined : clone(nextArchive) };
      const tx = commitTransaction(storage, { archiveKey, draftKey, next: nextArchive, expectedRaw: current.raw });
      if (!tx.ok) return fail(tx.error);
      return { ok: true, archive: tx.archive };
    } catch (_) { return fail('legacy_write_failed'); }
  }

  /** Compute a DST-safe UTC-noon civil-day window bounded to [1, 32] days. */
  function civilWindow(anchorDay, daysBack) {
    const span = daysBack === undefined ? 28 : daysBack;
    if (!isDay(anchorDay) || !Number.isInteger(span) || span < 0 || span > 31) {
      return { error: 'invalid_window_args' };
    }
    const anchorMs = Date.parse(anchorDay + 'T12:00:00Z');
    const fromDay = new Date(anchorMs - span * DAY_MS).toISOString().slice(0, 10);
    return { fromDay, toDay: anchorDay };
  }

  /** Project local sessions and compute HC3 review decisions inside a bounded civil window. */
  function projectWindowed(state, archive, window, CARDIO) {
    if (!A.validArchive(archive)) return { ok: false, error: 'invalid_archive' };
    const projection = A.projectLocal(state, window, CARDIO);
    if (projection.error) return { ok: false, error: projection.error };
    const current = archive || A.empty();
    const review = R.review(current.items, projection.locals, current.review);
    if (review.error) return { ok: false, error: review.error };
    return { ok: true, window: { fromDay: window.fromDay, toDay: window.toDay }, projection, review };
  }

  /** Prune old unreferenced tombstones strictly before cutoffDay; never deletes live items. */
  function pruneTombstones(current, cutoffDay) {
    if (!A.validArchive(current) || !isDay(cutoffDay)) {
      return { ok: false, error: 'invalid_retention_args' };
    }
    if (current === undefined) return { ok: true, next: undefined, pruned: 0 };
    const cutoffMs = Date.parse(cutoffDay + 'T00:00:00Z');
    const referenced = new Set([...current.review.links, ...current.review.ignored].map(itemKey));
    const kept = [];
    let pruned = 0;
    for (const item of current.items) {
      const ts = Number.isFinite(item.modifiedAt) ? item.modifiedAt : item.readAt;
      if (item.status === 'removed' && !referenced.has(itemKey(item)) && Number.isFinite(ts) && ts < cutoffMs) {
        pruned += 1;
      } else {
        kept.push(item);
      }
    }
    const next = { version: 1, items: kept, review: current.review };
    return A.validArchive(next) ? { ok: true, next: clone(next), pruned } : { ok: false, error: 'invalid_result' };
  }

  /** Voluntarily delete the candidate HC3 archive with explicit confirmation and rollback safety. */
  function deleteArchive(storage, archiveKey, confirmed) {
    if (confirmed !== true) return { ok: false, error: 'confirmation_required', rolledBack: false };
    return commitTransaction(storage, { archiveKey, next: undefined });
  }

  const api = {
    readArchive,
    commitTransaction,
    exportBackupEnvelope,
    restoreBackupEnvelope,
    civilWindow,
    projectWindowed,
    pruneTombstones,
    deleteArchive
  };

  root.ForjaHealthSessionStore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
