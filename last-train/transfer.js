'use strict';
(()=>{
 const P=Passbook,btn=railButton;
 const key=k=>k==='classic'?'last-train-v1-best':root+k;
 const read=(k,empty)=>JSON.parse(localStorage.getItem(key(k)))??empty;
 let incoming=null;
 function snapshot(){
  const v=P.collect(read);
  if(!P.valid(v,Yard.decode))throw Error('invalid local record');
  return v;
 }
 const stats=p=>[
  ['徽章',p.badges.length],['乘客档案',p.found.length],
  ['故事与镜中结局',p.sixth.length+p.mirror.length],['疑案星级',p.cases.reduce((s,n)=>s+n,0)],
  ['夜巡手记',p.notes.length],['经典答对车厢',p.classic],
  ['封锁线最高分',p.route[0]],['检票最高分',p.gate[0]],['守夜最高分',Math.max(...p.vigil)],
  ['录像最高分',p.watch[0]],['主线夜巡通关',p.night[0]+p.night[1]],['图纸室通关',p.yard[0]],
  ['暗格最高分',p.cards[0]],['暗格通关',p.cards[1]],['第零站最高分',p.claim[1]],['第零站结局',p.claimEnds.length],
  ['归还物品',p.relics.length],['实训星级',p.school.reduce((n,v)=>n+v,0)],
  ['每日题完成',p.puzzles.length],['同题挑战',p.races.length]
 ];
 const message=t=>{$('transferStatus').textContent=t};
 function book(){
  incoming=null;
  let p;
  try{p=snapshot()}catch{
   return popup('无法打开成绩册','<p>当前浏览器的本地成绩无法读取。可以先从原设备导出数据，未进行写入。</p>');
  }
  const metrics=stats(p).map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
  page('pass','成绩迁移','<div class="bar"><h2>随身成绩册</h2>'+btn('archive','返回档案')+'</div>'+
   '<p>在旧设备下载成绩文件或复制内容，到新设备打开「档案 → 成绩迁移」，选择文件或粘贴内容，先预览再合并。</p>'+
   '<div class="passport"><section><h3>本机收藏与纪录</h3><div class="passportGrid">'+metrics+'</div>'+
   '<div class="actions">'+btn('saveRecord','下载成绩文件','on')+btn('copyRecord','复制成绩')+'</div>'+
   '<p>仅在浏览器本地处理。只带走收藏、成就和成绩。未完对局、图纸草稿、昵称、声音偏好及封面选择保留在原设备。</p></section>'+
   '<section><h3>从另一台设备合并</h3><p>兼容第一版成绩文件。收藏取并集，每项最高分、星级、累计次数取较高值。重复导入不会叠加次数。最多保留 30 张挑战图的个人纪录。</p>'+
   '<p>同一天或同一班次优先保留本机成绩。只迁移成绩摘要和出勤记录，原始推理过程保留在原设备。</p>'+
   '<label class="filePicker">选择成绩文件<input aria-label="选择成绩文件" id="recordFile" type="file" accept=".json,application/json,text/plain"></label>'+
   '<textarea id="recordText" aria-label="粘贴成绩" spellcheck="false" placeholder="或在这里粘贴整份成绩…" rows="5" maxlength="'+P.limit+'"></textarea>'+
   '<div role="status" id="transferStatus"></div><div class="actions">'+btn('reviewRecord','预览合并','hot')+'</div></section></div>');
  $('recordFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   const field=$('recordText');field.value='';
   if(file.size>P.limit)return message('文件太大，请选择游戏导出的成绩文件。');
   try{const text=await file.text();if(!field.isConnected)return;field.value=text;review()}
   catch{if(field.isConnected)message('无法读取文件，可以粘贴内容导入。')}
  };
  $('recordText').oninput=()=>message('');
 }
 function exportText(){
  try{return JSON.stringify(snapshot())}
  catch{message('无法读取本机成绩，本次未导出。');return null}
 }
 function fallback(text){
  const field=$('recordText');
  if(!field)return;
  field.value=text;field.focus();field.select();message('成绩已选中，请从文本框复制。');
 }
 function download(){
  const raw=exportText();if(!raw)return;
  try{
   const data=new Blob([raw],{type:'application/json'});
   const url=URL.createObjectURL(data);
   const a=document.createElement('a');a.href=url;a.download='K731-'+dateCode()+'.json';
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   message('如未出现下载，请使用「复制成绩」。');
  }catch{fallback(raw)}
 }
 async function copy(){
  const data=exportText();if(!data)return;
  try{await navigator.clipboard.writeText(data);if($('transferStatus'))message('成绩已复制。只粘贴给自己使用的设备。')}
  catch{fallback(data)}
 }
 function combined(old){
  const result=P.combine(old,incoming);
  badgeEvidence(result).forEach((r,i)=>{
   if(r[2]&&!result.badges.includes(i))result.badges.push(i);
  });
  return result;
 }
 function review(){
  incoming=P.parse($('recordText').value.trim(),Yard.decode);
  if(!incoming)return message('内容不完整或格式不符。请使用《末班车》导出的原始成绩。');
  try{
   const old=snapshot(),after=combined(old);
   if(!P.valid(after,Yard.decode))return message('合并后的数据过大，本次没有写入。');
   if(JSON.stringify(after)===JSON.stringify(old))return message('本机已包含这些纪录，无需合并。');
   const a=stats(old),b=stats(after);
   const rows=a.map(([label,v],i)=>v===b[i][1]?'':'<div class="row">'+label+'<span>'+v+' → <b class="good">'+b[i][1]+'</b></span></div>').join('');
   popup('合并预览',(rows||'<p>有新的分项纪录可以并入。</p>')+
    '<p>合并会刷新页面，当前设备的存档和草稿保留。尚未结束的守夜和同机聚会会结束。</p>',
    [['取消'],['合并并刷新',commit,'hot']]);
  }catch{message('当前成绩无法读取，未进行写入。')}
 }
 function commit(){
  try{
   const after=combined(snapshot());
   if(!P.valid(after,Yard.decode))return message('数据异常，取消合并。');
   P.apply(localStorage,P.entries(after,read),key);
  }catch{
   return message('合并未完成。请检查浏览器是否允许本地存储及剩余空间。');
  }
  try{sessionStorage.setItem(root+'transfer-notice','ok')}catch{}
  try{history.replaceState(null,'',location.pathname+'#files')}catch{}
  location.reload();
 }
 Object.assign(actions,{passbook:book,saveRecord:download,copyRecord:copy,reviewRecord:review});
 if(location.hash==='#pass')book();
 window.addEventListener('hashchange',()=>{if(location.hash==='#pass')book()});
 try{
  if(sessionStorage.getItem(root+'transfer-notice')==='ok'){
   sessionStorage.removeItem(root+'transfer-notice');
   notify('已合并两台设备的成绩');
  }
 }catch{}
})();
