'use strict';
const NightPatrol=(()=>{
 const P=Patrol,btn=railButton,key='patrol-v1';
 const profile=load('patrol-log',{pages:[],wins:[0,0],perfect:0});
 let g=load(key),b,paint,raf,keys=new Set(),drag,nav,stride=0,turnStep=0;
 let foot=0,walking=0,enemyWalk=0;
 let lastPaint=0,last=0,saved=0,warning=0,hitTime=0,openDoc=0,changed=true;
 const lightMotion=()=>load('patrol-comfort',matchMedia('(prefers-reduced-motion: reduce)').matches);
 let comfort=lightMotion();
 const title=t=>t.id===5?'手记':(t.index+1)+' 号 · '+P.people[t.id];
 const mode=()=>g.hunt?'追猎':'慢巡';
 const total=()=>g.shots.filter(x=>x===3).length;
 const units=n=>'Ⅰ Ⅱ Ⅲ'.split(' ')[n];
 const store=()=>write(g.plan?'yard-run':key,g);
 const floorLabel=()=>g.plan?Yard.names[g.plan.name]:P.names[g.level];
 const archive=()=>write('patrol-log',profile);
 const running=()=>screen==='patrolRun';
 function hub(){
  if(g?.plan){leave();g=load(key)}
  const resumable=g&&g.state==='walking';
  page('patrol','地下夜巡','<div class="bar"><h2>地下夜巡</h2>'+btn('home','返回车站')+'</div>'+
   '<section class="patrolIntro"><div class="tag">雾港线　/　失踪的夜巡员</div><h2>同一个人，两张底片。</h2><p>零点之后，地下站厅里多出几位本应上了车的乘客。前任夜巡员消失前，留下一台能拍出另一个世界的相机。</p></section>'+
   (g?'<div class="actions">'+btn('patrolResume',(resumable?'继续巡查 · ':'查看结果 · ')+P.names[g.level]+' · '+mode(),'hot')+'</div>':'')+
   '<div class="choices patrolChoices">'+btn('patrolStart:0','<b>慢巡</b><small>三座站厅，自由探索。没有追兵，不限时，地图可带路。</small><span>通关 '+profile.wins[0]+' 次</span>')+
   btn('patrolStart:1','<b>追猎</b><small>底片里，提灯人会追上来。每站三格信号，被抓或误判扣一格。</small><span>通关 '+profile.wins[1]+' 次</span>')+'</div>'+
   '<div class="actions">'+btn('yard','图纸室 · 自建地图与好友挑战','on')+'</div><div class="actions">'+btn('patrolLore','遗失手记　'+profile.pages.length+' / 3')+btn('patrolTips','相机说明')+btn('patrolComfort',comfort?'减少晃动　开':'减少晃动　关')+'</div>');
 }
 function intro(hunt){
  const warn=g&&g.state==='walking'?'开启新巡查会替换上次的站内进度。已找到的手记和通关记录会保留。':'';
  popup(hunt?'提灯人已经上班了':'接过相机',
   '<p>走近乘客，按下快门。切换到底片，对同一个人再拍一张。把两面的车票按本站规则比对，标记伪人。</p>'+
   '<div class="guide">拖动画面转身，长按方向键行走。也可打开地图，点一个编号自动走过去。</div>'+
   (hunt?'<p class="bad">底片中红灯靠近时，切回现实避开追踪。查看地图和照片时暂停。每次切回现实，提灯人都会回到原位。</p>':'')+
   (warn?'<p class="gold">'+warn+'</p>':''),[['返回'],['进入地下票厅',()=>start(0,!!hunt,random(99999999)+1,[]),'hot']]);
 }
 function start(level,hunt,seed,completed,plan=null){
  b=P.scene(level,seed,plan);
  g={level,hunt,seed,completed,plan,state:'walking',p:{...b.start},ghost:{...b.spawn},film:false,shots:Array(b.count).fill(0),
      chosen:[],memo:false,hp:3,mistakes:0,helped:false,elapsed:0,grace:0};
  openDoc=0;store();resume();
 }
 function clear(){
  keys.clear();nav=null;drag=null;turnStep=0;
  document.querySelectorAll('[data-hold].on').forEach(el=>el.classList.remove('on'));
 }
 function leave(){
  cancelAnimationFrame(raf);
  clear();
  if(g)store();
 }
 window.addEventListener('leave-patrol',leave);
 function tips(){
  if(running())clear();
  popup('夜巡守则','<p>在地图点目标可自动寻路，途中可手动打断。手动操作时，拖动画面环视，按住箭头行走和转向。点画面或按快门拍摄。贴近墙面时可先后退。</p>'+
   '<p>每名乘客需要拍一张现实和一张底片，顺序不限。比对两张票，真人的票孔遵守本站规则，伪人的票会错一孔。在相册里标记后提交。</p>'+
   '<p>底片能穿过带文字的卷帘门，离开门再切回现实。问号是可选手记。追猎模式请留意提灯人距离，见到红光马上切回现实。</p>'+
   '<p>键盘用 WASD 行走，左右方向键转身，空格或 E 拍摄，F 切换，M 地图，N 相册，Esc 暂停。</p>');
 }
 function lore(){
  popup('前任夜巡员的遗物',P.stories.map(([name,note],i)=>'<h3>'+name+'</h3><p>'+(profile.pages.includes(i)?note:P.names[i]+' · 前往问号标记处取回')+'</p>').join(''));
 }
 function menu(){
  clear();store();
  popup('已暂停','<div class="tag">'+mode()+'　/　'+floorLabel()+'</div><p>本站应标记 '+b.quota+' 名伪人。正常票孔规则为「'+P.rules[g.level]+'」。</p>'+
    '<p>可在地图选择目标自动寻路。位置、照片和标记已在本机记录。</p>',[['保存离开',g.plan?Workshop.hub:hub],['相机说明',tips],['继续巡查',null,'hot']]);
 }
 function resume(){
  if(!g)return hub();
  b=P.scene(g.level,g.seed,g.plan);
  if(g.state!=='walking')return result();
  leave();hitTime=0;last=0;lastPaint=0;warning=0;
  page('patrolRun','地下夜巡',`<div class="patrolRoot">
   <div class="patrolStrip"><b>${g.plan?'自建':units(g.level)}　${floorLabel()}</b><span id="pCount"></span><span id="pLife"></span>${btn('patrolPause','暂停')}</div>
   <div class="patrolRow">
    <div id="scene"><canvas id="fps" aria-label="第一人称车站，拖动转身，点画面拍摄"></canvas>
      <div class="vignette"></div><span id="pMode"></span>
      <button id="minimap" data-do="patrolMap" aria-label="打开巡查地图"><canvas id="pRadar" width="304" height="250"></canvas></button>
      <span id="pTarget"></span><i class="aim"></i><div id="pAlert"></div>
    </div>
    <div class="patrolPanel">
     <div class="patrolObjective"><span class="tag">伪人 ${b.quota} 名　·　真票${P.rules[g.level]}</span><div id="pTask"></div></div>
     <div class="pControls">
      <div class="pWalk">
       <button data-hold="left" aria-label="左转">↶</button><button data-hold="up" aria-label="前进">↑</button>
       <button data-hold="right" aria-label="右转">↷</button><button data-hold="back" aria-label="后退">↓</button>
      </div>
      <div class="pTools">${btn('patrolShoot','快门','hot')}${btn('patrolFlip','切到底片')}</div>
     </div>
     <div class="pToolsBottom">${btn('patrolMap','地图带路')}${btn('patrolAlbum','相册')}${btn('patrolTips','说明')}</div>
     <p class="pDesk">拖动转身，点击画面拍照<br>WASD 移动　← → 转向<br>F 切换　M 地图　N 相册</p>
    </div>
   </div></div>`);
  attachControls();
  const canvas=$('fps');
  paint=null;changed=true;drawHud();
  $('pTarget').textContent='相机启动中…';
  StationView.ready(g.plan).then(()=>{
   if(!running()||canvas!==$('fps'))return;
   paint=StationView.makeView(canvas);raf=requestAnimationFrame(tick);
  });
 }
 function clockText(n){return Math.floor(n/60)+' 分 '+pad(Math.floor(n%60))+' 秒'}
 function result(){
  if(g.plan)return Workshop.finish(g,b);
  const failed=g.state==='failed',done=g.level===2&&!failed;
  const notes=g.completed.filter(r=>r.memo).length;
  const end=failed?'信号消失':!done?'站厅放行':notes===3?'第四张底片':'交班';
  const finalText=notes===3?'你把他的工号牌留在出口。最后一张照片里，提灯人摘下了帽子。那张脸，正是刚刚退休的夜巡员。':'列车已经进站，你把相机交回去。值班表上有个被水泡花的名字，旁边还留着三张底片的位置。';
  const review=b.targets.map(t=>{
   const odd=b.odd.includes(t.index),mark=g.chosen.includes(t.index);
   return '<div class="row"><b>'+title(t)+'</b><span class="'+(odd?'bad':'good')+'">'+(odd?'伪人':'乘客')+'</span><small style="margin-left:auto">'+(mark?'已标记':'未标记')+'</small></div>';
  }).join('');
  page('patrolEnd','夜巡记录','<div class="tag">'+mode()+'　/　'+floorLabel()+'</div><h2>'+end+'</h2><div class="guessSheet"><section>'+
   '<div class="guide">'+(failed?'信号归零。你在同一座站厅外醒来，先前通过的关卡仍然保留。':done?finalText:'喇叭里念出了被标记的号码。下一段走廊的灯亮了。')+'</div>'+
   '<p>本站用时 '+clockText(g.elapsed)+'　·　失误 '+g.mistakes+' 次　·　'+(g.memo?'取回手记':'未取回手记')+'</p>'+
   (done?'<p>本次巡查共用时 '+clockText(g.completed.reduce((s,r)=>s+r.time,0))+'，找回手记 '+notes+' / 3。</p>':'')+
   '<div class="actions">'+btn('patrol','巡查室')+btn('patrolRetry','重试本站')+(done?btn('home','返回车站','hot'):failed?'':btn('patrolNext','去往'+P.names[g.level+1],'hot'))+'</div></section><section>'+review+'</section></div>');
 }
 function verify(){
  if(g.chosen.length!==b.quota||total()!==b.count)return;
  if(!b.odd.every(i=>g.chosen.includes(i)))return fault(false);
  g.completed=g.completed.slice(0,g.level);
  g.completed.push({time:g.elapsed,memo:g.memo,miss:g.mistakes,help:g.helped});
  g.state='passed';
  if(g.plan)Workshop.record(g);
  else if(g.level===2){
   profile.wins[Number(g.hunt)]++;
   if(g.completed.every(r=>!r.miss&&!r.help&&r.memo))profile.perfect++;
   archive();
  }
  store();tone(430,910,.44);result();
 }
 function fault(caught){
  clear();g.mistakes++;
  if(g.hunt)g.hp--;
  if(caught){
   g.p={...b.start};g.film=false;g.ghost={...b.spawn};Soundscape.knock();changed=true;
  }
  tone(127,38,.49);
  if(!g.hp){g.state='failed';store();return result()}
  store();drawHud();
  popup(caught?'提灯人抓住了你':'有人被认错了',
    '<p>'+(caught?'你在入口重新接上信号，照片和标记都在。下次尽快切回现实。':'看看还原后的底片。真人的每一个孔都该和原票对上。')+'</p>'+
    (g.hunt?'<p>剩余信号 '+g.hp+' 格。</p>':''),[['继续'],['查看相册',()=>album(0),'hot']]);
 }
 function switchFilm(){
  if(g.film&&!P.safe(b.map,g.p.x,g.p.y,false)){
   toast('走出卷帘门后再切换');return;
  }
  g.film=!g.film;g.ghost={...b.spawn};g.grace=1.6;warning=0;hitTime=0;
  tone(g.film?510:130,g.film?68:465,.25);
  clear();changed=true;store();drawHud();
  if(!comfort)stage.querySelector('.vignette').animate([{backgroundColor:'#010e10c0'},{backgroundColor:'transparent'}],{duration:220});
 }
 function toast(text){
  $('pAlert').textContent=text;hitTime=performance.now()+1900;
 }
 function shoot(){
  if(!paint||sheet.open)return;
  const t=P.focus(b,g.p,g.film);
  if(!t)return toast('把准星对准乘客，走近一点再拍');
  clear();
  if(t.id===5){
   g.memo=true;
   if(!g.plan&&!profile.pages.includes(g.level)){profile.pages.push(g.level);archive()}
   changed=true;store();
   if(g.plan)return popup('图纸室 · 出站暗号','<div class="guide">'+Workshop.phrase(g.plan)+'</div><p>这是本图的隐藏暗号，结算时会再次显示。</p>');
   const [name,note]=P.stories[g.level];
   tone(280,800,.3);
   return popup(name,'<div class="guide">'+note+'</div><p>已保存在「遗失手记」。</p>',[['收好']]);
  }
  const bit=g.film?2:1,i=t.index;
  if(g.shots[i]&bit)return album(i);
  openDoc=i;g.shots[i]|=bit;hitTime=0;
  Soundscape.effect('shutter',.79);
  if(!comfort)stage.querySelector('.vignette').animate([{backgroundColor:'#eee6cc80'},{backgroundColor:'transparent'}],{duration:145});
  changed=true;store();drawHud();
  if(g.shots[i]===3)return album(i);
  toast((g.film?'底片':'现实')+'已拍，切换再拍一次');
 }
 function holes(v,note,diff=0){
  return '<div><small>'+note+'</small><div class="holes" role="img" aria-label="'+Array.from({length:9},(_,i)=>v===null?'未拍':v&(1<<i)?'孔':'空').join(' ')+'">'+
  Array.from({length:9},(_,i)=>'<i class="'+(v===null?'hideHole':v&(1<<i)?'punch':'')+((diff&(1<<i))?' differ':'')+'"></i>').join('')+'</div></div>';
 }
 function album(i=openDoc,aligned=false,explain=false){
  clear();openDoc=i;
  const t=b.targets[i],s=g.shots[i],chosen=g.chosen.includes(i);
  const locked=!chosen&&g.chosen.length>=b.quota;
  const proof=total()===b.count&&g.chosen.length===b.quota;
  const navs=b.targets.map((n,j)=>'<button data-doc="'+j+'" class="'+(j===i?'on':'')+'">'+(j+1)+(g.chosen.includes(j)?' 伪':g.shots[j]===3?' ✓':g.shots[j]?' ½':'')+'</button>').join('');
  const raw=s&1?t.a:null,other=s&2?t.b:null;
  const film=aligned&&other!==null?P.rotate(other,g.level,true):other;
  const diff=explain?raw^film:0;
  const missing=['两面都未拍','缺少底片','缺少现实'][s];
  const actions=[['返回巡查']];
  if(s===3)actions.push([chosen?'取消标记':locked?'已标满':'标为伪人',()=>{
   if(chosen)g.chosen=g.chosen.filter(x=>x!==i);
   else if(!locked)g.chosen.push(i);
   store();album(i,aligned,explain);
  }]);
  if(proof)actions.push(['提交名单',verify,'hot']);
  popup('夜巡相册　'+total()+' / '+b.count,
   '<div class="pDocs">'+navs+'</div><h3>'+title(t)+(chosen?'　·　已标记':'')+'</h3>'+
   (s?'<p>“'+P.statements[t.id]+'”</p>':'')+
   '<div class="pProof">'+holes(raw,'现实'+(raw===null?' · 未拍':''),diff)+holes(film,aligned?'底片 · 已还原':'底片'+(film===null?' · 未拍':''),diff)+'</div>'+
   '<p>真人票孔从现实到底片应'+P.rules[g.level]+'。已标 '+g.chosen.length+' / '+b.quota+' 名。</p>'+
   (s===3?'<div class="pDocs">'+(g.level?'<button data-align="1">'+(aligned?'查看原图':'还原底片')+'</button>':'')+
   '<button data-reveal="1">提示差异</button></div>':'<div class="guide">'+missing+'，可在地图上选择此人带路。</div>')+
   (locked?'<p>已标满，换人请先取消之前的标记。</p>':'')+
   (explain?'<div class="guide">'+(diff?'红框中的孔位不符。此人是伪人。':'还原后完全一致，此人是人类。')+'</div>':''),actions);
  if(locked&&s===3)sheet.querySelectorAll('.actions button')[1].disabled=true;
  sheet.onclick=e=>{
   const el=e.target.closest('button');
   if(!el)return;
   if(el.hasAttribute('data-doc'))album(+el.dataset.doc);
   else if(el.dataset.align)album(i,!aligned);
   else if(el.dataset.reveal){g.helped=true;store();album(i,true,true)}
  };
 }
 function radar(el,large){
  const m=el.getContext('2d'),w=el.width,h=el.height,cw=b.map[0].length,ch=b.map.length;
  const s=Math.min((w-8)/cw,(h-8)/ch);
  m.fillStyle='#061114';m.fillRect(0,0,w,h);
  m.save();m.translate((w-s*cw)/2,(h-s*ch)/2);
  const dot=(v,col,text='',radius=.44)=>{
   m.beginPath();m.arc(s*v.x,s*v.y,s*radius,0,2*Math.PI);
   m.fillStyle=col;m.fill();
   if(!text)return;
   m.fillStyle='#08110f';m.font='bold '+s*.71+'px monospace';
   m.textAlign='center';m.textBaseline='middle';m.fillText(text,s*v.x,s*v.y+1);
  };
  b.map.forEach((r,y)=>[...r].forEach((v,x)=>{
   if(v==='#'){
    m.fillStyle='#4a6261';m.fillRect(x*s,y*s,s+.4,s+.4);
   }
   if(v==='+'){
    m.fillStyle=g.film?'#ac5149':'#b08c52';m.fillRect(x*s,y*s,s,s);
    m.fillStyle='#29130d';m.fillRect(x*s,(y+.43)*s,s,s*.17);
   }
  }));
  for(const t of b.objects){
   const seen=t.id===5?g.memo:g.shots[t.index]===3;
   dot(t,seen?'#75e5cc':'#ffd690',t.id===5?'?':String(t.index+1),large?.465:.52);
  }
  if(nav?.way.length){
   m.strokeStyle='#def4d2';m.lineWidth=s*.13;
   m.beginPath();m.moveTo(g.p.x*s,g.p.y*s);
   for(const v of nav.way)m.lineTo(v.x*s,v.y*s);
   m.stroke();
  }
  if(g.hunt&&g.film)dot(g.ghost,'#ff4941','!',.5);
  const {x,y,a}=g.p;
  m.translate(x*s,y*s);m.rotate(a);m.scale(s,s);
  m.fillStyle='#e2ffff65';m.beginPath();m.moveTo(0,0);m.lineTo(1.65,-.94);m.lineTo(1.65,.94);m.fill();
  m.fillStyle='#f4ffff';m.beginPath();m.moveTo(.58,0);m.lineTo(-.45,-.43);m.lineTo(-.32,0);m.lineTo(-.45,.43);m.fill();
  m.restore();
 }
 function map(){
  clear();
  const targets=b.objects.map(t=>{
   const n=t.index,s=t.id===5?g.memo?'已取回':'可选':['未拍','缺底片','缺现实','齐全'][g.shots[n]];
   return '<button data-walk="'+n+'"><b>'+title(t)+'</b><small>'+s+' →</small></button>';
  }).join('');
  popup(P.names[g.level]+' · 地图',
   '<canvas id="pPlan" width="608" height="466" aria-label="白色为你，金色目标待查，绿色已完成，红色是提灯人"></canvas>'+
   '<p>白箭头是你。选择目标自动带路，卷帘门只能在底片中穿过。转身或走动可取消带路。</p>'+
   '<div class="pPoints">'+targets+'</div>',[['返回巡查'],['查看相册',()=>album()]]);
  radar($('pPlan'),true);
  sheet.onclick=e=>{
   const el=e.target.closest('[data-walk]');
   if(el){sheet.close();goTo(+el.dataset.walk)}
  };
 }
 function goTo(i){
  const t=b.objects[i];
  let way=P.path(b,g.p,t,g.film);
  if(!way&&!g.film){
   return popup('穿过卷帘门','<p>这条路要在底片里走。'+(g.hunt?'提灯人也会沿路追赶，留意红色警报。':'')+'</p>',
    [['先不去'],['切换并带路',()=>{switchFilm();goTo(i)},'hot']]);
  }
  if(!way)return toast('这条通道暂时封闭');
  if(comfort&&!g.hunt){
   g.p={...way.at(-1)};g.p.a=P.angle(g.p,t);
   changed=true;store();drawHud();return;
  }
  nav={way,t};
  hitTime=0;changed=true;
 }
 function follow(dt){
  const {p}=g;
  const next=nav.way[0];
  if(next&&P.dist(p,next)<.03){
   p.x=next.x;p.y=next.y;nav.way.shift();
   return;
  }
  const target=next||nav.t;
  const a=P.wrap(P.angle(p,target)-p.a);
  p.a+=Math.sign(a)*Math.min(Math.abs(a),dt*5.5);
  if(!next){
   if(Math.abs(a)<.02){nav=null;store()}
   return;
  }
  if(Math.abs(a)>.6)return;
  const delta=Math.min(1,dt*(g.hunt?3.05:3.65)/P.dist(p,next));
  p.x+=(next.x-p.x)*delta;
  p.y+=(next.y-p.y)*delta;
  stride+=dt*1.75;
 }
 function drawHud(){
  if(!running())return;
  const t=P.focus(b,g.p,g.film),count=total();
  const near=t?title(t):'';
  const put=(el,s)=>{if(el.textContent!==s)el.textContent=s};
  put($('pCount'),count+' / '+b.count+' 人');
  put($('pLife'),g.hunt?'信号 '+g.hp:'慢巡');
  put($('pMode'),g.film?'底片':'现实');
  $('scene').classList.toggle('film',g.film);
  put($('pTarget'),nav?'前往 '+title(nav.t):near);
  const done=count===b.count;
  const snap=t&&g.shots[t.index],extra=t?.id===5;
  const repeat=snap&(g.film?2:1);
  put(stage.querySelector('[data-do=patrolShoot]'),extra?'拾取手记':repeat?'查照片':'快门');
  const flip=stage.querySelector('[data-do=patrolFlip]');
  put(flip,g.film?'切回现实':'切到底片');
  flip.classList.toggle('on',!!repeat&&snap!==3);
  const albumBtn=stage.querySelector('[data-do=patrolAlbum]');
  albumBtn.classList.toggle('on',done);put(albumBtn,done?'相册举证':'相册');
  put($('pTask'),nav?'正在带路，走动可打断':extra?'按快门拾取手记':done?'相册里标记伪人，提交名单':t?
    snap===3?'此人已拍齐，前往下一位':repeat?'切换另一面，再拍一次':'按快门拍下'+(g.film?'底片':'现实'):
    '走近乘客，或点地图带路');
  const threat=g.hunt&&g.film?P.dist(g.ghost,g.p):Infinity;
  const danger=threat<4.2;
  $('scene').classList.toggle('danger',danger);
  if(performance.now()>hitTime||danger)put($('pAlert'),danger?'提灯人靠近！切回现实':g.hunt&&g.film?'提灯人　'+Math.ceil(threat)+' 格':'');
  radar($('pRadar'),false);
 }
 function step(dt,now){
  const p=g.p,orig={...p},has=k=>Number(keys.has(k));
  if(nav)follow(dt);
  else{
   const forward=has('up')-has('back'),side=has('d')-has('a');
   const move=2.7*dt/Math.max(1,Math.hypot(forward,side));
   p.a=P.wrap(p.a+(has('right')-has('left'))*dt*2.36+turnStep);turnStep=0;
   const c=Math.cos(p.a),s=Math.sin(p.a);
   if(forward||side)P.walk(b.map,p,(forward*c-side*s)*move,(forward*s+side*c)*move,g.film);
  }
  if(p.x!==orig.x||p.y!==orig.y||p.a!==orig.a){
   changed=true;
   const length=P.dist(orig,p);
   if(!nav)stride+=length;
   walking+=length;
   if(walking>=1.06){
    walking=0;foot=1-foot;
    Soundscape.effect(foot?'step1':'step2',.52,foot?-.16:.16,g.film?.92:1);
   }
  }
  g.elapsed+=dt;
  if(g.hunt&&g.film){
   g.grace=Math.max(0,g.grace-dt);
   if(!g.grace){
    const from={...g.ghost};
    P.stalk(b,g.ghost,p,dt);
    enemyWalk+=P.dist(from,g.ghost);
    const distance=P.dist(g.ghost,p);
    if(enemyWalk>.58){
     enemyWalk=0;
     if(distance<8)Soundscape.effect('stalk',Math.min(1.3,3.6/distance),Math.sin(P.angle(p,g.ghost)-p.a),.72);
    }
   }
   const range=P.dist(g.ghost,p);
   if(range<.58&&!g.grace){fault(true);return}
   if(range<5.7&&now>warning){
    tone(93,43,.16);warning=now+Math.max(290,range*171);
   }
   changed=true;
  }
 }
 function tick(tm){
  if(!running())return;
  raf=requestAnimationFrame(tick);
  const dt=last?Math.min(.07,(tm-last)/1000):0;last=tm;
  if(sheet.open||document.hidden)return;
  step(dt,tm);
  if(!running())return;
  if((changed&&tm-lastPaint>=22)||tm-lastPaint>300){
   paint(b,g,tm/1000,stride,comfort);
   drawHud();lastPaint=tm;changed=false;
  }
  if(tm-saved>2600){store();saved=tm}
 }
 function hold(k,on){
  if(!on){keys.delete(k);return}
  nav=null;
  if(!keys.has(k)){
   if(k==='left'||k==='right')turnStep+=k==='left'?-.098:.098;
   else if(k==='up'||k==='back'){
    const c=k==='up'?.09:-.09;
    P.walk(b.map,g.p,c*Math.cos(g.p.a),c*Math.sin(g.p.a),g.film);
    changed=true;
   }
  }
  keys.add(k);
 }
 function attachControls(){
  for(const el of stage.querySelectorAll('[data-hold]')){
   el.onpointerdown=e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId);
    hold(el.dataset.hold,true);el.classList.add('on');
   };
   el.onlostpointercapture=()=>{hold(el.dataset.hold,false);el.classList.remove('on')};
   el.oncontextmenu=e=>e.preventDefault();
  }
  const c=$('fps');
  c.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   c.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
  };
  c.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return;
   const delta=e.clientX-drag.x;
   drag.distance+=Math.abs(delta)+Math.abs(e.clientY-drag.y);
   drag.x=e.clientX;drag.y=e.clientY;
   if(drag.distance>5){
    nav=null;g.p.a=P.wrap(g.p.a+delta*3/c.clientWidth);changed=true;
   }
  };
  c.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return;
   const tapped=drag.distance<6;drag=null;
   if(tapped)shoot();
  };
  c.onlostpointercapture=()=>drag=null;
  c.oncontextmenu=e=>e.preventDefault();
 }
 const binding={w:'up',s:'back',a:'a',d:'d',arrowup:'up',arrowdown:'back',arrowleft:'left',arrowright:'right'};
 document.addEventListener('keydown',e=>{
  if(!running()||sheet.open||e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(binding[k]){
   e.preventDefault();hold(binding[k],true);return;
  }
  const action=({' ':shoot,e:shoot,f:switchFilm,m:map,n:()=>album(),escape:menu})[k];
  if(typeof action==='function'){
   e.preventDefault();if(!e.repeat)action();
  }
 });
 document.addEventListener('keyup',e=>{
  if(running())hold(binding[e.key.toLowerCase()],false);
 });
 const hide=()=>{if(running()){clear();store();if(!sheet.open)menu()}};
 window.addEventListener('blur',hide);
 window.addEventListener('pagehide',hide);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 Object.assign(actions,{
  patrol:hub,patrolStart:intro,patrolResume:resume,patrolContinue:()=>{g=load(key);resume()},patrolPause:menu,patrolMap:map,patrolTips:tips,
  patrolShoot:shoot,patrolFlip:switchFilm,patrolAlbum:()=>album(),patrolLore:lore,
  patrolRetry(){start(g.level,g.hunt,g.seed,g.completed.slice(0,g.level))},
  patrolNext(){start(g.level+1,g.hunt,g.seed,g.completed)},
  patrolComfort(){comfort=!comfort;write('patrol-comfort',comfort);hub();notify(comfort?'慢巡带路改为直接到达，关闭视角晃动':'恢复行走过渡')}
 });
 if(location.hash==='#patrol')hub();
 return {
  custom(plan){
   if(!Yard.check(plan).ok)return;
   start(plan.level,plan.hunt,plan.seed,[],plan);
  },
  revisit(save){
   if(!save?.plan||!Yard.check(save.plan).ok)return;
   g=save;openDoc=0;resume();
  }
 };
})();
