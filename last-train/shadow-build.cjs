'use strict';
// Produce a fixed pool of verified fallback seeds. Players can generate
// new puzzles without a long search on slow phones.
const fs=require('node:fs');
const engine=require('./shadow-engine.js');
const fallback=[];
for(const i of engine.curve.keys()){
 const seen=new Set(),seeds=[];
 for(let j=0;seeds.length<96&&j<200000;j++){
  const seed=731000+9019*j;
  const b=engine.draw(i,seed);
  if(!b)continue;
  const key=JSON.stringify([b.people,b.rays]);
  if(seen.has(key))continue;
  seen.add(key);seeds.push(seed);
 }
 if(seeds.length!==96)throw Error('Need more unique layouts in stage '+i);
 console.log(i+1,'layouts',seeds.length,'last',seeds.at(-1));
 fallback.push(seeds);
}
const filename=__dirname+'/shadow-seeds.js';
const text="// Verified by shadow-build.cjs. Preserve order for existing codes.\nconst ShadowSeeds=[\n"+fallback.map(a=>JSON.stringify(a)).join(',\n')+'\n];\n'+
 "if(typeof module!=='undefined')module.exports=ShadowSeeds;\n";
if(process.argv.includes('--check')){
 if(fs.readFileSync(filename,'utf8')!==text)throw Error('Shadow layout seeds have changed');
}else fs.writeFileSync(filename,text);
