'use strict';
// Offline authoring tool. Freeze the accepted scripts, not a dependency on
// the current random puzzle generator, to keep shared reel numbers stable.
const fs=require('node:fs'),path=require('node:path');
const src=['logic.js','studio-engine.js','splice-engine.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n');
const {P,S,seats,R,masks,puzzle,describe}=new Function(src+';return {P:Splice,S:RailStudio,seats,R:RailLogic,masks,puzzle,describe}')();
function *configs(l){
 const markers=P.positions.flatMap((p,j)=>P.ids(p.mask).map(i=>[i,j]));
 for(const lock of masks(2-l)){
  const locked=P.ids(lock),clean=markers.filter(([i])=>!locked.includes(i));
  const lists=l===0?[[]]:l===1?clean.map(p=>[p]):clean.flatMap(p=>clean.filter(([i,k])=>p[0]!==i&&p[1]<k).map(q=>[p,q]));
  for(const cues of lists)yield {locked,cues};
 }
}
const sets=[0,1,2].map(l=>[...configs(l)]);
function design(l,seed){
 const p=puzzle(l,R.random(seed));
 const t={level:l,clips:p.clues.map(c=>({words:describe(c),lock:-1,cue:-1}))};
 if(new Set(t.clips.map(c=>c.words)).size!==5)return [];
 const codes=t.clips.map((c,i)=>P.unmask(l,i,c).id);
 const rows=P.arrangements(t);
 const choices=rows.map(r=>({pos:seats.map(i=>r.order.indexOf(i)),ok:r.masks.length>0}));
 const bad=choices.filter(a=>a.ok&&a.pos.some((j,i)=>j!==i));
 const result=[];
 for(const {locked,cues} of sets[l]){
  const real=({pos})=>locked.every(i=>i===pos[i]);
  const sounds=(a,[i,c])=>P.positions[c].mask&(1<<a.pos[i]);
  if(bad.some(a=>real(a)&&cues.every(c=>sounds(a,c))))continue;
  if(cues.some(z=>!bad.some(a=>real(a)&&cues.every(c=>z===c||sounds(a,c)))))continue;
  const left=choices.filter(a=>real(a)&&cues.every(c=>sounds(a,c)));
  if(left.length<2+l)continue;
  // Only the introductory tape may have a loose clip forced by the seats alone.
  if((l||left.length!==2)&&seats.some(i=>!locked.includes(i)&&left.every(a=>a.pos[i]===i)))continue;
  const k=Math.min(2,left.length-l-2);
  if(left.length>4+l&&l<2)continue;
  const data=codes.map((n,i)=>n+(locked.includes(i)?64:64*(2+(cues.find(z=>z[0]===i)?.[1]??-2))));
  result.push({stage:l*3+k,data});
 }
 return result;
}
const tables=Array.from({length:9},()=>[]),limit=96;
for(const l of [0,1,2]){
 let seed=0;
 const sets=tables.slice(l*3,l*3+3);
 while(sets.some(t=>t.length<limit)&&seed<32000){
  const used=new Set();
  for(const {stage,data} of design(l,seed++)){
   if(used.has(stage)||tables[stage].length>=limit)continue;
   if(!tables[stage].some(a=>P.same(a,data))){tables[stage].push(data);used.add(stage)}
  }
 }
 console.log('Reels',l+1,'draws',seed,sets.map(t=>t.length));
 if(sets.some(t=>t.length!==limit))throw Error('insufficient tapes');
}
const file=path.join(__dirname,'splice-reels.js');
const code="// Curated by splice-build.cjs. Keep indices stable for player invitations.\nconst SpliceReels=[\n"+tables.map(x=>JSON.stringify(x)).join(',\n')+'\n];\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8')!==code)throw Error('Reel catalog drift');
}else fs.writeFileSync(file,code);
