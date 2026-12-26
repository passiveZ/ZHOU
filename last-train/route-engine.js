'use strict';
// Every encounter has an independent random stream, so branches, saving and
// retries cannot perturb the puzzles generated for another player on this line.
const Route=(()=>{
 const stops=['雾港','冷库巷','白塔','旧水厂','青石桥','回声井','灯塔','东海岸'];
 const types=['票面稽查','接通信号','回声口令','生物探测','错位乘客','最后的广播'];
 const rules=[
  '对照检票规章找出唯一一张假票。',
  '转动线路，让电流从左上角传到右下角。',
  '记住站台灯点亮的顺序，原样输入口令。',
  '成组检测乘客，锁定两名体温异常的伪人。',
  '记住五个人的位置，指出交换座位的两个人。',
  '查对闸机记录，结合四份证词，找出伪人。'
 ];
 const rng=seed=>()=>{
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   return seed/4294967296;
 };
 function randomizer(seed){
  const roll=rng(seed);
  const int=n=>Math.floor(roll()*n);
  const shuffle=a=>{
   const result=[...a];
   for(let i=result.length-1;i>0;i--){const j=int(i+1);[result[i],result[j]]=[result[j],result[i]]}
   return result;
  };
  return {int,shuffle};
 }
 function line(seed){
  const {int,shuffle}=randomizer(seed);
  const schedule=[0,1,2,3,4,int(5)],main=shuffle(schedule);
  return main.map((type,j)=>{
   const next=shuffle([0,1,2,3,4].filter(x=>x!==type))[0];
   const prizes=shuffle([0,1,2]);
   return [type,next].map((t,i)=>({type:t,reward:prizes[i],seed:int(1000000000),stage:j}));
  }).concat([[{type:5,reward:2,seed:int(1000000000),stage:6}]]);
 }
 const bits=[1,2,4,8];
 const turn=v=>((v<<1)&15)|(v>>3);
 function power(board,n){
   const found=new Set(),queue=[];
   if(board[0]&8){found.add(0);queue.push(0)}
   for(const k of queue){
     const deltas=[-n,1,n,-1];
     for(let d=0;d<4;d++){
       if((d===1&&k%n===n-1)||(d===3&&k%n===0))continue;
       const v=k+deltas[d];
       if((board[k]&bits[d])&&(board[v]&bits[(d+2)%4])&&!found.has(v)){found.add(v);queue.push(v)}
     }
   }
   return {found,won:found.has(n*n-1)&&Boolean(board[n*n-1]&2)};
 }
 function circuit(int,shuffle,tier){
   const n=tier===0?3:tier===1?4:5;
   const moves=shuffle([...Array(n-1).fill(1),...Array(n-1).fill(2)]);
   const template=Array.from({length:n*n},()=>[3,5,6,9,10,12][int(6)]);
   let k=0,incoming=8;
   const path=[0];
   for(const d of moves){
     template[k]=incoming|bits[d];incoming=bits[(d+2)%4];k+=d===1?1:n;path.push(k);
   }
   template[k]=incoming|2;
   const board=template.map(v=>{
     for(let i=int(4);i>0;i--)v=turn(v);
     return v;
   });
   if(power(board,n).won)board[0]=turn(template[0]);
   if(board[0]&8)board[0]=turn(board[0]);
   if(board[0]&8)board[0]=turn(board[0]);
   return {board,n,template,path,locked:[],moves:0};
 }
 const stamp=['月','潮','灯'];
 function ticketFault(t,i,data){
   if(t.car!==data.car)return '车厢不符';
   if(t.seat!==i+1)return '座位不符';
   if(t.a>=t.b)return '乘车方向相反';
   if(t.train!=='K731')return '车次错误';
   if(t.seal!==stamp[+String(t.serial).slice(-1)%3])return '钢印与票尾不符';
   return '';
 }
 function tickets(int,tier){
   const car=1+int(3),fake=int(5),fault=int(tier===0?4:5);
   const rows=Array.from({length:5},(_,i)=>{
     const a=int(6),b=a+1+int(7-a),serial=10000+i*10000+int(9999);
     const t={a,b,car,seat:i+1,serial,seal:stamp[serial%10%3],train:'K731'};
     if(i===fake){
       if(fault===0)t.car=car%3+1;
       if(fault===1)t.seat=(i+1+int(4))%5+1;
       if(fault===2)[t.a,t.b]=[b,a];
       if(fault===3)t.train='K713';
       if(fault===4)t.seal=stamp[(serial%10+1)%3];
     }
     return t;
   });
   return {rows,car,fake,excluded:[]};
 }
 const pop=m=>m.toString(2).split('1').length-1;
 const pairs=Array.from({length:32},(_,i)=>i).filter(m=>pop(m)===2);
 function valid(c,m){
   const statement=(pop(c.targets&m)===1)===c.one;
   return statement!==Boolean(m&(1<<c.id));
 }
 function finalCase(int,shuffle){
   // Missing testimony creates two viable hypotheses. An independent gate
   // sensor distinguishes them, but its result alone is never sufficient.
   for(let attempt=0;attempt<300;attempt++){
     const mask=pairs[int(pairs.length)],silent=int(5);
     const clues=[0,1,2,3,4].filter(x=>x!==silent).map(id=>{
       const targets=shuffle(pairs.filter(p=>!(p&(1<<id))))[0];
       return {id,targets,one:(pop(targets&mask)===1)!==Boolean(mask&(1<<id))};
     });
     const possible=pairs.filter(m=>clues.every(c=>valid(c,m)));
     if(possible.length!==2)continue;
     const gate=shuffle(pairs).find(g=>pop(g&mask)===1&&possible.filter(m=>pop(m&g)===1).length===1);
     if(gate)return {mask,silent,clues,gate,selected:0,hint:-1};
   }
   return {mask:6,silent:4,gate:12,selected:0,hint:-1,clues:[
     {id:0,targets:6,one:false},{id:1,targets:5,one:false},
     {id:2,targets:9,one:true},{id:3,targets:18,one:true}
   ]};
 }
 function make({seed,stage,type}){
   const {int,shuffle}=randomizer(seed),tier=Math.floor(stage/2),car=int(3);
   if(type===0)return tickets(int,tier);
   if(type===1)return circuit(int,shuffle,tier);
   if(type===2)return {code:Array.from({length:4+tier},()=>int(5)),entry:[],replays:1,started:false};
   if(type===3)return {mask:pairs[int(10)],history:[],left:4,selected:0,car};
   if(type===4){
     const before=shuffle([0,1,2,3,4]),after=[...before],swap=shuffle([0,1,2,3,4]).slice(0,2);
     const [i,j]=swap;[after[i],after[j]]=[after[j],after[i]];
     return {before,after,mask:(1<<i)|(1<<j),selected:0,started:false,car};
   }
   return {car,...finalCase(int,shuffle)};
 }
 return {line,make,stops,types,rules,pop,pairs,ticketFault,turn,power,valid};
})();
