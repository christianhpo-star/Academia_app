/* FORJA LAB Account & Cloud Sync UI — mobile-first, dark/wine identity. */
(function(root){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusLabels={
    unconfigured:'Nuvem aguardando configuração do Firebase',
    signed_out:'Entre para sincronizar seus treinos e dieta entre aparelhos',
    syncing:'Sincronizando com a nuvem…',
    synced:'Sincronizado na nuvem',
    offline:'Offline · alterações salvas no aparelho',
    error:'Não foi possível sincronizar agora'
  };
  const GOOGLE_SVG='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.5 14.5 2.5 12 2.5A9.5 9.5 0 0 0 2.5 12 9.5 9.5 0 0 0 12 21.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12Z"/></svg>';
  const BRAND_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="38" height="38" aria-hidden="true"><rect width="128" height="128" rx="27" fill="#A61E22"/><g fill="#F3EDE3"><path d="M43.4 33.5H86.7L75.4 46.6H54.6L50.3 56.9H66.1L55.6 69H45.5L37.3 89.1H22.6Z"/><path d="M62.6 81.8L82.4 61.7H72.8L85 49.2H101.6V65.7L89.3 78.4V68.1L73.5 84.4Z"/></g></svg>';
  const CLOUD_SVG='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>';

  function renderPanel(snap,opts={}){
    const s=snap||{status:'unconfigured',user:null,lastError:'',lastSyncAt:null,configured:false};
    const mode=opts.mode==='signup'?'signup':'signin';
    const feedback=opts.feedback||'';
    const label=statusLabels[s.status]||statusLabels.unconfigured;
    const when=s.lastSyncAt?new Date(s.lastSyncAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
    if(!s.configured){
      return `<section class="card forja-auth-card" aria-label="Conta e nuvem"><p class="small muted mb-0">${esc(label)}. Seus dados continuam salvos localmente neste aparelho.</p></section>`;
    }
    if(!s.user){
      const isSignup=mode==='signup';
      return `<section class="card forja-auth-card" aria-label="Conta e nuvem">
        <div class="forja-auth-hero">
          ${globalThis.ForjaHero?.badge('convite','auth-mascot-badge',48)??'<img class="auth-mascot-badge" src="./assets/brand/forja-mascote-convite.webp" alt="" width="48" height="48" loading="lazy" decoding="async"/>'}
          <div>
            <strong class="forja-auth-title">FORJA LAB</strong>
            <p class="small muted mb-0">${esc(label)}</p>
          </div>
        </div>
        <ul class="forja-auth-perks" aria-label="Benefícios da conta">
          <li>Nuvem Web e Android</li>
          <li>Backup automático</li>
          <li>Offline preservado</li>
        </ul>
        <button type="button" class="forja-google-btn" data-action="cloud-google">${GOOGLE_SVG}<span>Continuar com Google</span></button>
        <div class="forja-auth-divider" aria-hidden="true"><span>ou com e-mail</span></div>
        <div class="forja-auth-tabs" role="tablist" aria-label="Modo de acesso">
          <button type="button" role="tab" aria-selected="${!isSignup}" class="${!isSignup?'is-active':''}" data-action="cloud-mode" data-mode="signin">Entrar</button>
          <button type="button" role="tab" aria-selected="${isSignup}" class="${isSignup?'is-active':''}" data-action="cloud-mode" data-mode="signup">Criar conta</button>
        </div>
        <form id="cloud-email-form" data-cloud-mode="${mode}" class="forja-auth-form">
          ${isSignup?'<div class="field"><label for="cloud-name">Seu nome</label><input id="cloud-name" name="displayName" type="text" autocomplete="name" maxlength="80" placeholder="Como prefere ser chamado" required /></div>':''}
          <div class="field"><label for="cloud-email">E-mail</label><input id="cloud-email" name="email" type="email" autocomplete="email" placeholder="voce@exemplo.com" required /></div>
          <div class="field"><label for="cloud-password">Senha</label><input id="cloud-password" name="password" type="password" autocomplete="${isSignup?'new-password':'current-password'}" minlength="6" placeholder="Mínimo de 6 caracteres" required /></div>
          ${feedback?`<p class="forja-auth-error" role="alert">${esc(feedback)}</p>`:''}
          <button type="submit" class="primary full mt-4">${isSignup?'Criar minha conta':'Entrar com e-mail'}</button>
        </form>
        <p class="tiny muted mt-12 mb-0">Seus treinos e dieta continuam funcionando offline. Dados locais anteriores ficam preservados neste aparelho e não são enviados automaticamente para outra conta.</p>
      </section>`;
    }
    const initials=String(s.user.displayName||s.user.email||'F').trim().charAt(0).toUpperCase();
    return `<section class="card forja-auth-card" aria-label="Conta e nuvem">
      <div class="forja-auth-user">
        <span class="forja-auth-avatar" aria-hidden="true">${esc(initials)}</span>
        <div style="min-width:0">
          <strong>${esc(s.user.displayName||s.user.email||'Conta conectada')}</strong>
          ${s.user.email&&s.user.displayName?'<small class="muted" style="display:block">'+esc(s.user.email)+'</small>':''}
        </div>
        <span class="pill ${s.status==='synced'?'green':s.status==='error'?'red':'amber'}">${s.status==='synced'?'Online':s.status==='offline'?'Offline':s.status==='syncing'?'Sincronizando':'Conectado'}</span>
      </div>
      <p class="small muted mt-12 mb-0" role="status">${esc(label)}${when?' · '+esc(when):''}</p>
      <div class="forja-uid-row mt-8"><p class="tiny muted mb-0">Código de vínculo (UID): <code class="forja-uid-code">${esc(s.user.uid)}</code></p><button type="button" class="secondary small-button forja-copy-uid-btn" data-action="cloud-copy-uid" data-uid="${esc(s.user.uid)}" aria-label="Copiar código de vínculo">Copiar</button></div>
      ${s.hasUnownedData?`<div class="callout warn small mt-8"><p class="mb-4">Há dados locais anteriores à autenticação preservados neste aparelho. Eles não foram enviados automaticamente.</p><button type="button" class="secondary small-button" data-action="cloud-import-unowned">Associar dados locais a esta conta</button></div>`:''}
      ${s.hasPendingHealth?`<div class="callout warn small mt-8"><p class="mb-4">Há registros locais de saúde aguardando sua decisão. Eles permanecem neste aparelho e não vão para a nuvem.</p><button type="button" class="secondary small-button" data-action="cloud-health-consent">Decidir sobre registros de saúde</button></div>`:''}
      ${s.lastError?`<p class="forja-auth-error mt-8" role="alert">${esc(s.lastError)}</p>`:''}
      <div class="btnrow mt-12">
        <button type="button" class="primary" data-action="cloud-sync">Sincronizar agora</button>
        <button type="button" class="ghost" data-action="cloud-signout">Sair</button>
      </div>
    </section>`;
  }

  function renderHomeBanner(snap){
    if(!snap||!snap.configured||snap.user)return '';
    return `<button type="button" class="forja-home-cloud-banner" data-action="cloud-open-settings" aria-label="Entrar na conta FORJA LAB">
      <span class="forja-home-cloud-icon">${CLOUD_SVG}</span>
      <span class="forja-home-cloud-copy"><strong>Conectar conta FORJA LAB</strong><small>Sincronize seus treinos e dieta na nuvem</small></span>
      <span class="forja-plus-badge" aria-hidden="true">›</span>
    </button>`;
  }

  const api={renderPanel,renderHomeBanner,statusLabels};
  root.ForjaAuthUI=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
