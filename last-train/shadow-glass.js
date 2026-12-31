'use strict';
// Glass negatives found in the nine cases. Each groove is a pair of
// compass directions (0 up, 1 right, 2 down, 3 left). A tile may carry two.
const ShadowGlass=(()=>{
 const shapes=['I','L','L','L','S','L','L','L','I'];
 const start=[0,1,3,2,1,2,0,2,0];
 const periods=shapes.map(k=>k==='L'?4:2);
 const valid=a=>Array.isArray(a)&&a.length===9&&a.every((v,i)=>Number.isInteger(v)&&v>=0&&v<periods[i]);
 const symbols=['上','右','下','左'];
 function sides(i,v){
  const base=shapes[i]==='I'?[[0,2]]:shapes[i]==='L'?[[0,1]]:[[0,1],[2,3]];
  return base.map(pair=>pair.map(n=>(n+v)%4));
 }
 function trace(a){
  if(!valid(a))throw Error('Invalid negative');
  const tiles=a.map((v,i)=>sides(i,v).map(pair=>({pair,light:0})));
  function ray(x,y,light,goal){
   let from=3,count=0;
   const seen=new Set();
   while(x>=0&&x<3&&y>=0&&y<3){
    const i=y*3+x,k=i*4+from;
    if(seen.has(k))return false;
    seen.add(k);
    const part=tiles[i].find(r=>r.pair.includes(from));
    if(!part)return false;
    count++;part.light|=light;
    const dir=part.pair[0]===from?part.pair[1]:part.pair[0];
    x+=[0,1,0,-1][dir];y+=[-1,0,1,0][dir];from=(dir+2)%4;
   }
   return x===3&&y===goal&&count>0;
  }
  const gold=ray(0,0,1,0),jade=ray(0,2,2,2);
  const lit=tiles.flat().filter(p=>p.light).length;
  return {tiles,gold,jade,lit,done:gold&&jade&&lit===10};
 }
 return {shapes,start,periods,valid,symbols,sides,trace};
})();
if(typeof module!=='undefined')module.exports=ShadowGlass;
