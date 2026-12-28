'use strict';
(()=>{
 const S=SnowLine,M=SnowMap,I=M.icon,B=railButton;
 const story=S.story,numbers=[0,1,2],toolNames=['普通','红闸','加速'];
 const titles=S.chapters;
 const tips=['听回声判断远近，沿铁轨追上红伞。','远处的回声混在一起。红闸能让它停一轮。','暴雪会切断回声。加速能一次走两段。'];
 const notes=[
  '伞下站着一团湿漉漉的黑影。它被车灯照散了，地上只留下一张车票，目的地是回声隧道。',
  '黑影隔着玻璃指了指你的手腕。你低头一看，表停在零点零六分。窗外是白岭的雪。',
  '这次伞下空无一人。电台却接到了你自己的呼救。你把红伞收进驾驶室，三盏信号灯一起变绿了。'
 ];
 const slot=(code,level)=>level+(code===story?0:3);
 const saves=i=>'snow-'+i;
 const name=i=>S.maps[b.level][i];
 const labels=mask=>S.indices(mask).map(name).join('、');
 const symbols=x=>'★'.repeat(x)+'☆'.repeat(3-x);
 const isStory=()=>code===story;
 const total=a=>a.reduce((x,y)=>x+y,0);
 const link=n=>'https://passivez.github.io/ZHOU/last-train/#snow'+(n===story?'':'='+n);
 let code=story,b,game,position,view,planned=-1,tool=0,preview=false,help='',replay=-1,ghost=null;
 function record(){
  const info=load('snow-log',{});
  const stars=numbers.map(i=>[1,2,3].includes(info?.stars?.[i])?info.stars[i]:0);
  const wins=Number.isSafeInteger(info?.wins)&&info.wins>0?info.wins:0;
  const clean=Number.isSafeInteger(info?.clean)&&info.clean>0?info.clean:0;
  return {stars,wins,clean};
 }
 function read(i){
  const data=load(saves(i));
  if(data?.version!==1||!S.valid(data.code)||!numbers.includes(data.level)||slot(data.code,data.level)!==i||
    !Array.isArray(data.path)||typeof data.helped!=='boolean'||typeof data.undone!=='boolean')return null;
  try{
   const board=S.make(data.level,data.code);
   const snapshot=S.run(board,S.origin(board,data.code),data.path);
   if(S.over(board,snapshot.state)!==data.ended)return null;
   return {data,board,snapshot};
  }catch{return null}
 }
 function score(data,board,state){
  return !S.win(state)?0:data.undone||data.helped?1:state.turn<=board.par?3:2;
 }
 function save(){write(saves(slot(code,game.level)),game)}
 function clear(){
  planned=-1;tool=0;preview=false;help='';ghost=null;replay=-1;
 }
 function update(){
  view=S.run(b,S.origin(b,game.code),game.path);position=view.state;
 }
 function award(){
  const info=record(),points=score(game,b,position);
  if(points){
   info.wins++;if(points===3)info.clean++;
   if(isStory())info.stars[b.level]=Math.max(info.stars[b.level],points);
   write('snow-log',info);
  }
 }
 function begin(level){
  b=S.make(level,code);
  game={version:1,code,level,path:[],helped:false,undone:false,ended:false};
  clear();update();save();render(true);
 }
 function open(i){
  const old=read(i);
  if(!old)return hub();
  game=old.data;b=old.board;code=game.code;view=old.snapshot;position=view.state;
  clear();
  if(game.ended)report();
  else{save();render(true)}
 }
 function select(level){
  const i=slot(code,level),old=read(i)?.data;
  if(!old)return begin(level);
  if(old.code===code)return open(i);
  if(old.ended)return begin(level);
  popup('更换这段线路？','<p>自由班次 '+old.code+' 的「'+titles[level]+'」还没完成。接手新班次会替换这一段的行车记录。故事进度和其他区段都会保留。</p>',
    [['返回'],['继续旧班次',()=>open(i)],['更换',()=>begin(level),'hot']]);
 }
 function input(){
  popup('接收雪线班次','<label for="snCode">输入六位班次号，或粘贴分享链接。</label>'+
   '<input id="snCode" inputmode="numeric" maxlength="480" autocomplete="off" placeholder="六位班次号">',[['取消'],['查找班次',accept,'hot']]);
  const box=$('snCode');
  box.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sheet.close();accept()}};
  box.focus();
 }
 function accept(){
  const v=$('snCode').value.trim().match(/(?:^|#snow=)([1-9]\d{5})(?!\d)/);
  if(!v||!S.valid(+v[1])){input();notify('请输入六位数字，首位不能是零');return}
  hub(+v[1]);
 }
 async function share(){
  const report=numbers.map(i=>{
   const row=read(slot(code,i));
   const stars=isStory()?record().stars[i]:row?.data.code===code?score(row.data,row.board,row.snapshot.state):0;
   return '第'+(i+1)+'段 '+symbols(stars);
  }).join('　');
  const text='末班车 · 雪线回声　'+(isStory()?'故事线路':'班次 '+code)+'\n'+report+'\n能在封线前截住红伞吗？\n'+link(code);
  popup('邀请朋友追踪','<p>同一班次有相同的铁轨、换轨表和伪人起点。朋友的选择会改变追踪过程。</p><textarea id="snCopy" rows="5" aria-label="分享文本" readonly></textarea><small id="snStatus" role="status"></small>');
  const box=$('snCopy');box.value=text;
  try{
   await navigator.clipboard.writeText(text);
   if(box.isConnected)$('snStatus').textContent='已复制，可粘贴给朋友。';
  }catch{
   if(box.isConnected){box.select();box.setSelectionRange(0,text.length);$('snStatus').textContent='用系统菜单复制选中的文字。'}
  }
 }
 function hub(n=story){
  code=S.valid(n)?n:story;
  const stats=record(),arc=isStory();
  clear();
  const other=new Set();
  const tickets=numbers.map(i=>{
   const alt=read(i+3)?.data;
   if(alt&&alt.code!==code)other.add(alt.code);
   const row=read(slot(code,i));
   const ongoing=row?.data.code===code&&!row.data.ended;
   const rating=arc?stats.stars[i]:row?.data.code===code?score(row.data,row.board,row.snapshot.state):0;
   const label=ongoing?'继续第 '+(row.data.path.length+1)+' 轮':row?.data.code===code?'查看记录':'进入追踪';
   return '<button class="snTicket" data-do="snStart:'+i+'"><span class="snCap"><small>0'+(i+1)+'　/　'+[9,12,16][i]+' 站</small><em>'+symbols(rating)+'</em></span>'+
    '<b>'+titles[i]+'</b><span class="snTip">'+tips[i]+'</span><span class="snTail">'+label+'　→</span></button>';
  }).join('');
  const next=numbers.find(i=>!stats.stars[i]);
  page('snow','北线调度室','<section class="snWrap snLobby">'+
   '<div class="snHero"><div class="tag">'+(arc?'K731　/　雪线支线':'雪线班次　/　'+code)+'</div><h1>雪线回声</h1>'+
   '<p>那把红伞出现在三个站台。<br>伪人搭上了换轨车，正沿山线接近末班车。</p>'+
   '<div class="snRow">'+(arc&&next===undefined?B('snFinal','末班车来电','hot'):B('snStart:'+(arc?next:0),arc?'前往'+titles[next]:'开始追踪','hot'))+B('snHelp','操作说明')+'</div></div>'+
   '<div class="snSub"><h2>'+(arc?'故事线路':'自由线路 · '+code)+'</h2><span>'+(arc?'雪星 '+total(stats.stars)+' / 9':'班次可分享')+'</span></div><div class="snTickets">'+tickets+'</div>'+
   '<div class="snRow snFoot">'+(arc?'':B('snHub','故事线路'))+B('snRandom','随机班次')+B('snInput','输入班次')+B('snShare','分享班次')+B('home','返回车站')+'</div>'+
   (other.size?'<div class="snRow snRecent"><small>最近的自由班次</small>'+[...other].map(c=>B('snCode:'+c,c)).join('')+'</div>':'')+
   '<p class="snFine">累计截获 '+stats.wins+' 次，三星 '+stats.clean+' 次。每个区段各保留一份故事和一份自由班次进度。</p></section>');
 }
 function rules(){
  popup('截住最后一把红伞',
   '<p>蓝绿小车是你。红色问号标记伪人可能在的站，只有一处是真的。你们在<strong>一轮结束时停在同一站</strong>就能截获。擦肩而过不算。起点车库不参与换轨，必须主动出击。</p>'+
   '<h3>每轮怎样行动</h3><ol class="snRules"><li>点一个相邻站，或点自己的车原地留守。铁轨能双向走。</li>'+
   '<li>金色双箭头连接的两站会交换。伪人在其中一端就去另一端，别处不动。点「预演」能看换轨后的可能位置，不消耗轮次。</li>'+
   '<li>点「发车」，双方同时移动。回声给出到达后的最短轨道距离，地图据此排除站点。</li></ol>'+
   '<p><b class="good">红闸</b>能停掉一次换轨，你仍可走一段或留守。<b class="good">加速</b>能走两段，只在终点接收回声。每件工具每段线路最多用一次，不能同时用。</p>'+
   '<p>隧道里只能区分相邻与更远。暴雪中只能确认是否同站。整张时刻表都可以提前查阅，思考不计时。</p>'+
   '<p>成功截获得一星，不用建议和撤回再得一星。两星达成后，若在目标轮数内截获，可得第三星。红闸、加速和预演不扣星。</p>'+
   '<p>键盘可用方向键选择邻站，空格预演，回车发车，数字键 1–3 切换工具。</p>',[['明白了',null,'hot']]);
 }
 const echo=(v,short=false)=>v===0?'同站':v===1?'相邻':v===2?(b.cap===2?'至少两段':'两段'):v===3?'至少三段':v===4?(short?'雪幕':'暴雪 · 无回声'):'未发车';
 const canChoose=i=>b.ids.includes(i)&&(tool===2?b.d[position.here][i]===2:b.d[position.here][i]<=1);
 const readout=(v,first=false)=>{
  if(!v.turn)return first?'调度来电':'出发前';
  return '第 '+v.turn+' 轮　'+echo(v.echo);
 };
 function questionMask(){
  return tool===1?position.mask:S.shift(position.mask,b.moves[position.turn]);
 }
 function railKey(real=true){
  return '<div class="snKey"><span class="snBlue">'+I('train')+'巡逻车</span><span class="snRed">'+(real?'<b>?</b> 可能藏身处':I('umbrella')+'红伞')+'</span><span class="snAmber">'+I('swap')+(tool===1?'换轨暂停':'换轨')+'</span></div>';
 }
 function progress(){
  const t=position.turn;
  return '<div class="snRounds" aria-label="剩余 '+(b.limit-t)+' 轮">'+b.fog.map((fog,i)=>
   '<span class="'+(i===t?'snNow':i<t?'snGone':'')+(fog?' snStorm':'')+'" title="第 '+(i+1)+' 轮'+(fog?' · 暴雪':'')+'">'+(i<t?'✓':fog?'❄':i+1)+'</span>').join('')+'</div>';
 }
 function dispatch(){
  const s=position,left=b.limit-s.turn,original=isStory()&&game.level===0;
  let label=readout(s,true),subtitle='';
  const drops=s.turn?S.count(view.log.at(-2).mask)-S.count(s.mask):0;
  if(!s.turn)subtitle=original?'你在南站。先点信号楼，再听回声。同站就能截获。':tips[b.level];
  else if(S.count(s.mask)===1)subtitle='锁定在'+name(S.indices(s.mask)[0])+'。看准它下次会去哪儿。';
  else if(s.echo===4)subtitle='风雪盖住了回声。只能排除巡逻车停靠的站。';
  else subtitle='已排除 '+drops+' 站，还剩 '+S.count(s.mask)+' 站。';
  if(s.turn&&!drops&&S.count(s.mask)>1&&s.echo!==4)subtitle='这次没缩小范围。试试能听到不同距离的站。';
  if(!s.turn&&original&&planned>=0)subtitle=preview?'若它原在信号楼，换轨后就在北坡。发车听回声。':'金色双箭头连接的站会互换。点「预演」看红圈怎么走。';
  if(s.turn===1&&original&&s.here===4&&!preview)subtitle='回声只可能来自松林或炭窑。再预演一次，看看它们下一步的位置。';
  if(s.here===b.start&&planned===b.start)subtitle='起点车库不参与换轨。想在原地设伏，先驶往其他站。';
  const risk=b.fog[s.turn]?'暴雪来临，这轮只能判断是否同站。':left===1?'最后一轮，必须同站。':'';
  return '<div class="snRadio snReadout" aria-live="polite"><div>'+I('signal')+'<strong>'+label+'</strong></div><p>'+subtitle+'</p></div>'+
   (risk?'<p class="snRisk">'+risk+'</p>':'')+
   (help?'<div class="snAdvice" role="status">'+help+'</div>':'');
 }
 function chooseTools(){
  if(!b.tools)return '';
  return '<div class="snTools">'+numbers.filter(t=>t===0||(b.tools&t)).map(t=>{
   const enabled=!t||(position.kits&t);
   return '<button data-do="snTool:'+t+'" aria-pressed="'+(t===tool)+'" '+(!enabled?'disabled':'')+'>'+
    I(['train','brake','boost'][t])+toolNames[t]+(t?' '+(enabled?'1':'0'):'')+'</button>';
  }).join('')+'</div>';
 }
 function control(){
  const s=position,self=planned===s.here,ready=planned>=0;
  const verb=self?'留守':tool===2?'加速发车':tool===1?'拉闸发车':'发车';
  let line=tool===2?'点相隔两段的站，途中不会停靠。':tool===1?'红伞不动。点邻站或留守。':'点邻站移动，点自己的车留守。';
  if(ready){
   const list=S.forecast(b,s,S.action(planned,tool)).results;
   line='<span class="snChances">预计'+list.map(r=>'<span>'+echo(r.echo,true)+' <b>'+S.count(r.mask)+'</b></span>').join('')+'</span>';
  }
  return '<div class="snControl">'+chooseTools()+'<div class="snRoute">'+
   '<span>'+name(s.here)+'</span><em>'+I(tool===2?'boost':'train')+'</em><strong>'+(ready?(self?'原地留守':name(planned)):tool===2?'选加速终点':'选择去向')+'</strong></div>'+
   '<div class="snInstruction">'+line+'</div><div class="snGo">'+
   '<button data-do="snPreview" aria-pressed="'+preview+'">'+I('eye')+(preview?'回实况':'预演')+'</button>'+
   B('snDrive',verb+'　→','hot',!ready)+'</div></div>';
 }
 function actionRow(){
  return '<div class="snMenu">'+B('snPlan','时刻表')+B('snLog','行车簿')+B('snTip','调度建议')+
   B('snUndo','撤回 '+(game.undone?0:1),'',!position.turn||game.undone)+'</div>';
 }
 function render(scroll=false){
  const s=position,mask=preview?questionMask():s.mask;
  const moving=preview&&planned>=0;
  const map=M.board(b,{state:s,preview,mask,to:planned,tool,pick:true,prior:ghost,here:moving?planned:s.here});
  ghost=null;
  page('snow'+b.level,titles[b.level],'<div class="snWrap snPlay">'+
   '<div class="snBar"><div><small>'+(isStory()?'故事线路':'自由 '+code)+'　/　0'+(b.level+1)+'</small><h2>'+titles[b.level]+'</h2></div>'+
   '<div class="snRow">'+B('snHelp','规则')+B('snBack','暂离')+'</div></div>'+
   '<div class="snLayout"><section class="snBoard"><div class="snTicker"><b>'+(preview?'换轨后 · 预演':'第 '+(s.turn+1)+' / '+b.limit+' 轮')+'</b>'+progress()+'<strong>可能 '+S.count(mask)+' 站</strong></div>'+
   map+railKey()+'</section><section class="snConsole">'+dispatch()+control()+actionRow()+
   '<div class="snMeta"><span>三星目标 · '+b.par+' 轮内'+(game.helped||game.undone?'　已辅助':'')+'</span>'+B('snReset','重新追踪')+'</div></section></div></div>',scroll);
 }
 function pick(i){
  if(!canChoose(i)){
   notify(tool===2?'加速要选择相隔两段的站':'只能沿铁轨走一段，或原地留守');
   return;
  }
  planned=i;render();
 }
 function choose(t){
  if(t!==0&&!(position.kits&t))return;
  tool=t;
  if(!canChoose(planned))planned=-1;
  preview=false;render();
 }
 function toggle(){
  preview=!preview;
  if(preview)ghost=animation(position,planned<0?position.here:planned,planned<0&&tool===2?0:tool);
  render();
 }
 function animation(s,i,k){
  const car=S.trace(b,s.here,S.action(i,k));
  const rings=k===1?[]:S.indices(s.mask).map(o=>[o,b.moves[s.turn].dest[o]]).filter(([o,j])=>o!==j);
  return {car,rings};
 }
 function advance(){
  if(game.ended||!canChoose(planned))return;
  const a=S.action(planned,tool);
  if(!S.options(b,position).includes(a))return;
  const movement=preview?null:animation(position,planned,tool);
  game.path.push(a);
  update();clear();
  game.ended=S.over(b,position);save();
  if(game.ended){
   award();Soundscape.effect(S.win(position)?'glassbell':'spool',.7);
   return report();
  }
  ghost=movement;
  Soundscape.effect('points',.72,0,1.08);
  render();
 }
 function retry(){
  popup('重新追踪「'+titles[b.level]+'」？',
   '<p>这次的回声和行车路线将清空，最高星数保留。换轨顺序和红伞起点相同。</p>',
   [['取消'],['重新追踪',()=>begin(b.level),'hot']]);
 }
 function undo(){
  if(!game.path.length||game.ended||game.undone)return;
  popup('退回上一轮？','<p>每段线路只能撤回一次，同时恢复这一步用的工具。本次最多获得一星，不影响以前的成绩。</p>',
   [['取消'],['撤回',()=>{
    game.path.pop();game.undone=true;clear();update();save();render();
   },'hot']]);
 }
 function advise(){
  if(game.ended)return;
  const calc=()=>{
   const next=S.advise(b,position);
   if(!next){
    help='目前没有能保证截获所有可能目标的走法。'+(game.undone?'优先拦截可能经过的站。':'可以撤回一步再试。');
    render();return;
   }
   game.helped=true;save();
   tool=S.toolOf(next.a);planned=S.toOf(next.a);preview=false;
   const outcomes=S.forecast(b,position,next.a).results;
   const worst=Math.max(...outcomes.map(v=>v.echo?S.count(v.mask):0));
   const lead=(tool===2?'加速':tool===1?'先拉红闸，再':'')+(planned===position.here?'原地留守':'前往'+name(planned));
   help=lead+'。'+(worst?'即使还剩 '+worst+' 个可能，按回声调整，仍能在第 '+next.until+' 轮结束前截获。':'按已知回声，这一步能截获。');
   render();
  };
  if(game.helped||game.undone)return calc();
  popup('接通调度台？','<p>调度员只能看到和你一样的时刻表与回声。收到建议后这次最多获得一星，之前的成绩保留。若没有稳妥的走法，不扣星。</p>',
   [['不用了'],['听建议',calc,'hot']]);
 }
 function plan(i=position.turn){
  if(!(i>=position.turn&&i<b.limit))i=position.turn;
  let mask=position.mask;
  for(let j=position.turn;j<i;j++)mask=S.shift(mask,b.moves[j]);
  const pairs=b.moves[i].swaps;
  popup('换轨时刻表','<div class="snPlan"><div class="snSub"><b>第 '+(i+1)+' / '+b.limit+' 轮</b><strong>'+(b.fog[i]?'暴雪 · 无回声':'可听回声')+'</strong></div>'+
   M.board(b,{state:position,mask,here:-1,signal:i})+'<p>'+pairs.map(([a,c])=>name(a)+' ⇄ '+name(c)).join('　')+'</p>'+
   '<small>红圈按不拉红闸、不收新回声的情况推到这轮开始。金色轨道两端互换，其他站不动。</small></div>',
   [...(i>position.turn?[['上一轮',()=>plan(i-1)]]:[]),...(i+1<b.limit?[['下一轮',()=>plan(i+1)]]:[]),['返回',null,'hot']]);
 }
 function rows(through=position.turn){
  const first='<details class="snLog"><summary>出发　'+name(b.start)+'　·　'+S.count(b.possible)+' 处可能</summary><p>起始通报　'+labels(b.possible)+'</p></details>';
  return view.log.slice(1,through+1).map((v,j)=>{
   const from=view.log[j],a=game.path[j],k=S.toolOf(a);
   const mask=k===1?from.mask:S.shift(from.mask,b.moves[j]);
   const gone=mask&~v.mask;
   return '<details class="snLog" '+(j===through-1?'open':'')+'><summary>0'+(j+1)+'　'+name(v.here)+'　·　'+echo(v.echo,true)+'　·　剩 '+S.count(v.mask)+' 站</summary>'+
    '<p>'+toolNames[k]+'　'+S.trace(b,from.here,a).map(name).join(' → ')+'</p><p>'+(k===1?'拉闸后':'换轨后')+'　'+labels(mask)+'</p>'+
    '<p>回声　'+echo(v.echo)+'。'+(gone?'排除'+labels(gone)+'。':'没有排除新位置。')+'</p>'+
    '<p class="good">仍有可能　'+labels(v.mask)+'</p></details>';
  }).reverse().join('')+first;
 }
 function log(){popup('行车簿','<p>每一轮先换轨，再按距离排除。点记录展开详情。</p>'+rows())}
 function report(){
  const good=S.win(position),stars=score(game,b,position),level=b.level;
  const info=record();
  const all=good&&isStory()&&info.stars.every(Boolean);
  const first=numbers.find(i=>!info.stars[i]);
  const next=all?B('snFinal','接听来电　→','hot'):B('snStart:'+(isStory()?first:(level+1)%3),'下一段　→','hot');
  const verdict=good?'在'+name(position.here)+'截获红伞':'风雪封了山线';
  const storyText=isStory()?notes[level]:'末班车安全驶出这段线路。值班员把你的行车记录挂在了墙上。';
  const missed='末班车关门前，那把红伞从'+name(view.trail.at(-1))+'登上了列车。沿行车记录回看，看看它从哪一站溜走了。';
  page('snowEnd','雪线行车记录','<section class="snWrap snReport">'+
   '<div class="snHero"><div class="tag">'+titles[level]+'　/　'+(isStory()?'故事线路':code)+'</div><h2>'+verdict+'</h2><p>'+(good?storyText:missed)+'</p><b>'+symbols(stars)+'　'+position.turn+' 轮　'+(game.helped||game.undone?'辅助追踪':'独立追踪')+'</b></div>'+
   '<div class="snRow snFoot">'+B('snReplay:0','逐轮复盘',good?'':'hot')+B('snReset','重试本段')+(good?next:'')+B('snBack','线路')+'</div>'+
   '<div class="snSub"><h2>行车记录</h2><span>三星目标 · '+b.par+' 轮</span></div>'+rows()+'</section>');
 }
 function review(i){
  if(!game.ended||!view.log[i])return;
  const v=view.log[i],last=i===game.path.length,s=last?v:view.log[i+1],a=game.path[i];
  const stop=view.trail[i],next=view.trail[i+1];
  const route=[b.start];
  for(let j=0;j<i;j++)route.push(...S.trace(b,view.log[j].here,game.path[j]).slice(1));
  const map=M.board(b,{state:v,tool:last?0:S.toolOf(a),mask:0,signal:last?b.limit:i,review:{patrol:route,target:stop,trail:view.trail.slice(0,i+1)}});
  const player=last?'':S.trace(b,v.here,a).map(name).join(' → ');
  const tip=last?null:S.advise(b,v);
  const bad=!last&&tip&&s.echo!==0&&!S.advise(b,s);
  const recommend=tip?(S.toolOf(tip.a)?toolNames[S.toolOf(tip.a)]+' · ':'')+(S.toOf(tip.a)===v.here?'留守':name(S.toOf(tip.a))):'';
  const movement=last?(S.win(v)?'两车同站，截获成功。':'封线时仍隔 '+b.d[v.here][stop]+' 段。'):
   '<p>巡逻车　'+player+'　·　'+toolNames[S.toolOf(a)]+'</p><p>红伞　'+name(stop)+' → '+name(next)+'</p><p>到站回声　'+echo(s.echo)+'</p>'+
   '<div class="snSuggestion">'+(bad?'这次调度让部分位置来不及追上。':'')+
   (tip?'根据当时的回声，'+recommend+' 可以在第 '+tip.until+' 轮以内确保截获。':'当时已没有覆盖所有可能位置的方案。')+'</div>';
  const fresh=replay<0;
  replay=i;
  page('snowReview','行车复盘','<div class="snWrap snPlay"><div class="snBar"><h2>逐轮复盘</h2>'+B('snCloseReview','返回记录')+'</div><div class="snLayout"><section class="snBoard">'+
   '<div class="snTicker"><b>'+(last?'封存时刻':'第 '+(i+1)+' 轮开始前')+'</b><strong>红伞在'+name(stop)+'</strong></div>'+map+railKey(false)+'</section>'+
   '<section class="snConsole"><div class="snRadio"><strong>'+titles[b.level]+'　'+i+' / '+game.path.length+'</strong><div class="snReplay">'+movement+'</div></div>'+
   '<div class="snRow snFoot">'+B('snReplay:'+(i-1),'上一步','',!i)+B('snReplay:'+(i+1),'下一步','hot',last)+'</div>'+
   '<div class="snMeta">复盘显示真实轨迹，建议只依据当时已知的信号。</div></section></div></div>',fresh);
 }
 function finale(){
  const info=record();
  if(!info.stars.every(Boolean))return;
  const perfect=total(info.stars)===9;
  page('snowFinal','雪线终点','<section class="snWrap snReport"><div class="snHero"><div class="tag">雪线回声　/　'+(perfect?'隐藏尾声':'尾声')+'</div>'+
   '<h2>'+(perfect?'第十八个冬天':'无人接听')+'</h2><p>“'+Soundscape.line(20)+'”</p></div>'+
   '<div class="snRadio"><strong>零点零六分　·　'+total(info.stars)+' / 9 星</strong><p>'+
   (perfect?'你把三张行车记录叠在灯下。票纸上的雪渍连成一句话。“我在第零站等你。”你认出自己的笔迹。十七年前的那个冬天，每天收班前你都会写这句话。':
    '你把伞靠在最后一排座椅上。雾气散去，窗玻璃上多出一行字。“你忘了我。”第二天，失物处收到了三把一模一样的红伞。')+
   '</p><p>'+(perfect?'站钟重新走动了。雪落在失物处的窗台上。':'三个区段全部三星后，重听这通电话。')+'</p></div>'+
   '<div class="snRow snFoot">'+B('snBack','回到雪线')+B('snShare','分享成绩')+B('claim','前往第零站　→','hot')+'</div></section>');
 }
 function entrance(){
  const hash=location.hash;
  if(hash==='#snow')return hub();
  if(hash.startsWith('#snow=')){
   const n=hash.slice(6);
   if(/^[1-9]\d{5}$/.test(n))hub(+n);
   else{hub();notify('班次号无效，已回到故事线路')}
  }
 }
 Object.assign(actions,{
  snow:()=>hub(),snHub:()=>hub(),snCode:hub,snStart:select,snResume:open,
  snRandom:()=>hub(+RailDates.digits()),snShare:share,snInput:input,snHelp:rules,
  snBack:()=>hub(code),snPick:pick,snTool:choose,snDrive:advance,snPreview:toggle,snUndo:undo,snReset:retry,
  snPlan:()=>plan(),snLog:log,snTip:advise,snFinal:finale,snReplay:review,snCloseReview:report
 });
 document.addEventListener('keydown',e=>{
  if(sheet.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  if(screen==='snowReview'&&['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();review(replay+(e.key==='ArrowRight'?1:-1));return;
  }
  if(!/^snow[0-2]$/.test(screen))return;
  const dir=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
  if(dir>=0){
   e.preventDefault();
   const step=[-1,1,-b.width,b.width][dir];
   const dest=position.here+step*(tool===2?2:1);
   if(canChoose(dest)&&!(dir<2&&Math.floor(dest/b.width)!==Math.floor(position.here/b.width)))pick(dest);
   else notify('这个方向没有可用的铁轨');
  }else if(/^[123]$/.test(e.key))choose(+e.key-1);
  else if(e.key==='0')pick(position.here);
  else if((e.key===' '||e.key==='Enter')&&e.target===document.body){
   e.preventDefault();if(e.key===' ')toggle();else advance();
  }
 });
 window.addEventListener('hashchange',entrance);entrance();
})();
