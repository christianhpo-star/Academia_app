/* FORJA LAB Personal / Coach UI — student-side invites & assigned plans (Firestore-backed). */
(function installCoachUI(root) {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderPanel(authSnap, coachState = {}) {
    if (!authSnap || !authSnap.configured || !authSnap.user) return '';
    const loading = Boolean(coachState.loading);
    const rels = Array.isArray(coachState.relationships) ? coachState.relationships : [];
    const plans = Array.isArray(coachState.assignedPlans) ? coachState.assignedPlans : [];
    const msg = coachState.feedback || '';
    const activeRel = rels.filter(r => r.status === 'pending' || r.status === 'active');
    const visiblePlans = plans.filter(p => p.status !== 'archived');

    return `<section class="card forja-coach-card mt-12" aria-label="Personal e fichas recebidas">
      <div class="row-between">
        <div>
          <span class="eyebrow">Personal / Coach</span>
          <h3 class="section-title">Acompanhamento e fichas</h3>
        </div>
        <button type="button" class="secondary small-button" data-action="coach-refresh" ${loading ? 'disabled' : ''}>${loading ? 'Buscando…' : 'Atualizar'}</button>
      </div>
      <p class="small muted mt-8 mb-0">Informe seu código de vínculo (<code>${esc(authSnap.user.uid)}</code>) ao seu treinador para receber convites e fichas diretamente no app.</p>
      ${msg ? `<p class="small mt-8 mb-0" role="status">${esc(msg)}</p>` : ''}
      ${activeRel.length ? `<ul class="mini-list mt-8">${activeRel.map(r => `<li><div><strong>Treinador ${esc(String(r.trainerUid || '').slice(0, 8))}…</strong><br><small class="muted">${r.status === 'pending' ? 'Convite pendente' : 'Vínculo ativo'}</small></div><div class="btnrow">${r.status === 'pending' ? `<button type="button" class="primary small-button" data-action="coach-accept-rel" data-id="${esc(r.id)}">Aceitar</button>` : ''}<button type="button" class="ghost small-button" data-action="coach-revoke-rel" data-id="${esc(r.id)}">${r.status === 'pending' ? 'Recusar' : 'Revogar'}</button></div></li>`).join('')}</ul>` :
        '<p class="tiny muted mt-8 mb-0">Nenhum vínculo ativo com treinador no momento.</p>'}
      ${visiblePlans.length ? `<div class="line"></div><strong class="small">Fichas recebidas</strong><ul class="mini-list mt-8">${visiblePlans.map(p => `<li><div><strong>${esc(p.title || 'Ficha enviada')}</strong><br><small class="muted">${Array.isArray(p.blocks) ? p.blocks.length + ' bloco(s)' : 'Plano'} · ${p.status === 'accepted' ? 'Aceita' : 'Nova'}</small></div><div class="btnrow">${p.status !== 'accepted' ? `<button type="button" class="primary small-button" data-action="coach-accept-plan" data-id="${esc(p.id)}">Aceitar</button>` : ''}<button type="button" class="ghost small-button" data-action="coach-archive-plan" data-id="${esc(p.id)}">Arquivar</button></div></li>`).join('')}</ul>` : ''}
    </section>`;
  }

  const api = Object.freeze({ renderPanel });
  root.ForjaCoachUI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
