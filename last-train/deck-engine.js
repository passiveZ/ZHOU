'use strict';
// Evidence always refers to people (bits 0…8). Only position-based actions use the seat order.
const Deck=(()=>{
 const cards=[
  ['过轨','横排','点一人，检查这条横排的三人。'],
  ['信标','纵列','点一人，检查这条纵列的三人。'],
  ['对钳','任选两人','点任意两人。再点可撤选。'],
  ['探灯','四人方格','点车厢四角之一，检查靠这个角的四人。'],
  ['热轨','斜线','点车厢任一角，核查这条斜线上的三人。'],
  ['电台','任选两至四人','任意点选两到四人。再点可撤选。']
 ];
 const stops=['雨门','三岔口','落子桥','换乘巷','暗格终点'];
 const quota=[2,2,3,3,4];
 const changes=[
  ['外圈顺时针一步',[3,0,1,6,4,2,7,8,5]],
  ['前后排对调',[6,7,8,3,4,5,0,1,2]],
  ['各排向右循环一步',[2,0,1,5,3,4,8,6,7]],
  ['外圈逆时针一步',[1,2,5,0,4,8,3,6,7]],
  ['左右列对调',[2,1,0,5,4,3,8,7,6]]
 ];
 const shiftTurns=[[],[3],[2],[2,4],[1,3,5]];
 const cells=[0,1,2,3,4,5,6,7,8],bits=cells.map(i=>1<<i);
 const pop=new Uint8Array(512);
 for(let i=1;i<512;i++)pop[i]=pop[i>>1]+(i&1);
 const groups=Array.from({length:10},()=>[]);
 for(let i=1;i<512;i++)groups[pop[i]].push(i);
 const flexible=[...groups[2],...groups[3],...groups[4]];
 const starter=[0,1,2,3,4];
 function rng(seed){
  return n=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   return Math.floor(seed/4294967296*n);
  };
 }
 function shuffle(n,roll){
  const list=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){
   const j=roll(i+1);[list[i],list[j]]=[list[j],list[i]];
  }
  return list;
 }
 const people=mask=>cells.filter(i=>mask&bits[i]);
 const pattern=(order,indexes)=>indexes.reduce((mask,i)=>mask|bits[order[i]],0);
 const rows=[[0,1,2],[3,4,5],[6,7,8]];
 const cols=[[0,3,6],[1,4,7],[2,5,8]];
 const lamps=[[0,1,3,4],[1,2,4,5],[3,4,6,7],[4,5,7,8]];
 const corners=[0,2,6,8];
 function choices(type,order){
  if(type===2)return groups[2];
  if(type===4)return [[0,4,8],[2,4,6]].map(group=>pattern(order,group));
  if(type===5)return flexible;
  const sets=type===0?rows:type===1?cols:lamps;
  return sets.map(group=>pattern(order,group));
 }
 function target(type,order,actor,selected){
  const k=order.indexOf(actor);
  if(k<0)return 0;
  if(type===2||type===5){
   const n=selected^bits[actor];
   return pop[n]>(type===2?2:4)?selected:n;
  }
  if((type===3||type===4)&&!corners.includes(k))return 0;
  if(type===4)return choices(type,order)[k===0||k===8?0:1];
  return choices(type,order)[type===0?Math.floor(k/3):type===1?k%3:corners.indexOf(k)];
 }
 const possible=b=>groups[b.quota].filter(m=>!b.excluded.includes(m)&&b.records.every(r=>pop[r.mask&m]===r.n));
 const against=(b,m)=>b.records.find(r=>pop[r.mask&m]!==r.n);
 // Compare all observable partitions. The identity mask never enters this calculation.
 function suggest(b){
  const candidates=possible(b);
  if(candidates.length<2)return null;
  let best=null,cost=Infinity;
  const seen=new Set();
  for(let index=0;index<b.hand.length;index++){
   const type=b.hand[index];
   if(seen.has(type))continue;
   seen.add(type);
   const options=choices(type,b.order);
   for(const mask of options){
    const bins=[0,0,0,0,0];
    for(const candidate of candidates)bins[pop[candidate&mask]]++;
    const worst=Math.max(...bins);
    if(worst===candidates.length)continue;
    // Preserve the most versatile cards when information gain is identical.
    const risk=10000000*worst+1000*bins.reduce((n,i)=>n+i*i,0)+[3,3,36,4,9,255][type];
    if(risk<cost){best={index,type,mask,worst};cost=risk}
   }
  }
  return best;
 }
 function play(b,index,mask){
  const type=b.hand[index];
  if(type===undefined||!choices(type,b.order).includes(mask))return null;
  const next={...b,hand:b.hand.slice(),turn:b.turn+1};
  next.hand.splice(index,1);
  const record={type,mask,n:pop[mask&b.secret]};
  next.records=b.records.concat(record);
  const move=b.shifts[next.turn];
  if(move!==undefined)next.order=changes[move][1].map(i=>b.order[i]);
  return next;
 }
 function deducible(b){
  let node=b;
  for(let i=0;i<b.hand.length;i++){
   const hint=suggest(node);
   if(!hint)break;
   node=play(node,hint.index,hint.mask);
  }
  return possible(node).length===1;
 }
 function deal(seed,level,deck=starter){
  const roll=rng((seed+1)*191+821*level);
  const deckIds=shuffle(15,roll).slice(0,9),order=shuffle(9,roll),shifts={};
  for(const turn of shiftTurns[level])shifts[turn]=roll(changes.length);
  const count=quota[level];
  const secret=groups[count][roll(groups[count].length)];
  const records=[],excluded=[];
  const hand=deck.slice();
  const b={level,quota:count,faces:deckIds,order,shifts,turn:0,secret,records,excluded,hand};
  // Try different public readings for this exact layout. Reject trivial starts
  // and verify that the recommendation rule can reach a single possibility.
  const pool=[...groups[3],...groups[4]];
  const initial=level===0?2:1,floor=[4,7,12,12,16][level];
  for(let pass=0;pass<48;pass++){
   records.length=0;
   for(let i=0;i<initial;i++){
    const mask=pool[roll(pool.length)];
    records.push({type:-1,mask,n:pop[mask&secret]});
   }
   if(initial===2&&records[0].mask===records[1].mask)continue;
   if(possible(b).length>=floor&&deducible(b))return b;
  }
  // Deterministic safety net for unusual loadouts. Keep the last separating
  // scan as a playable action, even if the starting deck is highly constrained.
  records.length=0;
  const pair=bits[people(secret)[0]]|bits[people(511^secret)[0]];
  const rest=people(511^pair);
  records.push({type:-1,mask:pair,n:1});
  for(const id of rest.slice(1)){
   const mask=bits[rest[0]]|bits[id];
   records.push({type:-1,mask,n:pop[mask&secret]});
  }
  if(!deducible(b))throw Error('Unsupported hand');
  return b;
 }
 const gift=(seed,level)=>[0,1,2,3,4][rng(seed+level*13171)(5)];
 return {cards,stops,quota,changes,shiftTurns,starter,cells,bits,pop,people,choices,target,against,possible,suggest,play,deal,gift};
})();
if(typeof module!=='undefined')module.exports=Deck;
