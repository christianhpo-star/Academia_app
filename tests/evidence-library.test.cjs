const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const E=require('../evidence-library.js');const D=require('../data.js');const F=require('../flex.js');
test('scientific snapshot equals canonical JSON',()=>{assert.deepEqual(E.register,JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/evidence-register.json'),'utf8')));});
test('audit covers every default/catalog ID exactly once and references real studies',()=>{
 const r=E.register.exerciseReview,known=F.options(D.exercises,null).map(x=>x.id).sort(),covered=r.families.flatMap(x=>x.exerciseIds).sort();
 assert.deepEqual(covered,known);assert.equal(new Set(covered).size,covered.length);assert.equal(r.catalogCount,known.length);
 const sources=new Set(E.register.entries.map(x=>x.id));assert.equal(sources.size,E.register.entries.length);
 for(const f of r.families){assert.equal(f.status,'proposed');assert.ok(f.summary&&f.basis&&f.sources.length);for(const id of f.sources)assert.ok(sources.has(id));}
});
test('duplicate candidate and position-specific variants are advisory only',()=>{
 assert.equal(E.familyFor('elevacao-lateral-polia').id,E.familyFor('elevacao-lateral-unilateral-polia').id);
 assert.equal(E.familyFor('elevacao-lateral-polia').decision,'consolidar-proposta');
 assert.ok(E.familyFor('flexora-c').sources.includes('maeo-2021-leg-curl'));
 assert.ok(E.familyFor('panturrilha-banco').sources.includes('kinoshita-2023-calf'));
 const before=JSON.stringify(D.exercises);const html=E.renderExercise('flexora-d');assert.match(html,/Fundamentação e variantes/);assert.match(html,/33009197/);assert.match(E.renderLibrary(),/Base científica/);assert.match(E.renderExercise('custom-unknown'),/ainda não tem revisão/);assert.equal(JSON.stringify(D.exercises),before);
});

test('same-name grouping is a view, prioritizes existing active ID and preserves every choice',()=>{
 const ids=['elevacao-lateral-polia','elevacao-lateral-unilateral-polia'],all=F.options(D.exercises,null);
 const pair=all.filter(x=>ids.includes(x.id)),before=JSON.stringify(pair);
 const rows=E.catalogRows(pair,[]);assert.equal(rows.length,1);assert.equal(rows[0].id,ids[0]);assert.deepEqual(rows[0].reviewIds,ids);
 assert.equal(E.catalogRows(pair,[{...pair[1],active:true}])[0].id,ids[1]);
 assert.equal(E.catalogRows([pair[0],{...pair[1],name:'Outro movimento'}]).length,2);
 assert.equal(E.catalogRows([pair[0],{...pair[1],unit:'kg/halter'}]).length,2);
 assert.equal(E.catalogRows([pair[1]]).length,1);
 assert.match(E.renderRelated(ids[0],pair,[]),/data-ex="elevacao-lateral-unilateral-polia"/);
 assert.match(E.renderRelated(ids[1],pair,[]),/data-ex="elevacao-lateral-polia"/);
 assert.equal(JSON.stringify(pair),before);
});
test('plan review counts only effective recorded sets and does not merge history or infer equivalence across blocks',()=>{
 const SETS=require('../training-sets.js');
 const ids=['elevacao-lateral-polia','elevacao-lateral-unilateral-polia'];
 const active=F.options(D.exercises,null).filter(x=>ids.includes(x.id)).map(x=>({...x,active:true}));
 const sessions=[{id:'s',day:'2026-12-07',entries:[{id:ids[0],sets:[{load:10,reps:12},{load:10,reps:12,warmup:true},{load:10,reps:''}]}]},
 {id:'s',day:'2026-12-07',entries:[{id:ids[0],sets:[{load:10,reps:12}]}]},
 {id:'old',day:'2026-11-30',entries:[{id:ids[1],sets:[{load:10,reps:12}]}]}];
 const before=JSON.stringify({active,sessions});
 const issues=E.planReview(active,'B',sessions,'2026-12-07',SETS.workSets);
 assert.equal(issues.length,1);assert.equal(issues[0].kind,'possivel-duplicidade');
 assert.deepEqual(issues[0].items.map(x=>x.recordedSets),[1,0]);
 assert.equal(JSON.stringify({active,sessions}),before);
 const cross=D.exercises.filter(x=>['flexora-c','flexora-d'].includes(x.id));
 assert.equal(E.planReview(cross,'D',[],'2026-12-07',SETS.workSets)[0].kind,'entre-blocos');
 assert.match(E.renderClarification('flexora-d','Mesa ou cadeira flexora'),/mesa deitada/);
 assert.equal(E.renderClarification('flexora-d','Minha flexora sentada'),'');
});
