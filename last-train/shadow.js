'use strict';
(()=>{
 const E=ShadowPlatform,G=ShadowGlass,P=ShadowProof,B=railButton;
 const bit=i=>1<<i,has=(m,i)=>!!(m&bit(i)),n=m=>E.bits[m];
 const title='无影站台',letter='ABCDEFGHI';
 const names=['雨落在室内','一双湿鞋','多出的一班车','手心里的站台','雾中签名','同一把伞','倒着走的人','交班记录','第十块玻璃'];
 const chapters=[['铜匣初开','横灯与纵灯'],['玻璃起雾','加入斜灯与奇偶'],['夜班归来','两向斜灯与反证']];
 const tales=[
  '寄存处的铜匣里有座小站。你揭开盖，细雨从匣子里飘到手背上。五个人偶中，有人悄悄收了伞。',
  '一双湿鞋印从模型的边缘爬上桌面。脚印只有指甲盖大，一直走到你的值班簿前。',
  '时刻表上多了一趟回程车。始发站是这张桌子，终点站是十七年前，乘务员那一栏写着父亲的名字。',
  '你把手伸到灯下，月台便暗了。站在雨里的父亲抬起头，朝那片遮雨的手掌挥了挥帽子。',
  '玻璃上结了一层雾。父亲在那头写下三个字。你倒过来读，认出了自己的小名。',
  '他举起一把红伞。伞骨歪了一根，伞柄缠着白线。家里门后的那把伞，也是在同一个地方修过。',
  '月台上的旅客开始倒着走。雨滴升回屋檐。那晚你松开父亲衣角的手，终于又抓住了那块布。',
  '值班簿翻到事故当晚。父亲签过交班，接班的一栏却一直空着。小小的钢笔停在你的拇指旁。',
  '最后一块底片出匣，盒底露出第十块玻璃。它映出空荡荡的真实站台，和一个正准备走进铜匣的你。'
 ];
 const endings=[
  ['合上铜匣','寄存到期','你签了字，铜匣里的雨声停了。第二天，接班的人在窗口领到一把红伞。伞下站着两个很小的人，一个弯下腰，牵着另一个的手。'],
  ['把伞留在门口','等下一班','你没有签字。父亲把伞撑在小站的门口，给每位等车的人让出一点位置。你关了大灯，只留一盏。天快亮的时候，伞下多了个空位。'],
  ['接通归途','回家的灯','两束光在玻璃中央擦肩而过，分别照亮了回家的路。门铃响了。父亲把旧伞靠在墙边，抖了抖衣服上的雨，问你那碗面还热不热。']
 ];
 const first=names.map((_,i)=>i?(i+1)+'00731':'100204'),key='shadow-log',slot=i=>'shadow-'+i;
 const stars=a=>a.reduce((x,y)=>x+y,0);
 const medals=v=>'<span class="shMedals" aria-label="'+v+' 星">'+'★'.repeat(v)+'<i>'+'☆'.repeat(3-v)+'</i></span>';
 const rank=s=>s.reviewed?1:s.hinted?2:3;
 const fresh=i=>String((i+1)*100000+random(100000));
 const rules=[
  '开灯查验。每名人类贡献一道影，伪人不留影。',
  '两名伪人。先找人数和影数相同的灯。',
  '留意没被灯照到的乘客，他们也算入总数。',
  '新增斜灯。横纵读数交叉时，可以试着反证。',
  '雾牌只显示奇偶。零道影也算偶数。',
  '伪人增至三名。先用人数缩小雾牌的取值。',
  '两种斜灯都已开启。转动小站不会改变灯下的人。',
  '两块玻璃起雾。留意同一人出现在哪几盏灯下。',
  '最后四名伪人。一次假设不够时，保留它再假设一人。'
 ];
 function record(){
  const a=load(key),star=names.map((_,i)=>[1,2,3].includes(a?.stars?.[i])?a.stars[i]:0);
  return {stars:star,endings:Number.isInteger(a?.endings)?a.endings&7:0,plates:G.valid(a?.plates)?a.plates:G.start.slice()};
 }
 const initial=code=>({version:1,code,phase:'play',seen:0,beam:-1,mask:0,humans:0,hinted:false,reviewed:false,angle:32,history:[],redo:[]});
 const number=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 function valid(a,i,b){
  if(!a||a.version!==1||!E.valid(a.code)||(i!==9&&+a.code[0]!==i+1)||!['play','done','review'].includes(a.phase))return false;
  const m=b||E.make(a.code),all=E.all(m.people.length);
  function marks(f,h){return number(f,all)&&number(h,all)&&!(f&h)&&n(f)<=m.quota}
  if(!marks(a.mask,a.humans)||!number(a.seen,E.all(m.rays.length))||!number(a.beam+1,m.rays.length)||
    (a.beam>=0&&!has(a.seen,a.beam))||typeof a.hinted!=='boolean'||typeof a.reviewed!=='boolean'||!number(a.angle,359))return false;
  for(const list of [a.history,a.redo]){
   if(!Array.isArray(list)||list.length>50||list.some(v=>!number(v,16777215)||!marks(v&4095,v>>12)))return false;
  }
  return a.phase==='play'||(a.seen===E.all(m.rays.length)&&E.rule(m,a.mask)&&
   (a.phase==='done')===!E.badLines(m,a.mask).length&&(a.phase!=='review'||a.reviewed));
 }
 const read=i=>{const a=load(slot(i));return valid(a,i)?a:null};
 let index=0,s,b,packed='',view=null,pen='fake',flat=false;
 const active=()=>/^shadow[012]$/.test(screen);
 const campaign=()=>index<9;
 const seen=i=>has(s.seen,i);
 const source=()=>s.beam>=0?b.rays[s.beam]:null;
 const inspected=()=>s.seen===E.all(b.rays.length);
 const ready=()=>inspected()&&E.rule(b,s.mask);
 const slotName=()=>campaign()?'第 '+(index+1)+' 幕':'自由 '+s.code;
 function keep(){
  packed=JSON.stringify(s);write(slot(index),s);
 }
 function stale(){
  const a=load(slot(index));
  if(!a||JSON.stringify(a)===packed||!valid(a,index))return false;
  start(index,a,false);notify('另一页面更新了这座站台，已同步最新记录。');return true;
 }
 function dispose(){
  view?.dispose();view=null;
 }
 // The station can also be left via the common header or a hash route.
 new MutationObserver(()=>{if(view&&!active())dispose()}).observe(stage,{childList:true});
 function help(){
  popup('验影守则','<div class="shHelp"><p><strong>一　依次点灯</strong><br>每盏灯沿一条直线照射。只看磨砂玻璃上的总数，灯下每名人类贡献一道影，伪人贡献零道。模型脚边的阴影和衣着都无关。</p>'+
   '<p><strong>二　比较灯下的名单</strong><br>例如 3 人同在 A 灯下，却只留下 2 道影，说明其中正好有 1 名伪人。一个人可以被多盏灯照到。总人数包括所有未被照到的人。</p>'+
   '<p><strong>三　记下你的判断</strong><br>选红笔标伪人，绿笔记人类，再点同一号码撤销。也可以点人偶。只有红色名单参与封存。可反复读灯，系统不会替你核对猜测。</p>'+
   '<p><strong>四　遇到雾牌</strong><br>奇数可能是 1、3 或 5，偶数可能是 0、2 或 4。影数不会多于灯下人数。切换俯视图可直接看平面位置。</p>'+
   '<p><strong>五　封存底片</strong><br>独立答对三星，使用一次固定提示两星。答错后公开推理，重试成功得一星。换新题可重新争取三星，每幕保留最高记录。</p>'+
   '<small>键盘 A–I 开灯，数字 1–9 和 0 选前十人，左右键旋转，V 切换视角，Z 撤销。所有操作也可直接点选。</small></div>',[['明白了',null,'hot']]);
 }
 function shelf(){
  dispose();
  const rec=record(),a=rec.stars,total=stars(a),got=a.filter(Boolean).length,spare=read(9);
  const current=names.map((_,i)=>read(i)),unfinished=current.findIndex(v=>v?.phase==='play');
  const lead=unfinished>=0?unfinished:a.findIndex(v=>!v);
  const intro=got===9?B('shFinal','修复验影镜　→','hot'):B('shOpen:'+lead,(current[lead]?'继续':'打开')+'第 '+(lead+1)+' 幕　→','hot');
  const sets=chapters.map(([name,info],part)=>{
   const stages=[0,1,2].map(k=>{
    const i=part*3+k,g=current[i],msg=g?.phase==='play'?'继续':g?.phase==='review'?'重查':g?'回看':'开灯';
    const row=E.curve[i];
    return '<button class="shEntry" data-do="shOpen:'+i+'"><span class="shIndex">'+pad(i+1)+'</span><span><b>'+names[i]+'</b><small>'+
     row[1]+' 人 · '+row[2]+' 伪人　'+medals(a[i])+'</small></span><em>'+msg+' ›</em></button>';
   }).join('');
   return '<section><div><h3>'+name+'</h3><small>'+info+'</small></div>'+stages+'</section>';
  }).join('');
  const panes=a.map((v,i)=>'<i class="'+(v?'taken':'')+'">'+(v?'◆':pad(i+1))+'</i>').join('');
  page('shadow',title,'<section class="shWrap"><div class="shCover"><div class="tag">K731　/　验影室</div>'+
   '<h1>'+title+'</h1><p>灯下五个人，玻璃上却只剩四道影。<br>转动小站，把伪人留在车门外。</p><div class="shTools">'+intro+B('shRules','怎样验影')+'</div></div>'+
   '<div class="shLedger"><div class="shPanes">'+panes+'</div><span><b>玻璃底片　'+got+' / 9</b><small>'+(got===9?'尾声已收集 '+n(rec.endings)+' / 3':'集齐后，接通两束归途的灯光')+'</small></span>'+
   '<strong>★ '+total+' / 27</strong></div><div class="shChapters">'+sets+'</div>'+
   '<div class="shBar">'+B('home','返回车站')+'<div class="shTools">'+(spare?B('shOpen:9','自由 '+spare.code):'')+
   B('shFree','输入题号 / 随机','on')+'</div></div></section>');
 }
 function start(i,a,save=true){
  dispose();s=a;index=i;b=E.make(s.code);pen='fake';flat=load('shadow-flat')===true;
  if(save)keep();else packed=JSON.stringify(s);
  if(s.phase==='play')play();else report();
 }
 function open(i){
  if(!number(i,9))return;
  const saved=read(i);
  if(i===9&&!saved)return free();
  start(i,saved||initial(first[i]),!saved);
 }
 function join(code){
  if(!E.valid(code))return free('请输入六位数字，首位为 1 到 9。');
  const old=read(9);
  if(old?.code===code)return start(9,old,false);
  if(old&&old.phase!=='done')return popup('替换自由题？','<p>自由题 '+old.code+' 还没有查完。换成 '+code+' 会替换这份进度，故事九幕和星数都保留。</p>',
   [['保留原题',()=>open(9)],['确认更换',()=>start(9,initial(code)),'hot']]);
  start(9,initial(code));
 }
 function free(error=''){
  popup('自由验影','<p>输入六位题号或粘贴整段邀请。第一位代表难度，也可以直接抽取一题。自由题独立存档，不计入故事星数。</p>'+
   '<input id="shCode" aria-label="六位题号" placeholder="例如 100204" inputmode="numeric" maxlength="350"><small class="bad" role="alert">'+error+'</small>'+
   '<div class="shChooser">'+names.map((_,i)=>'<button data-level="'+i+'">'+(i+1)+' 级 · '+E.curve[i][1]+' 人</button>').join('')+'</div>',
   [['返回'],['打开题面',()=>join($('shCode').value.trim().match(/(?:^|#shadow=)([1-9]\d{5})(?!\d)/)?.[1]),'hot']]);
  sheet.querySelectorAll('[data-level]').forEach(v=>v.onclick=()=>{sheet.close();join(fresh(+v.dataset.level))});
  $('shCode').onkeydown=e=>{if(e.key==='Enter')sheet.querySelector('.hot').click()};
 }
 function share(){
  const url='https://passivez.github.io/ZHOU/last-train/#shadow='+s.code;
  const text='《末班车 · 无影站台》 '+s.code+'\n'+b.people.length+' 名乘客，找出 '+b.quota+' 名伪人。'+
   (s.phase==='done'?'我已过关 '+('★'.repeat(rank(s))):'')+'\n'+url;
  popup('分享同一座站台','<div class="shInvite"><canvas id="shQR" width="270" height="270" aria-label="扫码打开题目"></canvas>'+
   '<div><textarea id="shText" rows="5" aria-label="题号与邀请链接" readonly></textarea><button id="shCopy" class="on">复制邀请</button></div></div>'+
   '<p>同一题号有相同的站位和读数。对方从自由题进入，答案与标记都不随链接发送。</p>',[['返回']]);
  const box=$('shText'),button=$('shCopy');box.value=text;
  const ctx=$('shQR').getContext('2d');
  if(ctx)TicketQR.print(ctx,url);else $('shQR').hidden=true;
  button.onclick=async()=>{
   try{await navigator.clipboard.writeText(text);button.textContent='已复制'}
   catch{box.focus();box.select();box.setSelectionRange(0,text.length);button.textContent='已选中，请复制'}
  };
 }
 function readout(){
  const r=source();
  if(!r)return '<div class="shGlass shUnlit">未点灯</div><span><b>先点下方 A 灯</b><small>'+rules[b.stage]+'</small></span>';
  const val=r.fog?(r.value?'奇':'偶'):r.value;
  const stains=r.fog?'<i class="shMist">雾</i>':Array.from({length:r.value},()=>'<i></i>').join('');
  const detail=r.fog?'可能有 '+P.values(r).join(' 或 ')+' 道影':'灯下 '+n(r.m)+' 人，留下 '+r.value+' 道影';
  return '<div class="shGlass'+(r.fog?' fog':'')+'" aria-hidden="true">'+(stains||'<i class="shMist">空</i>')+'</div><span><b>'+
   P.lamp(r,s.beam)+' <span class="shNames">'+P.who(r.m)+'</span></b><small>'+detail+'</small></span><strong>'+val+'<small>'+(r.fog?'数':'道')+'</small></strong>';
 }
 function row(r,i){
  const name=letter[i]+' '+E.dirs[r.d].label;
  return '<button data-do="shLamp:'+i+'" class="shLamp" aria-pressed="'+(s.beam===i)+'" aria-label="'+name+'，'+P.who(r.m)+'，'+(seen(i)?E.amount(r):'未点灯')+'">'+
   '<b>'+letter[i]+'</b><span><em>'+['横','纵','斜','反'][r.d]+'</em> '+P.list(r.m)+'</span><strong>'+(seen(i)?E.amount(r):'点灯')+'</strong></button>';
 }
 function updateLight(){
  $('shPlate').innerHTML=readout();
  b.rays.forEach((r,i)=>{
   const btn=$('shLamps').children[i];
   btn.setAttribute('aria-pressed',String(s.beam===i));
   btn.classList.toggle('shSeen',seen(i));
   btn.setAttribute('aria-label',P.lamp(r,i)+'，'+P.who(r.m)+'，'+(seen(i)?E.amount(r):'未点灯'));
   btn.lastElementChild.textContent=seen(i)?E.amount(r):'点灯';
  });
  $('shMeter').textContent=n(s.seen)+' / '+b.rays.length;
 }
 function refresh(lights=false){
  if(lights)updateLight();
  view?.paint(source(),s.mask,s.humans);
  $('shRedCount').textContent=n(s.mask)+' / '+b.quota;
  $('shMarkLabel').textContent=s.mask?'伪人　'+P.who(s.mask):'请标出 '+b.quota+' 名伪人';
  for(const k of ['fake','human'])$('shPen'+k).setAttribute('aria-pressed',String(pen===k));
  $('shUndo').disabled=!s.history.length;$('shRedo').disabled=!s.redo.length;
  $('shSubmit').disabled=!ready();
  $('shTip').textContent=s.hinted?'回看提示':'看提示';
  $('shTip').disabled=!inspected()&&!s.hinted;
  $('shGuide').textContent=!inspected()?'逐盏点亮所有灯，再封存名单。':
   !E.rule(b,s.mask)?'点人偶或号码标伪人，绿笔只做笔记。':'红笔名单已满，可以封存。';
 }
 function mode(value,unsupported){
  $('shFlat').textContent=unsupported?'平面图':value?'回立体':'俯视图';
  $('shFlat').disabled=unsupported;
  for(const k of ['shLeft','shRight'])$(k).hidden=value;
  $('shHow').textContent=value?'点号码标记':'横拖旋转 · 点人标记';
  $('shHow').classList.toggle('shNoGL',unsupported);
  if(value!==flat&&!unsupported){flat=value;write('shadow-flat',flat)}
 }
 function play(){
  const k=b.stage,m=Math.floor(k/3);
  const info=slotName()+'　/　'+b.people.length+' 人 · '+b.quota+' 伪人';
  const scene='<div class="shFrame"><div id="shWorld" role="group" aria-label="乘客模型，点按标记"></div>'+
   '<div class="shLimit"><i></i> 伪人 <b id="shRedCount"></b></div>'+
   '<button id="shFlat" data-do="shFlat">俯视图</button>'+
   '<button id="shLeft" data-do="shLeft" aria-label="向左旋转">↶</button><span id="shHow"></span><button id="shRight" data-do="shRight" aria-label="向右旋转">↷</button></div>';
  const tools='<div class="shPens"><button data-do="shFake" id="shPenfake"><b>×</b> 标伪人</button>'+
   '<button data-do="shHuman" id="shPenhuman"><b>✓</b> 记人类</button><button id="shUndo" data-do="shUndo">撤销</button><button data-do="shRedo" id="shRedo">重做</button></div>';
  const lamps='<div class="shDials"><div id="shPlate" role="status"></div>'+
   '<div class="shMetal"><span>验影灯　<b id="shMeter"></b></span>'+B('shPaper','查看笔记 ›')+'</div>'+
   '<div id="shLamps">'+b.rays.map(row).join('')+'</div>'+
   '<div class="shChoices"><span><b id="shMarkLabel"></b><small id="shGuide"></small></span>'+
   '<button class="hot" id="shSubmit" data-do="shSubmit">封存名单</button></div>'+
   '<div class="shBottom"><button id="shTip" data-do="shHint">看提示</button>'+B('shClear','清标记')+B('shNew','换一题')+'</div></div>';
  page('shadow'+m,title,'<section class="shWrap shPlay"><div class="shBar"><div><div class="tag">'+info+'</div><h2>'+names[k]+'</h2></div>'+
   '<div class="shTools">'+B('shadow','幕表')+B('shRules','规则')+B('shShare','分享')+'</div></div>'+
   '<div class="shLayout"><div class="shScene">'+scene+tools+'<div class="shTeaching"><b>'+pad(k+1)+'</b><span>'+rules[k]+'</span></div></div>'+lamps+'</div></section>');
  view=ShadowView.mount($('shWorld'),b,{
   angle:s.angle,flat,beam:source(),mode,turned:value=>{if(!stale()){s.angle=value;keep()}}
  });
  refresh(true);
 }
 function light(i){
  if(!active()||stale()||!number(i,b.rays.length-1))return;
  s.seen|=bit(i);s.beam=i;keep();refresh(true);
  Soundscape.effect('snip',.45,0,.79+i*.064);
 }
 function penTool(mode){
  pen=mode;refresh();
 }
 function push(list){
  list.push(s.mask|(s.humans<<12));if(list.length>50)list.shift();
 }
 function mark(i){
  if(!active()||stale()||!number(i,b.people.length-1))return;
  if(pen==='fake'&&!has(s.mask,i)&&n(s.mask)===b.quota)return notify('已标满 '+b.quota+' 名。先点红色号码撤销，或换绿笔记人类。');
  push(s.history);s.redo.length=0;
  if(pen==='fake'){s.mask^=bit(i);s.humans&=~bit(i)}
  else{s.humans^=bit(i);s.mask&=~bit(i)}
  keep();refresh();
 }
 function undo(reverse){
  if(!active()||stale())return;
  const from=reverse?s.redo:s.history,to=reverse?s.history:s.redo;
  if(!from.length)return;
  push(to);const x=from.pop();s.mask=x&4095;s.humans=x>>12;
  keep();refresh();
 }
 function clear(){
  if(!active()||stale()||!(s.mask|s.humans))return;
  push(s.history);s.redo.length=0;s.humans=0;s.mask=0;
  keep();refresh();
 }
 function paper(){
  const row=(r,i)=>'<div class="shNoteLine"><b>'+P.lamp(r,i)+'</b><span>'+E.ids(r.m).map(k=>'<i class="'+(has(s.mask,k)?'bad':has(s.humans,k)?'good':'')+'">'+(k+1)+(has(s.mask,k)?'×':has(s.humans,k)?'✓':'')+'</i>').join('')+
   '</span><strong>'+(seen(i)?E.amount(r):'未点')+'</strong></div>';
  popup('验影笔记','<div class="shPaper"><small>'+rules[b.stage]+'</small><p>站台共 '+b.quota+' 名伪人，灯牌只显示人类投下的影数。以下颜色与符号是你自己的笔记。</p>'+
   b.rays.map(row).join('')+'<p><span class="bad">× 伪人　'+P.who(s.mask)+'</span><br><span class="good">✓ 人类　'+P.who(s.humans)+'</span><br>未标记　'+
   P.who(E.all(b.people.length)&~(s.mask|s.humans))+'</p><small>题号 '+s.code+'　当前最高可得 '+rank(s)+' 星</small></div>',[['继续验影',null,'hot']]);
 }
 function hint(){
  if(!active()||stale()||!inspected())return;
  const show=()=>popup('第一步','<div class="shProof shHint">'+P.hint(b)+'</div><p>这一步固定不变。不会检查你的标记。</p>',[['接着推',null,'hot']]);
  if(s.hinted||s.reviewed)return show();
  popup('查看第一步？','<p>查看后，本题最高得两星。已取得的星数不会减少。之后可免费回看同一步。</p>',
   [['自己再想想'],['查看提示',()=>{if(stale())return;s.hinted=true;keep();refresh();show()},'hot']]);
 }
 function submit(){
  if(!active()||stale()||!ready())return;
  popup('封存名单？','<p>伪人　<strong>'+P.who(s.mask)+'</strong></p><p>这份红笔名单将与所有灯牌核对。答错会公开完整推理，重查本题最多一星。绿笔笔记不影响结果。</p>',
   [['再看看'],['确认封存',()=>{
    if(stale()||!ready())return;
    const ok=!E.badLines(b,s.mask).length;
    s.phase=ok?'done':'review';s.reviewed||=!ok;
    if(ok&&campaign()){
     const a=record();a.stars[index]=Math.max(a.stars[index],rank(s));write(key,a);
    }
    keep();report();Soundscape.effect(ok?'glassbell':'snip',ok?.66:.82);
   },'hot']]);
 }
 function next(){
  const a=record();
  for(let k=1;k<=9;k++){
   const i=(index+k)%9;
   if(!a.stars[i])return open(i);
  }
  final();
 }
 function retry(){
  if(stale()||s.phase!=='review')return;
  Object.assign(s,{phase:'play',mask:0,humans:0,history:[],redo:[]});start(index,s);
 }
 function reroll(){
  if(stale())return;
  popup('换一道同级新题？','<p>站位与读数将重新生成。本题进度会替换，获得的底片和最高星数保留。新题可重新争取三星。</p>',
   [['取消'],['换一题',()=>{
    if(stale())return;
    let code=fresh(b.stage);
    if(code===s.code)code=code[0]+String((+code+1)%100000).padStart(5,'0');
    start(index,initial(code));
   },'hot']]);
 }
 function report(){
  dispose();
  const a=record(),ok=s.phase==='done',proof=E.analyze(b);
  const badge=ok?medals(rank(s))+(s.reviewed?'　复盘完成':s.hinted?'　使用提示':'　独立完成'):'<span class="bad">名单与灯牌不符</span>';
  const go=ok?(campaign()?B('shNext',a.stars.every(Boolean)?'拼合底片　→':'下一幕　→','hot'):B('shFree','自由选题','hot')):B('shRetry','重查本题　→','hot');
  const text=!ok?'<div class="shDiff"><b>你标记了 '+P.who(s.mask)+'</b><ul>'+P.wrong(b,s.mask)+'</ul></div>':
    campaign()?'<div class="shTale"><div class="shPrint">'+pad(index+1)+'</div><div><b>取回玻璃底片　/　'+names[index]+'</b><p>'+tales[index]+'</p></div></div>':
     '<div class="shTale">站台恢复了供电。雾窗的另一面，一张写着「'+s.code+'」的回程票，从小小的售票口吐了出来。</div>';
  const lamps=b.rays.map((r,i)=>'<div class="shNoteLine"><b>'+P.lamp(r,i)+'</b><span>'+P.list(r.m)+'</span><strong>'+E.amount(r)+'</strong></div>').join('');
  page('shadowReport',title+'　/　显影','<section class="shWrap shReport"><div class="shBar"><div class="tag">'+slotName()+'　/　题号 '+s.code+'</div>'+B('shadow','返回幕表')+'</div>'+
   '<div class="shOutcome"><div>'+badge+'</div><h2>伪人　'+P.who(proof.f)+'</h2></div>'+text+
   '<div class="shBar"><div class="shTools">'+B('shShare','分享题号')+B('shNew','换新题')+'</div>'+go+'</div>'+
   '<div class="shReview"><section><h3>原始灯牌</h3><small>共 '+b.people.length+' 人，含 '+b.quota+' 名伪人。影数只计人类。</small>'+lamps+
   '</section><section class="shProof"><h3>完整推理</h3><small>按顺序展开。分支中的假设只在该分支内使用。</small>'+P.chain(b,proof)+'</section></div></section>');
 }
 // Each plate can be rotated in quarter turns. The two paths on the
 // centre plate cross the same tile without exchanging light.
 const compass=[[50,0],[100,50],[50,100],[0,50]];
 function paths(parts){
  return '<svg viewBox="0 0 100 100" aria-hidden="true">'+parts.map(({pair,light})=>{
   const path='M'+compass[pair[0]].join(' ')+' Q50 50 '+compass[pair[1]].join(' ');
   return '<path d="'+path+'"/><path class="shRay'+light+'" d="'+path+'"/>';
  }).join('')+'</svg>';
 }
 function drawGlass(){
  if(screen!=='shadowFinal')return;
  const a=record(),q=G.trace(a.plates);
  $('shPieces').querySelectorAll('button').forEach((el,i)=>{
   const pieces=q.tiles[i];
   el.innerHTML=paths(pieces)+'<small>'+pad(i+1)+'</small>';
   el.setAttribute('aria-label','底片 '+(i+1)+'，'+pieces.map(p=>p.pair.map(k=>G.symbols[k]).join('通')+
    ['，未亮','，金光','，青光','，双色'][p.light]).join('，')+'，点按顺时针旋转');
  });
  $('shGold').classList.toggle('shConnected',q.gold);$('shJade').classList.toggle('shConnected',q.jade);
  $('shConnection').textContent=q.done?'两束光都已接通。':('刻槽 '+q.lit+' / 10　金光'+(q.gold?'已通':'未通')+' · 青光'+(q.jade?'已通':'未通'));
  $('shCome').disabled=!q.done;
 }
 function turn(i){
  if(screen!=='shadowFinal'||!number(i,8))return;
  const a=record();a.plates[i]=(a.plates[i]+1)%G.periods[i];
  write(key,a);drawGlass();Soundscape.effect('snip',.5,0,1.08);
  if(G.trace(a.plates).done)Soundscape.effect('glassbell',.74);
 }
 function final(){
  dispose();const a=record();
  if(!a.stars.every(Boolean))return shelf();
  const mark=i=>has(a.endings,i)?'✓ ':'';
  const tiles=names.map((_,i)=>B('shTurn:'+i,pad(i+1))).join('');
  page('shadowFinal','尾声　/　验影镜','<section class="shWrap shEnding"><div class="shBar"><div class="tag">终幕　/　结局 '+n(a.endings)+' · 共 3 个</div>'+B('shadow','返回幕表')+'</div>'+
   '<div class="shFinale"><section><h2>第十块玻璃</h2><p>站台的灯一盏接一盏熄灭。最后的玻璃映出两个站台。你听到父亲说，别担心，有灯就找得到回家的路。</p>'+
   '<p><strong>点按底片转向</strong>，把左上金光与左下青光分别送到右侧同一行的出口，再点亮全部十条刻槽。中央的两道弯槽彼此独立。</p>'+
   '<div class="shTools">'+B('shGlassHint','接线提示')+B('shGlassReset','复原底片')+'</div><div class="shEndLinks">'+
   B('shEnd:0',mark(0)+endings[0][0])+B('shEnd:1',mark(1)+endings[1][0])+
   '<button class="hot" id="shCome" data-do="shEnd:2" disabled>'+mark(2)+endings[2][0]+'　→</button></div>'+
   '<small>'+(stars(a.stars)===27?'已取得满星。归途终点有一封信。':'九幕全三星，可在归途终点读到一封家书。')+'</small></section>'+
   '<div class="shMachine"><div class="shMirror"><b class="shBulb">金</b><b class="shBulb" id="shGold">金</b><b class="shBulb">青</b><b class="shBulb" id="shJade">青</b>'+
   '<div id="shPieces">'+tiles+'</div></div><strong id="shConnection" role="status"></strong></div></div></section>');
  drawGlass();
 }
 function finish(i){
  const a=record();
  if(!a.stars.every(Boolean)||!number(i,2)||(i===2&&!G.trace(a.plates).done))return;
  a.endings|=bit(i);write(key,a);
  const note=i===2&&stars(a.stars)===27?'<details class="shLetter"><summary>拆开父亲的家书　★ 27</summary><p>你小时候说，等车的人才需要灯。我告诉你，开车的人也需要。那天我在雾里开了那么久，终于又看到有人在窗口，给我留了一盏。</p><p>别总值夜班。面条会坨的。</p></details>':'';
  page('shadowLast','无影站台　/　尾声','<section class="shLast"><div class="shStill" style="--still:url('+['shadow','night','dawn'][i]+'.webp)"></div><div class="tag">尾声 '+pad(i+1)+'　/　已收集 '+n(a.endings)+' 个结局</div>'+
   '<h2>'+endings[i][1]+'</h2><p>'+endings[i][2]+'</p>'+note+'<div class="shBar">'+B('shFinal','重回验影镜')+B('shadow','返回幕表','hot')+'</div></section>');
  Soundscape.effect(i===2?'glassbell':i===1?'whistle':'snip',.66);
 }
 function route(){
  if(location.hash==='#shadow')shelf();
  else if(location.hash.startsWith('#shadow=')){shelf();join(location.hash.slice(8))}
 }
 Object.assign(actions,{
  shadow:shelf,shOpen:open,shRules:help,shFree:()=>free(),shShare:share,shNew:reroll,shPaper:paper,shLamp:light,shHint:hint,
  shMark:mark,shFake:()=>penTool('fake'),shHuman:()=>penTool('human'),shUndo:()=>undo(false),shRedo:()=>undo(true),shClear:clear,
  shSubmit:submit,shRetry:retry,shNext:next,shLeft:()=>view?.rotate(-90),shRight:()=>view?.rotate(90),shFlat:()=>view?.toggle(),
  shFinal:final,shTurn:turn,shEnd:finish,
  shGlassHint:()=>popup('怎样接通两束光','<p>先接四个角。左上和右下都是直槽，要横放。右上与左下的弯槽只有一个方向能同时接到外侧灯口和其他底片。</p><p>沿着金光转动相邻的底片，先让它进中央，再往右，最后向上。青光走中央的另一道弯槽。两边都要接到出口。</p>'),
  shGlassReset:()=>popup('恢复底片方向？','<p>重置九块玻璃，已经找到的结局与星数保留。</p>',[['取消'],['复原',()=>{
   const a=record();a.plates=G.start.slice();write(key,a);drawGlass();
  },'hot']])
 });
 window.addEventListener('hashchange',route);
 window.addEventListener('pageshow',e=>{if(!e.persisted)return;if(screen==='shadow')shelf();else if(active())stale();else if(screen==='shadowFinal')drawGlass()});
 document.addEventListener('keydown',e=>{
  if(sheet.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!active())return;
  const k=e.key.toLowerCase();
  const i=letter.indexOf(k.toUpperCase());
  if(i>=0&&i<b.rays.length)light(i);
  else if(/^[0-9]$/.test(k))mark(k==='0'?9:+k-1);
  else if(k==='arrowleft'||k==='arrowright')view?.rotate(k==='arrowleft'?-90:90);
  else if(k==='v')view?.toggle();
  else if(k==='z')undo(e.shiftKey);
  else return;
  e.preventDefault();
 });
 route();
})();
