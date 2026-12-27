'use strict';
// Each permutation maps a name (its row) to an original cabinet (its value).
// Witnesses are fallible. The three recovered records are always reliable.
const ClaimOffice=(()=>{
 const goods=[
  ['红伞','雨落的时候才开花，绽开一片绯色。','伞骨上系着一截与站钟相连的红线。'],
  ['怀表','贴近耳边能听见脚步，裂纹爬过了十二。','表盖里藏着一张双人合影，两人都穿着你的制服。'],
  ['铁皮火车','也长轮子，也会冒烟，却从来开不出掌心。','车头的红漆还未干，蹭在指尖像一枚停止信号。'],
  ['搪瓷杯','花开在白色的墙上，花枝对面长着一只耳朵。','杯底刻着值班室的地址。那里十七年前就停用了。'],
  ['布兔','两片长耳朵垂下来，格子补丁盖着一颗棉花心。','缝线藏着一枚小小的平安扣，背面是你的姓。'],
  ['相机','只有一只黑眼睛，眨一下，就能把昨天留下。','里面还有最后一格胶卷，拍的是空无一人的柜台。'],
  ['铜钥匙','尾巴上系着红绳，一排牙齿只会咬开一扇门。','齿缝里卡着一片漆，和信号房的门一个颜色。'],
  ['日记本','绿色的壳里有许多页，一条黄丝带记住了读到哪里。','最后一页歪歪扭扭地写着，别再让他们上车。'],
  ['口琴','一排小窗子，送一口气进去，就有人在里面唱歌。','侧面刻着旧站名，浸过水的木头已经发胀。']
 ];
 const range=n=>Array.from({length:n},(_,i)=>i);
 const perms=[];
 function orders(n){
  if(!perms[n]){
   const out=[];
   function add(list,rest){
    if(!rest.length)out.push(list);
    else rest.forEach(i=>add([...list,i],rest.filter(j=>j!==i)));
   }
   add([],range(n));perms[n]=out;
  }
  return perms[n];
 }
 function stream(seed){
  let x=seed>>>0;
  function roll(n){
   x=(Math.imul(1664525,x)+1013904223)>>>0;
   return Math.floor(x*n/4294967296);
  }
  function shuffle(list){
   const a=list.slice();
   for(let i=a.length-1;i>0;i--){
    const j=roll(i+1);[a[i],a[j]]=[a[j],a[i]];
   }
   return a;
  }
  return {roll,shuffle,pick:arr=>arr[roll(arr.length)]};
 }
 function truth(c,a){
  const v=a[c.p],w=a[c.q];
  switch(c.kind){
   case 'is':return v===c.x;
   case 'except':return v!==c.x;
   case 'either':return v===c.x||v===c.y;
   case 'edge':return (v===0||v===a.length-1)===c.yes;
   case 'parity':return (v+1)%2===c.x;
   case 'left':return v<w;
   case 'right':return v>w;
   case 'near':return Math.abs(v-w)===1;
   case 'gap':return Math.abs(v-w)===2;
   case 'far':return Math.abs(v-w)>1;
   case 'next':return v===w+1;
   default:throw Error('未知的寄存关系');
  }
 }
 function words(c,names,items,statement=true){
  const me=statement?'我':names[c.p],other=names[c.q];
  const a=me+'的原柜',b=other+'的原柜';
  switch(c.kind){
   case 'is':return me+'寄存的是'+goods[items[c.x]][0]+'。';
   case 'except':return me+'没有寄存'+goods[items[c.x]][0]+'。';
   case 'either':return me+'寄存的东西是'+goods[items[c.x]][0]+'或'+goods[items[c.y]][0]+'。';
   case 'edge':return a+(c.yes?'在最左或最右。':'不在两端。');
   case 'parity':return a+'号是'+(c.x?'奇数。':'偶数。');
   case 'left':return a+'号比'+other+'的小。';
   case 'right':return a+'号比'+other+'的大。';
   case 'near':return a+'和'+b+'紧挨着。';
   case 'gap':return a+'和'+b+'中间正好隔一个柜。';
   case 'far':return a+'和'+b+'不相邻。';
   case 'next':return a+'就在'+b+'右边第一格。';
   default:throw Error('未知的记录');
  }
 }
 function pool(n){
  const items=range(n),out=[];
  for(const p of items){
   for(const x of items){
    out.push({p,kind:'except',x},{p,kind:'is',x});
    for(let y=x+1;y<n;y++)out.push({p,kind:'either',x,y});
   }
   for(const x of [0,1])out.push({p,kind:'parity',x},{p,kind:'edge',yes:!!x});
   for(const q of items)if(p!==q){
    for(const kind of ['near','left','right','far','gap','next'])out.push({p,q,kind});
   }
  }
  return out;
 }
 function liar(claims,a){
  let who=-1;
  for(const c of claims)if(!truth(c,a)){
   if(who>=0)return -1;
   who=c.p;
  }
  return who;
 }
 function solutions(claims,records){
  return orders(claims.length).filter(a=>records.every(c=>truth(c,a))&&liar(claims,a)>=0);
 }
 // Proof certificate: eliminate each possible liar with a sequence of public facts.
 function proof(claims,records){
  const n=claims.length;
  return range(n).map(fake=>{
   let a=orders(n);
   const counts=[];
   for(const [index,c] of [...records,...claims].entries()){
    const expected=index<records.length||c.p!==fake;
    a=a.filter(r=>truth(c,r)===expected);
    counts.push(a.length);
   }
   return {fake,counts,permutations:a};
  });
 }
 function makePuzzle(seed,level){
  const n=4+level,idx=range(n),rng=stream(seed);
  const answer=rng.shuffle(idx),fake=rng.roll(n);
  const all=pool(n).filter(c=>level!==0||!['next','gap','far'].includes(c.kind));
  const speakers=idx.map(i=>all.filter(c=>c.p===i&&truth(c,answer)===(i!==fake)&&
   (level===0||c.kind!=='is')&&(level!==2||c.kind!=='except')));
  const known=all.filter(c=>truth(c,answer)&&(level===0||c.kind!=='is'));
  for(let trial=0;trial<180;trial++){
   const claims=speakers.map(list=>rng.pick(list));
   if(level&&claims.filter(c=>c.q!==undefined).length<level)continue;
   // Two speakers must not just repeat a relationship word for word.
   if(claims.some(c=>c.q!==undefined&&claims[c.q].q===c.p))continue;
   const options=solutions(claims,[]);
   if(options.length<4)continue;
   const suspects=options.map(a=>liar(claims,a));
   if(new Set(suspects).size<2+level)continue;
   const atom=rng.shuffle(known).filter(c=>!claims.includes(c)).map(c=>{
    const allowed=options.map(a=>truth(c,a));
    const kept=allowed.filter(Boolean).length;
    return {c,allowed,kept};
   }).filter(t=>t.kept>=3&&t.kept<options.length);
   if(atom.length<3)continue;
   // The remaining two sources must still admit at least one different culprit.
   function incomplete(a,b){
    return a.allowed.some((ok,i)=>ok&&b.allowed[i]&&suspects[i]!==fake);
   }
   for(let k=0;k<260;k++){
    const a=rng.pick(atom),b=rng.pick(atom),c=rng.pick(atom);
    if(!incomplete(a,b)||!incomplete(a,c)||!incomplete(b,c))continue;
    if(a.allowed.filter((ok,i)=>ok&&b.allowed[i]&&c.allowed[i]).length!==1)continue;
    const records=[a.c,b.c,c.c];
    if(new Set(records.map(r=>r.p)).size<2||new Set(records.map(r=>r.kind)).size<2)continue;
    if(orders(n).filter(row=>records.every(r=>truth(r,row))).length<2)continue;
    if(solutions(claims,records).length!==1)continue;
    return {claims,records,answer,fake};
   }
  }
  return null;
 }

 // Device 1. Chain the torn tickets. Each joint has a distinct punch.
 const stamps=['★','☂','☾','●','◆','✚','▲','✿','♣'];
 function ticketSet(level,r){
  const n=3+level;
  const cut=r.shuffle(stamps).slice(0,n+1);
  const start=r.shuffle(range(n));
  if(start.every((v,i)=>v===i))start.push(start.shift());
  return {kind:0,start,cut};
 }
 // Device 2. Slide and rotate the transparent tracing over the register.
 function stencil(d,state){
  const [x,y,turn]=state;
  return d.shape.map(pt=>{
   let [a,b]=pt;
   for(let t=0;t<turn;t++)[a,b]=[d.width-1-b,a];
   return (b+y)*d.side+(a+x);
  }).sort((a,b)=>a-b);
 }
 function lampSet(level,r){
  const width=level===2?4:3,side=5+level,limit=side-width;
  const shape=r.shuffle(range(width*width)).slice(0,4+level).map(i=>[i%width,Math.floor(i/width)]);
  const d={kind:1,width,side,shape};
  const place=()=>[r.roll(limit+1),r.roll(limit+1),r.roll(4)];
  d.marks=stencil(d,place());
  d.start=farStart(d,place,level+2);return d;
 }
 // Device 3. A drive wheel may move one adjacent reel as well. Odd modulus
 // allows the three-way coupling on the final tape to be solved from every offset.
 function tapeSet(level,r){
  const links=[[[0],[1]],[[0,1],[1,2],[2]],[[0,1],[1,2],[2,0]]][level];
  const mod=5,place=()=>links.map(()=>r.roll(mod));
  const d={kind:2,links,mod,marks:place()};
  d.start=farStart(d,place,level+2);return d;
 }
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>b[i]===v);
 function done(d,a){
  if(d.kind===0)return a.every((v,i)=>v===i);
  return same(d.kind===1?stencil(d,a):a,d.marks);
 }
 function moves(d){
  if(d.kind===1)return [0,1,2,3,4];
  if(d.kind===2)return d.links.flatMap((_,i)=>[2*i,2*i+1]);
  return d.start.flatMap((_,i)=>range(i).map(j=>j*10+i));
 }
 function move(d,a,cmd){
  const next=a.slice();
  if(d.kind===0){
   const i=Math.floor(cmd/10),j=cmd%10;
   if(i<0||j<0||i>=a.length||j>=a.length)return next;
   [next[i],next[j]]=[a[j],a[i]];
  }else if(d.kind===1){
   const [dx,dy]=[[-1,0],[1,0],[0,-1],[0,1],[0,0]][cmd];
   next[0]+=dx;next[1]+=dy;
   if(cmd===4)next[2]=(next[2]+1)%4;
   if(next[0]<0||next[1]<0||Math.max(next[0],next[1])>d.side-d.width)return a.slice();
  }else{
   const change=cmd%2?1:-1;
   for(const at of d.links[Math.floor(cmd/2)])next[at]=(next[at]+change+d.mod)%d.mod;
  }
  return next;
 }
 function path(d,start){
  const queue=[{a:start,steps:[]}],seen=new Set([start.join()]),choices=moves(d);
  for(let head=0;head<queue.length;head++){
   const {a,steps}=queue[head];
   if(done(d,a))return steps;
   for(const cmd of choices){
    const b=move(d,a,cmd),key=b.join();
    if(!seen.has(key)){queue.push({a:b,steps:steps.concat(cmd)});seen.add(key)}
   }
  }
  throw Error('设备无可达路径');
 }
 function farStart(d,place,min){
  // Keep first draws away from solved positions. Always terminate on unusual seeds.
  let best,dist=-1;
  for(let i=0;i<24;i++){
   const a=place(),l=path(d,a).length;
   if(l>dist){best=a;dist=l}
   if(l>=min)return a;
  }
  if(dist===0){
   const m=moves(d).find(cmd=>!done(d,move(d,best,cmd)));
   return move(d,best,m);
  }
  return best;
 }
 function validDevice(d,a){
  if(!Array.isArray(a)||a.length!==d.start.length||!a.every(Number.isSafeInteger))return false;
  if(d.kind===0)return a.every((v,i)=>a.indexOf(v)===i&&v>=0&&v<a.length);
  if(d.kind===1)return a[0]>=0&&a[1]>=0&&Math.max(a[0],a[1])<=d.side-d.width&&a[2]>=0&&a[2]<4;
  return a.every(v=>v>=0&&v<d.mod);
 }
 function issue(code,level){
  if(!Number.isInteger(code)||code<100000||code>999999||![0,1,2].includes(level))throw Error('无效的寄存编号');
  const n=4+level,seed=code*7919+level*751;
  const r=stream(code),start=[0,4,9][level];
  const people=r.shuffle(range(15)).slice(start,start+n);
  const cases=r.shuffle(range(goods.length));
  const items=level===0?cases.slice(0,4):level===1?cases.slice(4):r.shuffle(cases).slice(0,6);
  const puzzle=makePuzzle(seed,level)||makePuzzle(731,level);
  if(!puzzle)throw Error('无法生成寄存记录');
  const t=stream(seed^0x73ba9);
  const devices=[ticketSet(level,t),lampSet(level,t),tapeSet(level,t)];
  const memory=t.roll(n);
  return {...puzzle,people,items,devices,memory,n};
 }
 function audit(samples=1000){
  const results=[];
  for(let level=0;level<3;level++){
   let repairs=0,invalid=0,needless=0;
   const fakes=range(4+level).map(()=>0);
   for(let i=0;i<samples;i++){
    const b=issue(100000+(i*1667)%900000,level);
    const list=solutions(b.claims,b.records);
    if(list.length!==1||!same(list[0],b.answer)||liar(b.claims,list[0])!==b.fake)invalid++;
    b.records.forEach((_,j)=>{
     const rows=solutions(b.claims,b.records.filter((_,k)=>k!==j));
     if(!rows.some(a=>liar(b.claims,a)!==b.fake))needless++;
    });
    for(const d of b.devices){
     const s=path(d,d.start);
     if(!s.length||!done(d,s.reduce((a,m)=>move(d,a,m),d.start)))invalid++;
     repairs+=s.length;
    }
    fakes[b.fake]++;
   }
   results.push({批次:level+1,样本:samples,题目或设备异常:invalid,可省证据:needless,平均修复步数:repairs/samples,伪人分布:fakes.join(' / ')});
  }
  console.table(results);return results;
 }
 return {issue,orders,stream,truth,words,goods,solutions,liar,proof,stencil,done,move,moves,path,validDevice,audit};
})();
if(typeof module!=='undefined')module.exports=ClaimOffice;
