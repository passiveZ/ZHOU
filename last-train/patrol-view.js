'use strict';
// Projection into a station built of 1 x 1.44 wall panels. No GPU or external runtime required.
const StationView=(()=>{
 const P=Patrol;
 const actors=[[2,333,50],[340,257,85],[602,309,73],[935,256,82],[1203,331,40]];
 let source,faces,material,book,ground,roof;
 const make=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d');
 };
 const asset=name=>new Promise(resolve=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>resolve(null);
  img.src=name+'.webp';
 });
 function light(g,x,y,r,color){
  const fall=g.createRadialGradient(x,y,0,x,y,r);
  fall.addColorStop(0,color);fall.addColorStop(1,'transparent');
  g.fillStyle=fall;g.fillRect(x-r,y-r,r*2,r*2);
 }
 function label(g,x,y,text,size,color){
  g.fillStyle=color;g.font='bold '+size+'px sans-serif';g.textAlign='center';
  g.fillText(text,x,y);
 }
 function plate(img,k){
  const g=make(384,512);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  if(img)g.drawImage(img,0,0,384,512);
  else{rect(0,0,384,512,'#aeb3aa');rect(0,222,384,290,'#617674')}
  if(k===1||k===2){
   rect(21,101,343,109,'#0b0c09aa');rect(19,98,343,108,'#e6e8cf');
   rect(22,101,337,102,k===1?'#095849':'#7e2f21');
   label(g,190,157,k===1?'雾 港   线':'禁止越线',39,'#f2ecdb');
   label(g,190,190,k===1?'W U G A N G    /    K 7 3 1':'S T A F F   O N L Y',16,'#f2ecdb');
  }
  if(k===3){
   rect(75,130,241,253,'#07171acc');rect(69,124,241,253,'#c1b595');
   rect(76,130,227,48,'#912e1d');label(g,189,166,'寻 人 启 事',31,'#e8e6d1');
   rect(139,196,102,100,'#444340');label(g,190,265,'?',49,'#c8c6ae');
   for(let i=0;i<5;i++)rect(88,310+i*10,184-i%3*14,4,'#787157');
  }
  if(k===4){
   rect(0,0,384,512,'#4e4a45');
   for(let j=0;j<28;j++){
    const y=j*18;
    rect(0,y,384,2,'#151615');rect(0,y+2,384,3,'#898078');rect(0,y+5,384,5,'#655d57');
   }
   rect(0,181,384,87,'#200905c9');
   label(g,192,224,'切换底片通行',36,'#ffd3b2');label(g,192,252,'F I L M   O N L Y',16,'#ffd3b2');
   for(let j=0;j<12;j++)rect(j*34,440,18,23,'#e7a952');
  }
  if(k===5){
   for(let i=0;i<2;i++){
    const x=45+29*i;rect(x-3,0,33,510,'#0005');
    rect(x,0,20,510,'#252321');rect(x+4,0,13,510,'#676055');rect(x+6,0,3,510,'#b6ad86');
   }
   rect(66,194,193,158,'#292826');rect(65,192,189,153,'#626359');rect(71,198,175,141,'#34372e');
   rect(73,200,171,137,'#5a5b52');rect(92,220,132,44,'#252825');
   for(let j=0;j<6;j++)rect(112,280+j*7,99,3,'#252825');
   light(g,116,242,44,'#ff2014');rect(109,236,14,12,'#ffd3b1');
  }
  const s=g.createLinearGradient(0,0,0,512);
  for(const [stop,color] of [[0,'#010b0bef'],[.17,'#031c2025'],[.48,'#00151818'],[.84,'#01111255'],[1,'#031412ed']])s.addColorStop(stop,color);
  rect(0,0,384,512,s);
  for(const y of [18,30,42]){
   rect(0,y,384,10,'#0b1211');rect(0,y+1,384,3,'#57564b');rect(120,y-2,8,15,'#25312d');
  }
  if(k===6){
   rect(105,78,174,36,'#31322f');rect(111,84,162,17,'#ffe7ad');
   light(g,192,114,150,'#ffb63299');rect(119,86,146,11,'#fffdd1');
  }
  rect(0,486,384,3,'#777967');rect(0,489,384,23,'#17201f');
  return g.canvas;
 }
 // Make a periodic surface for the fluorescent fittings and their pools of light.
 function surfaces(){
  ground=new Uint8ClampedArray(512*512);roof=new Uint8ClampedArray(512*512);
  for(let i=0;i<ground.length;i++){
   const x=i&511,y=i>>9,u=Math.abs(x-256),v=Math.abs(y-256),n=Math.random()-.5;
   const d=Math.hypot(u*1.3,v*.87);
   let stone=53+16*Math.sin(4*x/512*Math.PI)*Math.sin(4*y/512*Math.PI)+21*n;
   if(x%64<2||y%64<2)stone=27;
   if(x%64===2||y%64===2)stone=73;
   const pool=69/(1+d*d*.00021);
   ground[i]=stone*.75+pool+(u<15&&v<87?35+45*n:0);
   let panel=43+n*24+pool*.75;
   if(x%64<4||y%128<6)panel*=.37;
   if(u<23&&v<100)panel=32;
   if(u>3&&u<16&&v<83)panel=251;
   if(u>153&&u<192)panel=18+33*(x%11)/11;
   roof[i]=panel;
  }
 }
 function artwork([tiles,sprites,pursuer]){
  material=Array.from({length:7},(_,k)=>plate(tiles,k));
  faces=actors.map(([x,w,y],i)=>{
   const g=make(w,985-y);
   if(sprites)g.drawImage(sprites,x,y,w,985-y,0,0,w,985-y);
   else{g.fillStyle='#393b3a';g.fillRect(13,30,w-26,815);label(g,w/2,370,P.people[i],47,'#fff')}
   return g.canvas;
  });
  book=make(180,260);
  book.fillStyle='#412617';book.fillRect(0,0,180,260);
  book.fillStyle='#e9ca81';book.fillRect(8,10,164,237);
  book.fillStyle='#7e1e17';book.fillRect(16,25,148,57);
  label(book,90,65,'手 记',32,'#ffebcf');label(book,90,184,'731',53,'#703921');
  faces.push(book.canvas,pursuer||faces[3]);
  surfaces();
 }
 // Named stations can replace all seven wall treatments without changing collisions.
 function playhouse(img,k){
  const g=make(384,512);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const border=(x,y,w,h,a,c)=>{g.strokeStyle=c;g.lineWidth=a;g.strokeRect(x,y,w,h)};
  const oval=(x,y,rx,ry,c,angle=0)=>{
   g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
  };
  const antique='#b88f49',ivory='#f7dfaf',dark='#241514';
  rect(0,0,384,512,'#361b15');
  if(k<2||k===4){
   if(img)g.drawImage(img,0,0,384,512);
  }else{
   rect(0,20,384,324,'#532a27');
   for(let i=-1;i<7;i++)for(let j=1;j<12;j++){
    g.save();g.translate(i*64+(j%2)*32,j*32);
    for(let n=-2;n<=2;n++)oval(n*5,0,1.9,13,'#775139',n*.35);
    g.restore();
   }
   for(let i=0;i<3;i++){
    rect(i*128,328,127,184,'#43251e');
    border(i*128+8,342,112,145,6,'#211514');
    border(i*128+16,350,96,129,3,'#82543a');
    border(i*128+21,355,86,119,2,'#211413');
   }
   rect(0,323,384,16,'#392318');rect(0,322,384,4,antique);
  }
  if(k===1||k===4){
   const y=k===1?128:202;
   rect(16,y,352,104,dark);border(19,y+3,346,98,4,antique);
   border(27,y+11,330,82,2,antique);
   label(g,192,y+51,k===1?'旧 戏 院':'切换底片通行',k===1?39:34,ivory);
   label(g,192,y+80,k===1?'O L D   T H E A T R E':'F I L M    O N L Y',16,antique);
   if(k===4){
    for(let j=0;j<2;j++){
     oval(160+j*64,350,17,24,'#ad7b39');oval(160+j*64,350,10,17,dark);
    }
    rect(189,16,6,478,'#231316c0');
   }
  }
  if(k===2||k===3){
   rect(82,54,235,289,'#1b0b0acd');rect(76,49,232,286,'#bb9e6d');border(84,57,216,270,3,'#562b1f');
   rect(92,66,200,247,'#86271c');
   for(let i=0;i<26;i++){
    g.save();g.translate(192,186);g.rotate(i/26*Math.PI*2);rect(-2,21,4,72,'#b0522d');g.restore();
   }
   const c=k===3?'#222124':'#f2d19b',alt=k===3?'#ebb871':'#382221';
   oval(192,182,57,72,c);
   for(const d of [-1,1]){
    oval(192+d*23,173,21,9,alt,-d*.39);
    oval(192+d*30,190,5,17,alt,d*.5);
    oval(192+d*23,174,4,4,'#ee4932');
   }
   oval(192,221,17,k===3?16:4,alt);
   label(g,192,101,k===3?'幕 后':'夜 戏',29,ivory);
   label(g,192,287,k===3?'请 勿 回 头':'午 夜 专 场',22,ivory);
  }
  if(k===6){
   oval(192,210,55,74,dark);oval(192,210,45,64,antique);
   rect(185,102,14,218,'#6a4e2a');
   light(g,192,175,180,'#ff9921d9');
   rect(165,114,54,107,'#ffbd74');
   rect(176,116,32,94,'#fff6bb');
   for(const y of [105,218])rect(158,y,68,14,antique);
   for(const x of [163,217])rect(x,108,4,117,'#864c2a');
   oval(192,245,9,17,antique);
   light(g,192,170,105,'#ffe08b99');
  }
  for(let i=0;i<4800;i++){
   const x=Math.random()*384,y=Math.random()*512;
   rect(x,y,.5+Math.random()*2,.9+Math.random()*2,i%2?'#1c0a0633':'#f5bb8521');
  }
  for(let x of [0,376])rect(x,0,8,512,'#28150f');
  const shade=g.createLinearGradient(0,0,0,512);
  shade.addColorStop(0,'#170606db');shade.addColorStop(.31,'#10000000');
  shade.addColorStop(.7,'#10000000');shade.addColorStop(1,'#10060bc4');
  rect(0,0,384,512,shade);
  for(const y of [14,32,480])rect(0,y,384,4,antique);
  return g.canvas;
 }
 let stageSet,red;
 function loadSet(){
  if(!red)red=asset('curtain').then(img=>{stageSet=Array.from({length:7},(_,i)=>playhouse(img,i))});
  return red;
 }
 function ready(plan){
  if(!source)source=Promise.all(['tiles','commuters','inspector'].map(asset)).then(artwork);
  return plan?.name===10?Promise.all([source,loadSet()]):source;
 }
 function makeView(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  let W=0,H=0,F,bg,depth,falloff;
  function resize(){
   const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
   const h=Math.min(560,Math.round(Math.sqrt(399000/ratio)));
   const w=Math.max(1,Math.round(h*ratio));
   if(W===w&&H===h)return;
   canvas.width=W=w;canvas.height=H=h;F=Math.min(.865*W,1.05*H);
   bg=ctx.createImageData(W,H);depth=new Float32Array(W);
   falloff=ctx.createRadialGradient(W/2,H*.47,H*.085,W/2,H*.47,Math.hypot(W,H)*.53);
   falloff.addColorStop(0,'#00000000');falloff.addColorStop(.6,'#00101235');falloff.addColorStop(1,'#000304e8');
  }
  function horizontals(p,dx,dy,horizon,film,stage){
   const buffer=bg.data;
   let i=0;
   for(let y=0;y<H;y++){
    const isFloor=y>=horizon,layer=isFloor?ground:roof;
    const d=Math.min(38,(isFloor?.665:.775)*F/(.0001+Math.abs(y-horizon)));
    const ds=d/F*128,sx=-dy*ds,sy=dx*ds;
    let u=(p.x-.5+d*dx)*128-sx*W/2,v=(p.y-.5+d*dy)*128-sy*W/2;
    const dim=1/(1+d*d*.075);
    const r=film?1.05:stage?.98:.67,g=film?.48:stage?.67:.87,b=film?.39:stage?.48:.85;
    for(let x=0;x<W;x++,u+=sx,v+=sy){
     const tex=layer[(u&511)|((v&511)<<9)];
     const l=tex===251?Math.max(78,310*dim):tex*dim;
     buffer[i++]=6+r*l;buffer[i++]=12+g*l;buffer[i++]=13+b*l;buffer[i++]=255;
    }
   }
   ctx.putImageData(bg,0,0);
  }
  function render(b,g,time,stride,reduce=false){
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   resize();
   const {p,film,hunt,ghost,shots}=g;
   const horizon=H*(.465+(reduce?0:Math.sin(stride*8)*.009));
   const dx=Math.cos(p.a),dy=Math.sin(p.a);
   const stage=g.plan?.name===10;
   horizontals(p,dx,dy,horizon,film,stage);
   ctx.fillStyle=film?'#1e080b':stage?'#1d0b12':'#071519';ctx.imageSmoothingEnabled=false;
   for(let x=0;x<W;x++){
    const t=(x-W*.5)/F;
    const hit=P.cast(b.map,p,dx-dy*t,dy+dx*t,film);
    const {d,u,side}=hit;
    depth[x]=d;
    const size=F/d,top=horizon-.775*size,height=1.44*size;
    const offset=Math.min(383,Math.max(0,Math.floor(u*384)));
    const k=(hit.x*31+hit.y*53+(side?0:5)+7*b.level)%17;
    const index=hit.v==='+'?4:[0,0,1,0,5,6,0,0,3,0,2,5,0,0,6,0,0][k];
    const tex=stage?stageSet[index]:material[index];
    ctx.drawImage(tex,offset,0,1,512,x,top,1,height);
    ctx.globalAlpha=Math.min(.964,.18+(side?.14:0)+.7*d*d/(d*d+16)+t*t*.32+(film?.08:0));
    ctx.fillRect(x,Math.floor(top),1,Math.ceil(height)+1);
    if(top+height<H){
     ctx.globalAlpha=.1/(1+d*.23);
     ctx.drawImage(tex,offset,90,1,376,x,top+height,1,height*.5);
    }
    ctx.globalAlpha=1;
   }
   ctx.imageSmoothingEnabled=true;
   const show=[...b.objects];
   if(hunt&&film)show.push({...ghost,id:6});
   const projections=show.map(t=>{
    const a=t.x-p.x,c=t.y-p.y;
    return {t,d:dx*a+dy*c,r:dx*c-dy*a};
   }).filter(v=>v.d>.05).sort((a,c)=>c.d-a.d);
   for(const {t,d,r} of projections){
    const book=t.id===5,enemy=t.id===6;
    const img=faces[t.id],pixel=F/d;
    const cx=W*.5+r*pixel;
    const foot=horizon+pixel*(.665-(book?.28:0));
    const h=(book?.36:enemy?1.28:.94)*pixel,w=h*img.width/img.height;
    if(cx+w*.5<0||cx-w*.5>W)continue;
    const l=Math.max(0,Math.floor(cx-w*.5)),right=Math.min(W,Math.ceil(cx+w*.5));
    ctx.save();ctx.beginPath();
    for(let i=l;i<right;){
     if(depth[i]<d){i++;continue}
     const start=i++;
     while(i<right&&depth[i]>=d)i++;
     ctx.rect(start,0,i-start,H);
    }
    ctx.clip();
    const x=cx-w*.5;
    ctx.fillStyle='#050a0bbd';ctx.beginPath();
    ctx.ellipse(cx,foot,w*.5,h*.04,0,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(0,foot);ctx.scale(1,-.76);ctx.globalAlpha=.24;
    ctx.drawImage(img,x,0,w,h);ctx.restore();
    const sway=enemy&&!reduce?Math.sin(time*5)*.014*pixel:0;
    ctx.drawImage(img,x+sway,foot-h,w,h);
    if(enemy)light(ctx,x+.25*w,foot-h*.3,w*.4,'#eb271399');
    ctx.restore();
    if(cx<6||cx>W-6||depth[Math.floor(cx)]<d)continue;
    if(book)light(ctx,cx,foot-h*.5,h*1.2,'#ffd37660');
    if(!enemy){
     const y=Math.max(16,Math.floor(foot-h-14)),text=book?'?':String(t.index+1);
     const saved=book?g.memo:shots[t.index]===3;
     ctx.fillStyle=saved?'#235447':'#101a1b';ctx.fillRect(cx-13,y-13,26,26);
     ctx.lineWidth=1;ctx.strokeStyle=saved?'#85ffe3':'#e9bc79';ctx.strokeRect(cx-13,y-13,26,26);
     label(ctx,cx,y+6,text,17,saved?'#95f7e5':'#ffeac1');
    }
   }
   if(film){
    ctx.fillStyle='#9a322448';ctx.fillRect(0,0,W,H);
   }
   ctx.fillStyle=falloff;ctx.fillRect(0,0,W,H);
  }
  return render;
 }
 return {ready,makeView};
})();
