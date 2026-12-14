/* HC3 native bridge wrapper: READ_EXERCISE only, fail-closed outside Capacitor. */
(function (root) {
  'use strict';

  function plugin() {
    return root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.ForjaHealthSessions;
  }

  async function status() {
    const p = plugin();
    if (!p || typeof p.status !== 'function') return { status: 'unavailable', exercise: false };
    return p.status();
  }

  async function connect() {
    const p = plugin();
    if (!p || typeof p.connect !== 'function') return { status: 'unavailable', exercise: false };
    return p.connect();
  }

  async function readSessions() {
    const p = plugin();
    if (!p || typeof p.readSessions !== 'function') return { status: 'unavailable' };
    return p.readSessions();
  }

  const api = { status, connect, readSessions };
  root.ForjaHealthSessionsBridge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
