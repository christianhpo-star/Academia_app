/* FORJA HC1: local, read-only steps. No prompt during automatic refresh. */
(function(root){
  'use strict';
  function createHealth(plugin,activity){
    let host=null,busy=false,status='checking',conflicts=[],lastAttempt=0,batchDay=null,lastRead=null;
    const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const fmt=n=>new Intl.NumberFormat('pt-BR').format(n);
    const dateBR=s=>s.split('-').reverse().join('/');
    const labels={checking:'Verificando conexão',syncing:'Sincronizando passos…',denied:'Permissão necessária',unavailable:'Health Connect indisponível',ok:'Health Connect conectado',empty:'Sem dados disponíveis na leitura',error:'Sincronização não concluída'};
    function attach(h){host=h;return api;}
    function update(){host?.onUpdate?.();}
    async function refresh({interactive=false,force=false}={}){
      if(!host||host.blocked()||busy)return false;
      const day=host.today(),now=Date.now();
      if(!force&&batchDay===day&&now-lastAttempt<60000)return false;
      if(!plugin){status='unavailable';update();return false;}
      busy=true;status='syncing';conflicts=[];lastAttempt=now;batchDay=day;update();
      try{
        if(interactive){const consent=await plugin.connect();if(consent?.status!=='granted'){status=consent?.status==='unavailable'?'unavailable':'denied';return false;}}
        const batch=await plugin.readSteps();
        if(host.blocked()||host.today()!==day){status='error';return false;}
        if(batch?.status!=='ok'){status=['denied','unavailable'].includes(batch?.status)?batch.status:'error';return false;}
        const current=host.getRows(),result=activity.syncHealthSteps(current,batch,day);
        if(result.error){status='error';return false;}
        if(JSON.stringify(current||[])!==JSON.stringify(result.items)&&!host.commit(result.items)){status='error';return false;}
        conflicts=result.conflicts;lastRead=batch.rows.some(row=>row.date===day)?day:null;
        status=result.received?'ok':'empty';return true;
      }catch(_){status='error';return false;}
      finally{busy=false;update();}
    }
    async function choose(date){
      if(!host||busy||status!=='ok'||host.blocked()||batchDay!==host.today())return false;
      const conflict=conflicts.find(x=>x.date===date);if(!conflict)return false;
      // Recheck permission before adopting a previously read, conflicting total.
      busy=true;
      try{
        if((await plugin.status())?.status!=='granted'){status='denied';conflicts=[];return false;}
        if(host.blocked()||batchDay!==host.today())return false;
        const result=activity.chooseHealthStep(host.getRows(),conflict);
        if(result.error||!host.commit(result.items)){status='error';return false;}
        conflicts=conflicts.filter(x=>x.date!==date);return true;
      }catch(_){status='error';return false;}
      finally{busy=false;update();}
    }
    function content(kind){
      const day=host?.today(),rows=host?.getRows()||[],current=rows.find(r=>r.date===day);
      const last=rows.filter(r=>r.source==='health-connect').map(r=>r.syncedAt).sort().at(-1);
      const count=current?fmt(current.steps)+' passos':'Sem registro hoje';
      const detail=current?.source==='health-connect'?(lastRead===day&&status==='ok'?'Total parcial de hoje':'Último total salvo · pode estar desatualizado'):current?'Registro manual preservado':'Sem contagem confirmada';
      const refreshAction=status==='denied'?'health-connect':'health-refresh';
      const actionLabel=status==='denied'?'Conectar':'Sincronizar';
      return '<div class="health-step-value"><strong>'+escape(count)+'</strong><small>'+escape(detail)+'</small></div>'+
        '<p class="small health-sync-status" role="status">'+escape(labels[status]||labels.error)+(last?' · Última leitura salva: '+escape(new Date(last).toLocaleString('pt-BR')):'')+'</p>'+
        '<div class="btnrow health-sync-actions"><button type="button" class="secondary small-button" data-action="'+refreshAction+'" '+(busy?'disabled':'')+'>'+actionLabel+'</button>'+
        (kind==='home'?'<button type="button" class="button-inline" data-action="progress-open-training" data-section="progress-steps-title">Ver evolução ›</button>':'')+'</div>'+
        (status==='denied'?'<p class="small muted">Autorize apenas a leitura de passos. Confira também o compartilhamento no Samsung Health.</p>':'')+
        (conflicts.length?(kind==='settings'?'<details class="health-conflicts"><summary>'+conflicts.length+' diferença(s) com registros manuais</summary>'+conflicts.map(c=>'<div class="health-conflict"><span>'+escape(dateBR(c.date))+' · Manual '+fmt(c.manualSteps)+' / Health Connect '+fmt(c.health.steps)+'</span><button type="button" class="button-inline" data-action="health-choose" data-date="'+escape(c.date)+'">Usar total do Health Connect</button></div>').join('')+'</details>':'<button type="button" class="button-inline" data-action="health-settings">Revisar '+conflicts.length+' diferença(s)</button>'):'');
    }
    function widget(kind){return '<div class="health-steps-widget" data-health-widget="'+kind+'">'+content(kind)+'</div>';}
    const api=Object.freeze({attach,refresh,choose,widget,content,getStatus:()=>status});return api;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=createHealth;
  else{
    const cap=root.Capacitor;
    root.ForjaHealth=createHealth(cap?.isPluginAvailable?.('ForjaHealth')?cap.Plugins.ForjaHealth:null,root.ForjaActivity);
  }
})(typeof window!=='undefined'?window:globalThis);
