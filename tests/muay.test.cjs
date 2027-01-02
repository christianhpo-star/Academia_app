const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../muay.js');
const today='2026-11-02';
test('migração conserva sessões de musculação e começa sem Muay inventado',()=>{
  const state={sessions:[{id:'strength-real'}]};
  assert.equal(M.ensureArchive(state),true);
  assert.equal(M.ensureArchive(state),false);
  assert.equal(state.sessions[0].id,'strength-real');
  assert.deepEqual(state.muay.sessions,[]);
});
test('treino em casa pode ser registrado sem musculação e sem volumes presumidos',()=>{
  const draft=M.draft(today,'casa');
  draft.activities.push(M.activity('Polichinelos','reps'));
  draft.activities.push(M.activity('Sombra','rounds'));
  draft.duration='35'; draft.intensity='7';
  const {session,error}=M.finishDraft(draft,today);
  assert.equal(error,undefined);
  assert.equal(session.place,'casa');
  assert.equal(session.kind,'individual');
  assert.equal(session.activities.length,2);
  assert.equal(session.activities[0].quantity,null);
  assert.ok(M.validSession(session));
});
test('sessão sem exercício realizado não é salva',()=>{
  assert.ok(M.finishDraft(M.draft(today,'academia'),today).error);
});
test('data futura e quantidades inválidas são rejeitadas',()=>{
  let d=M.draft('2026-11-03');d.activities.push(M.activity('Afundos'));
  assert.ok(M.finishDraft(d,today).error);
  d.day=today;d.activities[0].sets='-1';
  assert.ok(M.finishDraft(d,today).error);
});
test('histórico inválido não é aceito no backup',()=>{
  assert.equal(M.validArchive({sessions:[{id:'sem-dados'}],draft:null}),false);
});
test('HTML em observações e nomes é escapado',()=>{
  const d=M.draft(today);
  d.notes='<img src=x onerror=alert(1)>';
  d.activities.push(M.activity('<script>alert(1)</script>'));
  const html=M.renderPage({sessions:[],draft:d},today);
  assert.doesNotMatch(html,/<script\b/i);
  assert.doesNotMatch(html,/<img\b[^>]*\bon\w+\s*=/i);
  assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  const academyHtml=M.renderPage({sessions:[],draft:{...d,place:'academia'}},today);
  assert.match(academyHtml,/&lt;img src=x onerror=alert\(1\)&gt;/);
  const preview=M.renderPage(M.archive(),today);
  const images=[...(html+preview).matchAll(/<img\b[^>]*>/gi)];
  assert.ok(images.length>0,'curated local thumbnails must still be displayed');
  for(const [tag] of images){
    assert.match(tag,/\bsrc="\.\/assets\/(?:brand\/ui-guias-visuais-(?:dark|light)\.webp|muay\/[a-z-]+-(start|end)\.webp\?v=20270101-forja111|muay\/strikes\/muay-[a-z]+\.webp|muay\/subtabs\/muay-(?:sub-[a-z]+|base-trocada|mov-agachamento-(?:dark|light)|polichinelo-(?:dark|light)|lado-(?:ambos|esquerdo|direito)-(?:dark|light))\.webp|exercises\/forja_3d_[a-z_]+\.webp)"/);
    assert.doesNotMatch(tag,/\bon\w+\s*=/i);
  }
});
test('treino salvo pode ser reaberto para edição',()=>{
  const d=M.draft(today,'academia');d.activities.push(M.activity('Manoplas','rounds'));
  const {session}=M.finishDraft(d,today);
  const edited=M.draftFromSession(session);
  assert.equal(edited.editingId,session.id);
  assert.equal(edited.activities[0].quantity,'');
  assert.ok(M.validDraft(edited));
});

