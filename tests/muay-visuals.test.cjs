const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const M=require('../muay.js');
const V=require('../muay-visuals.js');
const approved=['reverse-lunge','rope-march','thoracic','leg-raise','adductors'];
const branded='jab cross jab-cross hook round-kick slow-kick knees knee-time elbow stance check punch-time shadow shadow-tech shadow-interval round-sim bag-jab-cross bag-kicks bag-knees bag-combos bag-bursts warmup teep footwork pivot single-leg knee-hold teep-hold calf teep-time plank side-plank dead-bug bird-dog bridge hip-9090 ankle bag-teep jumping-jacks cooldown'.split(' ');
const singleFrame=new Set(['stance','warmup','footwork','pivot','single-leg','knee-hold','plank','side-plank','bridge','bag-teep','cooldown']);
const worker=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
test('five CC0 and 40 FORJA guides match the offline inventory',()=>{
 assert.equal(M.HOME_DRILLS.length,45);
 assert.deepEqual([...V.ids].sort(),[...approved,...branded].sort());
 for(const row of M.HOME_DRILLS){
  const guide=V.get(row.id),thumb=V.thumbnail(row);
  if(!approved.includes(row.id)&&!branded.includes(row.id)){assert.equal(guide,null);assert.equal(thumb,'');continue;}
  assert.equal(guide.frames.length,singleFrame.has(row.id)?1:2);
  if(guide.forjaBrand)assert.ok(branded.includes(row.id));
  else {
   assert.equal(guide.license,'CC0 1.0');
   assert.match(guide.source,/github\.com\/MarvinNazari\/exercise-images/);
  }
  if(guide.frames.length>1)assert.notEqual(guide.frames[0].src,guide.frames[1].src);
  for(const frame of guide.frames){
   assert.ok(frame.label);
   assert.ok(worker.includes(frame.src));
   if(guide.forjaBrand)assert.match(frame.src,/^\.\/assets\/exercises\/forja_3d_[a-z_]+\.webp$/);
   else assert.match(frame.src,/^\.\/assets\/muay\/[a-z-]+-(start|end)\.webp\?v=20270101-forja111$/);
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
 assert.match(html,/Guias visuais disponíveis/);
 assert.match(html,/45 movimentos/);
 for(const id of V.ids)assert.ok(html.includes('data-drill="'+id+'"'));
 assert.match(html,/Ver demonstração de Bird dog/);
 const draft=M.homeDraft('2026-11-29','stability');
 const guide=M.renderPage({sessions:[],draft},'2026-11-29');
 assert.match(guide,/data-home-drill="bird-dog"/);
 assert.match(guide,/data-home-drill="plank"/);
 assert.match(guide,/data-drill="plank"/);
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
