'use strict';
// The dispatcher's map contains public signals only. A hidden origin is used
// solely in run() to produce the observation after a player commits a move.
const SnowLine=(()=>{
 const chapters=['林间小站','回声隧道','白岭风暴'];
 const story=737755;
 const maps=[
  ['松林','北坡','炭窑','邮所','信号楼','铁厂','溪口','南站','水塔'],
  ['崖顶','风口','东岭','隧北','石屋','栈桥','旧井','隧南','驿站','山脚','河滩','石场'],
  ['雪峰','雪场','红灯','气象台','山洞','营地','冻湖','隘口','北门','风林','断桥','磨坊','林场','南门','溪谷','钟楼']
 ];
 const bit=i=>1<<i;
 const indices=m=>{
  const a=[];
  while(m){const x=m&-m;a.push(31-Math.clz32(x));m^=x}
  return a;
 };
 const count=m=>{
  let n=0;while(m){m&=m-1;n++}return n;
 };
 const valid=n=>Number.isInteger(n)&&n>=100000&&n<=999999;
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
 function random(seed){
  const int=n=>{
   seed=(seed+0x6D2B79F5)|0;
   let t=Math.imul(seed^(seed>>>15),1|seed);
   t=t+Math.imul(t^(t>>>7),61|t)^t;
   return Math.floor(((t^(t>>>14))>>>0)/4294967296*n);
  };
  function shuffled(items){
   const a=items.slice();
   for(let i=a.length-1;i>0;i--){
    const j=int(i+1);[a[i],a[j]]=[a[j],a[i]];
   }
   return a;
  }
  return {int,shuffled};
 }
 function distances(n,edges){
  const d=times(n,i=>times(n,j=>i===j?0:99));
  for(const [a,b] of edges)d[a][b]=d[b][a]=1;
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
  return d;
 }
 function rails(level,rng){
  const width=level?4:3,height=level===2?4:3,n=width*height;
  const ids=times(n,i=>i);
  let edges=[];
  for(const i of ids){
   if(i%width!==width-1)edges.push([i,i+1]);
   if(i+width<n)edges.push([i,i+width]);
  }
  // Remove random tracks without isolating a stop or leaving a long tail.
  let left=level*2;
  if(left)for(const edge of rng.shuffled(edges)){
   const next=edges.filter(e=>e!==edge);
   const d=distances(n,next);
   if(d.some(row=>Math.max(...row)>width+height-1))continue;
   if(d.filter(row=>row.filter(x=>x===1).length===1).length>level)continue;
   edges=next;
   if(!--left)break;
  }
  const d=distances(n,edges);
  const single=d.map(row=>ids.filter(j=>row[j]<=1));
  const express=d.map(row=>ids.filter(j=>row[j]===2));
  return {width,height,n,ids,d,edges,single,express};
 }
 function schedule(net,rng,turns,start){
  let prior=[];
  return times(turns,()=>{
   const swaps=[];
   let used=0;
   const dest=net.ids.slice();
   // The depot is never paired. Waiting in the garage cannot win.
   const deck=rng.shuffled(net.edges.filter(edge=>!edge.includes(start)));
   for(const [a,b] of deck.filter(e=>!prior.includes(e)).concat(prior)){
    const pair=bit(a)|bit(b);
    if(used&pair)continue;
    swaps.push([a,b]);dest[a]=b;dest[b]=a;used|=pair;
   }
   prior=deck.filter(([a,b])=>dest[a]===b);
   return {swaps,dest};
  });
 }
 // Each gold segment is a two-way exchange. This permutation is its own inverse.
 function shift(mask,signal){
  let moved=0;
  while(mask){
   const x=mask&-mask;
   moved|=bit(signal.dest[31-Math.clz32(x)]);
   mask^=x;
  }
  return moved;
 }
 const BRAKE=1,BOOST=2;
 const action=(to,tool=0)=>to+16*tool;
 const toolOf=a=>a>>4;
 const toOf=a=>a&15;
 const win=s=>s.mask===bit(s.here);
 const over=(b,s)=>win(s)||s.turn>=b.limit;
 const initial=b=>({turn:0,here:b.start,mask:b.possible,kits:b.tools,echo:-1});
 function options(b,s){
  if(over(b,s))return [];
  const a=b.single[s.here].slice();
  if(s.kits&BRAKE)a.push(...b.single[s.here].map(i=>action(i,BRAKE)));
  if(s.kits&BOOST)a.push(...b.express[s.here].map(i=>action(i,BOOST)));
  return a;
 }
 function trace(b,from,a){
  const to=toOf(a);
  return toolOf(a)===BOOST?[from,b.single[from].find(i=>b.d[i][to]===1),to]:[from,to];
 }
 function hearing(b,turn,distance){
  if(distance===0)return 0;
  if(b.fog[turn])return 4;
  return Math.min(b.cap,distance);
 }
 function bands(b){
  return [false,true].map(fog=>b.d.map(row=>{
   const groups=[0,0,0,0,0];
   for(let i=0;i<b.n;i++)groups[!row[i]?0:fog?4:Math.min(b.cap,row[i])]|=bit(i);
   return groups;
  }));
 }
 function forecast(b,s,a){
  const to=toOf(a),tool=toolOf(a),turn=s.turn;
  const moved=tool===BRAKE?s.mask:shift(s.mask,b.moves[turn]);
  const groups=b.bands[+b.fog[turn]][to],results=[];
  for(let echo=0;echo<groups.length;echo++){
   const mask=moved&groups[echo];
   if(mask)results.push({turn:turn+1,here:to,mask,kits:s.kits&~tool,echo});
  }
  return {moved,results};
 }
 // Reverse reachability for a *known* target is an inexpensive necessary
 // condition. It cannot certify a strategy against multiple possible targets.
 function reachability(b,limit){
  const reach=times(limit+1,()=>times(b.tools+1,()=>new Uint16Array(b.n)));
  for(let t=limit-1;t>=0;t--){
   const now=reach[t],next=reach[t+1];
   for(let kit=0;kit<=b.tools;kit++)for(const p of b.ids){
    let moving=0,frozen=0;
    for(const j of b.single[p]){
     moving|=bit(j)|next[kit][j];
     if(kit&BRAKE)frozen|=bit(j)|next[kit^BRAKE][j];
    }
    if(kit&BOOST)for(const j of b.express[p])moving|=bit(j)|next[kit^BOOST][j];
    now[kit][p]=frozen|shift(moving,b.moves[t]);
   }
  }
  return reach;
 }
 // OR over patrol moves, AND over every possible observation. No access to
 // the actual target. A negative result means only that no sure win exists.
 function strategy(b,limit=b.limit){
  const reach=reachability(b,limit);
  const memo=new Map();
  function find(s){
   if(win(s))return -2;
   const {turn,here,mask,kits}=s;
   if(turn>=limit||(mask&~reach[turn][kits][here]))return -1;
   const key=(((turn*4+kits)*16+here)*65536)+mask;
   if(memo.has(key))return memo.get(key);
   const candidates=[];
   for(const a of options(b,s)){
    const {results}=forecast(b,s,a);
    if(results.some(v=>v.echo&&(v.mask&~reach[v.turn][v.kits][v.here])))continue;
    let worst=0,cost=0;
    for(const v of results)if(v.echo){
     const n=count(v.mask);
     worst=Math.max(worst,n);
     cost+=n*n*10+indices(v.mask).reduce((r,i)=>r+b.d[v.here][i],0);
    }
    const score=1000*worst+cost+(toolOf(a)?25:0);
    candidates.push({a,score,results});
   }
   candidates.sort((x,y)=>x.score-y.score);
   for(const {a,results} of candidates){
    if(results.every(v=>v.echo===0||find(v)>=0)){
     memo.set(key,a);return a;
    }
   }
   memo.set(key,-1);return -1;
  }
  return find;
 }
 function advise(b,s){
  if(over(b,s))return null;
  for(let until=s.turn+1;until<=b.limit;until++){
   const a=strategy(b,until)(s);
   if(a>=0)return {a,until};
  }
  return null;
 }
 function build(level,code,draw){
  const rng=random(code+level*1000003+draw*7000019);
  const net=rails(level,rng);
  const {n,d,ids}=net;
  const start=n-(level===0?2:rng.int(2)+2);
  const limit=[7,8,9][level],cap=level===1?2:3;
  const moves=schedule(net,rng,limit,start);
  const fog=times(limit,t=>level===2&&(t===1||t===4||t===7));
  const tools=[0,1,3][level];
  const pool=ids.filter(i=>i!==start&&(!level||d[start][i]>1)&&d[start][moves[0].dest[i]]>(level===2?2:1));
  // The first bell is for listening. An opening capture is never required.
  const possible=pool.reduce((m,i)=>m|bit(i),0);
  const b={...net,start,level,cap,limit,tools,fog,moves,possible};
  b.bands=bands(b);
  return b;
 }
 function make(level,code=story){
  if(!valid(code)||!Number.isInteger(level)||level<0||level>2)throw RangeError('Invalid snow line');
  for(let draw=0;draw<25;draw++){
   const b=build(level,code,draw);
   if(count(b.possible)<[4,6,7][level])continue;
   const best=advise(b,initial(b));
   if(!best||best.until<[3,4,5][level]||best.until>[5,6,7][level])continue;
   b.par=best.until;
   b.limit=b.par+[2,1,0][level];
   b.moves.length=b.fog.length=b.limit;
   return b;
  }
  // A fixed validated timetable is also available on low-end devices.
  if(code!==story)return make(level,story);
  throw Error('Invalid story line');
 }
 function origin(b,code){
  const pool=indices(b.possible);
  return pool[random((code^0x63bd3)+b.level*877).int(pool.length)];
 }
 function run(b,first,path){
  if(!Number.isInteger(first)||first<0||first>=b.n||!(b.possible&bit(first))||!Array.isArray(path)||path.length>b.limit)throw RangeError('Invalid itinerary');
  let state=initial(b),target=first;
  const log=[state],trail=[target];
  for(const a of path){
   if(!options(b,state).includes(a))throw RangeError('Invalid patrol move');
   const t=state.turn;
   if(toolOf(a)!==BRAKE)target=b.moves[t].dest[target];
   const echo=hearing(b,t,b.d[toOf(a)][target]);
   state=forecast(b,state,a).results.find(v=>v.echo===echo);
   if(!state||!(state.mask&bit(target)))throw Error('Impossible signal');
   log.push(state);trail.push(target);
  }
  return {state,log,trail};
 }
 return {chapters,story,maps,valid,indices,bit,count,shift,action,toolOf,toOf,win,over,initial,options,trace,forecast,strategy,advise,make,origin,run};
})();
if(typeof module!=='undefined')module.exports=SnowLine;
