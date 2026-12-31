'use strict';
// Dispatch board. All launch targets are defined here, never read from a save.
const Hall=(()=>{
 const D=RailDates;
 const lines={
  detect:['经典值班','三节车厢 · 找出伪人','M5 4h14v16H5zM9 9h6M9 13h4M9 17h6'],
  shadow:['无影站台','旋转站台 · 灯下查验','M3 19h18L17 15H7zM12 15V9M6 9h12l-2-6H8zM3 11l-1 2m18-2 2 2M9 20v2m6-2v2'],
  splice:['剪接室','归还错位证词 · 第六声道','M3 4h18v16H3zM6 17h12M10 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM19 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM7.5 13.5h9'],
  snow:['雪线回声','驾驶巡逻车 · 换轨追踪','M12 1v22M3 6l18 12M3 18L21 6M8 3l4 3 4-3M8 21l4-3 4 3M3 11l4-2-1-5M21 13l-4 2 1 5'],
  patrol:['地下夜巡','第一人称 · 双面取证','M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  checkpoint:['检票口','逐人盘查 · 三夜二十人','M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v2m0 3v4m0 3v2M7 9h4M7 13h2'],
  watch:['异常监控','倒带追查 · 定格异变','M3 4h18v13H3zM12 17v3M7 20h10M5 10q7-8 14 0-7 8-14 0M13 10a1 1 0 1 0-2 0 1 1 0 1 0 2 0'],
  journey:['封锁线','七站生存 · 分岔路线','M5 20v-4c0-4 14-4 14-8V4M16 7l3-3 3 3M5 4v4c0 1 1 2 3 2M5 4 2 7m3-3 3 3M19 20v-4q0-1-3-2'],
  story:['第六张票','三个她 · 只能带走一人','M4 4h16v16H4zM4 6l8 7 8-7M4 19l5-6m6 0 5 6'],
  vigil:['守夜','实时抓拍 · 门外有人','M6 20V4l12-2v18M3 20h18M14 12h1M9 5v15'],
  duo:['隔窗密语','两台设备 · 合作解谜','M2 5h8v14H2zM14 5h8v14h-8zM5 16h2m10 0h2M9 10h6'],
  mirror:['镜中来客','扮演伪人 · 借一张脸','M18 9a6 7 0 1 1-12 0 6 7 0 1 1 12 0M3 9c0 13 18 13 18 0M12 19v3M9 22h6M10 10l3-4'],
  party:['谁没车票','3–8 人同机 · 秘密投票','M15 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 20v-2a6 5 0 0 1 12 0v2zM18 5q5 3 0 6M6 5q-5 3 0 6M2 18v-2q0-2 3-3m14 0q3 1 3 3v2'],
  claim:['第零站','失物招领 · 追查冒领者','M3 4h18v16H3zM3 12h18M9 8h6M9 16h6'],
  cards:['暗格牌局','五站调查 · 出牌取证','M7 3h13v17H7zM4 6v15h12M13.5 7l3 4.5-3 4.5-3-4.5z'],
  studio:['证词工坊','编写三节谜题 · 生成题票','M4 20L5 15L17 3L21 7L9 19ZM14 6L18 10M5 15L9 19M14 20H21'],
  wsShelf:['工坊题匣','收藏、改编或继续手作题','M3 8H21V20H3ZM5 8V4H19V8M9 12H15M12 12V15'],
  school:['夜班实训','读懂证词 · 互动带教','M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14'],
  casebook:['十二宗疑案','反向录音 · 找出真话','M2 5h8l2 3h10v12H2zM6 12h10M6 16h5'],
  calendar:['值班日历','复盘与补题 · 连续记录','M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2'],
  cgDuel:['同题挑战','发班次号 · 比一比成绩','M8 4h8v7a4 4 0 1 1-8 0zM8 6H3q0 6 5 6m8-6h5q0 6-5 6M12 15v5M8 20h8'],
  yard:['图纸室','建造车站 · 分享地图','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15'],
  zero:['零号车厢','收集印记 · 水中逃生','M12 2q-8 10-8 13a8 7 0 0 0 16 0q0-3-8-13zM8 15q0 3 4 3'],
  archive:['异常档案','收集异变 · 隐藏车厢','M4 7h16v14H4zM2 3h20v4H2zM9 11h6'],
  medals:['值班徽章','按玩法查看目标与荣誉','M18 9a6 6 0 1 0-12 0 6 6 0 1 0 12 0M8 14l-2 8 6-3 6 3-2-8M10 9l2 2 3-4'],
  covers:['车站封面','选择站台画面','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M17 8a1 1 0 1 0 0 .1'],
  passbook:['成绩迁移','本机导出 · 合并收藏','M4 4h12v16H4zM8 4v16M13 12h9l-3-3m3 3-3 3'],
  radioShow:['广播回放','重听站内广播','M3 6h18v14H3zM7 6l10-4M3 11h18M9 15h8M9 17h8'],
  soundSettings:['声音设置','调节广播、环境和音效','M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8m3-11q6 7 0 14'],
  offline:['离线游玩','查看缓存与安装说明','M3 16v5h18v-5M12 3v13l-5-5m5 5 5-5']
 };
 const groups=[
  ['站台',['patrol','detect','claim','cards','checkpoint','watch','journey','story','vigil','mirror','duo','party']],
  ['推理',['detect','shadow','splice','school','studio','wsShelf','snow','calendar','cgDuel','casebook','cards','claim','mirror']],
  ['现场',['shadow','snow','patrol','yard','watch','checkpoint','vigil','journey','zero','claim']],
  ['剧情',['shadow','splice','snow','story','claim','mirror','zero','journey','patrol']],
  ['多人',['cgDuel','shadow','studio','wsShelf','splice','duo','party','yard','claim','journey']],
  ['常玩',[]]
 ];
 const icon=path=>'<svg viewBox="0 0 24 24" class="hallIcon" aria-hidden="true"><path d="'+path+'"/></svg>';
 const valid=k=>typeof k==='string'&&Object.hasOwn(lines,k);
 const pinned=()=>{
  const a=load('favorites',[]);
  return Array.isArray(a)?[...new Set(a.filter(valid))]:[];
 };
 const classicLabel=level=>'第 '+(level+1)+' 节';
 const source=['patrol-v1','yard-run','gate','tapes','cards','trip','sixth','mirror','two','zero','cases-v1','claim-story','claim-free',...Array.from({length:10},(_,i)=>'shadow-'+i),...Array.from({length:10},(_,i)=>'splice-'+i),...Array.from({length:6},(_,i)=>'snow-'+i),...Array.from({length:9},(_,i)=>'lesson-'+i)];
 let tab=0,saves=[],picker=false;
 const smallNum=(x,n=100)=>Number.isInteger(x)&&x>=0&&x<n;
 function progressFor(key){
  const s=D.read(key);
  if(!s||typeof s!=='object')return [];
  const simple=(id,label,action=id)=>[{id,label,action}];
  if(key===D.regular||key.startsWith(D.datePrefix)||key.startsWith(D.matchPrefix)){
   if(!smallNum(s.level,3)||!['play','result'].includes(s.phase))return [];
   let id='detect',prefix='',suffix='';
   if(key.startsWith(D.datePrefix)){
    const day=key.slice(D.datePrefix.length);
    if(!D.valid(day)||day>D.today())return [];
    id='calendar';suffix='?daily=1&date='+day;prefix=day.slice(5)+' ';
   }else if(key.startsWith(D.matchPrefix)){
    const code=key.slice(D.matchPrefix.length);
    if(!D.code(code))return [];
    id='cgDuel';suffix='?match='+code;prefix=code+' ';
   }
   return [{id,title:id==='calendar'?'每日谜题':lines[id][0],label:prefix+classicLabel(s.level),url:'classic.html'+suffix}];
  }
  if(key.startsWith(RailStudio.key)&&smallNum(s.level,3)&&['play','result'].includes(s.phase)){
   const code=key.slice(RailStudio.key.length);
   if(!RailStudio.decode(code))return [];
   return [{id:'wsShelf',title:'工坊题',label:RailStudio.label(code)+' '+classicLabel(s.level),url:'classic.html?craft='+code}];
  }
  const slot=key.slice('night-express-'.length);
  if(/^shadow-[0-9]$/.test(slot)&&s.version===1&&D.code(s.code)&&['play','review'].includes(s.phase)){
   const i=Number(slot.slice(-1));
   return simple('shadow',i<9?'第 '+(i+1)+' 幕':'自由 · '+s.code,'shOpen:'+i);
  }
  if(/^splice-[0-9]$/.test(slot)&&s.version===1&&D.code(s.code)&&['play','review'].includes(s.phase)){
   const i=Number(slot.slice(-1));
   return simple('splice',i<9?'第 '+(i+1)+' 卷':'加班 · '+s.code,'spOpen:'+i);
  }
  if(/^snow-[0-5]$/.test(slot)&&s.version===1&&D.code(s.code)&&!s.ended&&smallNum(s.level,3)&&Array.isArray(s.path)&&s.path.length<9){
   const line=Number(slot.slice(-1));
   return simple('snow',(line<3?'故事':Number(s.code))+' · 第 '+(s.level+1)+' 段','snResume:'+line);
  }
  if(slot.startsWith('lesson-')&&/^lesson-[0-8]$/.test(slot)&&s.picks&&Array.isArray(s.picks)){
   const i=Number(slot.slice(-1));
   return simple('school','第 '+(i+1)+' 课 · 第 '+Math.max(1,s.picks.length+Number(!s.shown))+' 步','scOpen:'+i);
  }
  switch(slot){
   case 'patrol-v1':
    if(smallNum(s.level,3)&&(s.state==='walking'||(s.level<2&&s.state==='passed')))return simple('patrol',(s.hunt?'追猎':'慢巡')+' · 第 '+(s.level+1)+' 站','patrolContinue');
    break;
   case 'yard-run':if(s.plan&&s.state==='walking')return simple('yard','地图挑战','yardContinue');break;
   case 'gate':if(s.phase!=='finish'&&smallNum(s.i,20))return simple('checkpoint','第 '+(s.i+1)+' 位旅客');break;
   case 'tapes':if(s.lives&&smallNum(s.index,9)&&!(s.phase==='report'&&s.index===8))return simple('watch','第 '+(s.index+1)+' 段录像');break;
   case 'cards':if(smallNum(s.level,5)&&s.phase!=='end')return simple('cards','第 '+(s.level+1)+' 站'+(s.phase==='reward'?' · 补给':''));break;
   case 'trip':if(!s.end&&smallNum(s.index,7))return simple('journey','第 '+(s.index+1)+' 站 · '+Math.max(0,Number(s.hp)||0)+' 格车体','resumeTrip');break;
   case 'sixth':if(s.outcome===-1&&Array.isArray(s.notes))return simple('story','笔记 '+s.notes.length+' 份');break;
   case 'mirror':if(s.phase&&s.phase!=='end'&&smallNum(s.level,3))return simple('mirror','第 '+(s.level+1)+' 轮','mirrorResume');break;
   case 'two':if(smallNum(s.stage,5)&&D.code(s.seed))return simple('duo',Number(s.seed)+' · 第 '+(s.stage+1)+' 关','duoResume');break;
   case 'zero':if(!s.finished&&smallNum(s.level,3)&&load('career-v1')?.owned?.length>=3)return simple('zero','第 '+(s.level+1)+' 层');break;
   case 'cases-v1':{
    const list=Array.from({length:12},(_,i)=>i).filter(i=>s.games?.[i]&&!s.games[i].solved);
    if(list.includes(s.last))list.unshift(...list.splice(list.indexOf(s.last),1));
    return list.map(i=>({id:'casebook',label:'第 '+(i+1)+' 案',action:'caseOpen:'+i}));
   }
   case 'claim-free':case 'claim-story':
    if(s.version===1&&s.mode!=='ending'&&D.code(s.code)&&smallNum(s.level,3))return simple('claim',(slot==='claim-free'?Number(s.code):'故事')+' · 第 '+(s.level+1)+' 批','clJoin:'+Number(s.code));
    break;
  }
  return [];
 }
 function available(){
  const keys=new Set([D.regular,...source.map(k=>'night-express-'+k)]);
  try{
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k?.startsWith(D.datePrefix)||k?.startsWith(D.matchPrefix)||k?.startsWith(RailStudio.key))keys.add(k);
   }
  }catch{}
  const order=[...new Set([...D.recent().filter(k=>keys.has(k)),...keys])];
  return order.flatMap(key=>progressFor(key).map(v=>({...v,key})));
 }
 function feature(){
  const next=saves[0];
  const today=D.today(),state=D.read(D.datePrefix+today);
  const active=state?.phase==='end'?'今日复盘':state?'继续今日题':'今日谜题';
  const hero=next?'<button data-do="hallJump:0" class="hallPrimary"><span><small>续玩 · '+next.label+'</small><b>'+(next.title||lines[next.id][0])+'</b></span><em>→</em></button>':
   '<a class="hallPrimary" href="classic.html"><span><small>经典三关 · 找出五名伪人</small><b>开始值班</b></span><em>→</em></a>';
  const daily=next?.id==='calendar'&&next.url.endsWith(today)?
    '<button data-do="calendar" class="hallDay">'+icon(lines.calendar[2])+'<span><small>出勤与补题</small><b>值班日历</b></span></button>':
    '<a class="hallDay" href="classic.html?daily=1">'+icon(lines.calendar[2])+'<span><small>'+today.slice(5).replace('-',' / ')+'</small><b>'+active+'</b></span></a>';
  return '<div class="hallMain">'+hero+daily+'</div>';
 }
 function grid(){
  const fav=pinned(),list=tab===groups.length-1?fav:groups[tab][1];
  if(!list.length)return '<div class="hallBlank"><h3>把喜欢的玩法放在这儿</h3><p>用星标收藏，下次从“常玩”直达。</p><button data-do="hallEdit">添加常玩</button></div>';
  const content=list.map(id=>{
   const [name,desc,path]=lines[id],info=saves.find(v=>v.id===id);
   const blocked=id==='zero'&&!(load('career-v1')?.owned?.length>=3);
   const hint=blocked?'获得三枚徽章后开放':info?'进度 · '+info.label:desc;
   const cmd=blocked?'archive':id;
   return '<button class="hallTile'+(id==='claim'?' hallGold':'')+(info?' underway':'')+'" data-do="'+cmd+'">'+
    icon(path)+'<span><b>'+name+'</b><small>'+hint+'</small></span>'+(fav.includes(id)?'<i aria-label="已收藏">★</i>':'')+'</button>';
  }).join('');
  return content+(tab===groups.length-1?'<button class="hallManage" data-do="hallEdit">管理常玩</button>':'');
 }
 function tabs(){
  return '<div class="hallTabs" role="group" aria-label="玩法分类">'+groups.map(([g],i)=>'<button data-do="hallFilter:'+i+'" aria-pressed="'+(i===tab)+'">'+g+'</button>').join('')+
   '<button data-do="hallFind" title="搜索全部入口　/" aria-label="搜索玩法">'+icon('M16 10a6 6 0 1 0-12 0 6 6 0 1 0 12 0M14 14l6 6')+'</button></div>';
 }
 function filter(i){
  if(!groups[i]||screen!=='home')return;
  tab=i;
  $('hallMenu').innerHTML=grid();
  stage.querySelectorAll('.hallTabs button[data-do^="hallFilter"]').forEach((btn,n)=>btn.setAttribute('aria-pressed',i===n));
 }
 function openVisit(i){
  const s=saves[i];
  if(!s)return;
  D.remember(s.key);
  if(s.url){location.href=s.url;return}
  const [key,n]=s.action.split(':');actions[key](Number(n));
 }
 function allVisits(){
  if(!saves.length)return;
  popup('未完班次','<div class="hallRows">'+saves.map((s,i)=>'<button data-saved="'+i+'">'+icon(lines[s.id][2])+
   '<span>'+(s.title||lines[s.id][0])+'</span><small>'+s.label+'　›</small></button>').join('')+'</div>',[['返回']]);
  sheet.querySelectorAll('[data-saved]').forEach(btn=>btn.onclick=()=>{
   sheet.close();openVisit(+btn.dataset.saved);
  });
 }
 function find(edit=false){
  picker=edit;
  popup(edit?'管理常玩':'全站查找','<label class="hallSearch">'+icon('M16 10a6 6 0 1 0-12 0 6 6 0 1 0 12 0M14 14l6 6')+
   '<input id="hallQuery" type="search" placeholder="找玩法、实训或档案" maxlength="32" autocomplete="off"></label>'+
   '<p class="hallResults" aria-live="polite" id="hallCount"></p><div id="hallList"></div>',[['完成']]);
  const input=$('hallQuery');
  const favorites=pinned();
  const sorted=Object.keys(lines).sort((a,b)=>Number(favorites.includes(b))-Number(favorites.includes(a)));
  function update(){
   const query=input.value.trim().toLowerCase().split(/\s+/);
   const results=sorted.filter(key=>query.every(v=>[...lines[key].slice(0,2),key,...groups.filter(g=>g[1].includes(key)).map(g=>g[0])].join(' ').toLowerCase().includes(v)));
   function count(){
    $('hallCount').textContent=results.length+' 个入口　·　常玩 '+favorites.length+' 个　·　点星标收藏';
   }
   count();
   $('hallList').innerHTML=results.map(id=>{
    const [title,text,path]=lines[id],yes=favorites.includes(id);
    return '<div><button data-dest="'+id+'">'+icon(path)+'<span><b>'+title+'</b><small>'+text+'</small></span></button>'+
     '<button data-fav="'+id+'" aria-label="收藏'+title+'" aria-pressed="'+yes+'">'+(yes?'★':'☆')+'</button></div>';
   }).join('')||'<p>没找到匹配的玩法，可以换个词试试。</p>';
   sheet.querySelectorAll('[data-dest]').forEach(link=>link.onclick=()=>{
    const name=link.dataset.dest;
    sheet.close();
    if(name==='zero'&&!(load('career-v1')?.owned?.length>=3))actions.archive();
    else actions[name]();
   });
   sheet.querySelectorAll('[data-fav]').forEach(btn=>btn.onclick=()=>{
    const k=btn.dataset.fav,i=favorites.indexOf(k);
    if(i<0)favorites.push(k);else favorites.splice(i,1);
    write('favorites',favorites);
    btn.setAttribute('aria-pressed',i<0);btn.textContent=i<0?'★':'☆';
    count();filter(picker?groups.length-1:tab);
   });
  }
  input.oninput=update;input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sheet.querySelector('[data-dest]')?.click()}
  };
  update();if(!edit&&matchMedia('(pointer:fine)').matches)input.focus();
 }
 function lobby(){
  saves=available();tab=0;
  const count=saves.length;
  const label=count?'<button data-do="hallVisits">未完班次 · '+count+'</button>':'<button data-do="school">初次值班 · 跟车学习</button>';
  const today=saves[0]?.id==='calendar'&&saves[0].url.endsWith(D.today());
  const more=today?'<button data-do="school">夜班实训 ›</button>':'<button data-do="calendar">值班日历 ›</button>';
  page('home','夜间调度室','<section class="poster hallPoster">'+
   '<div class="tag">K731　/　23:47　·　雾港线</div><h1>末班车<span class="stamp">查无此人</span></h1>'+
   '<p>上车的有十五个人。下车的，未必都是人。</p>'+
   feature()+'<div class="hallLinks">'+label+'<button class="hallCraft" data-do="studio">证词工坊</button>'+more+'</div>'+
   '<div class="hallFeatures"><button class="hallExpress hallShadow" data-do="shadow"><span><small>立体推理　/　新故事</small><b>无影站台</b><em>灯下找伪人</em></span></button>'+
   '<button class="hallExpress hallTape" data-do="splice"><span><small>第六声道　/　录音</small><b>剪接室</b><em>找回录音主人</em></span></button>'+
   '<button class="hallExpress" data-do="snow"><span><small>北线调度室　/　追踪</small><b>雪线回声</b><em>截获雪中红伞</em></span></button></div>'+
   tabs()+'<div class="hallGrid" id="hallMenu">'+grid()+'</div>'+
   '<div class="facts"><button data-do="archive">档案与隐藏关　→</button><button data-do="medals"><span>异常 '+progress.found.length+' / 15</span></button></div>'+
   '</section><div class="hallTools"><button data-do="covers">'+icon(lines.covers[2])+'换封面</button>'+
   '<button data-do="soundSettings">'+icon(lines.soundSettings[2])+'声音设置</button></div>');
  window.dispatchEvent(new Event('station-home'));
 }
 function install(){
  Object.assign(actions,{hallFilter:filter,hallJump:openVisit,hallVisits:allVisits,hallFind:()=>find(),hallEdit:()=>find(true)});
  window.addEventListener('record-save',event=>{
   if(source.includes(event.detail))D.remember('night-express-'+event.detail);
  });
  document.addEventListener('keydown',e=>{
   if(screen!=='home'||sheet.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.key!=='/')return;
   e.preventDefault();find();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted&&screen==='home')lobby()});
 }
 return {lobby,install};
})();
