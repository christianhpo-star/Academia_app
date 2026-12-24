/* FORJA Account & Cloud Sync UI — mobile-first, offline-safe. */
(function(root){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusLabels={
    unconfigured:'Nuvem aguardando configuração do Firebase',
    signed_out:'Conecte sua conta para salvar na nuvem',
    syncing:'Sincronizando com a nuvem…',
    synced:'Sincronizado na nuvem',
    offline:'Offline · alterações salvas no aparelho',
    error:'Não foi possível sincronizar agora'
  };

  function renderPanel(snap){
    const s=snap||{status:'unconfigured',user:null,lastError:'',lastSyncAt:null,configured:false};
    const label=statusLabels[s.status]||statusLabels.unconfigured;
    const when=s.lastSyncAt?new Date(s.lastSyncAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
    if(!s.configured){
      return `<section class="card" aria-label="Conta e nuvem"><p class="small muted">${esc(label)}. Seus dados continuam salvos localmente neste aparelho.</p></section>`;
    }
    if(!s.user){
      return `<section class="card" aria-label="Conta e nuvem">
        <p class="small muted mb-8">${esc(label)}</p>
        <button type="button" class="primary full mb-8" data-action="cloud-google">Entrar com Google</button>
        <form id="cloud-email-form" class="mt-8">
          <div class="field"><label for="cloud-email">E-mail</label><input id="cloud-email" name="email" type="email" autocomplete="email" required /></div>
          <div class="field mt-8"><label for="cloud-password">Senha</label><input id="cloud-password" name="password" type="password" autocomplete="current-password" minlength="6" required /></div>
          <div class="btnrow mt-12">
            <button type="submit" class="secondary">Entrar com e-mail</button>
            <button type="button" class="ghost" data-action="cloud-signup">Criar conta</button>
          </div>
        </form>
      </section>`;
    }
    return `<section class="card" aria-label="Conta e nuvem">
      <p class="small"><strong>${esc(s.user.displayName||s.user.email||'Conta conectada')}</strong>${s.user.email&&s.user.displayName?'<br><span class="muted">'+esc(s.user.email)+'</span>':''}</p>
      <p class="small muted mt-8" role="status">${esc(label)}${when?' · '+esc(when):''}</p>
      ${s.lastError?`<p class="tiny muted mt-8">${esc(s.lastError)}</p>`:''}
      <div class="btnrow mt-12">
        <button type="button" class="primary" data-action="cloud-sync">Sincronizar agora</button>
        <button type="button" class="ghost" data-action="cloud-signout">Sair</button>
      </div>
    </section>`;
  }

  function renderHomeBanner(snap){
    if(!snap||!snap.configured||snap.user)return '';
    return `<section class="card mb-12" aria-label="Entrar na nuvem" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px">
      <div style="min-width:0"><strong style="font-size:13px">FORJA LAB Online</strong><p class="tiny muted mb-0">Entre para sincronizar seus treinos e dieta na nuvem.</p></div>
      <button type="button" class="primary small-button" style="flex:none" data-action="cloud-open-settings">Entrar</button>
    </section>`;
  }

  const api={renderPanel,renderHomeBanner,statusLabels};
  root.ForjaAuthUI=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
