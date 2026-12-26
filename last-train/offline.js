'use strict';
(()=>{
 const offlineInfo=document.getElementById('offlineInfo');
 const status=text=>{if(offlineInfo)offlineInfo.textContent=text};
 if(location.protocol==='file:'){status('本地文件版');return}
 if(!('serviceWorker' in navigator)){status('当前浏览器仅支持在线游玩');return}
 status('正在准备离线资源…');
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
  .then(()=>navigator.serviceWorker.ready)
  .then(()=>status('离线资源就绪'))
  .catch(()=>status('离线存储不可用，仍可在线游玩'));
})();
(()=>{
 if(!('serviceWorker' in navigator)||!navigator.serviceWorker.controller)return;
 const active=navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(active===navigator.serviceWorker.controller||document.getElementById('updateNote'))return;
   const notice=document.createElement('aside');
   notice.id='updateNote';
   notice.style.cssText='background:#20332e;color:#dfeee4;display:flex;align-items:center;gap:10px;justify-content:center;padding:10px;flex-wrap:wrap;font-size:14px';
   notice.innerHTML='<span>新版已就绪。守夜和聚会请先结束本局。</span><button>刷新游戏</button><button>稍后</button>';
   notice.children[1].onclick=()=>location.reload();
   notice.children[2].onclick=()=>notice.remove();
   document.body.prepend(notice);
 });
})();
