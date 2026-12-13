/* Android-only bridge. Never report an unverified native write as saved. */
function createBridge(root, plugin){
  'use strict';
  const MAX_TEXT=32*1024*1024,MAX_IMAGE=15*1024*1024;
  let busy=false;
  async function saveText(name,content,type,notify,success){
    if(busy){notify('Conclua a operação aberta antes de continuar.');return false;}
    if(!plugin){notify('Exportação nativa indisponível. Seus dados foram preservados.');return false;}
    busy=true;
    try{
      const mime=String(type).split(';')[0];
      if(!['application/json','text/csv'].includes(mime)||typeof content!=='string')throw Error('invalid-export');
      const bytes=new root.TextEncoder().encode(content).length;
      if(bytes<1||bytes>MAX_TEXT){notify('Arquivo acima do limite de exportação. Preserve seus registros.');return false;}
      const prepared=await plugin.prepareExport({name,content,mime});
      if(typeof prepared?.ticket!=='string'||!prepared.ticket)throw Error('invalid-ticket');
      notify('Escolha uma pasta local para salvar o arquivo.');
      const result=await plugin.chooseExport({ticket:prepared.ticket});
      if(result?.status==='cancelled'){notify('Exportação cancelada. Nenhum arquivo confirmado.');return false;}
      if(result?.status!=='saved'||result.bytes!==bytes)throw Error('write-unverified');
      notify(success||'Arquivo salvo e conferido.');return true;
    }catch(_){
      notify('Não foi possível confirmar a gravação. Preserve seus dados e tente novamente.');return false;
    }finally{busy=false;}
  }
  async function pickPhoto(source){
    if(busy)throw Error('Conclua a operação aberta antes de continuar.');
    if(!plugin)throw Error('Seletor nativo indisponível.');
    if(!['camera','gallery'].includes(source))throw Error('Origem inválida.');
    busy=true;
    try{
      const result=await plugin.pickPhoto({source});
      if(result?.status==='cancelled')return null;
      if(result?.status!=='selected'||!['image/jpeg','image/png','image/webp'].includes(result.mime)||
         typeof result.base64!=='string'||result.base64.length>Math.ceil(MAX_IMAGE/3)*4)throw Error('invalid-image');
      const binary=root.atob(result.base64);
      if(!binary.length||binary.length>MAX_IMAGE)throw Error('invalid-image');
      const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
      return new root.File([bytes],'forja-foto.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[result.mime]),{type:result.mime});
    }catch(_){throw Error('Não foi possível abrir a foto. Escolha JPG, PNG ou WebP de até 15 MB.');}
    finally{busy=false;}
  }
  return Object.freeze({saveText,pickPhoto,isBusy:()=>busy});
}
if(typeof module!=='undefined'&&module.exports)module.exports=createBridge;
else {const cap=window.Capacitor;window.ForjaNativeBridge=createBridge(window,cap?.getPlatform?.()==='android'&&cap?.isPluginAvailable?.('ForjaNative')?cap.Plugins.ForjaNative:null);}
