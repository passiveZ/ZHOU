"use strict";
const $ = id=>document.getElementById(id);
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const cast=[
  [
    ['林野','快递员','包裹上写着我的地址，寄件人也是我。'],
    ['陈雨','图书管理员','我把伞落在站台了。上车以后，它又回到了我手里。'],
    ['周建国','保安','今晚查了五张票，闸机只响了四声。'],
    ['何秀兰','退休教师','我那口子走了十年，刚才却打电话叫我下车。'],
    ['许文斌','会计','我加完班出来，整栋楼就剩我这一层亮着灯。']
  ],[
    ['韩师傅','锅炉工','这壶水刚烧开，上车就结了冰。'],
    ['罗音','录音师','耳机没插线。你听，有人在里面念座号。'],
    ['林朔','乐手','琴盒里空了，可怎么越来越沉？'],
    ['沈青','护士','医院给我排了两趟夜班，时间一模一样。'],
    ['杜海','隧道工','这条隧道是我挖的，尽头根本没有车站。']
  ],[
    ['姜禾','花店店员','有人订了五束花，卡片上是同一个名字。'],
    ['冯远','工程师','箱子里是当年的图纸。你看，这趟车只有两节。'],
    ['净慈','行脚僧','数到第一百零八颗，又多出了一颗。'],
    ['赵飞','校队队员','我在车站拍了一下球，回声还没停。'],
    ['陆曼','戏曲演员','我唱了半辈子的戏，今晚台下全坐着我自己。']
  ]
];
const $sheet=$('sheet');
let state, timer, sound, master, rumble;
const key='last-train-v1';
function newShift(){
  return {level:0,rounds:[0,1,2].map(puzzle),seen:0,marked:0,selected:-1,scan:null,history:[],phase:'play'};
}
function restore(){
  try{
    const s=JSON.parse(localStorage.getItem(key));
    if(s && s.rounds.length===3 && s.rounds.every(r=>!conflicts(r.clues,r.answer).length) && cast[s.level]) return s;
  }catch{}
  return newShift();
}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
const current=()=>state.rounds[state.level];
const quota=()=>count(current().answer);
const person=i=>cast[state.level][i];
const names=m=>seats.filter(i=>m & (1<<i)).map(i=>number(i)+' '+person(i)[0]).join('、');
const scanned=i=>state.scan && state.scan.level===state.level && state.scan.seat===i;
function reading(i){return current().answer & (1<<i)?'<b class="bad">17.3°C · 伪人</b>':'<b class="good">36.6°C · 人类</b>'}
function toast(msg){
  clearTimeout(timer);$('toast').textContent=msg;
  timer=setTimeout(()=>$('toast').textContent='',2500);
}
function effect(hz=340,duration=.07,end=70){
  if(!master || !sound) return;
  const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime;
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(master);o.start();o.stop(t+duration);
}
$('audio').onclick=()=>{
  try{
    if(!master){
      sound=new AudioContext();
      master=sound.createGain();master.connect(sound.destination);
      const buffer=sound.createBuffer(1,sound.sampleRate*4,sound.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++){
        const t=i/sound.sampleRate;
        data[i]=(Math.random()*2-1)*(.3+.7*Math.exp(-25*(t%.5))+.45*Math.exp(-30*((t+.35)%.5)));
      }
      rumble=sound.createBufferSource();rumble.buffer=buffer;rumble.loop=true;
      const filter=sound.createBiquadFilter();filter.frequency.value=550;
      rumble.connect(filter).connect(master);rumble.start();
    }
    sound.resume();
    const on=$('audio').getAttribute('aria-pressed')!=='true';
    $('audio').setAttribute('aria-pressed',on);
    $('audio').innerHTML=icon(on?'sound':'silent');
    master.gain.value=on?.45:0;effect();
  }catch{toast('此浏览器不支持音效')}
};
document.addEventListener('visibilitychange',()=>{
  if(!sound)return;
  if(document.hidden)sound.suspend();else sound.resume();
});
function viewSeat(i,instant=false){
  const v=$('viewport');
  v.scrollTo({left:v.scrollWidth*((i+.5)/5)-v.clientWidth/2,behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function fit(){
  const v=$('viewport');
  $('scene').style.width=Math.max(v.clientWidth,Math.round(v.clientHeight*1.78))+'px';
  viewSeat(state.selected===-1?2:state.selected,true);
}
function select(i){
  if(state.phase!=='play')return;
  effect();
  state.selected=i;state.seen|=1<<i;
  render();viewSeat(i);
}
function flag(i){
  if(i<0)return toast('请先选择一名乘客');
  if(!(state.marked & (1<<i)) && count(state.marked)>=quota())return toast('标记已满，请先取消其他标记');
  state.marked^=1<<i;effect(180,.16);render();
}
function render(){
  save();
  const {level,seen,selected:i,marked}=state;
  $('route').innerHTML=[0,1,2].map(j=>'<span class="'+(j===level?'now':j<level?'done':'')+'">'+(j<level?'✓':number(j))+'</span>').join('<em></em>');
  $('cam').textContent=number(level);
  if($('art').getAttribute('src')!==level+1+'.webp')$('art').src=level+1+'.webp';
  for(const j of seats){
    const cls=(i===j?' selected':'')+(seen & (1<<j)?' read':'')+(marked & (1<<j)?' marked':'');
    const label=person(j)[0];
    const btn=$('seats').children[j],mobile=$('mobile').children[j];
    btn.className='seat'+cls;mobile.className=cls;
    btn.innerHTML='<span class="label"><b>'+number(j)+'</b>'+label+'</span>';
    mobile.innerHTML='<span class="num">'+(marked & (1<<j)?'× ':seen & (1<<j)?'✓ ':'')+number(j)+'</span>'+label;
    for(const el of [btn,mobile]){
      el.setAttribute('aria-pressed',i===j);
      el.setAttribute('aria-label',number(j)+'号 '+label+(marked & (1<<j)?' 已标记':seen & (1<<j)?' 已询问':' 未询问'));
    }
  }
  let tag,title,sub;
  if(i===-1){
    tag='调度广播　/　第 '+number(level)+' 车厢';
    title='五名乘客中，藏着 <strong>'+quota()+' 名伪人</strong>。';
    sub=['点击乘客询问。人类只说真话，伪人只说假话。','列车驶入了封闭隧道。身份不同，表示一人一伪。','前方没有站台。“并非恰好”表示人数不等于所说的数字。'][level];
  }else{
    const [name,job,line]=person(i);
    tag=number(i)+'　'+name+' · '+job+(scanned(i)?'　'+reading(i):'');
    title='「'+describe(current().clues[i])+'」';
    sub='闲谈 · '+line;
  }
  $('dialogue').innerHTML='<div class="tag">'+icon('wave')+tag+'</div><h1>'+title+'</h1><p>'+sub+'</p>';
  $('seen').innerHTML='已询问　<b>'+count(seen)+' / 5</b>';
  $('quota').innerHTML='标记伪人　<b>'+count(marked)+' / '+quota()+'</b>';
  $('flag').lastElementChild.textContent=i>=0 && marked & (1<<i)?'取消':'标记';
  $('flag').disabled=i<0;
  $('submit').disabled=count(marked)!==quota();
  $('notebook').title='汇总证词、测温和推演';
  updateClock();
}
function updateClock(){
  const seconds=(47+state.level*4)*60+Math.min(239,Math.floor(performance.now()/1000));
  $('clock').textContent=new Date((23*3600+seconds)*1000).toISOString().slice(11,19);
}
function modal(title,html,controls,locked=false){
  $('toast').textContent='';
  $sheet.innerHTML='<h2 id="heading">'+title+'</h2>'+html+'<div class="actions"></div>';
  $sheet.oncancel=e=>{if(locked)e.preventDefault()};
  $sheet.onclick=e=>{if(e.target=== $sheet&&!locked){
    const r=$sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$sheet.close();
  }};
  controls.forEach(([text,action,red])=>{
    const btn=document.createElement('button');btn.innerHTML=text;btn.className=red?'red':'';
    btn.onclick=()=>{$sheet.close();if(action)action()};
    $sheet.lastElementChild.append(btn);
  });
  if(!$sheet.open)$sheet.showModal();
  $sheet.scrollTop=0;
  $sheet.querySelector('.actions button').focus({preventScroll:true});
}
function rules(){
  modal('夜班列车员守则','<p>午夜前，检查三节车厢。第 01 节有 1 名伪人，其余两节各有 2 名。时间仅作氛围显示。</p><p><strong>人类说真话，伪人说假话。</strong>只有「」内的证词参与推理。身份相同指同为人类或同为伪人。</p><p>例如，01 号说「02 号是伪人。」如果 01 是人类，02 就是伪人。如果 01 是伪人，02 就是人类。</p><p>点击乘客询问，点「标记」选出伪人。打开笔录可核对证词，<strong>全程仅能测温一次</strong>。隔离后不得更改。</p><p>快捷键　1–5 询问　M 标记　N 笔录　Esc 返回</p>',[['重新值班',restart],['明白了',null,true]]);
}
function restart(){
  modal('重新值班？','<p>本次记录将清空，所有身份和证词将重新生成。</p>',[['返回'],['重新开始',reset,true]]);
}
function reset(){
  state=newShift();render();fit();
}
function notes(check=false){
  const {seen,marked}=state;
  const full=count(marked)===quota();
  const errors=check && full && seen===31?conflicts(current().clues,marked):[];
  let html='<p>人类说真话，伪人说假话。已标记 '+count(marked)+' / '+quota()+' 名伪人。</p>';
  for(const i of seats){
    const asked=seen & (1<<i),active=marked & (1<<i);
    html+='<div class="row"><span class="num">'+number(i)+'</span><div><small>'+person(i)[0]+(scanned(i)?'　'+reading(i):'')+'</small>'+(asked?describe(current().clues[i]):'尚未询问')+'</div>';
    if(asked && check && errors.includes(i))html+='<span class="bad">矛盾</span>';
    html+='<button data-seat="'+i+'" '+(active?'class="bad"':!asked?'':full?'disabled':'')+'>'+(active?'撤销':asked?'标记':'询问')+'</button></div>';
  }
  if(check)html+='<p>'+(!full?'请先标满 '+quota()+' 名伪人。':seen!==31?'先询问所有乘客再推演。':errors.length?'红字表示该证词与假设身份冲突。试着改变标记。':'<span class="good">所有证词都与假设身份吻合。</span>')+'</p>';
  else html+='<p>推演可检查标记是否符合证词。测温剩余 '+(state.scan?0:1)+' 次。</p>';
  const controls=[['返回'],['推演',()=>notes(true)]];
  if(!state.scan)controls.push([icon('thermo')+'测温',scan]);
  if(full)controls.push(['隔离',submit,true]);
  modal('询问笔录　/　'+number(state.level),html,controls);
  $sheet.querySelectorAll('[data-seat]').forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.seat;
    if(!(seen & (1<<i)) && !(marked & (1<<i))){$sheet.close();select(i)}
    else {flag(i);notes()}
  });
}
function scan(){
  modal('红外测温','<p>伪人体温低于 20°C。选择一位乘客立即检测，<strong>整趟列车仅此一次。</strong></p>',[...seats.map(i=>[number(i)+' '+person(i)[0],()=>{
    state.scan={level:state.level,seat:i};select(i);effect(900,.4,850);
    modal('测温结果','<p>'+person(i)[0]+'　'+reading(i)+'</p>',[['查看笔录',notes],['返回车厢']]);
  }]),['取消',notes]]);
}
function submit(){
  if(count(state.marked)!==quota())return;
  modal('确认隔离？','<p>即将带离 <strong>'+names(state.marked)+'</strong>。</p><p>确认后将封锁本节车厢，无法更改。</p>',[['再想想'],['确认隔离',()=>{
    state.history.push({marked:state.marked});state.phase='result';save();result();
  },true]]);
}
function result(){
  const {answer,clues}=current(),ok=answer===state.marked;
  effect(ok?250:90,.9,ok?50:25);
  let html='<div class="portraits">'+seats.filter(i=>answer & (1<<i)).map(i=>
    '<div style="background-image:url('+(state.level+1)+'.webp);background-position:'+i*25+'% 35%"><b>'+number(i)+' '+person(i)[0]+'</b></div>'
  ).join('')+'</div><p>真正的伪人　<strong>'+names(answer)+'</strong></p><p>你的隔离名单　'+names(state.marked)+'</p>';
  const errors=conflicts(clues,state.marked);
  if(!ok){
    const i=errors[0],fake=state.marked & (1<<i);
    html+='<p class="bad">你把 '+number(i)+' 号当作'+(fake?'伪人，但按你的名单，这句话为真。':'人类，但按你的名单，这句话为假。')+'</p>';
  }
  html+=seats.map(i=>'<div class="row"><span class="'+(answer & (1<<i)?'bad':'good')+'">'+number(i)+' '+(answer & (1<<i)?'假话':'真话')+'</span><div>'+describe(clues[i])+'</div></div>').join('');
  modal(ok?'隔离成功':'伪人混入了人群',html,[[state.level===2?'抵达终点':'下一节车厢 '+icon('arrow'),()=>{
    if(state.level===2){state.phase='end';save();ending();return}
    Object.assign(state,{level:state.level+1,selected:-1,seen:0,marked:0,phase:'play'});
    render();fit();effect(95,.8,45);
  },true]],true);
}
function ending(){
  const score=state.history.filter((h,i)=>h.marked===state.rounds[i].answer).length;
  const endings=[
    ['无人归来','站台上挤满了接你下班的人。他们摘下帽子，每一张脸都和你一样。'],
    ['逆行','车门开启，雨水向天上落去。对面的末班车里，你正隔着玻璃向自己招手。'],
    ['漏网之影','乘客散尽，广播里多出一道呼吸声。值班簿的下一页，有人替你签了到。'],
    ['到站平安','最后一扇车门在身后合拢。你踩进站台上的积水，倒影终于和你同时迈出了左脚。']
  ];
  let best=score;
  try{best=Math.max(score,Number(localStorage.getItem(key+'-best'))||0);localStorage.setItem(key+'-best',best)}catch{}
  const [title,story]=endings[score];
  modal(title,'<img class="finalArt" alt="终点站" src="'+(score===3?'dawn':'night')+'.webp"><div class="tag">结局 '+number(score)+' / 04　·　正确 '+score+' / 3　·　最佳 '+best+' / 3</div><p>'+story+'</p>'+state.history.map((h,i)=>'<div class="endrow"><span>车厢 '+number(i)+'</span>'+(h.marked===state.rounds[i].answer?'<b class="good">安全</b>':'<b class="bad">失守</b>')+'</div>').join(''),[['再值一班',reset,true]],true);
}
state=restore();
for(const id of ['seats','mobile'])for(const i of seats){
  const btn=document.createElement('button');btn.onclick=()=>select(i);$(id).append(btn);
}
$('rules').onclick=rules;
$('flag').onclick=()=>flag(state.selected);
$('notebook').onclick=()=>notes();
$('submit').onclick=submit;
document.addEventListener('keydown',e=>{
  if($sheet.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^[1-5]$/.test(e.key))select(Number(e.key)-1);
  if(e.key.toLowerCase()==='m')flag(state.selected);
  if(e.key.toLowerCase()==='n')notes();
});
render();fit();
new ResizeObserver(fit).observe($('viewport'));
setInterval(updateClock,1000);
if(state.phase==='result')result();
if(state.phase==='end')ending();
for(const n of [2,3])new Image().src=n+'.webp';
