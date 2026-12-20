'use strict';
// Lab only. Store one versioned snapshot through U1's existing writer.
// Never create an independent key or modify a draft, sessions or catalog.
const planner=require('./weekly-planner.js');
const fail=error=>({ok:false,error});
function normalize(value,exercises){
 if(value?.version!==1)return null;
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
module.exports={save};
