'use strict';
const Deduction=(()=>{
 // The five bits of each hypothesis are the five passengers' identities.
 const ids=[0,1,2,3,4],pop=m=>ids.reduce((a,j)=>a+((m>>j)&1),0);
 const all=Array.from({length:32},(_,i)=>i);
 const labels=[
 ['未报到的乘客','名单上有人重复签了两次。',[1],0,0],
 ['两张空票','两张空票从闸机里掉了出来。',[2],0,0],
 ['坏掉的话筒','红色话筒会把整句话反过来播。',[2],1,0],
 ['无人接听','有一份笔录只剩一串杂音。',[2],0,1],
 ['错号','车票被风吹走了一半，人数只能估计。',[1,2],0,0],
 ['第三声汽笛','第三次汽笛响后，有一个话筒接反了。',[1,2],1,0],
 ['迷失的影子','两个座位下面都有一条反接的信号线。',[2,3],2,0],
 ['倒车','广播里的乘客人数可能偏大，也可能偏小。',[1,2,3],0,0],
 ['水下站台','水淹了一个话筒，另一个只会反着播。',[2,3],1,1],
 ['两个人的沉默','两份录音彻底损坏，幸好还能读到红外记录。',[1,2,3],0,2],
 ['风暴眼','线路一片混乱，三份笔录需要反向解读。',[1,2,3],3,1],
 ['查无此人','通行总数已丢失。最后一份热源记录还在。',[1,2,3,4],2,1]
 ];
 const fits=(q,m)=> (pop(q.mask&m)===q.n)===q.yes;
 const consistent=(q,m)=>q.lost||fits(q,m)===(q.id<0||q.reverse===!!(m&(1<<q.id)));
 const possible=(b,items=b.items)=>all.filter(m=>b.counts.includes(pop(m))&&items.every(q=>consistent(q,m)));
 function make(index,seed){
   let x=seed;
   const next=limit=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return Math.floor(x/4294967296*limit)};
   const one=arr=>arr[next(arr.length)];
   const [, ,counts,flip,loss]=labels[index],answer=one(all.filter(m=>counts.includes(pop(m))));
   for(let attempt=0;attempt<1200;attempt++){
     const order=ids.slice();
     for(let j=4;j>0;j--){const k=next(j+1);[order[j],order[k]]=[order[k],order[j]]}
     const clues=ids.map(id=>{
       const j=order.indexOf(id);
       if(j<loss)return {id,lost:true};
       const reverse=j<loss+flip;
       const size=index===0?1:index<4?one([1,2]):one([2,2,3,3,4]);
       const mask=one(all.filter(m=>pop(m)===size&&!(m&(1<<id))));
       const n=size<3?1:one([1,2]);
       const yes=(pop(mask&answer)===n)===(reverse===Boolean(answer&(1<<id)));
       return {id,mask,n,yes,reverse};
     });
     const b={index,seed,answer,counts,items:clues};
     const pool=all.filter(m=>counts.includes(pop(m)));
     if(clues.some(q=>!q.lost&&pool.filter(m=>consistent(q,m)).length<2))continue;
     const candidates=possible(b);
     if(index>=9){
       if(candidates.length<2)continue;
       const mask=one(all.filter(m=>pop(m)===2||pop(m)===3));
       b.items.push({id:-1,mask,n:pop(mask&answer),yes:true});
     }
     if(possible(b).length!==1)continue;
     const necessary=b.items.filter((q,k)=>!q.lost&&possible(b,b.items.filter((_,j)=>j!==k)).length>1);
     if(necessary.length<(attempt<150?Math.min(4,index+2):2))continue;
     return b;
   }
   // A chain of trustworthy head-count observations resolves even a failed draw.
   const items=ids.map(id=>{
      if(id<loss)return {id,lost:true};
      const reverse=id<loss+flip,mask=1<<((id+1)%5);
      return {id,mask,n:1,yes:!!(mask&answer)===(reverse===!!(answer&(1<<id))),reverse};
   });
   const b={index,seed,counts,answer,items};
   for(const mask of all.filter(m=>pop(m)===2)){
     const set=possible(b);
     if(set.length===1)break;
     if(set.some(m=>pop(m&mask)!==pop(answer&mask)))items.push({id:-1,mask,n:pop(answer&mask),yes:true});
   }
   return b;
 }
 const seatsText=m=>ids.filter(i=>m&(1<<i)).map(i=>'0'+(i+1)+'号').join('、');
 function sentence(q){
   if(q.lost)return '录音损坏，无法辨认。';
   const list=seatsText(q.mask);
   if(pop(q.mask)===1)return list+(q.yes?'是伪人。':'是人类。');
   if(pop(q.mask)===2&&q.n===1)return list+'身份'+(q.yes?'不同。':'相同。');
   return list+'中，伪人数'+(q.yes?'等于':'不等于')+q.n+'。';
 }
 function deduction(b,known){
   const qs=b.items.filter(q=>!q.lost);
   for(let size=1;size<=qs.length;size++){
    for(let m=1;m<1<<qs.length;m++){
     const set=qs.filter((_,i)=>m&(1<<i));
     if(set.length!==size)continue;
     const cases=possible(b,set);
     const id=ids.find(j=>!(known&(1<<j))&&cases.every(v=>!((v^b.answer)&(1<<j))));
     if(id!==undefined)return {id,set,cases};
    }
   }
 }
 return {make,labels,possible,consistent,sentence,seatsText,deduction,pop};
})();