test('exaustão por perna registra 50 chutes para cada lado, sem converter em tempo',()=>{
 const d=M.draft(today,'casa');
 d.activities.push(M.activity('Chutes circulares','reps',{category:'exhaustion',side:'each',quantity:50}));
 d.activities.push(M.activity('Jab + direto + chute','min',{category:'combination',quantity:3}));
 d.intensity='7';d.fatigue='moderada';
 const result=M.finishDraft(d,today);
 assert.equal(result.error,undefined);
 assert.equal(result.session.activities[0].quantity,50);
 assert.equal(result.session.activities[0].side,'each');
 assert.equal(result.session.activities[0].category,'exhaustion');
 assert.equal(result.session.activities[1].unit,'min');
 assert.equal(result.session.activities[1].quantity,3);
 assert.match(M.volumeText(result.session.activities[0]),/50 repetições por lado/);
 assert.match(M.volumeText(result.session.activities[1]),/3 minutos/);
 assert.ok(M.validArchive({sessions:[result.session],draft:null}));
 const recovered=M.draftFromSession(result.session);
 assert.equal(recovered.activities[0].side,'each');
 assert.equal(recovered.activities[1].category,'combination');
});
test('dados antigos sem categoria ou lado permanecem válidos',()=>{
 const d=M.draft(today);
 d.activities.push(M.activity('Sombra','rounds'));
 const {session}=M.finishDraft(d,today);
 const older=structuredClone(session);
 delete older.activities[0].category;
 delete older.activities[0].side;
 assert.ok(M.validSession(older));
 assert.ok(M.validArchive({sessions:[older],draft:null}));
});
test('sugestão pós Muay distingue recuperação, técnica leve e ausência de evidência',()=>{
 const d=M.draft(today,'academia');
 d.activities.push(M.activity('Chutes','reps',{quantity:50,side:'each',category:'exhaustion'}));
 d.duration='50';d.intensity='8';d.fatigue='moderada';
 const {session}=M.finishDraft(d,today);
 const dayAfter='2026-11-03';
 const medium=M.readiness([session],dayAfter,{fatigue:'normal',kneePain:''});
 assert.equal(medium.level,'light');
 assert.match(medium.note,/técnica leve de braços/i);
 const high={...session,intensity:9,fatigue:'alta'};
 assert.equal(M.readiness([high],dayAfter).level,'rest');
 const knee={...session,kneePain:3};
 assert.equal(M.readiness([knee],dayAfter).level,'rest');
 const missing={...session,intensity:null,fatigue:''};
 assert.equal(M.readiness([missing],dayAfter).level,'unknown');
 assert.equal(M.readiness([],dayAfter).level,'unknown');
 const old={...session,day:'2026-10-20'};
 assert.equal(M.readiness([old],dayAfter).level,'unknown');
 assert.match(M.readinessCard(medium),/PRÓXIMA SESSÃO/);
});

test('registros antigos incompletos são sinalizados sem conversão automática',()=>{
 const old={
  activities:[{id:'old-chutes',name:'CHUTES',unit:'min',quantity:50,sets:2},
              {id:'old-sombra',name:'Sombra',unit:'min',quantity:null,sets:null}]
 };
 const before=structuredClone(old);
 const review=M.legacyReview(old);
 assert.equal(review.legacy,2);
 assert.equal(review.ambiguous,1);
 assert.equal(review.missing,1);
 assert.deepEqual(old,before);
 const fresh={activities:[M.activity('50 chutes por perna','reps',{category:'exhaustion',side:'each',quantity:50})]};
 assert.equal(M.legacyReview(fresh).legacy,0);
});

