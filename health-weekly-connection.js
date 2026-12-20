/* H1B.1: explicit foreground HC3 connection, without UI or storage activation.
 * The 1.0.2 native reader cannot attest complete coverage. Never mint a receipt. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const instant = x => Number.isSafeInteger(x) && x >= 0 && x <= 8640000000000000;
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const failure = status => ({ ok: false, status });
  const hasMethods = (x, names) => x && names.every(k => typeof x[k] === 'function');

  function permissionOf(response) {
    if (response?.status === 'available' && response.exercise === true) return 'granted';
    if (response?.status === 'available' && response.exercise === false || response?.status === 'denied') return 'denied';
    return response?.status === 'unavailable' ? 'unavailable' : 'unknown';
  }

  // Only the bounded, foreground, upsert-only HC3 reader is supported here.
  // Domain validation, duplicate handling and persistence remain the runtime's job.
  function validRead(batch, start, end) {
    if (!obj(batch) || batch.status !== 'ok' || !instant(start) || !instant(end) || start > end ||
        !instant(batch.readAt) || !instant(batch.windowStart) || !instant(batch.windowEnd) ||
        batch.readAt !== batch.windowEnd || batch.readAt < start || batch.readAt > end ||
        batch.windowStart >= batch.windowEnd || batch.windowEnd - batch.windowStart > 29 * DAY ||
        !Array.isArray(batch.events) || batch.events.length > 500 ||
        Object.keys(batch.events).length !== batch.events.length) return false;
    return batch.events.every(e => obj(e) && e.op === 'upsert');
  }

  function createConnection({ bridge, runtime, readArchive, weekly, now = Date.now,
      timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone, allowed } = {}) {
    if (!hasMethods(runtime, ['importBatch']) || !hasMethods(weekly, ['summarize']) ||
        typeof readArchive !== 'function' || typeof now !== 'function' ||
        typeof timezone !== 'function' || typeof allowed !== 'function') {
      throw new Error('connection_dependencies_required');
    }
    let busy = false, epoch = 0, recovery = false;
    const ready = hasMethods(bridge, ['status', 'connect', 'readSessions']);
    const permittedScope = () => allowed() === true;
    const invalidate = () => { epoch++; };
    const guard = token => token === epoch && permittedScope();
    const status = async () => ready ? permissionOf(await bridge.status()) : 'unavailable';

    async function run(action) {
      if (busy) return failure('busy');
      if (recovery) return failure('recovery_required');
      busy = true;
      const token = epoch;
      try {
        if (!guard(token)) return failure('blocked');
        return await action(token);
      } catch (_) { return failure('error'); }
      finally { busy = false; }
    }
    async function checkPermission() {
      return run(async token => {
        const p = await status();
        return guard(token) ? { ok: p === 'granted', status: p } : failure('interrupted');
      });
    }
    async function connect(confirmed) {
      if (confirmed !== true) return failure('confirmation_required');
      return run(async token => {
        if (!ready) return failure('unavailable');
        let p = await status();
        if (!guard(token)) return failure('interrupted');
        if (p === 'granted') return { ok: true, status: p };
        if (p !== 'denied') return failure(p);
        const response = await bridge.connect();
        if (!guard(token)) return failure('interrupted');
        p = permissionOf(response);
        if (p !== 'granted') return failure(p);
        p = await status();
        return guard(token) ? { ok: p === 'granted', status: p } : failure('interrupted');
      });
    }
    async function sync(confirmed) {
      if (confirmed !== true) return failure('confirmation_required');
      return run(async token => {
        let p = await status();
        if (!guard(token)) return failure('interrupted');
        if (p !== 'granted') return failure(p);
        // No permission prompt or implicit read on status/summary/initialization.
        const started = now(), zone = timezone();
        if (!instant(started) || typeof zone !== 'string' || !zone) return failure('invalid_clock');
        const batch = await bridge.readSessions();
        if (!guard(token)) return failure('interrupted');
        if (batch?.status !== 'ok') return failure(['denied','unavailable','partial','busy'].includes(batch?.status) ? batch.status : 'read_error');
        p = await status();
        if (!guard(token)) return failure('interrupted');
        if (p !== 'granted') return failure(p);
        if (zone !== timezone() || !validRead(batch, started, now())) return failure('invalid_read');
        // The host must supply one exclusive runtime/writer, not a new instance per render.
        let result;
        try { result = await runtime.importBatch(batch, true); }
        catch (_) { recovery = true; return failure('recovery_required'); }
        if (result?.ok !== true || result.status !== 'ok') {
          if (result?.rolledBack === false) recovery = true;
          return failure(recovery ? 'recovery_required' : 'import_failed');
        }
        // Verify the result against the actual stored snapshot. Never repair it here.
        let stored;
        try { stored = readArchive();
          if (stored?.ok !== true || JSON.stringify(stored.archive) !== JSON.stringify(result.archive)) throw new Error('snapshot_mismatch');
        } catch (_) { recovery = true; return failure('recovery_required'); }
        // Revocation/interruption after commit cannot undo a legitimate transaction.
        // Do not expose data, and never claim an exhaustive reading or zero training.
        if (!guard(token)) return failure('interrupted');
        p = await status();
        if (!guard(token)) return failure('interrupted');
        if (p !== 'granted') return failure(p);
        return { ok: true, status: 'observed', readAt: batch.readAt, coverage: 'unknown', received: batch.events.length };
      });
    }
    async function getWeekly(anchorDay) {
      return run(async token => {
        const p = await status();
        if (!guard(token)) return failure('interrupted');
        if (p !== 'granted') return failure(p);
        const stored = readArchive();
        if (stored?.ok !== true) return failure('archive_unavailable');
        // The current native API drops records at boundaries, can omit invalid
        // identities and has no deletion/completeness proof. No trusted receipt.
        const summary = weekly.summarize({ archive: stored.archive, anchorDay, now: now(), permission: 'granted' });
        if (!guard(token)) return failure('interrupted');
        return { ok: true, status: 'observed', summary };
      });
    }
    return Object.freeze({ checkPermission, connect, sync, getWeekly, invalidate });
  }
  const api = Object.freeze({ createConnection, permissionOf, validRead });
  root.ForjaHealthWeeklyConnection = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
