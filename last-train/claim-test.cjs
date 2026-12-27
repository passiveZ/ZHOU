'use strict';
// node claim-test.cjs. The reader sees text, cabinet labels and claimants only.
const assert=require('node:assert/strict');
const V=require('./claim-engine.js');
const names=Array.from('甲乙丙丁戊己');
function read(line,index,items){
 const owner=index??names.indexOf(line[0]);
 const words=line.replace(/^./,'');
 const objects=items.map((v,i)=>line.includes(V.goods[v][0])?i:-1).filter(v=>v>=0);
 const person=names.findIndex(name=>words.includes(name));
 if(objects.length)return a=>objects.includes(a[owner])!==line.includes('没有');
 if(line.includes('奇数'))return a=>a[owner]%2===0;
 if(line.includes('偶数'))return a=>a[owner]%2===1;
 if(line.includes('端'))return a=>a[owner]!==0&&a[owner]!==items.length-1;
 if(line.includes('最左'))return a=>[0,items.length-1].includes(a[owner]);
 assert.notEqual(person,-1,line);
 if(line.includes('隔一个'))return a=>Math.abs(a[owner]-a[person])===2;
 if(line.includes('不相邻'))return a=>Math.abs(a[owner]-a[person])>1;
 if(line.includes('紧挨'))return a=>Math.abs(a[owner]-a[person])===1;
 if(line.includes('右边'))return a=>a[owner]===a[person]+1;
 if(line.includes('大'))return a=>a[owner]>a[person];
 if(line.includes('小'))return a=>a[owner]<a[person];
 throw Error(line);
}
const permute=arr=>arr.length?arr.flatMap(v=>permute(arr.filter(j=>j!==v)).map(a=>[v,...a])):[[]];
const bank=[4,5,6].map(n=>permute(Array.from({length:n},(_,i)=>i)));
const total=1000;
const types=new Set();
let steps=0;
for(let k=0;k<total;k++){
 const seen=new Set(),objects=new Set();
 const code=k?100000+(k*65537)%900000:732025;
 for(let level=0;level<3;level++){
  const b=V.issue(code,level),{claims,records,items,n}=b;
  b.people.forEach(id=>seen.add(id));items.forEach(id=>objects.add(id));
  assert.equal(new Set(items).size,n);
  assert.deepEqual(b,V.issue(code,level));
  const people=claims.map((c,i)=>read(V.words(c,names,items),i,items));
  const evidence=records.map(c=>read(V.words(c,names,items,false),null,items));
  for(const c of [...claims,...records])types.add(c.kind);
  const valid=[],missing=[new Set(),new Set(),new Set()];
  for(const arr of bank[level]){
   const wrong=people.map((rule,i)=>rule(arr)?-1:i).filter(i=>i>=0);
   if(wrong.length!==1)continue;
   const ok=evidence.map(test=>test(arr));
   ok.forEach((_,i)=>{if(ok.every((s,j)=>s||i===j))missing[i].add(wrong[0])});
   if(ok.every(Boolean))valid.push([arr,wrong[0]]);
  }
  assert.deepEqual(valid,[[b.answer,b.fake]]);
  for(const group of missing)assert(group.size>=2);
  const proof=V.proof(claims,records);
  assert.deepEqual(proof.map(row=>row.counts.at(-1)),people.map((_,i)=>+(b.fake===i)));
  assert.deepEqual(proof[b.fake].permutations,[b.answer]);
  for(const d of b.devices){
   let p=d.start;
   assert(V.validDevice(d,p));
   assert(!V.done(d,p));
   assert(!V.validDevice(d,[]));
   for(const action of V.path(d,p)){
    assert(!V.done(d,p));
    const next=V.move(d,p,action);
    assert.notEqual(next,p);
    assert(V.validDevice(d,next));p=next;steps++;
   }
   if(d.kind===0)assert(p.every((a,i)=>d.cut[a]===d.cut[i]));
   if(d.kind===1)assert.deepEqual(V.stencil(d,p),d.marks);
   if(d.kind===2)assert.deepEqual(p,d.marks);
   assert(V.done(d,p));
  }
 }
 assert.equal(seen.size,15);assert.equal(objects.size,9);
}
assert.equal(types.size,11);
console.log(total*3,'unique Chinese dossiers,',types.size,'statement forms, all sources necessary,',steps,'device actions verified');
