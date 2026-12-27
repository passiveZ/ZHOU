'use strict';
const assert=require('node:assert/strict');
const D=require('./deck-engine.js');
const setups=[[0,1,2,3,4],[0,1,2,3,4,3],[5,1,2,3,4],[5,1,5,3,4,2],[0,1,5,5,4,1,5],[5,5,5,5,4]];
const num=800;
const counts=Array(512).fill(0).map((_,i)=>i.toString(2).split('1').length-1);
const full=Array.from({length:512},(_,i)=>i);
let scans=0;
for(let i=0;i<5;i++){
 let total=0,largest=0,lowest=Infinity;
 for(let j=0;j<num;j++){
  const cards=setups[j%setups.length],seed=1+j*2377;
  let state=D.deal(seed,i,cards);
  const key={secret:state.secret,order:state.order,faces:state.faces,shifts:state.shifts};
  assert.equal(new Set(key.faces).size,9);
  assert.equal(new Set(key.order).size,9);
  const other=D.deal(seed,i);
  for(const name in key)assert.deepEqual(other[name],key[name]);
  assert.equal(counts[key.secret],D.quota[i]);
  assert(state.records.every(r=>counts[r.mask]>=2));
  const initial=D.possible(state).length;
  lowest=Math.min(lowest,initial);largest=Math.max(largest,initial);total+=initial;
  assert(initial>=2);
  const targets=full.filter(x=>counts[x]===D.quota[i]);
  for(let step=0;step<=cards.length;step++){
   const candidates=targets.filter(x=>state.records.every(r=>counts[r.mask&x]===r.n));
   assert.deepEqual(D.possible(state),candidates);
   assert(candidates.includes(key.secret));
   if(candidates.length===1)break;
   // Hide the secret even from the recommendation routine.
   const hint=D.suggest({...state,secret:undefined});
   assert(hint);
   const {mask,index,type}=hint;
   const ids=D.people(mask);
   const pos=ids.map(a=>state.order.indexOf(a));
   if(type===0)assert(pos.every(x=>Math.floor(x/3)===Math.floor(pos[0]/3)));
   if(type===1)assert(pos.every(x=>x%3===pos[0]%3));
   if(type===2)assert.equal(pos.length,2);
   if(type===3){
    assert.equal(pos.length,4);
    assert.equal(Math.max(...pos)-Math.min(...pos),4);
   }
   if(type===5)assert(pos.length>1&&pos.length<=4);
   if(type===4)assert.deepEqual([...pos].sort(),pos.includes(0)?[0,4,8]:[2,4,6]);
   assert(counts[mask]>=2&&counts[mask]<=4);
   const tap=(type===3||type===4)?[ids.find(id=>[0,2,6,8].includes(state.order.indexOf(id)))]:ids;
   assert.equal(tap.reduce((m,a)=>D.target(type,state.order,a,m),0),mask);
   const prev=JSON.stringify(state);
   const next=D.play(state,index,mask);
   assert.equal(JSON.stringify(state),prev);
   assert.equal(next.hand.length,state.hand.length-1);
   assert(D.possible(next).length<=hint.worst&&hint.worst<candidates.length);
   assert.equal(next.records.at(-1).n,counts[mask&key.secret]);
   assert.deepEqual([...next.order].sort(),D.cells);
   scans++;
   state=next;
  }
  assert.deepEqual(D.possible(state),[key.secret]);
 }
 console.log('Station',i+1,'opening possibilities',lowest,'to',largest,'mean',total/num);
}
console.log('All',num*5,'runs solved using only the public evidence.',scans,'card actions.');
