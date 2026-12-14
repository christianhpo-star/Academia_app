'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../training-sets.js'),U=require('../unilateral-sets.js'),A=require('../unilateral-entry.js'),E=require('../engine.js'),D=require('../dose.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// Run the exact affected functions in isolated VM contexts, even in a full
// checkout. This is a focused renderer/contract test, not a DOM/app boot test.
function section(src,start,end){const a=src.indexOf(start),b=src.indexOf(end,a+1);assert.ok(a>=0&&b>a);return src.slice(a,b);}
const mapSource=section(read('muscle-map.js'),'  // Do not join a scalar series','  function optionsFor(');
const appSource=section(read('app.js'),'  // Keep the legacy scalar editor','  const history = id =>');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
const date=v=>v?.slice(8)+'/'+v?.slice(5,7);
const id='remada-unilateral-halter',bench='supino-halteres',today='2026-12-14';
const profiles={[id]:{main:['lats'],assist:['biceps']},[bench]:{main:['chest'],assist:['triceps','frontDelts']}};
const sandbox={ForjaTrainingSets:S,ForjaUnilateralEntry:A,ForjaDose:D,ForjaExerciseAnatomy:{describe:id=>profiles[id]||null},ForjaCardio:{summarize:()=>({entries:[]})}};
vm.runInNewContext(read('muscle-history.js'),sandbox);
const H=sandbox.ForjaMuscleHistory;
const model=(state,day,days)=>H.analyze({strengthSessions:state?.sessions||[],today:day,days});
const shiftDay=(day,offset)=>new Date(Date.parse(day+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
const median=values=>{const a=values.slice().sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
const map=vm.runInNewContext(mapSource+'\n({loadReview,sideCoverageMarkup,regionProgress,renderRegionProgress})',{SETS:S,escape:esc,fmt,date,H,model,shiftDay,median});
const app=(adapter=A)=>vm.runInNewContext(appSource+'\n({entryHasConfirmedWork,renderSavedSideEntry,nextDisplay})',{SETS:S,E,window:{ForjaUnilateralEntry:adapter},esc,fmt});
const C=U.context({id,unit:'kg/halter'},'halter-A');
const work=(load=20,result=12,more={})=>({status:'performed',load,result,rir:2,warmup:false,...more});
const row=(slot='1',l=work(),r=work(17.5,10),c=C)=>{let a=U.create(c,slot);if(l)a=U.edit(a,'left',l,true).row;if(r)a=U.edit(a,'right',r,true).row;return a;};
const side=(rows=[row()],exerciseId=id)=>({id:exerciseId,sets:[],sideSeries:rows});
const scalar=(exerciseId=bench,load=20,extra={})=>({id:exerciseId,sets:[{load,reps:10,warmup:false}],...extra});
const sess=(day,entries,extra={})=>({id:'s'+day,day,planId:'A',timestamp:day+'T12:00:00Z',entries,...extra});
const legacy=(exerciseId=bench,meta={})=>['2026-12-01','2026-12-06','2026-12-09','2026-12-14'].map((d,i)=>sess(d,[scalar(exerciseId,20+i*2,meta)]));
const p=(sessions,region='chest')=>map.regionProgress({sessions},today,7,region);
const html=(sessions,region='chest')=>{const state={sessions},data=model(state,today,7);return map.renderRegionProgress(state,data,data.byId[region],new Map());};
const plain=x=>JSON.parse(JSON.stringify(x));
test('legacy scalar comparison kept explicitly provisional',()=>{const s=legacy(),r=p(s);assert.equal(r.comparisons.length,1);assert.equal(r.comparisons[0].prior,21);assert.equal(r.comparisons[0].recent,25);assert.deepEqual(plain(r.unverifiedLoadIds),[bench]);assert.match(html(s),/21 → 25 unidade não confirmada · 10 reps/);assert.match(html(s),/Comparação provisória/);});
test('explicit historical kg per dumbbell retained in comparison label',()=>{const s=legacy(bench,{unit:'kg/halter',variant:'halter-A'});const r=p(s);assert.equal(r.loadUnits[bench],'kg/halter');assert.equal(r.unverifiedLoadIds.length,0);assert.match(html(s),/21 → 25 kg\/halter/);assert.doesNotMatch(html(s),/Comparação provisória/);});
test('different equipment or unit within comparison window blocks comparison',()=>{for(const change of [{variant:'B'},{unit:'kg/halter'},{unit:'lb'},{variant:undefined},{assistance:true},{loadDirection:'decrease'}]){const s=legacy(bench,{unit:'kg',variant:'A'});Object.assign(s[3].entries[0],change);const r=p(s);assert.equal(r.comparisons.length,0);assert.deepEqual(plain(r.blockedLoadIds),[bench]);assert.match(html(s),/Comparação de carga suspensa/);}});
test('side history, including earlier than window, prevents scalar carryover for that ID only',()=>{const s=[...legacy(id),sess('2026-08-01',[side([row('1',work(),null)])])];const r=p(s,'lats');assert.equal(r.comparisons.length,0);assert.deepEqual(plain(r.blockedLoadIds),[id]);assert.equal(p(legacy()).comparisons.length,1);});
test('partial side work marks period comparison partial',()=>{const s=[...legacy(id),sess('2026-12-13',[side([row('1',work(),null)])])];const r=p(s,'lats');assert.equal(r.partial,true);assert.equal(r.comparisons.length,0);assert.match(html(s,'lats'),/comparação parcial/);});
test('partial-only map describes work without bilateral color or false zero',()=>{const s=[sess(today,[side([row('1',work(),null)])])],data=model({sessions:s},today,7);assert.equal(data.totalSets,0);assert.equal(data.completedSessions,1);const h=map.sideCoverageMarkup(data,{exercises:[{id,name:'Remada <img onerror=x>'}]});assert.match(h,/Mapa parcial/);assert.match(h,/Sem cor de volume não significa ausência de treino/);assert.match(h,/Esquerdo: 1 · Direito: 0/);assert.match(h,/0 completos · 1 parciais/);assert.match(h,/&lt;img/);assert.doesNotMatch(h,/<img/);});
test('complete pairs remain available in optional detail without partial warning',()=>{const data=model({sessions:[sess(today,[side([row('1'),row('2')])])]},today,7);const h=map.sideCoverageMarkup(data,{});assert.equal(data.totalSets,2);assert.match(h,/2 completos · 0 parciais/);assert.doesNotMatch(h,/Mapa parcial/);assert.match(h,/<details class="muscle-map-breakdown muscle-map-side-records">/);});
test('invalid sides are a review state, not an empty workout; no markup on pure legacy',()=>{const data=model({sessions:[sess(today,[{id,sets:[],sideSeries:null}])]},today,7);assert.match(map.sideCoverageMarkup(data,{}),/precisam de revisão/);assert.equal(map.sideCoverageMarkup(model({sessions:legacy()},today,7),{}),'');});
test('history keeps independent loads, result and actual unit, escaping exercise names',()=>{const e=side(),s=sess(today,[e]);const h=app().renderSavedSideEntry(e,{name:'<script>x</script>',unit:'kg'},s);assert.match(h,/&lt;script&gt;/);assert.doesNotMatch(h,/<script>/);assert.match(h,/Esquerdo:<\/strong> 20 kg\/halter × 12 rep\./);assert.match(h,/Direito:<\/strong> 17,5 kg\/halter × 10 rep\./);assert.match(h,/1 pares completos · 0 parciais/);});
test('missing side stays unknown, skipped is explicit, and knee activity recognizes partial',()=>{const e=side([row('1',work(),null),row('2',null,{status:'skipped',load:null,result:null,rir:null,warmup:false})]);const h=app().renderSavedSideEntry(e,null,sess(today,[e]));assert.match(h,/Não registrado/);assert.match(h,/Pulado/);assert.match(h,/0 pares completos · 1 parciais/);assert.equal(app().entryHasConfirmedWork(e),true);assert.equal(app().entryHasConfirmedWork(side([row('1',work(10,12,{warmup:true}),null)])),false);});
test('isometric results and direction labels remain distinct',()=>{const c=U.context({id:'prancha-lateral',unit:'kg'},'solo'),e=side([row('1',work(0,30),work(0,25),c)],'prancha-lateral');assert.match(app().renderSavedSideEntry(e,null,sess(today,[e])),/Peso do corpo × 30 s/);const d=U.context({id:'pallof-press',unit:'kg'},'cabo'),f=side([row('1',work(10),work(10),d)],'pallof-press');assert.match(app().renderSavedSideEntry(f,null,sess(today,[f])),/Direção esquerda/);});
test('invalid, contradictory or unavailable adapter does not synthesize history',()=>{const e=side();for(const s of [sess(today,[e,scalar(id)]),sess(today,[e],{skipped:[id]})])assert.match(app().renderSavedSideEntry(e,null,s),/requer revisão/);const broken={id,sets:[],sideSeries:null};assert.match(app().renderSavedSideEntry(broken,null,sess(today,[broken])),/requer revisão/);assert.match(app(null).renderSavedSideEntry(e,null,sess(today,[e])),/requer revisão/);assert.equal(app(null).entryHasConfirmedWork(e),false);assert.equal(app(null).entryHasConfirmedWork(scalar()),true);});
test('queue review takes precedence over rest and links history, actual recovery unchanged',()=>{const conflict=sess(today,[{id,sets:[],sideSeries:null}]);const q=E.nextWorkout([conflict],'normal',0);assert.equal(q.sideReviewRequired,true);const a=app().nextDisplay(q);assert.equal(a.step,'REVISÃO PENDENTE');assert.equal(a.action,'history');assert.doesNotMatch(JSON.stringify(a),/Descanso|RECUPERAÇÃO/);const rest=app().nextDisplay({rest:true});assert.equal(rest.badge,'Descanso');assert.equal(rest.action,'plans');assert.equal(app().nextDisplay({id:'A',rest:false}).badge,'Bloco A');});
test('presentation does not mutate saved values or apply a load',()=>{const e=side(),state={sessions:[sess(today,[e])]},before=structuredClone(state);map.sideCoverageMarkup(model(state,today,7),state);p(state.sessions,'lats');app().renderSavedSideEntry(e,null,state.sessions[0]);assert.deepEqual(state,before);});

test('side disclosure preserves independent open state and conflicting knee record is not confirmed',()=>{const e=side(),data=model({sessions:[sess(today,[e])]},today,7);assert.match(map.sideCoverageMarkup(data,{},true),/muscle-map-side-records" open/);assert.equal(app().entryHasConfirmedWork(e,sess(today,[e],{skipped:[id]})),false);assert.equal(app().entryHasConfirmedWork(e,sess(today,[e,scalar(id)])),false);});
