'use strict';
const R=Route;
const prize=['修复 1 格车体','补充 2 格电量','额外 150 分'];
const myths=[
 '调度员说，检票的钳口从昨夜起就没有合拢过。',
 '冷库的门开了，站牌上开始结霜。别让乘客下车。',
 '白塔的灯闪了两下。这是十二年前约好的信号。',
 '旧水厂已经沉没，窗外却有人站在水面上等车。',
 '桥下驶过另一趟列车。它的车窗里，也有人在看你。',
 '喇叭里响起你自己的声音，正在念下一站的名字。',
 '灯塔站没有出口。广播里，只有四个人肯开口。'
];
let trip=load('trip'),stats=load('line-stats',{best:0,win:0,daily:{}}),sequence=0;
const dateCode=()=>Number(new Date(Date.now()+28800000).toISOString().slice(0,10).replaceAll('-',''));
const tripSave=()=>write('trip',trip);
const seatList=m=>seats.filter(i=>m&(1<<i)).map(i=>number(i)+'号').join('、');
const railButton=(cmd,label,cls='',off=false)=>'<button data-do="'+cmd+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
const job=()=>trip.line[trip.index][trip.choice];
function journey(){
 const d=dateCode();
 page('journey','封锁线',`<div class="bar"><h2>封锁线</h2>${railButton('home','返回车站')}</div>
 <div class="express"><div class="tag">K731　/　生存列车</div><h2>带他们去看日出。</h2><p>七站，三格车体。每站选一条线，过关后领取沿途物资。错一次损失一格车体，归零即停运。终点必须识破两名伪人。</p></div>
 ${trip?'<div class="actions">'+railButton('resumeTrip',trip.end?'查看上次结局':'继续 · '+R.stops[trip.index]+'站','hot')+'</div>':''}
 <div class="choices">
 ${railButton('tripStart:0','<b>自由线路</b><small>随机事件 · 可分享线路号</small>')}
 ${railButton('tripStart:1','<b>每日挑战</b><small>北京时间 '+d+' · 最佳 '+(stats.daily[d]||0)+' 分</small>')}
 ${railButton('tripStart:2','<b>输入线路号</b><small>和朋友挑战同一条线路</small>')}
 </div>
 <p>历史最高 ${stats.best} 分　·　抵达海岸 ${stats.win} 次</p>`);
}
function tripStart(mode){
 const text=trip&&!trip.end?'开始新线路会覆盖当前封锁线进度，其他模式不受影响。':'正确过关可得 100 分。剩余车体和电量会在成功抵达后折算为分数。';
 popup(mode===2?'输入线路号':'确认发车', '<p>'+text+'</p>'+(mode===2?'<input id="seed" aria-label="线路号" placeholder="1 至 9 位数字" maxlength="9" inputmode="numeric">':''),[['取消'],['发车',()=>{
   const code=mode===2?$('seed').value.trim():String(mode===1?dateCode():1+random(999999999));
   if(!/^[1-9]\d{0,8}$/.test(code))return popup('线路号无效','<p>请输入 1 至 9 位正整数，首位不能为 0。</p>',[['重试',()=>tripStart(2)]]);
   trip={mode,seed:+code,line:R.line(+code),hp:3,energy:2,index:0,points:0,history:[],phase:'choose'};resumeTrip();
 },'hot']]);
}
function heading(){
 return `<div class="bar"><div><div class="tag">线路 ${trip.seed}　/　${trip.index+1} · 7</div><h2>${R.stops[trip.index]}站</h2></div>
 <div class="resources"><b>车体 ${trip.hp}/3</b><b>电量 ${trip.energy}/5</b><strong>${trip.points} 分</strong></div></div>`;
}
function railMap(){
 return '<div class="rail">'+R.stops.map((s,i)=>'<div class="'+(i<trip.index?'past':i===trip.index?'now':'')+'"><i></i>'+s+'</div>').join('')+'</div>';
}
function resumeTrip(){
 sequence++;playing=false;tripSave();
 if(trip.end)return endLine();
 if(trip.phase==='report')return debrief();
 if(trip.phase==='play')return encounter(true);
 const options=trip.line[trip.index].map(({type,reward},i)=>railButton('branch:'+i,'<span class="tag">'+(type===5?'终点审查':i?'B　支线':'A　主线')+'</span><b>'+R.types[type]+'</b><p>'+R.rules[type]+'</p><strong>成功 · '+prize[reward]+'</strong>')).join('');
 page('line','封锁线',heading()+railMap()+'<p>'+myths[trip.index]+'</p><div class="choices">'+options+'</div><div class="actions">'+railButton('journey','保存并退出')+railButton('lineRules','列车手册')+'</div>');
}
function branch(i){
 trip.choice=i;trip.phase='play';trip.task=R.make(job());tripSave();encounter(true);
}
function award(ok,why){
 if(trip.phase!=='play')return;
 const {type,reward}=job(),before=[trip.hp,trip.energy,trip.points];
 if(ok){
   if(reward===0)trip.hp=Math.min(3,trip.hp+1);
   if(reward===1)trip.energy=Math.min(5,trip.energy+2);
   trip.points+=reward===2?250:100;
 }else trip.hp--;
 trip.history.push({type,ok,why,before});
 trip.phase='report';tone(ok?530:115,ok?780:36,.65);resumeTrip();
}
function debrief(){
 const {type,ok,why,before}=trip.history.at(-1);
 const change=ok?'得分 +'+(trip.points-before[2])+'　车体 +'+(trip.hp-before[0])+'　电量 +'+(trip.energy-before[1]):'车体 −1';
 page('line','行车记录',heading()+railMap()+'<div class="guide"><div class="tag">'+R.types[type]+'</div><h2 class="'+(ok?'good':'bad')+'">'+(ok?'通过检查':'防线失守')+'</h2><p>'+why+'</p><strong>'+change+'</strong></div><div class="actions">'+railButton('advance',!trip.hp||trip.index===6?'结算':'驶往'+R.stops[trip.index+1]+'站 →','hot')+'</div>');
}
function advance(){
 if(trip.phase!=='report'||trip.end)return;
 if(!trip.hp||trip.index===6){
   trip.end=trip.hp>0&&trip.history.at(-1).ok?'win':'loss';
   if(trip.end==='win'){trip.points+=trip.hp*50+trip.energy*20;stats.win++}
   stats.best=Math.max(stats.best,trip.points);
   if(trip.mode===1)stats.daily[trip.seed]=Math.max(stats.daily[trip.seed]||0,trip.points);
   write('line-stats',stats);
 }else{trip.index++;trip.phase='choose';trip.task=null}
 resumeTrip();
}
function endLine(){
 const win=trip.end==='win';
 page('line','末站记录','<div class="bar"><h2>'+(win?'海岸线重现':trip.hp?'伪人接管了广播':'列车永久停运')+'</h2><strong>'+trip.points+' 分</strong></div>'+
 '<img class="panorama" src="'+(win?'dawn':'night')+'.webp"><p>'+(win?'海面升起一轮红日。车体奖励 '+trip.hp*50+' 分，电量奖励 '+trip.energy*20+' 分。':'信号消失前，最后一条广播要求乘客原路返回。')+'</p><div class="tag">线路号 '+trip.seed+'</div>'+
 trip.history.map(({type,ok},i)=>'<div class="row">'+R.stops[i]+' · '+R.types[type]+'<span class="'+(ok?'good':'bad')+'">'+(ok?'通过':'失守')+'</span></div>').join('')+
 '<div class="actions">'+railButton('home','返回车站')+railButton('shareLine','分享战报')+railButton('journey','选择线路','hot')+'</div>');
 Soundscape.announce(win?4:5,true);
}
function shareLine(){
 const text='《末班车》封锁线 #'+trip.seed+'　'+trip.points+' 分　'+trip.history.map(v=>v.ok?'🟩':'🟥').join('')+'\nhttps://passivez.github.io/ZHOU/last-train/?line='+trip.seed;
 popup('分享战报','<p>复制后可以发给朋友，链接会载入同一条线路。</p><textarea id="share" readonly rows="4">'+text+'</textarea>',[['关闭'],['复制',async()=>{
   try{await navigator.clipboard.writeText(text);notify('战报已复制')}catch{shareLine();$('share').select()}
 },'hot']]);
}
function encounter(scroll=false){
 const {type}=job(),t=trip.task;
 const html=[ticketView,wireView,echoView,scanView,swapView,bossView][type](t);
 page('event','封锁线',heading()+'<div class="bar"><h3>'+R.types[type]+'</h3>'+railButton('journey','暂离')+'</div><p>'+R.rules[type]+'</p>'+html,scroll);
 tripSave();
}
function ticketView(t){
 const current=job().stage;
 return '<div class="guide">仅限 K731 · '+number(t.car-1)+' 车厢。座位须与乘客编号相同，行程从左到右。'+(current>=2?'<br>票尾 0、3、6、9 盖「月」，1、4、7 盖「潮」，2、5、8 盖「灯」。':'')+'</div>'+
 '<p class="order">'+R.stops.join(' → ')+'</p><div class="tickets">'+t.rows.map((row,i)=>railButton('inspect:'+i,
 '<span>'+number(i)+' 号</span><div><small>'+row.train+'　'+pad(row.car)+' 车 '+pad(row.seat)+' 座</small><b>'+R.stops[row.a]+' → '+R.stops[row.b]+'</b></div><code>№ '+row.serial+'</code><em>'+row.seal+'</em>',t.excluded.includes(i)?'cleared':'',t.excluded.includes(i))).join('')+'</div>'+
 '<div class="actions">'+railButton('assist','核验两张真票 · 1 电','',trip.energy<1||t.excluded.length>=4)+'</div>';
}
function inspect(i){
 const t=trip.task;
 popup('扣留 '+number(i)+' 号乘客？','<p>每站只有一次判定机会。</p>',[['再核对'],['确认',()=>award(i===t.fake,'假票属于 '+number(t.fake)+' 号乘客，'+R.ticketFault(t.rows[t.fake],t.fake,t)+'。'),'hot']]);
}
function wireView(t){
 const {found}=R.power(t.board,t.n);
 return '<div class="switches" style="--n:'+t.n+'">'+t.board.map((v,i)=>{
   const p=['M25 25V0','M25 25H50','M25 25V50','M25 25H0'].filter((_,k)=>v&(1<<k)).join('');
   return railButton('rotate:'+i,'<svg viewBox="0 0 50 50" aria-label="线路 '+(i+1)+'"><path d="'+p+'"/><circle cx="25" cy="25" r="6"/></svg>',(found.has(i)?'lit ':'')+(t.locked.includes(i)?'fixed':''),t.locked.includes(i));
 }).join('')+'</div><p>已转动 '+t.moves+' 次。每次顺时针 90 度，点亮右下角右侧出口即可。</p><div class="actions">'+railButton('assist','固定正确路段 · 1 电','',!trip.energy)+'</div>';
}
function rotate(i){
 const t=trip.task;
 if(t.locked.includes(i))return;
 t.board[i]=R.turn(t.board[i]);t.moves++;
 checkWire(t);
}
function checkWire(t){
 if(R.power(t.board,t.n).won)award(true,'信号恢复，共旋转 '+t.moves+' 次。');else encounter();
}
function echoView(t){
 return '<div class="guide">共 '+t.code.length+' 位，可能连续重复。观察数字亮起的先后。可免费重播 '+t.replays+' 次。</div><div class="lights">'+seats.map(i=>railButton('keypad:'+i,String(i+1),'',!t.started)).join('')+'</div>'+
 '<div class="entry">'+t.code.map((_,i)=>t.entry[i]===undefined?'＿':t.entry[i]+1).join(' ')+'</div><div class="actions">'+railButton('playEcho',!t.started?'播放口令':t.replays?'免费重播':'重播 · 1 电','',t.started&&!t.replays&&!trip.energy)+
 railButton('backspace','退格','',!t.entry.length)+railButton('echoSubmit','验证','hot',t.entry.length!==t.code.length)+'</div>';
}
let playing=false;
function interruptEcho(){
 if(!playing||!trip||trip.phase!=='play'||job().type!==2)return;
 sequence++;playing=false;
 trip.task.started=false;
 tripSave();
 if(screen==='event')encounter();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptEcho()});
