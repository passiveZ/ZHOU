'use strict';
const assert=require('node:assert/strict');
const Y=require('./yard-engine.js'),T=require('./passbook.js');
const blank=()=>T.collect((k,d)=>d);
const parse=p=>T.parse(JSON.stringify(p),Y.decode);
assert.deepEqual(parse(blank()),blank());
const prior={...blank(),game:'K731/pass/1',badges:Array.from({length:32},(_,i)=>i)};
for(const k of ['school','cards','claim','claimEnds','relics','puzzles','races'])delete prior[k];
assert.deepEqual(parse(prior),{...blank(),badges:prior.badges});
assert.equal(parse({...prior,badges:[32]}),null);
assert.equal(parse({...prior,claimEnds:[1]}),null);
for(const patch of [
 {game:'K732'}, {badge:'wrong'}, {classic:-1},{classic:4},{zero:1},{badges:[48]},
 {badges:[0,0]},{notes:[3]}, {mirror:[{}]}, {found:[-1]}, {cases:[1]}, {watch:[0,'1']},
 {school:Array(9).fill(4)},{cards:[2,1,2]},{claim:[0,2551,0]},{claim:[0,0,1]},{relics:[0,9]},{claimEnds:[3]},
 {puzzles:[['2027-02-29',7,0,1,90,1]]},{races:[['123456',7,1,1,0,0]]},{races:[['123456',7,1,1,810,1]]},
 {puzzles:[['2026-04-20',7,1,1,810,1],['2026-04-20',7,1,1,810,1]]},
 {daily:[[20250229,5]]}, {daily:[[20260228,5],[20260228,6]]},
 {charts:[['invalid',1,2]]},{charts:[[Y.encode(Y.theatre),0,-1]]}
])assert.equal(parse({...blank(),...patch}),null);
assert.equal(T.parse(' '.repeat(T.limit+1),Y.decode),null);
const code=Y.encode(Y.theatre);
for(let i=0;i<3000;i++){
 const local={...blank(),found:[i%12],classic:i%3,notes:[0,2],vigil:[i,12,730],
  gate:[998,i],mirror:[3],daily:[[20240229,i],[20260302,25]]};
 const incoming={...blank(),found:[i%15, (i+3)%15],classic:i%4,notes:[1,0],vigil:[3200-i,731,0],
  cases:[3,1,2,0,0,0,0,0,0,0,0,0],gate:[1500,23],daily:[[20240229,871],[20240101,40]]};
 local.claim=[2,i%2551,0];local.school[1]=3;local.cards=[460,0,0];local.relics=[0,1];
 incoming.claim=[1,1000,1];incoming.school[2]=2;incoming.cards=[780,1,1];incoming.relics=[1,4];
 local.puzzles=[['2026-04-20',5,1,0,675,0]];
 incoming.puzzles=[['2026-04-20',7,0,0,675,1],['2026-04-21',3,0,1,765,0]];
 incoming.races=[['987654',7,0,1,810,0]];
 const m=T.combine(local,incoming);
 assert.deepEqual(T.combine(m,incoming),m);
 assert.deepEqual(T.combine(m,local),m);
 assert.deepEqual(m.vigil,[Math.max(i,3200-i),731,730]);
 assert.deepEqual(m.gate,[1500,Math.max(i,23)]);
 assert.deepEqual(m.notes,[0,2,1]);assert.deepEqual(m.mirror,[3]);
 assert.deepEqual(m.puzzles,[['2026-04-20',5,1,0,675,1],['2026-04-21',3,0,1,765,0]]);
 assert.deepEqual(m.claim,[2,Math.max(1000,i%2551),1]);assert.deepEqual(m.relics,[0,1,4]);
 assert.deepEqual(m.school,[0,3,2,0,0,0,0,0,0]);assert.deepEqual(m.cards,[780,1,1]);
 assert.deepEqual(m.daily,[[20240101,40],[20240229,Math.max(i,871)],[20260302,25]]);
 assert.deepEqual(m,parse(m));
}
const q={...blank(),charts:[[code,1400,32.75]]};
assert.deepEqual(T.combine(q,{...q,charts:[[code,1400,36]]}),q);
const original=new Map([['records','old'],['cases-v1','old cases'],['fight-game','unrelated'],['classic','2']]);
const delta=T.entries(q,(k,d)=>d);
for(let stop=0;stop<Object.keys(delta).length;stop++){
 const copy=new Map(original);
 let n=0;
 const storage={getItem:k=>copy.get(k)??null,setItem(k,v){if(n++===stop)throw Error('quota');copy.set(k,v)},removeItem:k=>copy.delete(k)};
 assert.throws(()=>T.apply(storage,delta,k=>k),/quota/);
 assert.deepEqual(copy,original);
}
console.log('3,000 repeat merges, calendar records, high scores and rollback at every write passed');
