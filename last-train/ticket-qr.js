'use strict';
// Local QR Model 2, fixed Version 5-L, one data block. Only used for short game links.
const TicketQR=(()=>{
 const size=37,capacity=108,parity=26;
 function times(a,b){
  let product=0;
  while(b){
   if(b&1)product^=a;
   a<<=1;
   if(a&256)a^=0x11d;
   b>>>=1;
  }
  return product;
 }
 function checks(message){
  let polynomial=[1],root=1;
  for(let i=0;i<parity;i++){
   const next=polynomial.concat(0);
   polynomial.forEach((v,j)=>next[j+1]^=times(v,root));
   polynomial=next;
   root=times(root,2);
  }
  const work=message.concat(Array(parity).fill(0));
  for(let i=0;i<message.length;i++){
   const scale=work[i];
   for(let j=0;j<polynomial.length;j++)work[i+j]^=times(polynomial[j],scale);
  }
  return work.slice(-parity);
 }
 function bytes(url){
  const text=Array.from(new TextEncoder().encode(url));
  if(text.length>106)throw new RangeError('车票链接过长');
  // Byte mode and an eight-bit length. Four terminator bits fit after the payload.
  const data=[64|(text.length>>4),(text.length&15)<<4];
  for(const octet of text){
   data[data.length-1]|=octet>>4;
   data.push((octet&15)<<4);
  }
  for(let i=0;data.length<capacity;i++)data.push(i%2?17:236);
  return data.concat(checks(data));
 }
 function blank(){
  const grid=Array.from({length:size},()=>Array(size).fill(null));
  for(const [x,y] of [[3,3],[size-4,3],[3,size-4],[30,30]]){
   const finder=x!==30;
   const radius=finder?4:2;
   for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
    const d=Math.max(Math.abs(dx),Math.abs(dy));
    if(grid[y+dy]&&x+dx>=0&&x+dx<size)grid[y+dy][x+dx]=finder?d!==2&&d!==4:d!==1;
   }
  }
  for(let i=8;i<size-8;i++)grid[i][6]=grid[6][i]=i%2===0;
  return grid;
 }
 function format(grid,pattern){
  const data=8+pattern;
  let check=data<<10;
  for(let i=14;i>=10;i--)if(check&(1<<i))check^=0x537<<(i-10);
  const word=((data<<10)|check)^0x5412;
  const bit=i=>!!(word&(1<<i));
  for(let i=0;i<15;i++){
   if(i<=7)grid[i<6?i:i+1][8]=bit(i);
   else grid[8][i===8?7:14-i]=bit(i);
   if(i<8)grid[8][size-1-i]=bit(i);
   else grid[size-15+i][8]=bit(i);
  }
  grid[size-8][8]=true;
 }
 function reverse(x,y,m){
  const p=x*y;
  switch(m){
   case 0:return (x+y)%2===0;
   case 1:return y%2===0;
   case 2:return x%3===0;
   case 3:return (x+y)%3===0;
   case 4:return (Math.floor(y/2)+Math.floor(x/3))%2===0;
   case 5:return p%2+p%3===0;
   case 6:return (p%2+p%3)%2===0;
   case 7:return ((x+y)%2+p%3)%2===0;
  }
 }
 function pattern(data,m){
  const grid=blank();
  format(grid,m);
  let k=0,up=true;
  for(let right=size-1;right>0;right-=2){
   if(right===6)right--;
   for(let row=0;row<size;row++){
    const y=up?size-1-row:row;
    for(const x of [right,right-1])if(grid[y][x]===null){
     const bit=!!(data[k>>3]&(128>>(k%8)));
     grid[y][x]=bit!==reverse(x,y,m);
     k++;
    }
   }
   up=!up;
  }
  if(k!==8*data.length+7)throw Error('车票格数错误');
  return grid;
 }
 function defects(g){
  let cost=0,dark=0;
  function line(a){
   let run=0,prev=null,bits=0;
   for(const v of a){
    run=prev===v?run+1:1;
    if(run>=5)cost+=run===5?3:1;
    prev=v;bits=((bits<<1)|Number(v))&2047;
    if(bits===0x5d0||bits===0x05d)cost+=40;
   }
  }
  g.forEach((a,y)=>{
   line(a);line(g.map(r=>r[y]));
   a.forEach((v,x)=>{
    if(v)dark++;
    if(x&&y&&v===a[x-1]&&v===g[y-1][x]&&v===g[y-1][x-1])cost+=3;
   });
  });
  return cost+10*Math.floor(Math.abs(20*dark/(size*size)-10));
 }
 function encode(url){
  const data=bytes(url);
  let best=null,min=Infinity;
  for(let m=0;m<8;m++){
   const g=pattern(data,m),value=defects(g);
   if(value<min){min=value;best=g}
  }
  return best;
 }
 function print(canvas,url,x=0,y=0,unit=6){
  const grid=encode(url);
  canvas.fillStyle='#fff';
  canvas.fillRect(x,y,(size+8)*unit,(size+8)*unit);
  canvas.fillStyle='#0b1413';
  grid.forEach((row,j)=>row.forEach((v,i)=>{
   if(v)canvas.fillRect(x+(i+4)*unit,y+(j+4)*unit,unit,unit);
  }));
 }
 return {encode,print};
})();
if(typeof module!=='undefined')module.exports=TicketQR;
