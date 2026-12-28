'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const QR=require('./ticket-qr.js');
const source=['logic.js','studio-engine.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
const {S,truth,describe,conflicts,analyzePuzzle,RailLogic}=new Function(source+';return {S:RailStudio,truth,describe,conflicts,analyzePuzzle,RailLogic}')();
// Check both the actual words and the masks produced for all 630 author controls.
const count=m=>[...m.toString(2)].filter(c=>c==='1').length;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
let assignments=0,all=0;
for(const l of S.levels)for(let i=0;i<5;i++){
 const bank=S.banks[l][i];
 assert.equal(bank.length,[22,46,58][l]);
 assert.equal(new Set(bank.map(q=>q.words)).size,bank.length);
 for(const q of bank){
  all++;
  assert(!q.args.includes(i));
  assert.equal(S.find(l,i,q.style,q.args,q.option),q.id);
  assert.equal(describe(q.clue),q.words);
  for(let m=0;m<32;m++){
   assignments++;
   const fake=j=>!!(m&(1<<j)),hits=q.args.filter(fake).length;
   const expected=[
    hits===1, hits===1, count(m)===1, +fake(i)+hits>=1, hits===1, hits>=1
   ][q.style];
   const result=q.style===2?q.option?count(m)>1:expected:
    q.style===3?q.option?+fake(i)+hits===1:expected:
    q.style===4?(hits===(q.option<2?1:2))===(q.option%2===0):q.option?!expected:expected;
   assert.equal(truth(q.clue,m),result,q.words);
   if(count(m)===S.quota(l)){
    const j=S.pool[l].indexOf(m);
    assert.equal(!!(q.fit&(1<<j)),result!==fake(i));
   }
  }
 }
}
console.log(all,'author choices',assignments,'truth checks');
const rng=RailLogic.random(918);
const start=S.generate(2026310),fixture='T1UBEIFpKIbVSxiROD0';
assert.equal(S.encode(start),fixture);
assert.match(S.label(fixture),/^T-[0-9A-Z]{6}$/);
assert.equal(S.read(S.label(fixture)),'');
assert.deepEqual(S.decode(fixture).pack,start);
const url='https://passivez.github.io/ZHOU/last-train/classic.html?craft='+fixture+'#vs=3.3.1.99999990';
assert.equal(S.read('最后一班车\n'+url),fixture);
assert(QR.encode(url).length);
for(let i=0;i<fixture.length;i++)for(const c of alphabet){
 if(c===fixture[i])continue;
 assert.equal(S.decode(fixture.slice(0,i)+c+fixture.slice(i+1)),null);
}
for(const v of [null,'',Array(19),fixture+'0','<script>','T1'.repeat(10),'T1AAAAAAAAAAAAAAA!!',false])assert.equal(S.decode(v),null);
for(const v of [null,[1,2],[[1,2,3,4,8],[1,2,3,4,'5'],[1,2,3,4,3]],[[1,2,100,1,2]],new Array(3)]){
 assert.equal(S.analyse(v),null);
}
const everyone=[20,20,20,20,20];
assert.equal(S.check(0,everyone).status,'conflict');
assert.equal(S.check(0,[20,20,20,20,21]).status,'trivial');
assert.equal(S.complete(0,everyone,31).reason,'locked');
assert.equal(S.complete(0,[20,20,20,20,21],16).reason,'trivial');
assert.equal(S.check(0,[-1,1,2,3,4]),null);
let variants=0,ambiguous=0,broken=0,repairs=0,hardest=0;
for(let i=0;i<1000;i++){
 const pack=S.generate(399111+i);
 const code=S.encode(pack);
 assert.equal(code.length,19);assert.deepEqual(S.decode(code).pack,pack);
 for(const l of S.levels){
  const h=S.check(l,pack[l]);
  assert.equal(h.depth,l);assert.equal(h.solutions.length,1);
  const proof=analyzePuzzle(h.clues,S.quota(l));
  assert.equal(proof.f,h.solutions[0]);assert.equal(proof.depth,h.depth);
  const sample=pack[l].slice();
  const index=i%5;
  sample[index]=(sample[index]+i+1)%S.banks[l][index].length;
  const r=S.check(l,sample);
  variants++;
  const good=S.pool[l].filter(m=>conflicts(r.clues,m).length===0);
  assert.deepEqual(r.solutions,good);
  if(r.status==='conflict'){
   broken++;
   assert(r.fault.length>0);
   assert(S.pool[l].every(m=>conflicts(r.clues,m).some(k=>r.fault.includes(k))));
  }
  if(r.status==='multiple')ambiguous++;
  if(i<80&&!r.ok){
   const choices=S.edits(l,sample,31^(1<<index));
   assert(choices.some(p=>p.i===index&&p.id===pack[l][index]));
   for(const p of choices){
    const fixed=sample.slice();fixed[p.i]=p.id;
    assert(S.check(l,fixed).ok);repairs++;
   }
  }
  if(i<60){
   const pins=1+(i*83)%30;
   const began=performance.now();
   const next=S.complete(l,pack[l],pins,rng);
   hardest=Math.max(hardest,performance.now()-began);
   if(next.reason){assert.equal(next.reason,'limited');continue}
   assert(S.check(l,next.codes).ok);
   for(let k=0;k<5;k++)if(pins&(1<<k))assert.equal(next.codes[k],pack[l][k]);
  }
 }
}
console.log(variants,'altered cars',broken,'unsatisfiable',ambiguous,'ambiguous',repairs,'one-line repairs. Slowest completion',Math.ceil(hardest),'ms');