window.addEventListener('pagehide',interruptEcho);
$('home').addEventListener('click',interruptEcho,true);
$('files').addEventListener('click',interruptEcho,true);
function playEcho(){
 const t=trip.task;
 if(t.started){
   if(t.replays)t.replays--;else if(trip.energy)trip.energy--;else return;
 }
 t.started=true;t.entry=[];encounter();
 const token=++sequence;playing=true;
 const lamps=Array.from(stage.querySelectorAll('.lights button'));
 stage.querySelectorAll('button').forEach(b=>b.disabled=true);
 const gap=760-Math.floor(job().stage/2)*80;
 t.code.forEach((i,k)=>{
   setTimeout(()=>{
     if(token!==sequence||screen!=='event')return;
     lamps[i].classList.add('flash');tone(180,40,.12);
     setTimeout(()=>lamps[i].classList.remove('flash'),gap*.63);
   },320+k*gap);
 });
 setTimeout(()=>{
   if(token!==sequence)return;
   playing=false;if(screen==='event')encounter();
 },320+t.code.length*gap);
}
function keypad(i){
 const t=trip.task;
 if(playing||!t.started||t.entry.length>=t.code.length)return;
 t.entry.push(i);encounter();
}
function echoSubmit(){
 const t=trip.task;
 award(t.entry.join()===t.code.join(),'口令是 '+t.code.map(i=>i+1).join(' · ')+'，输入了 '+t.entry.map(i=>i+1).join(' · ')+'。');
}
function suspects(t,order=seats){
 return '<div class="suspects">'+order.map((s,i)=>frame(t.car,s,false,number(i), 'toggle:'+i,t.selected&(1<<i)?'mark':'')).join('')+'</div>';
}
function scanView(t){
 return '<div class="guide">选择 1 至 4 人分组检测，设备只报告其中有几名伪人。剩余 <strong>'+t.left+'</strong> 次。最后选中两人隔离。</div>'+suspects(t)+
 '<div class="actions">'+railButton('sample','检测选区','',!t.left||!t.selected||t.selected===31)+railButton('assist','加测 · 1 电','',!trip.energy)+railButton('answerPair','隔离','hot',R.pop(t.selected)!==2)+'</div>'+
 t.history.map(([m,n])=>'<div class="row">'+seatList(m)+'<span>伪人 '+n+' 名</span></div>').join('');
}
function sample(){
 const t=trip.task;
 if(t.history.some(([m])=>m===t.selected||m===(31^t.selected)))return notify('已有相同或互补的读数，不耗次数');
 t.history.unshift([t.selected,R.pop(t.selected&t.mask)]);t.left--;t.selected=0;encounter();
}
function swapView(t){
 return '<div class="guide">'+(t.started?'点选调换座位的两人。编号指当前位置。':'记下五张脸的顺序。准备好后，列车将通过隧道。')+'</div>'+
 (t.started?suspects(t,t.after):'<div class="suspects">'+t.before.map((i,j)=>frame(t.car,i,false,number(j))).join('')+'</div>')+
 '<div class="actions">'+(t.started?railButton('assist','查看原座次 · 1 电','',!trip.energy)+railButton('answerPair','确认','hot',R.pop(t.selected)!==2):railButton('goDark','进入隧道','hot'))+'</div>';
}
function bossView(t){
 return '<div class="guide">共 2 名伪人，伪人一定说谎，人类一定说真话。'+number(t.silent)+' 号失声。可靠的闸机记录显示，<strong>'+seatList(t.gate)+' 中恰有一名伪人。</strong></div>'+suspects(t)+
 t.clues.map(c=>'<div class="row"><strong>'+number(c.id)+' 号</strong>'+seatList(c.targets)+' 的身份'+(c.one?'不同':'相同')+'。</div>').join('')+
 (t.hint>=0?'<div class="guide">'+number(t.hint)+' 号是人类。</div>':'')+
 '<div class="actions">'+railButton('assist','确认一名人类 · 2 电','',trip.energy<2||t.hint>=0)+railButton('answerPair','隔离','hot',R.pop(t.selected)!==2)+'</div>';
}
function toggle(i){
 const t=trip.task;
 if(job().type!==3&&R.pop(t.selected)===2&&!(t.selected&(1<<i)))return notify('请先取消一个座位');
 t.selected^=1<<i;encounter();
}
function answerPair(){
 const t=trip.task,type=job().type;
 let why='正确座位为 '+seatList(t.mask)+'。';
 if(type===5){
   const options=R.pairs.filter(m=>t.clues.every(c=>R.valid(c,m)));
   const other=options.find(m=>m!==t.mask);
   why+='仅凭证词，'+seatList(other)+' 也可能同时是伪人。但这会让闸机记录中的伪人数量变成 '+R.pop(other&t.gate)+'，与读数 1 不符。';
 }
 popup('确认 '+seatList(t.selected)+'？','<p>提交后不能更改。</p>',[['返回'],['确认',()=>award(t.selected===t.mask,why),'hot']]);
}
function assist(){
 const t=trip.task,type=job().type,cost=type===5?2:1;
 if(trip.energy<cost)return;
 trip.energy-=cost;
 if(type===0)t.excluded.push(...seats.filter(i=>i!==t.fake&&!t.excluded.includes(i)).slice(0,2));
 if(type===1){
   const i=t.path.find(i=>t.board[i]!==t.template[i]);
   t.board[i]=t.template[i];t.locked.push(i);return checkWire(t);
 }
 if(type===3)t.left++;
 if(type===4)popup('入隧道前','<div class="suspects">'+t.before.map((i,j)=>frame(t.car,i,false,number(j))).join('')+'</div>');
 if(type===5){
   const other=R.pairs.find(m=>m!==t.mask&&t.clues.every(c=>R.valid(c,m)));
   t.hint=seats.find(i=>!(t.mask&(1<<i))&&(other&(1<<i)));
 }
 encounter();
}
Object.assign(actions,{journey,tripStart,resumeTrip,branch,advance,inspect,rotate,playEcho,keypad,echoSubmit,sample,toggle,answerPair,assist,shareLine,
 goDark(){trip.task.started=true;encounter()},
 backspace(){trip.task.entry.pop();encounter()},
 lineRules(){popup('列车手册','<p>每一站只能走一条线。成功得 100 分和线路奖励，失败损失一格车体。车体最多三格，电量最多五格。多出的奖励不会存入仓库。</p><p>保留至少一格车体，并通过终点审查才能抵达海岸。届时每格车体再加 50 分，每格电量加 20 分。每道题都会保存进度。</p>')}
});
const routeParam=new URLSearchParams(location.search).get('line');
if(/^[1-9]\d{0,8}$/.test(routeParam)){journey();tripStart(2);$('seed').value=routeParam}
