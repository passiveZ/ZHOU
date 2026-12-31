'use strict';
const assert=require('node:assert/strict');
const S=require('./shadow-engine.js'),bases=require('./shadow-seeds.js');
const N=Number(process.argv[2]||100);
assert(Number.isSafeInteger(N)&&N>0);
const list=n=>Array.from({length:n},(_,i)=>i);
const bits=list(4096).map(n=>n.toString(2).split('1').length-1);
const mem=new Map();
function possibilities(n,q){
 const k=n*100+q;
 if(!mem.has(k))mem.set(k,list(2**n).filter(m=>bits[m]===q));
 return mem.get(k);
}
const inLine=(c,r)=>[c.z,c.x,c.x-c.z,c.x+c.z][r.d]===r.k;
const match=(m,r)=>{
 const hits=bits[r.mask&~m];
 return r.fog?hits%2===r.value:hits===r.value;
};
// Validate each direct inference using the current known roles, headcount
// and that plate alone. Every rejected branch needs an actual contradiction.
function checkProof(b,rays,all,proof,h=0,f=0){
 let depth=0;
 for(const [j,r] of proof.steps.entries()){
  assert.equal(r.h,h);assert.equal(r.f,f);
  const beam=r.type==='beam'?rays[r.index]:null;
  if(r.type==='assume'){
   const k=2**r.i;
   assert(!(k&(h|f)));
   assert.equal(r.trial.status,'conflict');
   checkProof(b,rays,all,r.trial,h|(r.fake?0:k),f|(r.fake?k:0));
   assert.equal(r.addH,r.fake?k:0);assert.equal(r.addF,r.fake?0:k);
   depth=Math.max(depth,1+r.trial.depth);
  }else{
   const candidates=all.filter(m=>!(m&h)&&!(~m&f)&&(!beam||match(m,beam)));
   if(r.fail){
    assert.equal(candidates.length,0);assert.equal(proof.status,'conflict');
    assert.equal(j,proof.steps.length-1);
    assert.equal(proof.depth,depth);
    return;
   }
   assert(candidates.length>0);
   for(const m of candidates){
    assert.equal(m&r.addH,0);assert.equal((~m)&r.addF,0);
   }
   if(beam){
    const compatible=candidates.map(m=>bits[m&beam.mask&~f]);
    assert.equal(r.lo,Math.min(...compatible));assert.equal(r.hi,Math.max(...compatible));
   }
  }
  assert(!(r.addH&r.addF));
  assert(!((r.addH|r.addF)&(h|f)));
  assert(r.addH||r.addF);
  h|=r.addH;f|=r.addF;
 }
 assert.equal(proof.status,'solved');assert.equal(proof.f,f);
 assert.equal(proof.h,h);assert.equal(h|f,2**b.people.length-1);
 assert.equal(proof.depth,depth);
}
function verify(stage,b){
 const [w,n,q,axes,fog,d]=S.curve[stage];
 assert.equal(b.size,w);assert.equal(b.people.length,n);assert.equal(b.quota,q);
 assert.equal(new Set(b.people.map(c=>c.z*w+c.x)).size,n);
 if(b.code)assert.equal(new Set(b.people.map(c=>c.look)).size,n);
 assert(b.people.every(c=>c.x>=0&&c.x<w&&c.z>=0&&c.z<w));
 assert.equal(new Set(b.rays.map(r=>r.d)).size,axes);
 assert.equal(b.rays.filter(r=>r.fog).length,fog);
 const pool=possibilities(n,q);
 const rays=b.rays.map(r=>{
  const mask=b.people.reduce((a,c,i)=>a+(inLine(c,r)?2**i:0),0);
  assert.equal(mask,r.m);assert(bits[mask]>=2);
  const points=list(w*w).map(i=>({x:i%w,z:Math.floor(i/w)})).filter(c=>inLine(c,r));
  assert.deepEqual(S.lit(b,r),points);
  if(r.fog)assert(new Set(pool.filter(m=>match(m,{...r,mask})).map(m=>bits[mask&~m])).size>=2);
  return {...r,mask};
 });
 const valid=pool.filter(m=>rays.every(r=>match(m,r)));
 assert.equal(valid.length,1);assert.deepEqual(S.solutions(b),valid);
 for(const ray of rays)assert(pool.some(m=>m!==valid[0]&&rays.every(x=>x===ray||match(m,x))));
 const proof=S.analyze(b,2);
 assert.equal(proof.f,valid[0]);assert.equal(proof.depth,d);
 if(d)assert.equal(S.analyze(b,d-1,false).status,'stuck');
 checkProof(b,rays,pool,proof);
 assert(!S.badLines(b,proof.f).length);
 assert(S.rule(b,proof.f));assert(!S.rule(b,0));
 return proof;
}
for(const s of ['','00','000000','-12345','1234567','1e0000',null,[],123456])assert.equal(S.make(s),null);
let plates=0,proofs=0;
for(let stage=0;stage<9;stage++){
 for(const seed of bases[stage])verify(stage,S.draw(stage,seed));
 const variants=new Set(),looks=Array(12).fill(0);
 let max=0;
 for(let i=0;i<N;i++){
  const code=String((stage+1)*1e5+(i*8579+731)%1e5);
  const start=performance.now(),b=S.make(code);
  max=Math.max(max,performance.now()-start);
  if(i<15)assert.deepEqual(S.make(code),b);
  const proof=verify(stage,b);
  variants.add(JSON.stringify([b.people.map(p=>p.z*b.size+p.x),b.rays]));
  for(const [k,p] of b.people.entries())if(proof.f&(1<<k))looks[p.look]++;
  plates+=b.rays.length;proofs++;
 }
 if(N>=300)assert(looks.every(n=>n>0),looks);
 console.log('Platform',stage+1,'layouts',variants.size,'of',N,'slowest generation',Math.ceil(max),'ms');
}
console.log('Verified',proofs,'puzzles,',plates,'essential readings, 864 reserve layouts and all proof steps');
const G=require('./shadow-glass.js'),Model=require('./shadow-model.js');
const glassSolutions=[];
let tried=0;
function assemble(a){
 if(a.length<9){
  for(let i=0;i<G.periods[a.length];i++)assemble(a.concat(i));
  return;
 }
 tried++;
 const q=G.trace(a);
 // Check terminal continuity from the public grooves, including both paths
 // on the middle plate. No disconnected loop can count as a complete route.
 let occupied=0;
 const hits=[0,2].map((row,id)=>{
  let x=0,y=row,port=3,length=0;
  const used=new Set();
  while(x>=0&&x<3&&y>=0&&y<3){
   assert(++length<12);
   const cell=y*3+x;
   const index=q.tiles[cell].findIndex(p=>p.pair.includes(port));
   if(index<0)return false;
   const address=cell*2+index;
   assert(!used.has(address));used.add(address);
   occupied|=1<<address;
   const groove=q.tiles[cell][index];
   assert(groove.light&(1<<id));
   const dir=groove.pair.find(v=>v!==port);
   if(dir===0)y--;if(dir===1)x++;if(dir===2)y++;if(dir===3)x--;
   port=dir^2;
  }
  return x===3&&y===row;
 });
 assert.equal(hits[0],q.gold);assert.equal(hits[1],q.jade);
 assert.equal(occupied.toString(2).split('1').length-1,q.lit);
 assert.equal(q.done,hits.every(Boolean)&&q.lit===10);
 if(q.done)glassSolutions.push(a);
}
assemble([]);
assert.equal(tried,32768);
assert.deepEqual(glassSolutions,[[1,2,1,1,0,3,3,0,1]]);
assert(!G.trace(G.start).done);
for(const v of [null,[],G.start.slice(1),[2,...G.start.slice(1)],G.start.map(String)])assert(!G.valid(v));
for(const code of ['100204','400731','900731']){
 const b=S.make(code),a=Model.build({size:b.size,people:b.people});
 assert.equal(a.vertices.length,a.count*12);assert.equal(a.count%3,0);
 assert(a.vertices.every(Number.isFinite));assert(a.baseCount>0&&a.baseCount<a.count);
 const c=Model.build({...b,quota:0,rays:[],solution:S.all(b.people.length)});
 assert(Buffer.from(a.vertices.buffer,0,a.vertices.byteLength).equals(Buffer.from(c.vertices.buffer,0,c.vertices.byteLength)));
}
console.log('All 32768 glass positions, the single finale solution and three independent sets of unmarked models verified');
