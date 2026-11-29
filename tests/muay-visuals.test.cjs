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

test('unknown visuals and HTML-like labels cannot introduce unsafe markup',()=>{
 const html=V.thumbnail({id:'teep',name:'"><img src=x onerror=alert(1)>'});
 assert.match(html,/&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;/);
 const tags=[...html.matchAll(/<img\b[^>]*>/gi)];
 assert.equal(tags.length,1);
 assert.match(tags[0][0],/\bsrc="data:image\/svg\+xml;charset=utf-8,/);
 assert.doesNotMatch(tags[0][0],/\bon\w+\s*=/i);
 assert.equal(V.thumbnail({id:'<script>',name:'x'}),'');
});
test('corrected key positions contain only local vector markup and floor/direction markers',()=>{
 for(const pose of ['plank','sidePlank','deadEnd','birdEnd','calfHigh','teep','kick','hipLeft','hipRight']){
  const svg=V.figure(pose);assert.match(svg,/viewBox="0 0 160 130"/);
  assert.doesNotMatch(svg,/undefined|NaN|<script|https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
 }
 assert.match(V.figure('step'),/M24 45 V17/);
 assert.match(V.figure('pivot'),/M42 108 Q27 96 47 89/);
});

test('mobility guides use frontal, overhead and oblique views where appropriate',()=>{
 const hip=V.get('hip-9090');
 assert.equal(hip.frames.length,2);
 assert.match(hip.frames[0].label,/Vista de cima/);
 assert.match(V.figure('hipLeft'),/VISTA DE CIMA/);
 assert.match(V.figure('hipRight'),/scale\(-1 1\)/);
 assert.notEqual(V.figure('hipLeft'),V.figure('hipRight'));
 const lateral=V.get('leg-raise');
 assert.equal(lateral.frames[0].pose,'sideRaiseStart');
 assert.match(lateral.frames[0].label,/Vista frontal/);
 assert.notEqual(lateral.frames[0].src,lateral.frames[1].src);
 assert.match(V.figure('sideRaise'),/M10 120 H150 M22 12 V120/);
 assert.match(V.get('adductors').frames[0].label,/Vista oblíqua/);
 assert.notEqual(V.figure('adductorStart'),V.figure('adductorEnd'));
});
