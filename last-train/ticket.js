'use strict';
// Print from the public result only. A player's actual dossier never reaches this renderer.
const RailTicket=(()=>{
 const D=RailDates;
 async function paint(issue,row){
  const canvas=document.createElement('canvas');
  const w=1080,h=1440;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  const invitation=!!issue.craft&&!row,perfect=!invitation&&D.good(row)===3,late=!invitation&&row[4]>=780;
  const photo=new Image();photo.src=(invitation?'printer':late?'vault':perfect?'dawn':'night')+'.webp';
  await Promise.all([photo.decode().catch(()=>{}),document.fonts?.ready]);
  const cream='#f2e5c8',mint='#a5e5d2',ink='#202c29',rust='#a43d2d',sand='#d9c7a1';
  const font='system-ui,"PingFang SC","Microsoft YaHei",sans-serif';
  const serif='"Noto Serif CJK SC","Songti SC",serif';
  function text(s,x,y,pt,color,weight=600,align='left',face=font){
   ctx.font=weight+' '+pt+'px '+face;ctx.fillStyle=color;
   ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);
  }
  function rect(x,y,a,b,fill){
   ctx.fillStyle=fill;ctx.fillRect(x,y,a,b);
  }
  function rule(y,dashes=[]){
   ctx.beginPath();ctx.moveTo(100,y);ctx.lineTo(980,y);
   ctx.lineWidth=3;ctx.setLineDash(dashes);ctx.strokeStyle='#9c865f';ctx.stroke();ctx.setLineDash([]);
  }
  rect(0,0,w,h,'#0a1515');
  rect(40,38,1000,h-76,cream);
  if(photo.naturalWidth){
   const a=photo.naturalWidth,b=photo.naturalHeight;
   const scale=Math.max(1000/a,540/b);
   ctx.drawImage(photo,(a-1000/scale)/2,(b-540/scale)/2,1000/scale,540/scale,40,38,1000,540);
  }else rect(40,38,1000,540,'#162424');
  const shade=ctx.createLinearGradient(40,0,1040,0);
  shade.addColorStop(0,'#031212eb');shade.addColorStop(.89,'#07151642');
  rect(40,38,1000,540,shade);
  const fade=ctx.createLinearGradient(0,350,0,578);
  fade.addColorStop(0,'#050d0e00');fade.addColorStop(1,'#050d0eaa');
  rect(40,350,1000,228,fade);
  text('K 7 3 1   /   雾 港 线',100,134,37,mint,650);
  text('末班车',94,318,139,'#fff2d9',800,'left',serif);
  ctx.save();ctx.translate(620,264);ctx.rotate(.07);
  ctx.lineWidth=5;ctx.strokeStyle='#f67250';ctx.strokeRect(-29,-91,58,182);
  Array.from('查无此人').forEach((s,j)=>text(s,0,j*42-48,34,'#fc835e',800,'center',serif));ctx.restore();
  text(invitation?'十五位乘客，只有五个人在说谎。':late?'列车停在了地图之外。':perfect?'所有人都赶上了天亮。':'站台上，脚步声又多了一道。',100,493,40,cream,650,'left',serif);
  const heading=issue.craft?(invitation?'工坊邀请票':'工坊题'):issue.daily?'每日谜题':issue.match?'同题挑战':'经典值班';
  const code=issue.craft?RailStudio.label(issue.craft):issue.daily?issue.day:issue.match?'NO. '+issue.match:'K731';
  text(heading,99,677,52,ink,800,'left',serif);
  text(code,978,675,45,rust,700,'right','monospace');
  rule(715);
  (invitation?[true,true,true]:D.parts(row[1])).forEach((ok,i)=>{
   const x=100+300*i;
   rect(x,757,280,153,ok?'#23443e':'#893c30');
   text('0'+(i+1)+'　车厢',x+140,810,31,ok?mint:'#ffd1b4',600,'center');
   text(invitation?(i?'两名伪人':'一名伪人'):ok?'安全':'失守',x+140,875,45,'#fff0d6',700,'center',serif);
  });
  text(invitation?'每节一次推演　／　全程一次联测':'推演 '+row[2]+' 次　／　'+(row[3]?'已测温':'未测温'),100,995,36,ink);
  text(invitation?'23:47':D.elapsed(row),978,997,46,ink,700,'right','monospace');
  rule(1060,[16,14]);
  for(const x of [40,1040]){
   ctx.beginPath();ctx.arc(x,1060,28,0,2*Math.PI);ctx.fillStyle='#0a1515';ctx.fill();
  }
  text(invitation?'请查验车票':'正确 '+D.good(row)+' / 3',100,1199,68,rust,800,'left',serif);
  text(issue.craft?'扫码解开这套手作题':issue.match?'扫码接下我的挑战':issue.daily?'扫码挑战这一天的谜题':'扫码登上另一趟末班车',100,1283,40,ink);
  text('PASSIVEZ.GITHUB.IO / ZHOU / LAST-TRAIN',100,1341,23,'#73674d',500,'left','monospace');
  rect(743,1107,245,245,sand);TicketQR.print(ctx,D.shareLink(issue,row),753,1117,5);
  return canvas;
 }
 async function show({issue,row,modal,back,root}){
  modal('值班纪念票','<p class="ticketStatus" role="status">正在本机印票…</p><div class="ticketView"></div>',[['返回分享',back]],true);
  const view=root.querySelector('.ticketView'),status=root.querySelector('.ticketStatus');
  try{
   const canvas=await paint(issue,row);
   if(!view.isConnected)return;
   const image=new Image();
   image.alt='末班车值班纪念票。正确 '+D.good(row)+' 节，推演 '+row[2]+' 次，'+(row[3]?'已测温':'未测温')+'。';
   image.id='ticketPicture';
   image.src=canvas.toDataURL('image/png');
   view.append(image);
   const name='K731-'+(issue.craft?RailStudio.label(issue.craft):issue.match||issue.day)+'-'+D.good(row)+'.png';
   const save=document.createElement('a');
   save.id='saveTicket';save.href=image.src;save.download=name;save.textContent='保存图片';
   root.lastElementChild.append(save);
   status.textContent='可以长按车票保存。'+(issue.craft?'扫码玩同一套工坊题，交卷后对照成绩。':issue.match?'扫码打开同题挑战，完成后对照成绩。':issue.daily?'扫码打开同一天的谜题。':'扫码进入随机值班。');
   if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
    canvas.toBlob(blob=>{
     if(!blob||!view.isConnected)return;
     const file=new File([blob],name,{type:'image/png'});
     const data={files:[file],title:'末班车 · 值班纪念票'};
     if(!navigator.canShare(data))return;
     const native=document.createElement('button');native.textContent='分享车票';
     native.onclick=async()=>{
      try{await navigator.share(data)}catch(error){
       if(error.name!=='AbortError')status.textContent='设备未能分享，可直接保存图片。';
      }
     };
     root.lastElementChild.append(native);
    },'image/png');
   }
  }catch{if(view.isConnected)status.textContent='当前浏览器无法生成图片，可以返回复制文字成绩。'}
 }
 return {show,paint};
})();
