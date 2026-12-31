'use strict';
(()=>{
 const data=document.getElementById('offlineInfo'),api=navigator.serviceWorker;
 const file=location.protocol==='file:',possible=!!api&&!file;
 let controller=possible?api.controller:null;
 const mb=bytes=>(bytes/1048576).toFixed(1)+' MB';
 const watched=new WeakSet();
 let reg,progress,repairing=false,updated=false,checking=false;
 const initial=file?'本地文件版':possible?'正在准备离线资源…':'当前浏览器仅支持在线游玩';
 const el=id=>document.getElementById(id);
 function summary(){
  if(!progress)return initial;
  switch(progress.phase){
   case 'ready':return '离线资源就绪';
   case 'missing':return '有 '+(progress.total-progress.done)+' 项资源缺失';
   case 'loading':return repairing?'正在检查本地资源…':'正在准备离线资源…';
   case 'prepared':return '资源已校验，正在启用…';
   case 'failed':return reg?.active?'更新未完成，保留当前版本':'离线准备未完成';
   case 'unavailable':return '暂时无法确认离线状态';
  }
  return initial;
 }
 function draw(){
  const title=summary(),p=progress;
  if(data)data.textContent=title;
  if(!el('offlinePhase'))return;
  el('offlinePhase').textContent=title;
  el('offlineMeter').hidden=!p?.total;
  if(p?.total){
   el('offlineMeter').max=p.total;
   el('offlineMeter').value=p.done||0;
  }
  const done=p?.done||0;
  el('offlineNumbers').textContent=p?.total?
   done+' / '+p.total+' 项　'+(done===p.total?mb(p.size):Math.floor(100*(p.bytes||0)/p.size)+'%'):'';
  el('offlineFoot').textContent=!possible?(file?'请保留解压后的完整游戏目录。':'可尝试通过 HTTPS 在浏览器中打开游戏。'):
   updated?'新版已准备好。刷新后就能使用。':checking?'正在查询游戏更新…':
   p?.phase==='failed'||p?.phase==='missing'||p?.phase==='unavailable'?'请联网后点击下方按钮重新检查。浏览器空间不足时可先腾出空间，注意保留站点数据。':
   p?.phase==='ready'?'包括经典值班、其他玩法、语音和插画。'+(Number.isInteger(p.reused)?'本次复用 '+p.reused+' 项。':''):
   '可以继续游戏。等资源就绪后再断网，效果更好。';
  el('offlineBuild').textContent=p?.version?'版本 '+p.version.slice(0,8).toUpperCase():'';
  if(el('offlineCheck')){
   const busy=checking||repairing||!!reg?.installing;
   el('offlineCheck').disabled=busy;
   el('offlineCheck').textContent=busy?'正在检查…':'检查更新与修复';
  }
 }
 function set(p){
  if(!p||!['ready','loading','prepared','missing','failed','unavailable'].includes(p.phase))return;
  if(p.phase==='ready'&&p.version===progress?.version&&p.reused===undefined&&Number.isInteger(progress?.reused))p.reused=progress.reused;
  progress=p;draw();
 }
 function ask(worker,type){
  return new Promise((resolve,reject)=>{
   if(!worker){reject(Error('尚未启用'));return}
   const channel=new MessageChannel();
   const stop=setTimeout(()=>{channel.port1.close();reject(Error('等待超时'))},type==='k731-status'?3500:90000);
   channel.port1.onmessage=event=>{clearTimeout(stop);channel.port1.close();resolve(event.data)};
   worker.postMessage({type},[channel.port2]);
  });
 }
 async function inspect(){
  const w=reg?.active;
  if(!w||reg.installing||repairing)return;
  if(w.state!=='activated'){watch(w);return}
  try{
   const p=await ask(w,'k731-status');
   if(w===reg.active&&!reg.installing&&!repairing)set(p);
  }catch{if(!reg?.installing&&!repairing)set({phase:'unavailable'})}
 }
 function watch(w){
  if(!w||watched.has(w))return;
  watched.add(w);
  w.addEventListener('statechange',()=>{
   if(w.state==='activated')inspect();
   if(w.state==='redundant'&&reg?.active?.scriptURL!==w.scriptURL)set({phase:'failed'});
   draw();
  });
  draw();
 }
 async function connect(){
  try{
   reg=await api.register('./sw.js',{scope:'./',updateViaCache:'none'});
   reg.addEventListener('updatefound',()=>watch(reg.installing));
   watch(reg.installing);
   if(reg.active)await inspect();
   if(!reg.active&&!reg.installing&&!reg.waiting)set({phase:'failed'});
  }catch{set({phase:'failed'})}
 }
 async function repair(){
  if(checking||repairing||reg?.installing)return;
  checking=true;draw();
  try{
   if(!reg?.active){await connect();return}
   if(navigator.onLine)await reg.update();
   if(reg.installing||reg.waiting)return;
   checking=false;repairing=true;
   set({phase:'loading'});
   const result=await ask(reg.active,'k731-repair');
   set(result);
  }catch{set({phase:'failed'})}
  finally{checking=false;repairing=false;draw()}
 }
 function open(){
  popup('离线游玩','<div class="offlineStatus"><strong id="offlinePhase" role="status"></strong>'+
   '<progress id="offlineMeter" hidden></progress><div id="offlineNumbers"></div>'+
   '<p id="offlineFoot"></p><small id="offlineBuild"></small></div>'+
   '<p>可收藏游戏链接，或在浏览器菜单中选择“添加到主屏幕”。第一回打开时请保持联网。</p>'+
   '<p>进度只存在当前浏览器。清理站点数据可能同时移除进度和离线资源，可先在「成绩迁移」备份收藏和成绩。</p>'+
   (possible?'<button id="offlineCheck" class="on"></button>':''),[['关闭']]);
  if(possible)el('offlineCheck').onclick=repair;
  draw();
  if(progress?.phase==='ready'||progress?.phase==='missing')inspect();
 }
 if(data){
  actions.offline=open;
  if(location.hash==='#offline')open();
  window.addEventListener('hashchange',()=>{if(location.hash==='#offline')open()});
 }
 draw();
 if(!possible)return;
 api.addEventListener('message',e=>{
  if(e.data?.type==='k731-offline'&&e.source?.scriptURL===new URL('sw.js',location.href).href)set(e.data);
 });
 function switched(){
  const next=api.controller;
  if(!next)return;
  if(next.state==='activating'){
   next.addEventListener('statechange',switched,{once:true});return;
  }
  if(next.state!=='activated')return;
  inspect();
  const previous=controller;
  controller=next;
  if(!previous||previous===next||el('updateNote'))return;
  updated=true;draw();
  const notice=document.createElement('aside');
  notice.id='updateNote';
  notice.style.cssText='background:#20332e;color:#dfeee4;display:flex;align-items:center;gap:10px;justify-content:center;padding:10px;flex-wrap:wrap;font-size:14px';
  notice.innerHTML='<span>新版已就绪。守夜和聚会请先结束本局。</span><button>刷新游戏</button><button>稍后</button>';
  notice.children[1].onclick=()=>location.reload();
  notice.children[2].onclick=()=>notice.remove();
  document.body.prepend(notice);
 }
 api.addEventListener('controllerchange',switched);
 connect();
})();
