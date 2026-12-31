'use strict';
// Only public badge numbers, an unlocked cover and an optional badge title
// enter the image. The QR always targets the station home page.
const RailCertificate=(()=>{
 const url='https://passivez.github.io/ZHOU/last-train/';
 const serif='"Noto Serif CJK SC","Songti SC","STSong",serif';
 const sans='system-ui,"Microsoft YaHei",sans-serif';
 const mono='monospace';
 const ink='#193732',paper='#f4ead0',gold='#e4c695',faint='#97866b',red='#a73b27';
 async function paint({rank,cover,pin,earned,day,total}){
  const c=document.createElement('canvas');c.width=1080;c.height=1440;
  const g=c.getContext('2d');
  const text=(s,x,y,size,fill=ink,font=sans,align='left',weight=600)=>{
   g.font=weight+' '+size+'px '+font;g.textBaseline='alphabetic';g.textAlign=align;g.fillStyle=fill;g.fillText(s,x,y);
  };
  const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const edge=(x,y,w,h,col,k=2)=>{g.lineWidth=k;g.strokeStyle=col;g.strokeRect(x,y,w,h)};
  const image=new Image();image.src=cover+'.webp';
  await Promise.all([image.decode().catch(()=>{}),document.fonts?.ready]);
  box(0,0,1080,1440,'#081513');
  box(35,35,1010,1370,paper);
  box(35,35,1010,493,ink);
  const w=image.naturalWidth,h=image.naturalHeight,scale=Math.max(1010/w,493/h);
  if(w)g.drawImage(image,(w-1010/scale)/2,(h-493/scale)/2,1010/scale,493/scale,35,35,1010,493);
  const dark=g.createLinearGradient(35,0,994,0);
  dark.addColorStop(0,'#040f11ed');dark.addColorStop(.52,'#050e105c');dark.addColorStop(1,'#0a101015');
  box(35,35,1010,493,dark);
  edge(56,56,968,1330,gold);
  edge(62,62,956,1318,gold,1);
  text('K 7 3 1    /    雾 港 线',100,146,32,'#bcdfd2');
  text('末班车',96,306,132,paper,serif,'left',900);
  text('夜 班 通 行 证',103,419,46,gold,serif);
  box(35,505,1010,26,ink);
  for(let i=0;i<36;i++)box(36+29*i,514,9,7,gold);
  text(rank,100,633,62,ink,serif,'left',900);
  text(earned.length+' / '+total,979,631,62,red,mono,'right',700);
  text(pin?'佩戴徽章　·　'+pin:'雾港站　·　夜间调度室',103,696,32,ink);
  text('已 收 集 徽 章',974,696,27,ink,sans,'right');
  box(101,733,878,3,faint);
  const columns=12,rows=Math.ceil(total/columns);
  const height=Math.min(57,Math.floor(314/rows));
  for(let i=0;i<total;i++){
   const x=102+i%columns*74,y=764+Math.floor(i/columns)*height,width=62,stamped=earned.includes(i);
   g.save();
   if(stamped){
    g.translate(x+width/2,y+height/2);g.rotate((i*31%9-4)*.012);g.translate(-x-width/2,-y-height/2);
    box(x,y,width,height-9,earned.length===total?red:ink);
    edge(x+4,y+4,width-8,height-17,'#f3daa266',1.5);
   }else edge(x,y,width,height-9,'#c8b996',2);
   text(String(i+1).padStart(2,'0'),x+width/2,y+height/2+5,26,stamped?paper:'#928468',mono,'center');
   g.restore();
  }
  for(let n=0;n<40;n++)box(102+n*22,1076,11,2,faint);
  text(earned.length===total?'全线通行':'雾港夜班',99,1192,59,red,serif,'left',900);
  text('扫码进入车站',103,1260,35,ink);
  text(day.replaceAll('-',' . '),103,1327,29,'#675c48',mono);
  g.save();g.translate(583,1231);g.rotate(-.13);
  edge(-86,-86,172,172,red,5);edge(-78,-78,156,156,red);
  [...'雾港车站'].forEach((s,k)=>text(s,k%2?36:-36,k<2?-11:57,62,red,serif,'center',800));g.restore();
  box(745,1109,240,240,'#d2c09a');
  TicketQR.print(g,url,753,1117,5);
  return c;
 }
 async function show(info){
  popup('夜班通行证','<div id="certificate" aria-live="polite">正在印制…</div>'+
   '<p id="certStatus">图片只显示称号、徽章和日期。二维码只打开车站。换设备请用「成绩迁移」。</p>',[['返回']]);
  const root=$('certificate'),note=$('certStatus');
  try{
   const canvas=await paint(info);
   if(!root.isConnected)return;
   const image=new Image();image.alt=info.rank+'，收集徽章 '+info.earned.length+' / '+info.total;
   image.src=canvas.toDataURL('image/png');root.replaceChildren(image);
   const save=document.createElement('a');
   save.download='K731-pass-'+info.earned.length+'.png';save.href=image.src;
   save.id='saveCertificate';save.textContent='保存通行证';save.className='hot';sheet.lastElementChild.append(save);
   if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
    canvas.toBlob(blob=>{
     if(!blob||!root.isConnected)return;
     const file=new File([blob],save.download,{type:'image/png'});
     const data={files:[file],title:'末班车 · 夜班通行证'};
     if(!navigator.canShare(data))return;
     const btn=document.createElement('button');btn.textContent='分享图片';
     btn.onclick=async()=>{try{await navigator.share(data)}catch(e){if(e.name!=='AbortError')note.textContent='未能直接分享，也可以长按通行证保存。'}};
     sheet.lastElementChild.append(btn);
    },'image/png');
   }
  }catch{if(root.isConnected)root.textContent='此浏览器没能生成图片。徽章仍保存在本机。'}
 }
 return {show};
})();
