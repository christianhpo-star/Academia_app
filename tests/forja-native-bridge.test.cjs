'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const create=require('../native/android-1.0.1/forja-native.js');
const root={TextEncoder,atob,File};
test('success requires confirmed byte count; original UTF-8 is preserved',async()=>{
 const messages=[],raw='{"texto":"ação"}';let request;
 const bridge=create(root,{prepareExport:async x=>(request=x,{ticket:'one'}),chooseExport:async x=>({status:'saved',bytes:new TextEncoder().encode(raw).length})});
 assert.equal(await bridge.saveText('forja-test.json',raw,'application/json;charset=utf-8',x=>messages.push(x),'Backup verificado.'),true);
 assert.equal(request.content,raw);assert.equal(request.mime,'application/json');assert.equal(messages.at(-1),'Backup verificado.');
});
test('cancel, wrong byte count, and rejected write never signal success',async()=>{
 for(const chooseExport of [async()=>({status:'cancelled'}),async()=>({status:'saved',bytes:0}),async()=>{throw Error('private-error');}]){
  const messages=[];const bridge=create(root,{prepareExport:async()=>({ticket:'one'}),chooseExport});
  assert.equal(await bridge.saveText('forja-test.csv','x','text/csv',x=>messages.push(x),'SUCCEEDED'),false);
  assert.ok(!messages.includes('SUCCEEDED'));assert.ok(!messages.join(' ').includes('private-error'));assert.equal(bridge.isBusy(),false);
 }
});
test('missing plugin fails closed; no blob fallback',async()=>{
 const messages=[];assert.equal(await create(root,null).saveText('forja-test.json','{}','application/json',x=>messages.push(x),'SUCCEEDED'),false);
 assert.ok(!messages.includes('SUCCEEDED'));
});
test('one picker at a time, and cancel returns null',async()=>{
 let resolve;const bridge=create(root,{pickPhoto:()=>new Promise(r=>{resolve=r;})});
 const p=bridge.pickPhoto('gallery');assert.equal(bridge.isBusy(),true);await assert.rejects(bridge.pickPhoto('camera'),/Conclua/);
 resolve({status:'cancelled'});assert.equal(await p,null);assert.equal(bridge.isBusy(),false);
});
test('selected media becomes a local File, malformed mime fails',async()=>{
 const b=create(root,{pickPhoto:async()=>({status:'selected',mime:'image/png',base64:'aGVsbG8='})});
 const f=await b.pickPhoto('camera');assert.equal(f.type,'image/png');assert.equal(await f.text(),'hello');
 const invalid=create(root,{pickPhoto:async()=>({status:'selected',mime:'text/html',base64:'aGVsbG8='})});
 await assert.rejects(invalid.pickPhoto('gallery'));assert.equal(invalid.isBusy(),false);
});
