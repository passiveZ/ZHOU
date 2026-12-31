'use strict';
// A lamp sees a count on one straight line. It never returns which miniature
// cast a shadow. Geometry, public measurements and the solver are separate.
const ShadowPlatform=(()=>{
 const bits=Uint8Array.from({length:4096},(_,n)=>{
  let v=0;while(n){n&=n-1;v++}return v;
 });
 const bit=i=>1<<i,all=n=>bit(n)-1;
 const seats=Array.from({length:12},(_,i)=>i);
 const ids=mask=>seats.filter(i=>mask&bit(i));
 const cache=new Map();
 const pool=(n,k)=>{
  const key=n*20+k;
  if(!cache.has(key)){
   const a=[];for(let i=0;i<=all(n);i++)if(bits[i]===k)a.push(i);
   cache.set(key,a);
  }
  return cache.get(key);
 };
 const dirs=[
  {label:'横灯',sign:'横',x:1,z:0},
  {label:'纵灯',sign:'纵',x:0,z:1},
  {label:'顺斜灯',sign:'斜',x:1,z:1},
  {label:'逆斜灯',sign:'反',x:-1,z:1}
 ];
 const key=(p,d)=>[p.z,p.x,p.x-p.z,p.x+p.z][d];
 function lines(board){
  const a=[];
  for(let d=0;d<board.axes;d++){
   const map=new Map();
   board.people.forEach((p,i)=>{
    const k=key(p,d);map.set(k,(map.get(k)||0)|bit(i));
   });
   for(const [k,m] of map)if(bits[m]>=2)a.push({d,k,m});
  }
  return a;
 }
 function lit(board,r){
  const a=[];
  for(let z=0;z<board.size;z++)for(let x=0;x<board.size;x++)if(key({x,z},r.d)===r.k)a.push({x,z});
  return a;
 }
 const accepts=(r,m)=>r.fog?(bits[r.m&~m]&1)===r.value:bits[r.m&~m]===r.value;
 const solutions=(b,readings=b.rays)=>pool(b.people.length,b.quota).filter(m=>readings.every(r=>accepts(r,m)));
 const badLines=(b,m)=>b.rays.map((r,i)=>accepts(r,m)?-1:i).filter(i=>i>=0);
 const amount=r=>r.fog?(r.value?'奇数':'偶数'):r.value+' 道';
 const rule=(board,m)=>Number.isInteger(m)&&m>=0&&m<=all(board.people.length)&&bits[m]===board.quota;
 function random(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
 }
 function shuffle(list,rng){
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 const curve=[
  // floor width, passengers, impostors, lamp directions, damaged plates, contradiction depth
  [3,5,1,2,0,0],[3,6,2,2,0,0],[4,7,2,2,0,0],
  [4,8,2,3,0,1],[4,8,2,3,1,1],[4,9,3,3,1,1],
  [5,10,3,4,1,1],[5,11,3,4,2,1],[5,12,4,4,2,2]
 ];
 // Use only public counts. For a given plate, how many of the remaining
 // mimics could be inside its beam? An endpoint forces a group when every
 // possibility puts either nobody or everybody in it.
 function analyze(b,limit=2,record=true){
  const full=all(b.people.length),total=b.quota;
  function walk(h,f,level){
   const steps=[];let depth=0;
   const finish=status=>({h,f,depth,status,steps});
   advance:while(true){
    const unknown=full&~(h|f),remaining=total-bits[f];
    if(remaining<0||remaining>bits[unknown]){
     if(record)steps.push({type:'quota',h,f,fail:true});
     return finish('conflict');
    }
    if(unknown&&(remaining===0||remaining===bits[unknown])){
     const addH=remaining===0?unknown:0,addF=unknown^addH;
     if(record)steps.push({type:'quota',h,f,addH,addF});
     h|=addH;f|=addF;continue;
    }
    for(let index=0;index<b.rays.length;index++){
     const r=b.rays[index],inside=r.m&unknown,outside=unknown^inside;
     const size=bits[r.m],known=bits[r.m&f];
     let lo=99,hi=-1;
     for(let n=Math.max(0,remaining-bits[outside]);n<=Math.min(remaining,bits[inside]);n++){
      const shadows=size-known-n;
      if((r.fog?(shadows&1):shadows)!==r.value)continue;
      if(n<lo)lo=n;
      hi=n;
     }
     if(hi<0){
      if(record)steps.push({type:'beam',index,h,f,fail:true});
      return finish('conflict');
     }
     const addH=(hi===0?inside:0)|(lo===remaining?outside:0);
     const addF=(lo===bits[inside]?inside:0)|(remaining-hi===bits[outside]?outside:0);
     if(addH||addF){
      if(record)steps.push({type:'beam',index,h,f,addH,addF,lo,hi});
      h|=addH;f|=addF;continue advance;
     }
    }
    if(!unknown)return finish('solved');
    let proof=null;
    for(let d=1;d<=level&&!proof;d++){
     for(const i of ids(unknown)){
      for(const fake of [false,true]){
       const trial=walk(h|(fake?0:bit(i)),f|(fake?bit(i):0),d-1);
       if(trial.status!=='conflict')continue;
       if(!proof||trial.steps.length<proof.trial.steps.length){
        proof={type:'assume',i,h,f,fake,trial,addH:fake?bit(i):0,addF:fake?0:bit(i)};
       }
      }
      if(proof&&!record)break;
     }
    }
    if(!proof)return finish('stuck');
    depth=Math.max(depth,proof.trial.depth+1);
    if(record)steps.push(proof);
    h|=proof.addH;f|=proof.addF;
   }
  }
  return walk(0,0,limit);
 }
 function draw(level,seed){
  const [size,n,quota,axes,fog,depth]=curve[level];
  const rng=random(seed);
  const people=shuffle(Array.from({length:size*size},(_,i)=>i),rng).slice(0,n).sort((a,b)=>a-b)
   .map(i=>({x:i%size,z:Math.floor(i/size)}));
  const b={size,people,quota,axes,rays:[]},masks=pool(n,quota);
  const secret=masks[Math.floor(rng()*masks.length)];
  const beams=shuffle(lines(b),rng);
  let marks=fog;
  for(const r of beams){
   const count=bits[r.m&~secret];
   r.fog=marks>0&&bits[r.m]>=3&&masks.some(m=>Math.abs(count-bits[r.m&~m])===2);
   if(r.fog)marks--;
   r.value=r.fog?count%2:count;
  }
  if(marks)return null;
  const lost=beams.map(r=>masks.filter(m=>!accepts(r,m)));
  const hits=new Uint8Array(all(n)+1);
  for(const cut of lost)for(const m of cut)hits[m]++;
  if(masks.some(m=>m!==secret&&!hits[m]))return null;
  const frequency=Array(axes).fill(0);
  for(const r of beams)frequency[r.d]++;
  const candidates=beams.map((r,i)=>i).sort((i,j)=>Number(beams[i].fog)-Number(beams[j].fog)||frequency[beams[j].d]-frequency[beams[i].d]);
  for(const i of candidates){
   if(lost[i].every(m=>hits[m]>1))for(const m of lost[i])hits[m]--;
   else b.rays.push(beams[i]);
  }
  if(new Set(b.rays.map(r=>r.d)).size<axes||b.rays.filter(r=>r.fog).length!==fog)return null;
  if(b.rays.length<[2,3,4,4,4,5,6,6,7][level]||b.rays.length>9)return null;
  const seen=b.rays.reduce((v,r)=>v|r.m,0);
  if(bits[seen]<n-1)return null;
  b.rays.sort((r,s)=>r.d-s.d||r.k-s.k);
  const proof=analyze(b,depth,false);
  if(proof.status!=='solved'||proof.depth!==depth||proof.f!==secret)return null;
  return b;
 }
 const valid=code=>typeof code==='string'&&/^[1-9]\d{5}$/.test(code);
 function make(code){
  if(!valid(code))return null;
  const stage=Number(code[0])-1,rng=random((+code*19937+3443)>>>0);
  let b=null;
  for(let n=0;n<16&&!b;n++)b=draw(stage,Math.floor(rng()*4294967296));
  if(!b){
   const catalog=typeof ShadowSeeds!=='undefined'?ShadowSeeds:require('./shadow-seeds.js');
   const a=catalog[stage];
   b=draw(stage,a[Math.floor(rng()*a.length)]);
  }
  const flipX=rng()<.5,flipZ=b.axes===3?flipX:rng()<.5,swap=rng()<.5;
  const looks=shuffle(seats,rng),order=shuffle(ids(all(b.people.length)),rng);
  const people=order.map((i,j)=>{
   const p=b.people[i];
   const x=flipX?b.size-1-p.x:p.x,z=flipZ?b.size-1-p.z:p.z;
   return {x:swap?z:x,z:swap?x:z,look:looks[j]};
  });
  const rays=b.rays.map(r=>{
   const m=order.reduce((a,i,j)=>r.m&bit(i)?a|bit(j):a,0);
   const d=r.d<2?(swap?r.d^1:r.d):(flipX!==flipZ?r.d^1:r.d);
   return {m,d,k:key(people[ids(m)[0]],d),value:r.value,fog:r.fog};
  }).sort((r,s)=>r.d-s.d||r.k-s.k);
  const result={code,stage,size:b.size,quota:b.quota,axes:b.axes,people,rays};
  if(solutions(result).length!==1)throw Error('站台影纹未通过唯一性检查');
  return result;
 }
 return {dirs,ids,all,bits,curve,key,lines,lit,accepts,solutions,badLines,rule,amount,random,shuffle,analyze,draw,valid,make};
})();
if(typeof module!=='undefined')module.exports=ShadowPlatform;
