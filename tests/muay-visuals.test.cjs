const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const M=require('../muay.js');
const V=require('../muay-visuals.js');
const approved=['reverse-lunge','rope-march','thoracic','leg-raise','adductors'];
test('only the five reviewed exercises have visuals; the full catalog remains intact',()=>{
 assert.equal(M.HOME_DRILLS.length,38);
 assert.deepEqual([...V.ids].sort(),[...approved].sort());
 for(const row of M.HOME_DRILLS){
  const guide=V.get(row.id),thumb=V.thumbnail(row);
  if(!approved.includes(row.id)){assert.equal(guide,null);assert.equal(thumb,'');continue;}
  assert.equal(guide.frames.length,2);
  assert.equal(guide.license,'CC0 1.0');
  assert.match(guide.source,/github\.com\/MarvinNazari\/exercise-images/);
  assert.notEqual(guide.frames[0].src,guide.frames[1].src);
  for(const frame of guide.frames){
   assert.ok(frame.label);
   assert.match(frame.src,/^\.\/assets\/muay\/[a-z-]+-(start|end)\.webp\?v=20261130-focus-clean1$/);
   const bytes=fs.readFileSync(path.resolve(__dirname,'..',frame.src.split('?')[0]));
   assert.equal(bytes.subarray(0,4).toString(),'RIFF');
   assert.equal(bytes.subarray(8,12).toString(),'WEBP');
  }
  assert.match(thumb,/data-action="muay-visual-open"/);
  assert.doesNotMatch(thumb,/data:image|https?:\/\//);
 }
 assert.equal(V.get('missing'),null);
 assert.equal(V.get('__proto__'),null);
});
test('preview exposes the reviewed guides without a workout; other drills retain text',()=>{
 const html=M.renderPage(M.archive(),'2026-11-29');
 assert.match(html,/Guias visuais disponíveis \(5\)/);
 assert.equal((html.match(/data-action="muay-visual-open"/g)||[]).length,5);
 assert.doesNotMatch(html,/Ver demonstração de Teep/);
 const draft=M.homeDraft('2026-11-29','posture');
 const guide=M.renderPage({sessions:[],draft},'2026-11-29');
 assert.match(guide,/data-home-drill="footwork"><div class="muay-home-visual-row no-visual"/);
 assert.match(guide,/data-home-drill="reverse-lunge"/);
 assert.match(guide,/data-drill="reverse-lunge"/);
});
test('labels and unknown identifiers cannot introduce unsafe markup',()=>{
 const html=V.thumbnail({id:'reverse-lunge',name:'"><img src=x onerror=alert(1)>'});
 assert.match(html,/&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;/);
 const tags=[...html.matchAll(/<img\b[^>]*>/gi)];
 assert.equal(tags.length,1);
 assert.match(tags[0][0],/\bsrc="\.\/assets\/muay\/reverse-lunge-end\.webp\?v=/);
 assert.doesNotMatch(tags[0][0],/\bon\w+\s*=/i);
 assert.equal(V.thumbnail({id:'<script>',name:'x'}),'');
});
