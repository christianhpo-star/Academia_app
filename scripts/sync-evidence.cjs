// Regenerate the offline snapshot from the single canonical source.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=JSON.parse(fs.readFileSync(path.join(root,'docs/evidence-register.json'),'utf8'));
const file=path.join(root,'evidence-library.js');
const old=fs.readFileSync(file,'utf8');
const marker=/^  const register=.*;$/m;
if(!marker.test(old))throw Error('Missing evidence snapshot marker');
fs.writeFileSync(file,old.replace(marker,()=> '  const register='+JSON.stringify(source)+';'));
console.log('Scientific snapshot regenerated.');
