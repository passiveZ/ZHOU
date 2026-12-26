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
