/* FORJA FA2: browser-compatible persistent plan store (base + temporary plans)
 * built on top of ForjaWeeklyPlanner and ForjaUnilateralStorage. */
(function(root){
 'use strict';
 const planner=root.ForjaWeeklyPlanner||(typeof require==='function'?require('./weekly-planner.js'):null);
 const fail=error=>({ok:false,error});
 function normalize(value,exercises){
  if(!planner||value?.version!==1)return null;
  const base=planner.previewTemplate(value.base,exercises);
  if(!base.blocks)return null;
  let temporary=null;
  if(value.temporary!=null){
   const {start,end,blocks}=value.temporary;
   const r=planner.previewForDay({date:start,hasDraft:false,base:base.blocks,temporary:{start,end,blocks}},exercises);
   if(r.source!=='temporary')return null;
   temporary={start,end,blocks:r.blocks};
  }
  return {version:1,base:base.blocks,temporary};
 }
 function save(writer,expected,value,confirmed){
  if(confirmed!==true)return fail('confirmation_required');
  const snap=writer.snapshot();
  if(!snap.ok)return snap;
  if(snap.draft)return fail('preserve_draft');
  const {state}=snap;
  if(Object.hasOwn(state,'planLibrary')){
   const current=normalize(state.planLibrary,state.exercises);
   if(!current||JSON.stringify(current)!==JSON.stringify(state.planLibrary))return fail('unknown_library');
  }
  const planLibrary=normalize(value,state.exercises);
  if(!planLibrary)return fail('invalid_library');
  const result=writer.saveOtherState(expected,{...state,planLibrary});
  if(!result.ok)return result;
  const after=writer.snapshot();
  if(!after.ok)return after;
  return JSON.stringify(after.state.planLibrary)===JSON.stringify(planLibrary)?after:fail('readback_failed');
 }
 function resolveActive(state,date,hasDraft){
  if(!planner||!state||!Object.hasOwn(state,'planLibrary'))return {source:'default',blocks:null};
  const lib=normalize(state.planLibrary,state.exercises);
  if(!lib)return {source:'invalid_library',blocks:null};
  return planner.previewForDay({date,hasDraft:Boolean(hasDraft),base:lib.base,temporary:lib.temporary},state.exercises);
 }
 function mergePlanLibrary(current,incoming,exercises){
  const curHas=Object.hasOwn(current,'planLibrary'),incHas=Object.hasOwn(incoming,'planLibrary');
  if(!curHas&&!incHas)return {ok:true,planLibrary:undefined,conflict:false};
  const curNorm=curHas?normalize(current.planLibrary,exercises):null;
  const incNorm=incHas?normalize(incoming.planLibrary,exercises):null;
  if(curHas&&!curNorm)return fail('invalid_current_library');
  if(incHas&&!incNorm)return fail('invalid_incoming_library');
  if(curHas&&!incHas)return {ok:true,planLibrary:curNorm,conflict:false};
  if(!curHas&&incHas)return {ok:true,planLibrary:incNorm,conflict:false};
  const same=JSON.stringify(curNorm)===JSON.stringify(incNorm);
  return {ok:true,planLibrary:curNorm,conflict:!same};
 }
 // Send a snapshot of the effective template, never the history or draft.
 function activeBlocks(state,date,rotation){
  const blocks=Object.hasOwn(state,'planLibrary')
   ? resolveActive(state,date,false)?.blocks
   : rotation.map(id=>({id,title:'Treino '+id,exerciseIds:state.exercises
      .filter(e=>e.group===id&&e.active).map(e=>e.id)})).filter(b=>b.exerciseIds.length);
  return planner.previewTemplate(blocks,state.exercises).blocks||[];
 }
 function receivedLibrary(state,blocks,start,end,rotation){
  const existing=state.planLibrary;
  if(existing?.temporary)return fail('temporary_exists');
  const base=activeBlocks(state,start,rotation);
  if(!base.length)return fail('missing_base');
  const library=normalize({version:1,base,temporary:{start,end,blocks}},state.exercises);
  if(!library||library.temporary.blocks.some(b=>!rotation.includes(b.id)||
    b.exerciseIds.length>30||b.exerciseIds.some(id=>!state.exercises.find(e=>e.id===id)?.active)))
    return fail('incompatible_plan');
  return {ok:true,library};
 }
 const api=Object.freeze({normalize,save,resolveActive,mergePlanLibrary,activeBlocks,receivedLibrary});
 root.ForjaPlanStore=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