test('home training plans are optional, date-independent and start with no completed activities',()=>{
 assert.equal(M.HOME_PLANS.length,5);
 assert.equal(M.HOME_DRILLS.length,45);
 assert.equal(new Set(M.HOME_DRILLS.map(x=>x.id)).size,45);
 for(const p of M.HOME_PLANS){
  for(const day of ['2026-11-02','2026-11-03','2026-11-08']){
   const d=M.homeDraft(day,p.id);
   assert.equal(d.day,day);assert.equal(d.place,'casa');assert.equal(d.homePlanId,p.id);
   assert.equal(d.duration,'');assert.deepEqual(d.activities,[]);assert.ok(M.validDraft(d));
   assert.ok(M.finishDraft(d,day).error);
   for(const [id] of p.items){
    const prescribed=M.homePrescription(p.id,id);
    const {activity}=M.homeActivity(d,id,true);
    assert.equal(activity.sets,prescribed.sets);assert.equal(activity.quantity,prescribed.quantity);
    assert.equal(activity.side,prescribed.side);assert.equal(activity.unit,prescribed.unit);
   }
  }
 }
 assert.equal(M.homeDraft(today,'missing'),null);
 assert.equal(M.homePrescription('mechanics','teep').sets,2);
 assert.equal(M.homePrescription('endurance','shadow-interval').sets,4);
 assert.equal(M.homePrescription('stability','dead-bug').sets,2);
 assert.equal(M.homePrescription(null,'dead-bug').sets,3);
});
test('guided seconds per side, actual partial volume, duplicate guards and no fabricated completion',()=>{
 const d=M.homeDraft(today,'posture');
 const a=M.homeActivity(d,'single-leg',false).activity;
 assert.equal(a.quantity,'');assert.equal(a.sets,'');
 d.activities.push(a);
 assert.ok(M.finishDraft(d,today).error);
 a.quantity=20;a.sets=1;
 d.homeQuality='4';
 assert.match(M.volumeText(a),/20 segundos por lado/);
 assert.ok(M.homeActivity(d,'single-leg',true).error);
 const {session,error}=M.finishDraft(d,today);
 assert.equal(error,undefined);assert.equal(session.activities.length,1);
 assert.equal(session.activities[0].homeDrillId,'single-leg');
 assert.equal(session.activities[0].quantity,20);
 assert.equal(session.homeQuality,4);
 assert.equal(session.duration,null);
 assert.ok(M.validArchive({sessions:[session],draft:null}));
 const re=M.draftFromSession(session);
 assert.equal(re.homePlanId,'posture');assert.equal(re.homeQuality,4);
 re.activities[0].quantity=25;
 const revised=M.finishDraft(re,today).session;
 assert.equal(revised.id,session.id);assert.equal(revised.activities[0].quantity,25);
 assert.equal(revised.activities[0].unit,'sec');
 const progress=M.homeProgress([revised,revised],today,7);
 assert.equal(progress.sessionCount,1);
 assert.equal(progress.byFocus.balance.sessions,1);
 assert.equal(progress.byPlan.posture.quality,4);
 assert.equal(progress.byDrill['single-leg'].quantity,25);
 assert.equal(progress.byFocus.endurance.sessions,0);
 assert.equal(M.homeProgress([revised],'2026-12-02',7).sessionCount,0);
 assert.match(M.renderHomeProgress([revised],today,7),/Muay Thai em casa/);
 assert.match(M.renderHomeProgress([revised],today,7),/25 segundos por lado/);
 assert.match(M.sessionCard(revised,true),/Postura e equilíbrio/);
});
test('free home catalog can combine unrelated focuses without fixed schedule or strength sets',()=>{
 const d=M.draft(today,'casa');
 d.activities.push(M.homeActivity(d,'jab',true).activity);
 d.activities.push(M.homeActivity(d,'side-plank',true).activity);
 const s=M.finishDraft(d,today).session;
 assert.equal(s.homePlanId,undefined);assert.equal(s.activities.length,2);
 const progress=M.homeProgress([s],today);
 assert.equal(progress.byFocus.mechanics.sessions,1);
 assert.equal(progress.byFocus.core.sessions,1);
 assert.equal(M.homeProgress([s],today).byPlan.mechanics.sessions,0);
 assert.ok(M.validSession(s));
 assert.equal(M.homeActivity(M.draft(today,'academia'),'jab',true).error!==undefined,true);
 assert.match(M.renderPage(M.archive(),today),/Sem dias fixos/);
});

