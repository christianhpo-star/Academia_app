/* FORJA LAB Muay Thai Round Timer (pure state helpers + compact UI). */
(function installMuayTimer(root) {
  'use strict';
  const PRESETS = Object.freeze([
    { id: '3x3', label: '3×3 min · 1m', rounds: 3, workSec: 180, restSec: 60 },
    { id: '5x2', label: '5×2 min · 1m', rounds: 5, workSec: 120, restSec: 60 },
    { id: '5x3', label: '5×3 min · 1m', rounds: 5, workSec: 180, restSec: 60 }
  ]);

  function presetById(id) {
    return PRESETS.find(p => p.id === id) || PRESETS[0];
  }

  function createState(presetId = '3x3') {
    const p = presetById(presetId);
    return {
      presetId: p.id,
      round: 1,
      totalRounds: p.rounds,
      phase: 'ready', // 'ready' | 'work' | 'rest' | 'done'
      remainingSec: p.workSec,
      running: false
    };
  }

  function tick(state) {
    if (!state || !state.running || state.phase === 'done') return state;
    const p = presetById(state.presetId);
    if (state.remainingSec > 1) {
      return { ...state, remainingSec: state.remainingSec - 1 };
    }
    if (state.phase === 'work') {
      if (state.round >= p.rounds) {
        return { ...state, phase: 'done', remainingSec: 0, running: false };
      }
      return { ...state, phase: 'rest', remainingSec: p.restSec };
    }
    if (state.phase === 'rest') {
      return { ...state, round: state.round + 1, phase: 'work', remainingSec: p.workSec };
    }
    return state;
  }

  function skip(state) {
    if(!['work','rest'].includes(state.phase))return state;
    const next=tick({...state,running:true,remainingSec:1});
    return {...next,running:state.running&&next.running};
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function renderFold(state, escFn) {
    const esc = escFn || (v => String(v ?? ''));
    const st = state || createState('3x3');
    const p = presetById(st.presetId);
    const totalPhase = st.phase === 'rest' ? p.restSec : p.workSec;
    const ratio = st.phase === 'done' ? 1 : Math.max(0, Math.min(1, st.remainingSec / Math.max(1, totalPhase)));
    const offset = (97.4 * (1 - ratio)).toFixed(1);
    const phaseLabel = st.phase === 'work' ? `Round ${st.round}/${p.rounds}` :
      st.phase === 'rest' ? `Intervalo · próx. R${st.round + 1}` :
      st.phase === 'done' ? 'Treino de rounds concluído' : `Pronto · ${p.rounds} rounds`;

    const clockIcon = '<span class="muay-round-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8" fill="currentColor" fill-opacity="0.22"/><path d="M12 9.5v3.5l2.5 1.5"/><path d="M9.5 2.5h5"/><path d="M12 2.5V5"/></svg></span>';
    const compactSub = st.phase === 'work' ? `Round ${st.round}/${p.rounds}` :
      st.phase === 'rest' ? `Pausa · próx. R${st.round + 1}` :
      st.phase === 'done' ? 'Concluído' : `${p.rounds}×${Math.round(p.workSec / 60)}m · ${Math.round(p.restSec / 60)}m`;
    return `<details class="card muay-round-fold" ${st.running || st.phase !== 'ready' ? 'open' : ''}>
      <summary>${clockIcon}<span class="muay-round-copy"><strong>Rounds</strong><small>${esc(compactSub)}</small></span><span class="muay-round-pill-clock">${formatClock(st.remainingSec)}</span></summary>
      <div class="muay-round-body ${st.phase === 'rest' ? 'is-rest' : st.phase === 'work' ? 'is-work' : ''}">

        <div class="muay-round-presets" role="group" aria-label="Formato de rounds">
          ${PRESETS.map(item => `<button type="button" class="secondary small-button ${item.id === p.id ? 'is-selected' : ''}" data-action="muay-timer-preset" data-preset="${esc(item.id)}" ${st.running ? 'disabled' : ''}>${esc(item.label)}</button>`).join('')}
        </div>
        <div class="muay-round-clock-row">
          <div class="focus-rest-copy">
            <svg class="focus-rest-ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="focus-rest-track" cx="18" cy="18" r="15.5"/><circle class="focus-rest-progress" style="stroke-dashoffset:${offset}" cx="18" cy="18" r="15.5"/></svg>
            <div><span class="tiny muted" role="status">${esc(phaseLabel)}</span><strong id="muay-round-clock" class="big-number">${formatClock(st.remainingSec)}</strong></div>
          </div>
          <div class="btnrow">
            <button type="button" class="primary small-button" data-action="muay-timer-toggle">${st.running ? 'Pausar' : st.phase === 'done' ? 'Reiniciar' : 'Iniciar'}</button>
            <button type="button" class="ghost small-button" data-action="muay-timer-reset">Zerar</button>
            <button type="button" class="secondary small-button" data-action="muay-timer-skip" ${['work','rest'].includes(st.phase)?'':'disabled'}>Pular fase</button>
          </div>
        </div>
      </div>
    </details>`;
  }

  const api = Object.freeze({ PRESETS, presetById, createState, tick, skip, formatClock, renderFold });
  root.ForjaMuayTimer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
