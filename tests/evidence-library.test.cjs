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
