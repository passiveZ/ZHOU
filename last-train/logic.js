"use strict";
// Each bit represents one seat. A set bit means a mimic.
const seats = [0,1,2,3,4];
const count = mask => seats.filter(i => mask & (1 << i)).length;
const number = i => '0' + (i+1);
const pick = list => list[Math.floor(Math.random()*list.length)];
const masks = n => Array.from({length:32},(_,i)=>i).filter(i=>count(i)===n);

function truth(clue,mask) {
  return (count(mask & clue.targets) === clue.n) === clue.yes;
}
function conflicts(clues,mask) {
  return seats.filter(i=>truth(clues[i],mask)===Boolean(mask & (1<<i)));
}
function describe({targets,n,yes}) {
  const people=seats.filter(i=>targets & (1<<i)).map(i=>number(i)+'号');
  if(people.length===1) return people[0]+(yes?'是伪人。':'是人类。');
  const who=people.join('、');
  if(people.length===2 && n===1) return who+(yes?'的身份不同。':'的身份相同。');
  return who+'中，'+(yes?'恰好':'并非恰好')+'有'+n+'名伪人。';
}
function puzzle(level) {
  const pool=masks(level===0?1:2);
  const answer=pick(pool);
  // Reject ambiguous sets, tautologies and answers given away by one statement.
  for(let attempt=0;attempt<2000;attempt++){
    const used=new Set();
    const clues=seats.map(i=>{
      const size=attempt>500?1:[[1,1,1,1,1],[1,2,1,2,2],[2,3,2,3,2]][level][(i+answer)%5];
      const possible=masks(size).filter(m=>!(m & (1<<i)));
      const fresh=possible.filter(m=>!used.has(m));
      const targets=pick(fresh.length?fresh:possible);
      used.add(targets);
      const n=size===3?pick([1,2]):1;
      return {targets,n,yes:(count(answer & targets)===n)!==Boolean(answer & (1<<i))};
    });
    const errors=pool.map(m=>conflicts(clues,m));
    if(errors.filter(e=>!e.length).length!==1) continue;
    if(seats.some(i=>errors.filter(e=>!e.includes(i)).length<2)) continue;
    if(level===2 && attempt<250 && !errors.some(e=>e.length===1)) continue;
    return {answer,clues};
  }
  // A directed cycle fixes every identity up to inversion. The quota breaks the tie.
  return {answer,clues:seats.map(i=>{
    const targets=1<<((i+1)%5);
    return {targets,n:1,yes:Boolean(answer & targets)!==Boolean(answer & (1<<i))};
  })};
}