test('adaptive hybrid home generator respects recovery, bag, knee-safe and physiological order',()=>{
 const knee=M.suggestHybridOptions([],today,{fatigue:'normal',kneePain:'2'});
 assert.equal(knee.kneeSafe,true);
 assert.equal(knee.minutes,15);
 const light=M.suggestHybridOptions([{id:'s1',timestamp:today+'T10:00:00Z',day:today,place:'academia',kind:'aula',duration:50,intensity:8,fatigue:'moderada',kneePain:0,notes:'',activities:[M.activity('Chutes','reps',{quantity:50,side:'each',category:'exhaustion'})]}],today,{fatigue:'normal',kneePain:'0'});
 assert.equal(light.kneeSafe,true);
 const rested=M.suggestHybridOptions([],today,{fatigue:'normal',kneePain:'0'});
 assert.equal(rested.kneeSafe,false);
 const bagHybrid=M.buildHybridPlan({focuses:['bag','core'],minutes:25,hasBag:true,kneeSafe:false});
 assert.equal(bagHybrid.items[0].drillId,'warmup');
 assert.equal(bagHybrid.items.at(-1).drillId,'cooldown');
 assert.ok(bagHybrid.items.some(it=>it.drillId.startsWith('bag-')));
 assert.ok(bagHybrid.items.some(it=>M.homeDrill(it.drillId).focus==='core'));
 const safeHybrid=M.buildHybridPlan({focuses:['mechanics','endurance'],minutes:15,hasBag:true,kneeSafe:true});
 assert.ok(!safeHybrid.items.some(it=>['round-kick','teep','knees','bag-kicks','shadow-interval'].includes(it.drillId)));
 assert.equal(safeHybrid.items[0].quantity,3);
 assert.equal(safeHybrid.items.at(-1).quantity,2);
 const noBag=M.buildHybridPlan({focuses:['bag','core'],minutes:25,hasBag:false,kneeSafe:false});
 assert.ok(!noBag.items.some(it=>it.drillId.startsWith('bag-')));
});

test('base trocada (destra + canhota), resumo de foco e treino no saco livre',()=>{
 const d=M.draft(today,'casa');
 const jab=M.homeActivity(d,'jab',true).activity;
 jab.stance='trocada'; jab.orthoQty=15; jab.southpawQty=15; jab.quantity=30;
 d.activities.push(jab);
 const bag=M.buildFreeBagActivity({sets:3,minutes:3,stance:'trocada',strikes:['Jab','Direto','Gancho','Low Kick']});
 assert.equal(bag.sets,3);
 assert.equal(bag.quantity,3);
 assert.equal(bag.unit,'min');
 assert.equal(bag.category,'combination');
 assert.equal(bag.stance,'trocada');
 assert.match(bag.name,/Saco livre · Jab → Direto → Gancho → Low Kick/);
 d.activities.push(bag);
 const {session,error}=M.finishDraft(d,today);
 assert.equal(error,undefined);
 assert.match(M.volumeText(session.activities[0]),/15 destra \+ 15 canhota/);
 assert.ok(M.validSession(session));
 const html=M.renderPage({sessions:[],draft:d},today);
 assert.match(html,/Treino no saco livre/);
 assert.match(html,/muay-focus-done-summary/);
 assert.match(html,/Base trocada/);
 assert.doesNotMatch(html,/muay-effort-slider/);
 assert.doesNotMatch(html,/muay-fatigue-slider/);
 assert.equal(M.openPostWorkoutDialog,undefined,'the host owns the shared post-save dialog');
 assert.match(html,/data-muay-stance-qty="ortho"/);
 assert.match(html,/data-muay-stance-qty="southpaw"/);
});

test('validKg impõe teto defensivo de 100 kg por lado em validQuick e validSession',()=>{
 assert.equal(M.validKg(0.75),true);
 assert.equal(M.validKg(100),true);
 assert.equal(M.validKg('100'),true);
 for(const bad of [0,-1,100.5,999999,1e25,'abc',Infinity]){
  assert.equal(M.validKg(bad),false,'expected invalid: '+bad);
 }
 const q=M.draft(today,'academia').quick;
 assert.equal(M.validQuick({...q,target:'air',loadKg:100}),true);
 assert.equal(M.validQuick({...q,target:'air',loadKg:150}),false);
});
