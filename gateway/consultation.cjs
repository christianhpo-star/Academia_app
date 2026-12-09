/* FORJA: transport-neutral, fail-closed gateway prototype. No network or provider. */
'use strict';
const INTENTS=['distribution','recovery','progression'];
const GOALS=['recomposition','fat_loss','muscle_gain','maintenance'];
const LEVELS=['start','hold','confirm','protect','increase'];
const ACTIONS=['maintain','review','replace','recover'];
const MAX_BYTES=48*1024;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const count=x=>Number.isInteger(x)&&x>=0&&x<=1000000;
const bool=x=>typeof x==='boolean';
const text=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
function unique(rows,key){return new Set(rows.map(key)).size===rows.length;}
function createProtocol({exerciseIds,regionIds,referenceIds}){
  const exercise=new Set(exerciseIds),region=new Set(regionIds),reference=new Set(referenceIds);
  const recoveryKeys=['recentSessions','demandingSessions','unknownEffortSessions','regions','unmappedDemanding','fatigue','kneePain','joint','blockOptional'];
  const historyKeys=['sessions7','sessions30','sets7','sets30','mappedCoverage30','unknownSets30','regions'];
  function validRequest(x){
    if(!exact(x,['format','intent','goal','history','recovery','plan','omittedCustomizedExercises','referenceIds'])||
      x.format!=='FORJA_AI_REQUEST_V1'||!INTENTS.includes(x.intent)||!count(x.omittedCustomizedExercises))return false;
    if(!exact(x.goal,['id','explicit'])||!GOALS.includes(x.goal.id)||!bool(x.goal.explicit))return false;
    const h=x.history,r=x.recovery;
    if(!exact(h,historyKeys)||!historyKeys.slice(0,4).every(k=>count(h[k]))||!count(h.unknownSets30)||
      h.sessions7>h.sessions30||h.sets7>h.sets30||h.unknownSets30>h.sets30||
      !(h.mappedCoverage30===null||typeof h.mappedCoverage30==='number'&&h.mappedCoverage30>=0&&h.mappedCoverage30<=1)||
      !Array.isArray(h.regions)||h.regions.length>region.size||!h.regions.every(v=>exact(v,['id','direct7','indirect7','direct30','indirect30','days30'])&&region.has(v.id)&&['direct7','indirect7','direct30','indirect30','days30'].every(k=>count(v[k]))&&v.days30<=30&&v.direct7<=v.direct30&&v.indirect7<=v.indirect30)||!unique(h.regions,v=>v.id))return false;
    if(!exact(r,recoveryKeys)||!recoveryKeys.slice(0,3).every(k=>count(r[k]))||r.demandingSessions>r.recentSessions||r.unknownEffortSessions>r.recentSessions||
      !Array.isArray(r.regions)||r.regions.length>region.size||!r.regions.every(v=>region.has(v))||!unique(r.regions,v=>v)||!recoveryKeys.slice(4).every(k=>bool(r[k]))||r.blockOptional!==(r.fatigue||r.recentSessions>0))return false;
    if(!Array.isArray(x.plan)||x.plan.length>exercise.size||!x.plan.every(v=>exact(v,['id','plannedSets','recordedSets7','progression'])&&exercise.has(v.id)&&(v.plannedSets===null||Number.isInteger(v.plannedSets)&&v.plannedSets>=1&&v.plannedSets<=12)&&count(v.recordedSets7)&&LEVELS.includes(v.progression))||!unique(x.plan,v=>v.id))return false;
    return Array.isArray(x.referenceIds)&&x.referenceIds.length>0&&x.referenceIds.length<=reference.size&&x.referenceIds.every(v=>reference.has(v))&&unique(x.referenceIds,v=>v);
  }
  function prepare(summary,intent){
    // Explicit projection: do not transmit arbitrary objects, names, notes, raw
    // sessions, full backup, medical routine or provider credentials.
    const h=summary.history,r=summary.recovery;
    const payload={format:'FORJA_AI_REQUEST_V1',intent,goal:{id:summary.goal.id,explicit:summary.goal.explicit},
      history:{sessions7:h.sessions7,sessions30:h.sessions30,sets7:h.sets7,sets30:h.sets30,mappedCoverage30:h.mappedCoverage30,unknownSets30:h.unknownSets30,
        regions:h.regions.map(v=>({id:v.id,direct7:v.direct7,indirect7:v.indirect7,direct30:v.direct30,indirect30:v.indirect30,days30:v.days30}))},
      recovery:Object.fromEntries(recoveryKeys.map(k=>[k,k==='regions'?[...r[k]]:r[k]])),
      plan:summary.plan.map(v=>({id:v.id,plannedSets:v.plannedSets,recordedSets7:v.recordedSets7,progression:v.progression})),
      omittedCustomizedExercises:summary.omittedCustomizedExercises,referenceIds:summary.references.map(v=>v.id)};
    if(!validRequest(payload))throw Error('invalid-context');
    return payload;
  }
  function validateResponse(x,request){
    if(!validRequest(request)||!exact(x,['format','summary','actions'])||x.format!=='FORJA_AI_RESPONSE_V1'||!text(x.summary,600)||!Array.isArray(x.actions)||x.actions.length>3)throw Error('invalid-response');
    for(const a of x.actions){
      if(!exact(a,['type','text','sourceIds'])||!ACTIONS.includes(a.type)||!text(a.text,400)||!Array.isArray(a.sourceIds)||a.sourceIds.length===0||a.sourceIds.length>request.referenceIds.length||!a.sourceIds.every(id=>request.referenceIds.includes(id))||!unique(a.sourceIds,v=>v))throw Error('invalid-response');
    }
    // The result remains data only. Render as text, never HTML or executable instructions.
    return JSON.parse(JSON.stringify(x));
  }
  return Object.freeze({prepare,validRequest,validateResponse});
}
async function readLimited(request){
  const reader=request.body?.getReader();if(!reader)throw Error('empty');
  const decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,raw='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error('too-large');}raw+=decoder.decode(value,{stream:true});}return JSON.parse(raw+decoder.decode());}
  finally{reader.releaseLock();}
}
function createHandler({protocol,origin,authorize,reserve,generate}){
  if(!protocol||typeof origin!=='string'||new URL(origin).protocol!=='https:'||new URL(origin).origin!==origin||![authorize,reserve,generate].every(f=>typeof f==='function'))throw Error('gateway-not-configured');
  // CORS is not authentication. The host must supply real authentication,
  // atomic quota/budget reservation and a bounded provider adapter; none is enabled here.
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  const reply=(status,value,cors=false)=>new Response(JSON.stringify(value),{status,headers:{...headers,...(cors?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})}});
  return async request=>{
    if(request.headers.get('Origin')!==origin)return reply(403,{error:'origin-denied'});
    if(new URL(request.url).pathname!=='/v1/consult')return reply(404,{error:'not-found'},true);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'}});
    if(request.method!=='POST')return reply(405,{error:'method-denied'},true);
    try{
      const principal=await authorize(request.headers);
      if(typeof principal!=='string'||!principal)return reply(401,{error:'unauthorized'},true);
      if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{error:'content-type'},true);
      let body;try{body=await readLimited(request);}catch{return reply(400,{error:'invalid-body'},true);}
      if(!protocol.validRequest(body))return reply(400,{error:'invalid-context'},true);
      if(await reserve(principal)!==true)return reply(429,{error:'limit-reached'},true);
      const result=protocol.validateResponse(await generate(body),body);
      return reply(200,result,true);
    }catch{return reply(503,{error:'consultation-unavailable'},true);}
  };
}
module.exports={createProtocol,createHandler,MAX_BYTES};
