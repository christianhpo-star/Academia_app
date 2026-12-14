/* CP4: functional UI adapter for HC3 session reconciliation (Início) and
 * consultive adaptive questionnaire/prescription/alternatives (Treinos).
 * Never auto-applies changes to plans, loads, goals or existing storage keys. */
(function (root) {
  'use strict';

  const uiState = {
    open: false,
    goal: 'hypertrophy',
    experience: 'months',
    days: 4,
    minutes: 60,
    location: 'gym',
    comparedId: null,
    preservedNotice: false
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function storageAdapter() {
    try {
      const ls = root.localStorage;
      if (!ls) return null;
      return {
        get: k => ls.getItem(k),
        set: (k, v) => ls.setItem(k, v),
        remove: k => ls.removeItem(k)
      };
    } catch (_) {
      return null;
    }
  }

  function runtimeFor(CARDIO) {
    const R = root.ForjaHealthSessionRuntime;
    const store = storageAdapter();
    if (!R || !store || !CARDIO) return null;
    return R.createRuntime({ storage: store, draftKey: 'forja_draft', legacyKey: 'forja_state', CARDIO });
  }

  function civilToday(todayStr) {
    const S = root.ForjaHealthSessionStore;
    return S ? S.civilWindow(todayStr, 27) : { fromDay: todayStr, toDay: todayStr };
  }

  function renderHomePending(state, todayStr) {
    const CARDIO = root.ForjaCardio;
    const rt = runtimeFor(CARDIO);
    if (!rt) return '';
    const win = civilToday(todayStr);
    const proj = rt.getProjection(state, win);
    if (!proj || !proj.ok || !proj.review || !Array.isArray(proj.review.decisions) || !proj.review.decisions.length) {
      return '';
    }
    const d = proj.review.decisions[0];
    const localOpt = (proj.projection.locals || [])[0];
    return `<section class="callout home-pending cp4-hc3-card" aria-label="Conciliação Health Connect">
      <div><strong>Sessão Health Connect pendente</strong>
      <p>${esc(d.kind || 'treino')} · revisão sem alterar séries ou kcal do PAL.</p></div>
      <div class="cp4-actions">
        ${localOpt ? `<button type="button" class="primary small-button" data-cp4-action="hc3-link" data-key="${esc(d.key)}" data-token="${esc(d.token)}" data-local="${esc(localOpt.id)}">Vincular</button>` : ''}
        <button type="button" class="secondary small-button" data-cp4-action="hc3-ignore" data-key="${esc(d.key)}" data-token="${esc(d.token)}">Ignorar</button>
      </div>
    </section>`;
  }

  function buildInput(state) {
    const activeIds = (state && Array.isArray(state.exercises) ? state.exercises : [])
      .filter(x => x && x.active && typeof x.id === 'string')
      .map(x => x.id);
    return {
      adult: 'adult',
      safety: 'clear',
      readiness: 'ready',
      trend: 'consistent',
      goal: uiState.goal,
      experience: uiState.experience,
      continuity: 'regular',
      technique: uiState.experience === 'starting' ? 'learning' : 'adequate',
      concurrent: 'none',
      days: Number(uiState.days) || 4,
      minutes: Number(uiState.minutes) || 60,
      availableIds: activeIds,
      excludeIds: []
    };
  }

  function registerSnapshot() {
    const E = root.ForjaEvidence;
    const entries = E && Array.isArray(E.entries) ? E.entries : [
      { id: 'currier-2026-acsm' },
      { id: 'pelland-2026-dose' },
      { id: 'currier-2023-prescription' },
      { id: 'naddafha-2026-recomposition' },
      { id: 'longland-2016-protein' },
      { id: 'murphy-2022-deficit' },
      { id: 'lopez-2022-fat-loss' },
      { id: 'who-2020' }
    ];
    return { entries };
  }

  function renderPlansAssistant(state, currentPlan) {
    const CP3 = root.ForjaConsultivePrescription;
    const input = buildInput(state);
    const rx = CP3 ? CP3.prescribe(input, null, registerSnapshot(), state?.sessions) : null;
    const activeExercises = (state?.exercises || []).filter(x => x && x.active && x.group === currentPlan?.id).slice(0, 4);
    const heu = rx && rx.heuristic;
    const ev = rx && rx.evidence;

    return `<details class="plan-exercises cp4-assistant" id="cp4-assistant" ${uiState.open ? 'open' : ''}>
      <summary data-cp4-action="toggle-open"><span>Assistente consultivo (CP3/CP4)</span><small>Sem autoaplicar · preserva ficha atual</small></summary>
      <div class="cp4-body">
        <div class="cp4-grid">
          <label>Objetivo
            <select data-cp4-field="goal">
              <option value="hypertrophy" ${uiState.goal === 'hypertrophy' ? 'selected' : ''}>Hipertrofia</option>
              <option value="strength" ${uiState.goal === 'strength' ? 'selected' : ''}>Força</option>
              <option value="recomposition" ${uiState.goal === 'recomposition' ? 'selected' : ''}>Recomposição</option>
              <option value="fat_loss" ${uiState.goal === 'fat_loss' ? 'selected' : ''}>Emagrecimento</option>
              <option value="maintenance" ${uiState.goal === 'maintenance' ? 'selected' : ''}>Manutenção</option>
            </select>
          </label>
          <label>Experiência
            <select data-cp4-field="experience">
              <option value="starting" ${uiState.experience === 'starting' ? 'selected' : ''}>Iniciante</option>
              <option value="months" ${uiState.experience === 'months' ? 'selected' : ''}>Intermediário (meses)</option>
              <option value="years" ${uiState.experience === 'years' ? 'selected' : ''}>Avançado (anos)</option>
            </select>
          </label>
          <label>Dias/sem
            <select data-cp4-field="days">
              <option value="2" ${uiState.days === 2 ? 'selected' : ''}>2</option>
              <option value="3" ${uiState.days === 3 ? 'selected' : ''}>3</option>
              <option value="4" ${uiState.days === 4 ? 'selected' : ''}>4</option>
              <option value="5" ${uiState.days === 5 ? 'selected' : ''}>5</option>
            </select>
          </label>
          <label>Minutos
            <select data-cp4-field="minutes">
              <option value="45" ${uiState.minutes === 45 ? 'selected' : ''}>45</option>
              <option value="60" ${uiState.minutes === 60 ? 'selected' : ''}>60</option>
              <option value="75" ${uiState.minutes === 75 ? 'selected' : ''}>75</option>
            </select>
          </label>
        </div>
        ${heu ? `<div class="cp4-dose">
          <span class="cp4-tag cp4-tag--ev">Evidência: ${esc(ev.refIds.join(', '))}</span>
          <span class="cp4-tag cp4-tag--heu">Heurística: ${heu.weeklySetsPerMuscle[0]}–${heu.weeklySetsPerMuscle[1]} séries/músculo/sem · ${heu.reps[0]}–${heu.reps[1]} reps · RIR ${heu.rir[0]}–${heu.rir[1]} · ${heu.restSec[0]}–${heu.restSec[1]}s</span>
          <p class="small muted">Histórico executado: ${rx.historySummary.executedSets === null ? 'não informado' : rx.historySummary.executedSets + ' séries'}. Metas e fichas atuais preservadas.</p>
        </div>` : ''}
        <div class="cp4-compare">
          <strong>Comparar alternativas (${esc(currentPlan?.title || 'Bloco')})</strong>
          ${activeExercises.map(ex => `<div class="cp4-alt-row">
            <span>${esc(ex.name)} (${ex.sets}×${ex.low}–${ex.high})</span>
            <button type="button" class="button-inline" data-cp4-action="compare-ex" data-ex="${esc(ex.id)}">${uiState.comparedId === ex.id ? 'Ocultar' : 'Comparar'}</button>
          </div>${uiState.comparedId === ex.id ? `<p class="small muted">Alternativas preservam grupo muscular e não aplicam carga automaticamente.</p>` : ''}`).join('')}
        </div>
        <div class="cp4-footer-actions">
          <button type="button" class="secondary full" data-cp4-action="preserve-plan">Preservar ficha atual (somente consulta)</button>
          ${uiState.preservedNotice ? `<p class="small">Ficha e metas atuais mantidas sem alteração.</p>` : ''}
        </div>
      </div>
    </details>`;
  }

  function handleAction(btn, state, todayStr, render, notify) {
    const action = btn.dataset.cp4Action;
    if (!action) return false;
    if (action === 'toggle-open') {
      uiState.open = !uiState.open;
      return false; // allow native <details> toggle
    }
    if (action === 'compare-ex') {
      const id = btn.dataset.ex || null;
      uiState.comparedId = uiState.comparedId === id ? null : id;
      render();
      return true;
    }
    if (action === 'preserve-plan') {
      uiState.preservedNotice = true;
      if (typeof notify === 'function') notify('Ficha e metas atuais preservadas.');
      render();
      return true;
    }
    if (action === 'hc3-link' || action === 'hc3-ignore') {
      const rt = runtimeFor(root.ForjaCardio);
      if (!rt) return true;
      const win = civilToday(todayStr);
      const cmd = {
        key: btn.dataset.key,
        token: btn.dataset.token,
        action: action === 'hc3-link' ? 'link' : 'ignore',
        localId: btn.dataset.local || undefined,
        confirmed: true
      };
      Promise.resolve(rt.applyReview(state, win, cmd)).then(res => {
        if (typeof notify === 'function') notify(res && res.ok ? 'Conciliação salva.' : 'Não foi possível conciliar.');
        render();
      });
      return true;
    }
    return false;
  }

  function handleFieldChange(el, render) {
    const field = el.dataset.cp4Field;
    if (!field) return false;
    if (field === 'goal' || field === 'experience') uiState[field] = el.value;
    else if (field === 'days' || field === 'minutes') uiState[field] = Number(el.value);
    uiState.open = true;
    render();
    return true;
  }

  const api = { uiState, buildInput, renderHomePending, renderPlansAssistant, handleAction, handleFieldChange };
  root.ForjaConsultiveUI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
