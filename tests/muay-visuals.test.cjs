const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../muay.js');
const V=require('../muay-visuals.js');
test('every home drill has locally generated schematic positions and guidance',()=>{
 assert.equal(V.ids.length,38);
 assert.deepEqual([...V.ids].sort(),M.HOME_DRILLS.map(x=>x.id).sort());
 for(const row of M.HOME_DRILLS){
  const guide=V.get(row.id);assert.ok(guide.frames.length>=1&&guide.frames.length<=3);assert.ok(guide.mistake);
  for(const f of guide.frames){assert.ok(f.label);assert.match(f.src,/^data:image\/svg\+xml/);const svg=decodeURIComponent(f.src.split(',')[1]);assert.match(svg,/<svg/);assert.doesNotMatch(svg,/undefined|NaN|<script|<image/);}
  assert.match(V.thumbnail(row),/data-action="muay-visual-open"/);
 }
 assert.equal(V.get('missing'),null);
});
test('poses for different movement families are distinct; static holds stay static',()=>{
 for(const id of ['teep','round-kick','jab','dead-bug','bird-dog','bridge','hip-9090']){
  const g=V.get(id);assert.ok(new Set(g.frames.map(x=>x.src)).size>1);
 }
 for(const id of ['stance','single-leg','plank','side-plank'])assert.equal(V.get(id).frames.length,1);
 assert.notEqual(V.get('teep').frames.at(-1).src,V.get('round-kick').frames.at(-1).src);
 assert.match(M.renderPage(M.archive(),'2026-11-29'),/Ver demonstração de Teep/);
});
