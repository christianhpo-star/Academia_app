/* FORJA LAB Personal / Coach UI — student-side invites & assigned plans (Firestore-backed). */
(function installCoachUI(root) {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function loadPanel(adapter,uid) {
    const role=await adapter.readAccountRole(uid).catch(()=>null);
    const [relationships,assignedPlans,trainerRelationships]=await Promise.all([
      adapter.listStudentRelationships(uid),
      adapter.listAssignedPlans(uid),
      role==='trainer'?adapter.listTrainerRelationships(uid):[]
    ]);
    return {uid,role,relationships,assignedPlans,trainerRelationships};
  }

  function renderPanel(authSnap, coachState = {},today='') {
    if (!authSnap || !authSnap.configured || !authSnap.user) return '';
    if (!coachState || coachState.uid!==authSnap.user.uid) coachState={};
    const loading = Boolean(coachState.loading);
    const rels = Array.isArray(coachState.relationships) ? coachState.relationships : [];
    const trainerRels = Array.isArray(coachState.trainerRelationships) ? coachState.trainerRelationships : [];
    const plans = Array.isArray(coachState.assignedPlans) ? coachState.assignedPlans : [];
    const msg = coachState.feedback || '';
    const activeRel = rels.filter(r => r.status === 'pending' || r.status === 'active');
    const visiblePlans = plans.filter(p => p.status !== 'archived');
    const managedStudents = trainerRels.filter(r => r.status === 'pending' || r.status === 'active');
    const activeStudents = managedStudents.filter(r => r.status === 'active');

    return `<section class="card forja-coach-card mt-12" aria-label="Personal e fichas recebidas">
      <div class="row-between">
        <div class="forja-coach-head">
          <span class="ui-pair-ico" style="--ui-ico-sz:32px" aria-hidden="true"><img class="ui-ico-dark" src="./assets/brand/ui-personal-coach-dark.webp" alt="" width="32" height="32" loading="lazy" decoding="async"><img class="ui-ico-light" src="./assets/brand/ui-personal-coach-light.webp" alt="" width="32" height="32" loading="lazy" decoding="async"></span>
          <div>
            <span class="eyebrow">Personal / Coach</span>
            <h3 class="section-title">Acompanhamento e fichas</h3>
          </div>
        </div>
        <button type="button" class="secondary small-button" data-action="coach-refresh" ${loading ? 'disabled' : ''}>${loading ? 'Buscando…' : 'Atualizar'}</button>
      </div>
      <p class="small muted mt-8 mb-0">Informe seu código de vínculo (<code>${esc(authSnap.user.uid)}</code>) ao seu treinador para receber convites e fichas diretamente no app.</p>
      ${msg ? `<p class="small mt-8 mb-0" role="status">${esc(msg)}</p>` : ''}
      ${activeRel.length ? `<ul class="mini-list mt-8">${activeRel.map(r => `<li><div><strong>Treinador ${esc(String(r.trainerUid || '').slice(0, 8))}…</strong><br><small class="muted">${r.status === 'pending' ? 'Convite pendente' : 'Vínculo ativo'}</small></div><div class="btnrow">${r.status === 'pending' ? `<button type="button" class="primary small-button" data-action="coach-accept-rel" data-id="${esc(r.id)}">Aceitar</button>` : ''}<button type="button" class="ghost small-button" data-action="coach-revoke-rel" data-id="${esc(r.id)}">${r.status === 'pending' ? 'Recusar' : 'Revogar'}</button></div></li>`).join('')}</ul>` :
        '<div class="forja-empty-inline mt-8">'+(globalThis.ForjaHero?.badge('convite','forja-empty-mascot-sm',40)??'<img class="forja-empty-mascot-sm" src="./assets/brand/forja-mascote-convite.webp" alt="" width="40" height="40" loading="lazy" decoding="async">')+'<div><strong>Sem treinador vinculado</strong><span class="tiny muted">Compartilhe seu código acima para receber fichas.</span></div></div>'}
      ${visiblePlans.length ? `<div class="line"></div><strong class="small">Fichas recebidas</strong><ul class="mini-list mt-8">${visiblePlans.map(p => `<li><div><strong>${esc(p.title || 'Ficha enviada')}</strong><br><small class="muted">${Array.isArray(p.blocks) ? p.blocks.length + ' bloco(s)' : 'Plano'} · ${p.status === 'accepted' ? 'Recebida · ficha atual preservada' : 'Nova'}</small></div><div class="btnrow">${p.status !== 'accepted' ? `<button type="button" class="primary small-button" data-action="coach-accept-plan" data-id="${esc(p.id)}">Revisar recebimento</button>` : `<div class="coach-apply"><label>Usar até<input type="date" min="${esc(today)}" value="${esc(today)}" required></label><button type="button" class="secondary" data-action="coach-apply" data-id="${esc(p.id)}">Revisar e aplicar</button></div>`}<button type="button" class="ghost small-button" data-action="coach-archive-plan" data-id="${esc(p.id)}">Arquivar</button></div></li>`).join('')}</ul>` : ''}
      ${coachState.role==='trainer' ? `<details class="hc-subfold mt-12">
        <summary>Área do Personal / Treinador (${managedStudents.length})</summary>
        <div class="mt-8">
          <div class="field"><label for="coach-student-uid">Código de vínculo do aluno</label><input id="coach-student-uid" type="text" placeholder="Cole o UID do aluno" autocomplete="off"></div>
          <button type="button" class="secondary small-button mt-8" data-action="coach-invite-student" ${loading ? 'disabled' : ''}>Enviar convite ao aluno</button>
          ${managedStudents.length ? `<ul class="mini-list mt-8">${managedStudents.map(r => `<li><div><strong>Aluno ${esc(String(r.studentUid || '').slice(0, 8))}…</strong><br><small class="muted">${r.status === 'pending' ? 'Aguardando aceite' : 'Ativo'}</small></div><button type="button" class="ghost small-button" data-action="coach-revoke-rel" data-id="${esc(r.id)}">Encerrar</button></li>`).join('')}</ul>` : ''}
          ${activeStudents.length ? `<div class="line"></div><div class="field"><label for="coach-target-student">Enviar sequência de exercícios para</label><select id="coach-target-student">${activeStudents.map(r => `<option value="${esc(r.studentUid)}">Aluno ${esc(String(r.studentUid).slice(0, 8))}…</option>`).join('')}</select></div><div class="field mt-8"><label for="coach-plan-title">Nome da ficha</label><input id="coach-plan-title" type="text" value="Ficha FORJA LAB" maxlength="120"></div><button type="button" class="primary small-button mt-8" data-action="coach-send-plan" ${loading ? 'disabled' : ''}>Revisar e enviar</button>` : ''}
        </div>
      </details>` : `<p class="small muted mt-12" role="status">${loading || !coachState.uid
        ? 'Verificando perfil…'
        : coachState.role==='student'
          ? 'Conta de aluno. Para atuar como Personal, solicite a habilitação ao administrador.'
          : coachState.role==='admin'
            ? 'A área do Personal exige um perfil de treinador.'
            : 'Não foi possível confirmar seu perfil. Toque em Atualizar para tentar novamente.'}</p>`}
    </section>`;
  }

  const api = Object.freeze({ renderPanel, loadPanel });
  root.ForjaCoachUI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
