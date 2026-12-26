"use strict";
const $=id=>document.getElementById(id);
const stage=$('stage'),sheet=$('sheet');
const descriptions=[
 ['包裹里睁开了一只眼睛','鼻子与嘴一起消失','警帽下多了一只眼睛','笑容裂到耳根','镜片后亮起两点红光'],
 ['胡须上方没有五官','两只眼睛只剩眼白','脸变成了后脑勺','脸上出现一张狐面','安全帽长出一只眼睛'],
 ['白百合开成红色彼岸花','公文包里伸出一只手','额头上咧开一张嘴','篮球长出尖叫的人脸','眼眶里淌出黑泪']
];
const pad=n=>String(n).padStart(2,'0');
const random=n=>Math.floor(Math.random()*n);
function shuffled(array,rng=Math.random){
  const a=array.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
const root='night-express-';
function load(k,def=null){try{return JSON.parse(localStorage.getItem(root+k))??def}catch{return def}}
function write(k,v){try{localStorage.setItem(root+k,JSON.stringify(v))}catch{notify('无法保存，离开页面后进度会丢失')}}
let progress=load('records',{found:[],best:0,runs:0});
let reel=load('tapes'),audio,hum,hintTimer;
function notify(t){
  clearTimeout(hintTimer);$('hint').textContent=t;
  hintTimer=setTimeout(()=>$('hint').textContent='',2600);
}
function tone(from=260,to=65,length=.12){
  if(!audio||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
  g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(g).connect(audio.destination);o.start();o.stop(t+length);
}
$('audio').onclick=async()=>{
  try{
    if(!audio){
      audio=new AudioContext();
      const buffer=audio.createBuffer(1,4*audio.sampleRate,audio.sampleRate);
      const noise=buffer.getChannelData(0);
      for(let i=0;i<noise.length;i++){
        const t=i/audio.sampleRate;
        noise[i]=(Math.random()*2-1)*(.11+.22*Math.exp(-27*(t%.5))+.17*Math.exp(-30*((t+.38)%.5)));
      }
      hum=audio.createBufferSource();hum.buffer=buffer;hum.loop=true;
      const filter=audio.createBiquadFilter();filter.frequency.value=490;
      hum.connect(filter).connect(audio.destination);hum.start();
    }
    const on=$('audio').getAttribute('aria-pressed')!=='true';
    if(on)await audio.resume();else await audio.suspend();
    $('audio').setAttribute('aria-pressed',on);$('audio').textContent=on?'音效 开':'音效 关';tone();
  }catch{notify('此浏览器不支持音效')}
};
document.addEventListener('visibilitychange',()=>{
  if(audio && $('audio').getAttribute('aria-pressed')==='true'){
    if(document.hidden)audio.suspend();else audio.resume();
  }
});
function popup(title,body,buttons=[['关闭']],lock=false){
  if(sheet.open)sheet.close();
  sheet.innerHTML='<h2>'+title+'</h2>'+body+'<div class="actions"></div>';
  sheet.oncancel=e=>{if(lock)e.preventDefault()};
  sheet.onclick=null;
  buttons.forEach(([txt,fn,cls])=>{
    const btn=document.createElement('button');btn.textContent=txt;btn.className=cls||'';
    btn.onclick=()=>{sheet.close();tone();if(fn)fn()};
    sheet.lastElementChild.append(btn);
  });
  sheet.showModal();sheet.scrollTop=0;
}
const frame=(car,i,odd,label='',action='',cls='')=>{
  const tag=action?'button':'div';
  return '<'+tag+' class="frame '+cls+'" style="--i:'+i+'" '+(action?'data-do="'+action+'"':'')+'><img alt="" draggable="false" src="'+(odd?'a':'')+(car+1)+'.webp"><b>'+label+'</b></'+tag+'>';
};
function pair(car,i,odd=true,caption='异常'){
  return '<div class="duo"><label>'+frame(car,i,false)+'入站</label><label>'+frame(car,i,odd)+caption+'</label></div>';
}
let screen='home';
function page(id,title,html,scroll=true){
  if(screen==='live'&&id!=='live')window.dispatchEvent(new Event('leave-live'));
  screen=id;$('line').textContent=title;
  stage.className=id==='home'?'lobby':'panel';
  stage.innerHTML=html;
  if(scroll)window.scrollTo(0,0);
}
function home(){
  let old;
  try{old=JSON.parse(localStorage.getItem('last-train-v1'))}catch{}
  page('home','夜间调度室',`<section class="poster">
    <div class="tag">K731　/　23:47　·　雾港线</div>
    <h1>末班车<span class="stamp">查无此人</span></h1>
    <p>上车的有十五个人。下车的，未必都是人。</p>
    <div class="menu">
      <button data-do="watch"><i>01</i><span><b>异常监控</b><small>${reel?.phase==='report'?'查看复盘 · '+reel.points+' 分':reel?'继续第 '+(reel.index+1)+' 段录像':'回看录像，截获变形瞬间'}</small></span></button>
      <a href="classic.html"><i>02</i><span><b>经典值班</b><small>${old&&old.phase!=='end'?'继续第 '+(old.level+1)+' 节车厢':'审问乘客，识破谎言'}</small></span></a>
      <button data-do="journey"><i>03</i><span><b>封锁线</b><small>七站生存 · 分岔路线与每日挑战</small></span></button>
      <button data-do="story"><i>04</i><span><b>第六张票</b><small>密室调查 · 三个她，只有一人能上车</small></span></button>
      <button data-do="vigil"><i>05</i><span><b>守夜</b><small>实时抓拍 · 门外有人</small></span></button>
      <button data-do="duo"><i>06</i><span><b>隔窗密语</b><small>双人异屏 · 合作解谜</small></span></button>
      <button data-do="party"><i>07</i><span><b>谁没车票</b><small>3–8 人同机 · 秘密投票</small></span></button>

    </div>
    <div class="facts"><button data-do="archive">档案与隐藏关　→</button><span>异常 ${progress.found.length} / 15</span></div>
  </section>`);
}
function archive(){
  let html='<div class="bar"><h2>异常档案</h2><button data-do="home">返回车站</button></div><p>在异常监控中截获对应的座位与时间，即可解密。已收集 <strong>'+progress.found.length+' / 15</strong></p>';
  for(let car=0;car<3;car++){
    html+='<div class="tag">CAM 0'+(car+1)+'</div><div class="grid">'+seats.map(i=>{
      const n=car*5+i,got=progress.found.includes(n);
      return frame(car,i,got,got?cast[car][i][0]:'未解密','file:'+n,got?'':'locked');
    }).join('')+'</div>';
  }
  page('archive','卷宗室',html.concat('<div class="actions"><button data-do="offline">离线游玩说明</button></div>').replace('</div><p>','</div><div id="badges"></div><p>'));
  badgePanel();
}
function file(n){
  const c=Math.floor(n/5),i=n%5,got=progress.found.includes(n);
  popup(cast[c][i][0]+' · '+cast[c][i][1],(got?pair(c,i)+'<p class="bad">'+descriptions[c][i]+'</p>':'<p>尚未记录到这名乘客的异常。</p>')+'<p>“'+cast[c][i][2]+'”</p>',[['上一份',()=>file((n+14)%15)],['关闭'],['下一份',()=>file((n+1)%15)]]);
}
function tapes(){
  const rounds=[],used=new Set(progress.found);
  for(let j=0;j<3;j++){
    for(const car of shuffled([0,1,2])){
      const deck=shuffled(seats).sort((a,b)=>Number(used.has(car*5+a))-Number(used.has(car*5+b)));
      const amount=j===0?1:j===1?2:pick([0,2,3]);
      const length=j+3;
      const times=shuffled(Array.from({length},(_,i)=>i+1));
      const events=deck.slice(0,amount).map((s,i)=>times[i]*10+s);
      events.forEach(v=>used.add(car*5+v%10));
      rounds.push({car,length,events});
    }
  }
  return {rounds,index:0,points:0,lives:3,streak:0,at:0,marks:[],visited:[0],phase:'play'};
}
function watch(){
  if(!reel){reel=tapes();write('tapes',reel)}
  if(reel.phase==='report')return report();
  tapeView(true);
}
function tapeView(scroll=false){
  const {rounds,index,at,marks,visited,points,lives}=reel;
  const {car,length,events}=rounds[index];
  const times=Array.from({length:length+1},(_,i)=>i);
  page('watch','异常监控',`<div class="bar"><div><div class="tag">CAM 0${car+1}　/　录像 ${index+1} · 9</div><h2>截获变形瞬间</h2></div>
    <div style="text-align:right"><span class="bad">容错 ${lives}</span>　<strong>${points} 分</strong><br><small>连对 ${reel.streak} 段</small></div></div>
    <div class="monitor">${seats.map(i=>frame(car,i,events.includes(at*10+i),number(i)+' '+cast[car][i][0],'zoom:'+i,marks.includes(at*10+i)?'mark':'')).join('')}</div>
    <div class="tabs">${times.map(t=>'<button class="'+(at===t?'on':'')+'" data-do="time:'+t+'">'+(marks.some(v=>Math.floor(v/10)===t)?'● ':visited.includes(t)&&at!==t?'✓ ':'')+(t?'+'+t+' 秒':'入站')+'</button>').join('')}</div>
    <div class="guide">切换秒数，点乘客放大取证。每个座位最多变形一次，每秒最多一人。<strong>${index<6?'本段有 '+events.length+' 处异常。':'本段可能完全正常。'}</strong></div>
    <div class="bar"><div>${marks.length?marks.map(v=>'<button data-do="unmark:'+v+'">'+number(v%10)+'号 / '+Math.floor(v/10)+'秒 ×</button>').join(' '):'<span class="dim">尚未取证</span>'}</div>
    <button class="hot" style="flex:none" data-do="deliver">${marks.length?'提交证据':'报告正常'}</button></div>
    <div class="actions"><button data-do="home">保存并退出</button><button data-do="tapeHelp">操作说明</button><button data-do="resetTape">重新调查</button></div>`,scroll);
  write('tapes',reel);
}
function seek(t){
  if(t<0||t>reel.rounds[reel.index].length)return;
  reel.at=t;if(!reel.visited.includes(t))reel.visited.push(t);tapeView();
}
function zoom(i){
  const {rounds,index,at,marks}=reel;
  const {car,events,length}=rounds[index];
  const id=at*10+i;
  const tools=[['关闭']];
  if(at>0)tools.push([marks.includes(id)?'撤销证据':'标记此刻',()=>{
    const arr=marks.filter(x=>x%10!==i && Math.floor(x/10)!==at);
    if(!marks.includes(id))arr.push(id);
    reel.marks=arr;tapeView();
  },'hot']);
  tools.push(['下一帧',()=>{seek(at===length?1:at+1);zoom(i)}]);
  popup(number(i)+' 号　'+cast[car][i][0],pair(car,i,events.includes(id),at?'+'+at+' 秒':'入站')+
    '<p>'+(at?'取证会替换同座位或同秒的旧标记。':'这是入站时的样子，点下一帧查看变化。')+'</p>',tools);
}
function deliver(){
  const r=reel.rounds[reel.index],missing=r.length+1-reel.visited.length;
  popup('封存录像？','<p>'+(missing?'还有 '+missing+' 个时间点没看。':'所有时间点均已查看。')+'本次提交 '+reel.marks.length+' 处异常。误报或漏报会扣除一格容错。</p>',[['再看看'],['封存',gradeTape,'hot']]);
}
function gradeTape(){
  const {events,car}=reel.rounds[reel.index];
  const hits=reel.marks.filter(v=>events.includes(v));
  const exact=hits.length===events.length&&hits.length===reel.marks.length;
  const found=hits.map(v=>car*5+v%10).filter(n=>!progress.found.includes(n));
  progress.found.push(...found);
  reel.streak=exact?reel.streak+1:0;
  reel.gain=exact?100+25*hits.length+10*(reel.streak-1):0;
  reel.points+=reel.gain;
  if(!exact)reel.lives--;
  reel.phase='report';reel.newCount=found.length;
  progress.best=Math.max(progress.best,reel.points);
  if(reel.lives&&reel.index===8)progress.runs++;
  write('records',progress);write('tapes',reel);
  tone(exact?550:95,exact?810:30,.5);report();
}
function report(){
  const {rounds,index,gain,marks,newCount,lives,points}=reel;
  const {events,car}=rounds[index],done=!lives||index===8;
  const lines=[...new Set([...events,...marks])].sort().map(v=>{
    const i=v%10;
    const note=!events.includes(v)?'误报':marks.includes(v)?'命中':'漏报';
    return '<div class="row"><button data-do="review:'+v+'">'+number(i)+'号 · '+Math.floor(v/10)+'秒</button><div>'+(note==='误报'?'此时没有异常':descriptions[car][i])+'</div><span class="'+(note==='命中'?'good':'bad')+'" style="flex:none">'+note+'</span></div>';
  }).join('');
  page('report','录像复盘','<div class="tag">录像 '+(index+1)+' / 9　·　总分 '+points+'</div><h2>'+(gain?'取证完整　+'+gain:'证据有误　−1 容错')+'</h2><p>解密 '+newCount+' 份新档案，容错剩余 '+lives+'。点击座号复查画面。</p>'+
    (lines||'<p class="good">本段一切正常。</p>')+(done?'<img class="full" src="'+(lives?'dawn':'night')+'.webp"><h2>'+(lives?'九段录像全部封存':'信号中断')+'</h2>':'')+
    '<div class="actions"><button data-do="home">返回车站</button><button class="hot" data-do="nextTape">'+(done?'重新挑战':'下一段录像 →')+'</button></div>');
}
function nextTape(){
  if(!reel.lives||reel.index===8)reel=tapes();
  else Object.assign(reel,{index:reel.index+1,phase:'play',at:0,marks:[],visited:[0]});
  tapeView(true);
}
const actions={
  home,watch,archive,file,zoom,time:seek,deliver,nextTape,
  unmark(v){reel.marks=reel.marks.filter(x=>x!==v);tapeView()},
  tapeHelp(){popup('监控守则','<p>第一帧是可靠的入站照片。逐秒观察脸部、手提物和帽子。点可疑乘客，在对照图里标记异常发生的那一秒。</p><p>前六段会告诉你异常数量，最后三段不会。没有发现异常时可以报告正常。每段全部正确可获基础分、取证分与连对奖励。累计错三段就会失去信号。</p><p>方向键切换时间，数字 1–5 打开特写，Esc 关闭。</p>')},
  resetTape(){popup('清空本趟录像？','<p>档案和最高分会保留。</p>',[['取消'],['重新调查',()=>{reel=null;watch()},'hot']])},
  review(v){const r=reel.rounds[reel.index];popup('监控回放',pair(r.car,v%10,r.events.includes(v),'+'+Math.floor(v/10)+' 秒'))}
};
stage.onclick=e=>{
  const el=e.target.closest('[data-do]');if(!el)return;
  const [cmd,n]=el.dataset.do.split(':');tone();actions[cmd](Number(n));
};
$('home').onclick=home;
$('files').onclick=()=>screen==='archive'?home():archive();
document.addEventListener('keydown',e=>{
  if(sheet.open||screen!=='watch'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(reel.at+(e.key==='ArrowRight'?1:-1))}
  if(/^[1-5]$/.test(e.key))zoom(+e.key-1);
});
home();
actions.offline=()=>popup('离线游玩','<div class="guide">'+$('offlineInfo').textContent+'</div><p>网页会在浏览器允许时缓存本游戏。资源就绪后，可以收藏这个链接，或在浏览器菜单中选择“添加到主屏幕”。</p><p>存档属于本设备当前浏览器。清除站点数据可能同时移除进度和已缓存的资源。</p>');
