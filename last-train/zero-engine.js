'use strict';
const Zero=(()=>{
 const deltas=[[-1,0],[0,1],[1,0],[0,-1],[0,0]];
 function step(k,d,n){
  const [dy,dx]=deltas[d],x=k%n+dx,y=Math.floor(k/n)+dy;
  return x<0||x>=n||y<0||y>=n?-1:x+n*y;
 }
 const patrol=(b,time)=>b.loops.map(a=>a[time%a.length]);
 function move(b,s,d){
  const pos=step(s.pos,d,b.n);
  if(pos<0||b.walls.includes(pos))return null;
  const turn=s.turn+1;
  const collision=patrol(b,s.turn).includes(pos)||patrol(b,turn).includes(pos);
  const got=s.got+Number(pos===b.seals[s.got]);
  return {pos,turn,got,collision,win:!collision&&pos===b.exit&&got===3};
 }
 function solve(b,initial){
  const start=initial||{pos:b.start,turn:0,got:0};
  if(start.win)return [];
  if(start.collision)return null;
  const queue=[{s:start,prev:-1}],seen=new Set();
  for(let j=0;j<queue.length;j++){
    const {s}=queue[j];
    if(s.turn>=b.limit)continue;
    for(let d=0;d<5;d++){
      const m=move(b,s,d);
      if(!m||m.collision)continue;
      if(m.win){
        const path=[d];
        for(let k=j;k>0;k=queue[k].prev)path.push(queue[k].d);
        return path.reverse();
      }
      const key=m.got*1000+(m.turn%4)*100+m.pos;
      if(!seen.has(key)){seen.add(key);queue.push({s:m,prev:j,d})}
    }
  }
  return null;
 }
 function board(level,random=Math.random){
  const n=5+level,start=n*(n-1),exit=n-1;
  const int=max=>Math.floor(random()*max);
  for(let trial=0;trial<120;trial++){
   const taken=new Set([start,exit]),loops=[];
   for(let j=0;j<100&&loops.length<level+2;j++){
     const k=int(n-1)+int(n-1)*n;
     const loop=[k,k+1,k+1+n,k+n];
     if(loop.some(i=>taken.has(i)))continue;
     loop.forEach(i=>taken.add(i));
     if(int(2))loop.reverse();
     const offset=int(4);loops.push(loop.slice(offset).concat(loop.slice(0,offset)));
   }
   if(loops.length<level+2)continue;
   const free=Array.from({length:n*n},(_,i)=>i).filter(i=>!taken.has(i));
   const choose=()=>free.splice(int(free.length),1)[0];
   const seals=Array.from({length:3},choose),walls=Array.from({length:2+level*2},choose);
   const b={n,start,exit,loops,seals,walls,limit:65};
   const path=solve(b);
   if(path&&path.length>=10+level*4){
     b.best=path.length;b.limit=b.best+6-level;return b;
   }
  }
  // Fixed safe perimeter if a random source repeatedly supplies the same value.
  const b={n,start,exit,seals:[0,2,3],walls:[],loops:[[n+1,n+2,2*n+2,2*n+1]],best:2*(n-1),limit:2*(n-1)+6};
  return b;
 }
 return {step,patrol,move,solve,board};
})();
