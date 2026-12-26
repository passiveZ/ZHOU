'use strict';
const Vigil=(()=>{
 const modes=['见习','深夜','无尽'];
 const lengths=[90,150,Infinity];
 const best=load('vigil-best',[0,0,0]);
 let run=null,watchID,last,initToken=0;
 const clock=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60));
 function menu(){
   initToken++;
   page('vigil','守夜',`<div class="bar"><h2>门外有人</h2>${railButton('home','返回车站')}</div>
    <div class="express guard"><div class="tag">LIVE　/　夜班守则</div><h2>别让它进来。</h2>
    <p>切换三路监控，点击正在变形的乘客抓拍。注意脸、帽子和手里的物品。抓错或漏掉会损失一格防线。</p>
    <p>门响时，等白针进入绿色区域再锁门。门外的东西离开前，所有监控事件冻结。</p></div>
    ${run?'<div class="actions">'+railButton('continueVigil','继续守夜 · '+clock(run.time),'hot')+'</div>':''}
    <div class="choices">${modes.map((label,i)=>railButton('beginVigil:'+i,'<b>'+label+'</b><small>'+['90 秒 · 容错 5 · 车厢提示','150 秒 · 容错 3 · 延迟提示','不限时 · 容错 3 · 无车厢提示'][i]+'</small><strong>最佳 '+best[i]+' 分</strong>')).join('')}</div>
    <p>快捷键 Q / W / E 切换车厢，1–5 抓拍，空格扫描或锁门，Esc 暂停。离开页面自动暂停，本局仅在当前页面内保留。含惊悚画面，无突然高音。</p>`);
 }
 async function start(mode){
   const token=++initToken;
   page('preload','守夜','<div class="guide">正在接通三路监控…</div>');
   try{
     await Promise.all(['1','2','3','a1','a2','a3','door'].map(async f=>{
       const im=new Image();im.src=f+'.webp';await im.decode();
     }));
   }catch{
     if(screen==='preload')popup('摄像机未连接','<p>检查网络后重试。</p>',[['返回',menu],['重试',()=>start(mode)]],true);
     return;
   }
   if(screen!=='preload'||token!==initToken)return;
   run={mode,time:0,cam:0,integrity:mode?3:5,energy:mode?2:3,door:null,active:[],next:1.6,visit:mode?18:24,streak:0,hits:0,points:0,doors:0,missed:[],freeze:0,scanning:0,notice:'正在监听…',noticeTime:0,cool:0,deck:[]};
   begin();
 }
 function begin(){
   if(!run)return;
   page('live','守夜',`<div class="bar"><div class="tag" id="elapsed"></div>
     <div><span class="bad" id="health"></span>　<strong id="livePoints"></strong></div>
     ${railButton('pauseVigil','暂停')}</div>
     <div id="screenBox"></div>
     <div id="liveTools"></div>
     <div class="guide" id="message" role="status"></div>
     <div id="baseline"></div>
     <div class="liveFacts"><span id="hits"></span><span id="chain"></span><span id="charge"></span></div>`);
   paint();refresh();
   if(document.hidden){pause();return}
   last=performance.now();cancelAnimationFrame(watchID);watchID=requestAnimationFrame(tick);
 }
 function paint(){
   const r=run;
   $('baseline').innerHTML='';
   if(r.door){
     $('screenBox').innerHTML='<div class="entryDoor"></div><div class="bolt" id="bolt"><div id="green"></div><i id="pin"></i></div>';
     $('green').style.left=r.door.x+'%';$('green').style.width=r.door.width+'%';
     $('liveTools').innerHTML='<div class="actions">'+railButton('lockVigil','白针进入绿区时锁门','hot')+'</div>';
   }else{
     const car=r.cam;
     if(innerWidth<680&&innerHeight>680)$('baseline').innerHTML='<div class="tag">入站参照　/　CAM '+number(car)+'</div><img src="'+(car+1)+'.webp" alt="正常乘客参照">';

     $('screenBox').innerHTML='<div class="monitor liveFeed">'+seats.map(i=>{
       const visible=r.active.some(e=>e.car===car&&e.seat===i);
       return frame(car,i,visible,number(i)+' '+cast[car][i][0],'capture:'+i,visible&&r.scanning>0?'mark':'');
     }).join('')+'</div>';
     $('liveTools').innerHTML='<div class="tabs">'+[0,1,2].map(i=>railButton('camera:'+i,'CAM '+number(i),i===car?'on':'')).join('')+railButton('sweep','扫描 ×'+r.energy,'',!r.energy||r.scanning>0)+'</div>';
   }
 }
 function update(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
 function refresh(){
   const r=run;
   update('elapsed',r.mode===2?'生存 '+clock(r.time):'剩余 '+clock(Math.ceil(lengths[r.mode]-r.time)));
   update('health','防线 '+r.integrity);update('livePoints',r.points+' 分');
   update('hits','抓拍 '+r.hits);update('chain','连击 '+r.streak);update('charge','锁门 '+r.doors);
   if(r.door){
     $('pin').style.left=needle(r.door)+'%';
     update('message','门锁告警　'+Math.max(0,r.door.left).toFixed(1)+' 秒　·　过早或过晚会失去一格防线');
   }else{
     const alerts=r.active.filter(e=>!r.mode||r.scanning>0||r.mode===1&&e.age>2.5);
     const nearest=r.active.slice().sort((a,b)=>a.left-b.left)[0];
     let msg=nearest?'侦测到 '+r.active.length+' 处异常　·　'+Math.ceil(nearest.left)+' 秒':'信号平稳　·　点击变形乘客抓拍';
     if(alerts.length)msg+='　CAM '+[...new Set(alerts.map(e=>number(e.car)))].join(' / ');
     if(r.noticeTime>0)msg=r.notice;
     update('message',msg);
   }
 }
 function feedback(msg){run.notice=msg;run.noticeTime=1.15}
 function lose(label){
   const r=run;r.missed.push(label);r.integrity--;r.streak=0;
   tone(110,32,.55);feedback(label+'　防线 −1');
   if(!r.integrity)finish();
 }
 function finish(){
   cancelAnimationFrame(watchID);
   const r=run;run=null;
   best[r.mode]=Math.max(best[r.mode],r.points);write('vigil-best',best);
   page('score','守夜记录','<div class="tag">'+modes[r.mode]+'　·　'+clock(r.time)+'</div><h2>'+(r.integrity?'天亮了':'最后一道门开了')+'</h2><img class="panorama" src="'+(r.integrity?'dawn':'door')+'.webp"><div class="guide">本次 '+r.points+' 分　·　最高 '+best[r.mode]+' 分<br>成功抓拍 '+r.hits+' 次，挡住 '+r.doors+' 次入侵。</div>'+r.missed.map(s=>'<p>'+s+'</p>').join('')+'<div class="actions">'+railButton('vigil','难度选择')+railButton('beginVigil:'+r.mode,'再来一局','hot')+'</div>');
 }
 function spawn(){
   const r=run;
   if(!r.deck.length)r.deck=shuffled(Array.from({length:15},(_,i)=>i));
   let n=r.deck.findIndex(x=>!r.active.some(a=>a.id===x));
   if(n===-1){r.deck=shuffled(Array.from({length:15},(_,i)=>i));n=r.deck.findIndex(x=>!r.active.some(a=>a.id===x))}
   const id=r.deck.splice(n,1)[0],car=Math.floor(id/5),seat=id%5;
   r.active.push({car,seat,id,age:0,left:r.mode===0?11:r.mode===1?7.5:Math.max(4.5,7-r.time/75)});
   r.next=r.mode===0?6.5:r.mode===1?4.1:Math.max(2.25,4.4-r.time/80);
   tone(170,140,.35);paint();
 }
 function needle(d){
   const z=(d.age*d.speed)%2;
   return (z<=1?z:2-z)*100;
 }
 function tick(now){
   const r=run;
   if(screen!=='live'||!r||sheet.open)return;
   const dt=Math.min(.25,(now-last)/1000);last=now;
   r.cool=Math.max(0,r.cool-dt);
   if(r.door){
     r.door.age+=dt;r.door.left-=dt;
     if(r.door.left<=0)lock(true);
   }else{
     r.time=Math.min(lengths[r.mode],r.time+dt);
     r.noticeTime-=dt;r.next-=dt;r.visit-=dt;
     if(r.time>=lengths[r.mode])return finish();
     if(r.scanning>0){
       r.scanning-=dt;
       if(r.scanning<=0)paint();
     }
     for(const e of [...r.active]){
       e.age+=dt;e.left-=dt;
       if(e.left<=0){
         r.active.splice(r.active.indexOf(e),1);
         lose('漏拍 '+number(e.car)+' 车 '+number(e.seat)+' 号 · '+descriptions[e.car][e.seat]);
         if(!run)return;paint();
       }
     }
     if(r.next<=0&&r.active.length<3)spawn();
     if(r.visit<=0){
       const width=r.mode===0?34:r.mode===1?24:19;
       r.door={age:0,left:7,width,x:16+random(68-width),speed:[.59,.82,1.02][r.mode]};
       r.visit=(r.mode===0?24:18)+random(7);Soundscape.knock();paint();
     }
   }
   if(run&&screen==='live'){refresh();watchID=requestAnimationFrame(tick)}
 }
 function camera(i){
   if(!run||run.door)return;
   run.cam=i;paint();refresh();
 }
 function capture(i){
   const r=run;if(!r||r.door||r.cool>0)return;
   r.cool=.24;
   const k=r.active.findIndex(e=>e.car===r.cam&&e.seat===i);
   if(k===-1){lose('误拍 '+number(r.cam)+' 车 '+number(i)+' 号');if(run)refresh();return}
   const [ev]=r.active.splice(k,1);r.hits++;r.streak++;
   const points=100+Math.min(r.streak,10)*10+Math.ceil(ev.left);
   r.points+=points;
   if(r.streak%5===0)r.energy=Math.min(5,r.energy+1);
   feedback(descriptions[r.cam][i]+'　+'+points);
   tone(730,220,.17);paint();refresh();
 }
 function sweep(){
   const r=run;if(!r||r.door||!r.energy||r.scanning>0)return;
   if(!r.active.length)return notify('当前无异常，扫描次数已保留');
   r.scanning=3;r.energy--;r.noticeTime=0;camera(r.active[0].car);
 }
 function lock(timeout=false){
   const r=run;if(!r||!r.door)return;
   const d=r.door,pos=needle(d);r.door=null;
   if(!timeout&&pos>=d.x&&pos<=d.x+d.width){
     r.points+=160;r.doors++;feedback('门锁闭合　+160');tone(130,65,.35);
   }else lose('门锁失守');
   if(run){r.cool=.4;paint();refresh()}
 }
 function pause(){
   if(screen!=='live'||!run||sheet.open)return;
   cancelAnimationFrame(watchID);
   popup('正在暂停','<p>监控和门锁已冻结。扫描可自动定位一次异常，五连击补充一次扫描。</p>',[['难度选择',menu],['继续守夜',begin,'hot']],true);
 }
 window.addEventListener('leave-live',()=>cancelAnimationFrame(watchID));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('blur',pause);
 document.addEventListener('keydown',e=>{
   if(screen!=='live'||sheet.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
   const k=e.key.toLowerCase();
   if(k==='escape'){e.preventDefault();pause()}
   if(['q','w','e'].includes(k))camera('qwe'.indexOf(k));
   if(/^[1-5]$/.test(k))capture(+k-1);
   if(e.code==='Space'){e.preventDefault();run.door?lock():sweep()}
 });
 Object.assign(actions,{vigil:menu,beginVigil(mode){
   if(run)popup('重新守夜？','<p>本次尚未结束的守夜将被替换。</p>',[['取消'],['开始',()=>start(mode),'hot']]);
   else start(mode);
 },continueVigil:begin,camera,capture,sweep,pauseVigil:pause,lockVigil:()=>lock(false)});
 return {needle};
})();
