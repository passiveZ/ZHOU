'use strict';
const assert=require('node:assert/strict');
const S=require('./snow-engine.js');
const many=Number(process.argv[2]||1000);
// Separate breadth-first distance calculation and plain candidate lists.
function control(b){
 const graph=b.ids.map(()=>[]);
 for(const [a,c] of b.edges){
  graph[a].push(c);graph[c].push(a);
  assert.equal(Math.abs(a%b.width-c%b.width)+Math.abs(Math.floor(a/b.width)-Math.floor(c/b.width)),1);
 }
 const dist=b.ids.map(p=>{
  const values=b.ids.map(()=>Infinity);
  values[p]=0;
  const q=[p];
  for(const v of q)for(const y of graph[v])if(values[y]===Infinity){
   values[y]=values[v]+1;q.push(y);
  }
  assert.equal(q.length,b.n);return values;
 });
 assert.deepEqual(dist,b.d);
 const tables=b.moves.map(m=>{
  const r=b.ids.slice();
  for(const [a,c] of m.swaps){
   assert.equal(dist[a][c],1);assert.equal(a,r[a]);assert.equal(c,r[c]);
   r[a]=c;r[c]=a;
  }
  assert.deepEqual(r,m.dest);
  return r;
 });
 function groups(list,turn,a){
  const result={};
  const place=a%16;
  for(const first of list){
   const last=a>=16&&a<32?first:tables[turn][first];
   const away=dist[place][last];
   const echo=!away?0:b.level===2&&turn%3===1?4:Math.min(away,b.level===1?2:3);
   (result[echo]??=[]).push(last);
  }
  return result;
 }
 function moves(tools,place){
  const choices=[place,...graph[place]];
  if(tools&1)choices.push(...choices.map(i=>i+16));
  if(tools&2)choices.push(...b.ids.filter(i=>dist[i][place]===2).map(i=>i+32));
  return choices.sort((x,y)=>x-y);
 }
 // No reachability pruning or shared solver state. The reference policy must
 // be able to handle every indistinguishable outcome, without knowing a seed.
 function forced(left){
  const cache=new Map();
  function visit(list,turn,place,kits){
   if(turn===left)return false;
   const key=[turn,place,kits,...list.sort((a,c)=>a-c)].join(',');
   if(cache.has(key))return cache.get(key);
   const yes=moves(kits,place).some(a=>Object.entries(groups(list,turn,a))
    .every(([echo,next])=>echo==='0'||visit(next,turn+1,a%16,kits^Math.floor(a/16))));
   cache.set(key,yes);return yes;
  }
  return visit(S.indices(b.possible),0,b.start,b.tools);
 }
 return {dist,tables,groups,moves,forced};
}
for(let l=0;l<3;l++){
 let attempts=0;
 const distribution={},minimum=4+l;
 for(let i=0;i<many;i++){
  const code=i===0?S.story:100000+((i*83317)%900000);
  const b=S.make(l,code),first=S.initial(b),model=control(b);
  assert.deepEqual(b,S.make(l,code));
  assert.equal(b.limit-b.par,2-l);
  assert.equal(S.win(first),false);
  assert.equal(S.strategy(b,b.par-1)(first),-1);
  if(i<5){
   assert(model.forced(b.par));
   assert(!model.forced(b.par-1));
  }
  const find=S.strategy(b,b.par);
  assert(b.moves.every(move=>move.dest[b.start]===b.start));
  const actual=S.origin(b,code);
  const idle=S.run(b,actual,Array(b.limit).fill(b.start));
  assert(S.over(b,idle.state)&&!S.win(idle.state));
  assert(idle.trail.every(i=>i!==b.start));
  assert(S.indices(b.possible).includes(actual));
  const checked=new Set();
  for(const start of S.indices(b.possible)){
   let path=[],s=first,list=S.indices(b.possible),target=start,kits=b.tools;
   while(!S.over(b,s)){
    const a=find(s);
    assert(a>=0);
    const options=model.moves(kits,s.here);
    assert.deepEqual(options,S.options(b,s).sort((x,y)=>x-y));
    const key=[s.turn,s.here,s.mask,s.kits].join(':');
    if(!checked.has(key)){
     checked.add(key);
     for(const choice of options){
      const m=model.groups(list,s.turn,choice);
      const preview=S.forecast(b,s,choice);
      assert.equal(preview.results.length,Object.keys(m).length);
      for(const value of preview.results){
       assert.deepEqual(S.indices(value.mask),m[value.echo].sort((a,c)=>a-c));
       if(!s.turn)assert.notEqual(value.echo,0);
      }
      const stops=S.trace(b,s.here,choice);
      assert.equal(stops.length,choice>=32?3:2);
      for(let j=1;j<stops.length;j++)assert(model.dist[stops[j-1]][stops[j]]<=1);
     }
    }
    if(a<16||a>=32)target=model.tables[s.turn][target];
    kits^=Math.floor(a/16);
    path.push(a);
    const expected=model.groups(list,s.turn,a);
    const {state,trail}=S.run(b,start,path);
    assert.equal(trail.at(-1),target);
    list=expected[state.echo];
    assert(list.includes(target));assert.equal(state.here,a%16);
    assert.equal(kits,state.kits);assert.deepEqual(S.indices(state.mask),list.sort((x,y)=>x-y));
    s=state;
   }
   assert.equal(s.here,target);
   assert.equal(s.echo,0);assert(S.win(s));assert(path.length<=b.par);
   assert.deepEqual(S.options(b,s),[]);
   attempts++;
  }
  assert.throws(()=>S.run(b,actual,[999]));
  assert.throws(()=>S.run(b,b.start,[]));
  if(i===0)assert.equal(b.par,minimum);
  distribution[b.par]=(distribution[b.par]||0)+1;
 }
 console.log(S.chapters[l],many,'maps',attempts,'possible starts verified',distribution);
}
assert.throws(()=>S.make(3));assert.throws(()=>S.make(1,'731024'));
