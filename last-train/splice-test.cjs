'use strict';
// Independent reader. Derive real and impossible orders from what the
// player can read. Do not rely on the author's seat table or tag masks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['logic.js','studio-engine.js','splice-reels.js','splice-engine.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n');
const {P,R}=new Function(src+';return {P:Splice,R:RailLogic}')();
const N=Number(process.argv[2]||100);
assert(Number.isSafeInteger(N)&&N>0);
const digits=[0,1,2,3,4],cues=[[0,1,2],[2,3,4],[0,2,4]];
const perms=a=>a.length<2?[a]:a.flatMap(j=>perms(a.filter(i=>i!==j)).map(b=>[j,...b]));
const all=perms(digits);
const bit=(m,i)=>!!(m&(1<<i));
const nums=word=>[...word.matchAll(/0(\d)\s*号/g)].map(match=>+match[1]-1);
function licence(t,i,j,silent=-1){
 const c=t.clips[j];
 if(c.lock!==-1&&c.lock!==i)return false;
 if(c.cue>=0&&c.cue!==silent&&!cues[c.cue].includes(i))return false;
 return !nums(c.words).includes(i);
}
function heard(t,j,i,m){
 const word=t.clips[j].words,people=nums(word),n=people.filter(k=>bit(m,k)).length;
 let yes;
 if(word.startsWith('这节'))yes=word.includes('恰好')?t.level===0:t.level>0;
 else if(word.startsWith('如果'))yes=!!n;
 else if(word.startsWith('我和'))yes=word.includes('恰好')?n+bit(m,i)===1:n+bit(m,i)>0;
 else if(people.length===1)yes=!!n===word.includes('伪人');
 else if(word.includes('身份'))yes=(n===1)===word.includes('不同');
 else yes=(n===+word.match(/有(\d)名/)[1])!==word.includes('并非');
 return bit(m,i)!==yes;
}
const counts=[1,2,2].map(n=>Array.from({length:32},(_,m)=>m).filter(m=>digits.filter(i=>bit(m,i)).length===n));
function read(t,silent=-1){
 const ok=digits.map(i=>digits.map(j=>licence(t,i,j,silent)));
 const list=all.filter(order=>order.every((j,i)=>ok[i][j]));
 return list.map(order=>({order,masks:counts[t.level].filter(m=>order.every((j,i)=>heard(t,j,i,m)))}));
}
let verified=0,paths=0,essential=0;
assert.equal(P.permutations.length,120);
for(const bad of [0,'123','012345','1234567',NaN,{},[],'43210x'])assert.equal(P.make(bad),null);
assert.equal(P.validOrder([0,1,2,3,3]),false);
for(let stage=0;stage<9;stage++){
 const films=new Set(),depth=Math.floor(stage/3);
 for(let n=0;n<N;n++){
  const code=String((stage+1)*100000+((n*15401+2731)%100000)),t=P.make(code);
  assert.equal(t.stage,stage);assert.equal(t.level,depth);
  assert.equal(new Set(t.clips.map(c=>c.words)).size,5);
  assert.deepEqual(t,P.make(code));
  const signals=t.clips.filter(c=>c.cue>=0).map(c=>c.cue);
  assert.equal(signals.length,depth);
  assert.equal(t.clips.filter(c=>c.lock>=0).length,2-depth);
  for(const s of signals){
   assert(read(t,s).flatMap(r=>r.masks).length>1);essential++;
  }
  const rows=read(t),sol=rows.filter(r=>r.masks.length),found=P.solve(t);
  assert.equal(rows.length,found.rows.length);
  assert.equal(rows.length,2+depth+stage%3+Number(stage===8&&rows.length===7));
  assert.equal(sol.length,1);assert.equal(sol[0].masks.length,1);
  assert.deepEqual(found.order,sol[0].order);
  assert.equal(found.answer,sol[0].masks[0]);
  assert(P.correct(t,found.order,found.answer));
  assert.equal(R.analyze(found.clues,depth?2:1,2,false).depth,depth);
  for(const {order,masks} of rows){
   const proof=P.witnesses(t,order);
   assert.deepEqual(proof.faults,[]);
   let left=counts[t.level].slice();
   for(const step of proof.steps){
    const i=step.i;
    const ok=m=>heard(t,order[i],i,m);
    assert.deepEqual(step.rejected,left.filter(m=>!ok(m)));
    assert(step.rejected.length);
    left=left.filter(ok);
    assert.deepEqual(step.kept,left);
   }
   assert.deepEqual(left,masks);assert.deepEqual(proof.masks,masks);
   for(const m of counts[t.level])assert.equal(P.correct(t,order,m),masks.includes(m));
   paths++;
  }
  for(const order of all){
   const allowed=order.every((j,i)=>licence(t,i,j));
   assert.equal(P.canSubmit(t,order,found.answer),allowed);
   if(!allowed&&n<9)assert(P.witnesses(t,order).faults.length);
  }
  films.add(JSON.stringify(t.clips));verified++;
 }
 console.log('Tape',stage+1,'variants',films.size,'of',N);
 if(N>=96)assert(films.size>=Math.min(N*.90,90));
}
console.log('Independently solved',verified,'reels;',paths,'orders replayed;',essential,'essential cues');
