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
    try { return await p.status(); } catch (_) { return { status: 'unavailable' }; }
  }

  async function requestPermission() {
    const p = plugin();
    if (!p || typeof p.requestPermission !== 'function') return { status: 'unavailable' };
    try { return await p.requestPermission(); } catch (_) { return { status: 'denied' }; }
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

  const api = { status, requestPermission, syncContextual };
  root.ForjaNotificationsBridge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
