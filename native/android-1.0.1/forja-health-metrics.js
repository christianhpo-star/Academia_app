/* HC2: independently authorized foreground reads. No network. */
(function(root){
  'use strict';
  function createMetrics(plugin){
    const kinds=['weight','bodyFat','basal','sleep'],labels={weight:'Peso',bodyFat:'Gordura corporal',basal:'Metabolismo basal',sleep:'Sono'};
    const states=Object.fromEntries(kinds.map(k=>[k,'checking']));
    const names={checking:'A verificar',syncing:'Sincronizando…',ok:'Sincronizado',empty:'Sem dados disponíveis',denied:'Sem permissão',unavailable:'Indisponível',error:'Falha; histórico preservado',conflict:'Pesagem manual preservada'};
    let host=null,busy=false,lastDay=null,lastAttempt=0,conflicts=[];
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function attach(h){host=h;return api;}
    function update(){host?.onUpdate?.();}
    async function refresh({interactive=false,force=false}={}){
      if(!host||host.blocked()||busy)return false;
      const day=host.today(),now=Date.now();
      if(!force&&lastDay===day&&now-lastAttempt<60000)return false;
      busy=true;lastDay=day;lastAttempt=now;conflicts=[];update();
      try{
        if(!plugin){kinds.forEach(k=>states[k]='unavailable');return false;}
        const grants=interactive?await plugin.connect():await plugin.status();
        if(grants?.status!=='available'){kinds.forEach(k=>states[k]=grants?.status==='unavailable'?'unavailable':'error');return false;}
        let saved=false;
        for(const kind of kinds){
          if(host.blocked()||host.today()!==day)return false;
          if(grants[kind]!==true){states[kind]='denied';continue;}
          states[kind]='syncing';update();
          try{
            const batch=await plugin.readMetric({kind});
            if(host.blocked()||host.today()!==day){states[kind]='error';return false;}
            if(batch?.status!=='ok'||batch.kind!==kind){states[kind]=['denied','unavailable'].includes(batch?.status)?batch.status:'error';continue;}
            // Permission might have changed after the native read.
            const current=await plugin.status();
            if(current?.status!=='available'||current[kind]!==true){states[kind]='denied';continue;}
            if(host.blocked()||host.today()!==day){states[kind]='error';return false;}
            const result=host.commit(batch);
            if(result.error){states[kind]='error';continue;}
            if(kind==='weight')conflicts=result.conflicts||[];
            states[kind]=result.conflicts?.length?'conflict':result.received?'ok':'empty';saved=true;
          }catch(_){states[kind]='error';}
          update();
        }
        return saved;
      }catch(_){kinds.forEach(k=>states[k]='error');return false;}
      finally{busy=false;update();}
    }
    function content(){
      const canConnect=kinds.some(k=>states[k]==='denied');
      return '<details class="health-metrics-fold"><summary>Peso, composição e sono</summary>'+
        '<div class="health-metric-status-list" role="status">'+kinds.map(k=>'<div class="row-between"><span>'+labels[k]+'</span><small>'+esc(names[states[k]])+'</small></div>').join('')+'</div>'+
        (canConnect?'<button type="button" class="secondary full" data-action="health-metrics-connect" '+(busy?'disabled':'')+'>Autorizar métricas adicionais</button>':'')+
        '<p class="small muted">Somente leitura. Os dados já salvos permanecem no aparelho se uma permissão for revogada.</p>'+
        (conflicts.length?'<details><summary>'+conflicts.length+' pesagem(ns) manual(is) preservada(s)</summary>'+conflicts.map(c=>'<p class="small">'+esc(c.date)+' · Health Connect: '+esc(new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(c.weight))+' kg. Corrija pelo editor de peso se desejar.</p>').join('')+'</details>':'')+
        '</details>';
    }
    const api=Object.freeze({attach,refresh,content,getStates:()=>({...states})});return api;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=createMetrics;
  else{const cap=root.Capacitor;root.ForjaHealthMetrics=createMetrics(cap?.isPluginAvailable?.('ForjaHealthMetrics')?cap.Plugins.ForjaHealthMetrics:null);}
})(typeof window!=='undefined'?window:globalThis);
