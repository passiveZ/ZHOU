'use strict';
// 第零站 — story and challenge runs share rules, never a saved decision.
(()=>{
 const C=ClaimOffice,B=railButton;
 const original=732025;
 const volumes=['雨中的名字','失约的晚班','最后的寄存人'];
 const places=['打票机','寄存簿','录音机'];
 const jobs=['拼合票根','显出压印','同步磁带'];
 const time=['00:01','00:07','00:13'];
 const scenes=[
  '雨水从柜台外往里流。四张寄存单上，墨迹还是湿的。窗口下贴着一行小字，认对人，再把东西还回去。',
  '第二批人从隧道尽头走来。他们手里的车票都印着十七年前的日期。站钟偏偏又退回了零点。',
  '第十五个名字登记完，空白页上又浮出一行字。那是你的笔迹。窗玻璃里，柜台后站着两个人。'
 ];
 const memories=[
  '一张被雨水粘住的便签。“隧道北口塌了。别让末班车进站。”纸背沾着打票机的红油。',
  '一段被剪掉的值班录音。“我在窗外敲了那么久。你为什么没听见？”你听见自己答，我在查人。',
  '信号房的开锁说明。“按寄存批次，依次输入三件信物的柜号。红灯亮起时，旧线与新线将重合一次。”'
 ];
 const emptyStats=()=>({wins:0,best:0,perfect:0,endings:[],relics:[]});
 const stats=()=>load('claim-stats',emptyStats());
 const slot=code=>code===original?'claim-story':'claim-free';
 let state,board,invitation=0,piece=-1,exclude=false;
 let undo=[];
 const range=n=>Array.from({length:n},(_,i)=>i);
 const nameOf=id=>cast[Math.floor(id/5)][id%5][0];
 const names=b=>b.people.map(nameOf);
 const item=(b,i)=>C.goods[b.items[i]][0];
 const line=(b,c,personal)=>C.words(c,names(b),b.items,personal);
 const clue=(b,i)=>line(b,b.records[i],false);
 const illustrated=id=>'<span aria-hidden="true" class="clObject" style="background-position:'+id%3*50+'% '+Math.floor(id/3)*50+'%"></span>';
 const emblem=(b,i)=>illustrated(b.items[i])+'<span><b>'+pad(i+1)+'</b> '+item(b,i)+'</span>';
 const repaired=(i)=>C.done(board.devices[i],state.devices[i]);
 const countFixed=()=>places.filter((_,i)=>repaired(i)).length;
 const chosen=()=>state.links.every(v=>v>=0)&&state.fake>=0;
 const score=()=>state.results.reduce((v,x)=>v+x.points,0);
 const officeID=()=>state.code===original?'故事案卷':'自由案卷';
 const save=()=>write(slot(state.code),state);
 function saved(key){
  const s=load(key);
  if(!s||s.version!==1||!Number.isInteger(s.code)||s.code<100000||s.code>999999||slot(s.code)!==key)return null;
  if(!Number.isInteger(s.level)||s.level<0||s.level>2||
     !['office','device','ledger','report','finish','ending'].includes(s.mode)||!Array.isArray(s.results))return null;
  if(s.results.length!==s.level+Number(['report','finish','ending'].includes(s.mode)))return null;
  if(['finish','ending'].includes(s.mode)&&s.level!==2)return null;
  const b=C.issue(s.code,s.level);
  if(!Array.isArray(s.devices)||!b.devices.every((d,i)=>C.validDevice(d,s.devices[i])))return null;
  const list=(a,n,max,min=0)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isInteger(v)&&v>=min&&v<max);
  const okLinks=(a,n,min)=>list(a,n,n,min)&&a.every((v,i)=>v<0||a.indexOf(v)===i);
  if(!okLinks(s.links,b.n,-1)||!list([s.fake],1,b.n,-1)||!list([s.device],1,3))return null;
  if(!Array.isArray(s.memories)||!list(s.memories,s.memories.length,s.level+1)||new Set(s.memories).size!==s.memories.length)return null;
  if(!list(s.cross,b.n,1<<b.n)||!list(s.assist,3,3)||!list([s.ending],1,3,s.mode==='ending'?0:-1))return null;
  if(!s.results.every((r,i)=>r&&okLinks(r.links,i+4,0)&&list([r.fake],1,i+4)&&list([r.points,r.correct,r.bonus],3,951)))return null;
  return s;
 }
 function clearView(){piece=-1;undo=[];exclude=false}
 function start(code){
  state={version:1,code,level:0,results:[],memories:[],ending:-1,recorded:false};
  begin();
 }
 function begin(){
  clearView();
  board=C.issue(state.code,state.level);
  Object.assign(state,{mode:'office',device:0,devices:board.devices.map(d=>d.start.slice()),assist:[0,0,0],
   links:board.people.map(()=>-1),cross:board.people.map(()=>0),fake:-1,steps:0});
  save();office();
 }
 function resume(s){
  clearView();state=s;board=C.issue(s.code,s.level);
  ({office,device:machine,ledger,report,finish,ending})[s.mode]();
 }
 function launch(code,restart=false){
  invitation=0;
  const old=saved(slot(code));
  if(old&&!restart&&old.code===code)return resume(old);
  if(old&&old.mode!=='ending'){
   return popup('重新开卷？','<p>将替换'+(old.code===original?'故事案卷':'自由案卷 '+old.code)+'的未完成进度。另一个模式和历史纪录会保留。</p>',
    [['取消'],['开始 '+code,()=>start(code),'hot']]);
  }
  start(code);
 }
 function share(code){
  const url='https://passivez.github.io/ZHOU/last-train/#claim='+code;
  const complete=state?.code===code&&state.results.length===3;
  const banner='末班车 · 第零站　案号 '+code+'\n'+(complete?state.results.map(r=>r.ok?'🟩':'🟥').join('')+'　'+score()+' 分\n':'你能找出混入十五人之中的三个冒领者吗？\n')+url;
  popup('把案卷交给朋友','<p>对方会拿到相同的失物、记录和证词。链接不带答案或进度。</p>'+
   '<textarea readonly id="clCopy" rows="5" aria-label="分享案卷"></textarea><small id="clCopyStatus" role="status"></small>',[['关闭']]);
  const field=$('clCopy');field.value=banner;
  const copy=document.createElement('button');copy.className='hot';copy.textContent='复制邀请';
  sheet.lastElementChild.append(copy);
  copy.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(banner);
    if(field.isConnected)$('clCopyStatus').textContent='已复制，可以粘贴分享。';
   }catch{
    if(field.isConnected){field.focus();field.select();field.setSelectionRange(0,banner.length);$('clCopyStatus').textContent='已选中，请手动复制。'}
   }
  };
 }
 function enterCode(){
  popup('接收寄存案卷','<label>输入六位案号或粘贴邀请链接<input id="clCode" inputmode="numeric" maxlength="400" autocomplete="off" placeholder="如 732025"></label><div role="alert" class="bad" id="clCodeError"></div>',[['返回']]);
  const open=document.createElement('button');open.className='hot';open.textContent='打开案卷';
  sheet.lastElementChild.append(open);
  open.onclick=()=>{
   const text=$('clCode').value.trim(),match=text.match(/(?:^|#claim=)([1-9][0-9]{5})$/);
   if(!match){$('clCodeError').textContent='请输入首位不为零的六位案号。';return}
   sheet.close();launch(+match[1]);
  };
  $('clCode').onkeydown=e=>{if(e.key==='Enter')open.click()};
  $('clCode').focus();
 }
 function rules(){
  popup('寄存处值班手册','<p>每个名字对应一位十七年前的寄存人，每人恰有一件物品。柜号从左到右连续递增。查清每个人的<strong>原柜号</strong>，并圈出今天冒用他名字的那一位。</p>'+
   '<p>三份寄存记录都可信。每批只有一名伪人，他的认领证词为假，其余证词都为真。例如，“我寄存的是红伞或口琴”若为假，表示两件都不属于这个名字。</p>'+
   '<p>在认领表点柜号分配物品，再点一次撤回。已经分配的柜号会在两人间调换。用排除笔可划去不可能的位置，点击名字标出冒领者。</p>'+
   '<p>每个柜号 100 分，找对伪人另得 200 分，每台亲自修好的设备再加 50 分。使用分步提示可得 25 分，委托修复不加分。每批只交一次。</p>'+
   '<p>如果想知道满屋子的钟为什么停了，请摸一摸窗上的站钟。</p>',[['明白了',null,'hot']]);
 }
 function hub(){
  const story=saved('claim-story'),free=saved('claim-free'),log=stats();
  const label=s=>!s?'开启案卷':s.mode==='ending'?'查看结局':s.mode==='finish'?'最后的选择':'继续第 '+(s.level+1)+' 批';
  const relics=C.goods.map((g,i)=>B('clArchive:'+i,illustrated(i)+'<span>'+(log.relics.includes(i)?g[0]:'未归还')+'</span>',log.relics.includes(i)?'':'clSealed',!log.relics.includes(i))).join('');
  const invite=invitation?'<div class="guide clInvite">收到寄存案卷 <strong>'+invitation+'</strong>'+B('clJoin:'+invitation,'接手调查','hot')+'</div>':'';
  page('claim','第零站', '<div class="clWrap">'+invite+
   '<section class="clHero"><div class="tag">K731　/　午夜特别篇</div><h1>第零站<span>失物招领</span></h1>'+
   '<p>十七年前的末班车没有抵达终点。<br>今夜，十五位失主回来了。<br>有三个人，用着别人的名字。</p>'+
   '<div class="actions">'+B('clJoin:'+original,label(story)+' →','hot')+B('clHelp','值班手册')+'</div></section>'+
   '<div class="clSub"><div><h3>自由案卷</h3><small>'+(free?'案号 '+free.code+'　·　独立存档':'新案号会改变人物、物品、设备和证词')+'</small></div>'+
   '<div class="actions">'+(free?B('clJoin:'+free.code,label(free),'on'):'')+B('clNew','随机开卷')+B('clInput','输入案号')+'</div></div>'+
   '<div class="clSub"><div><h3>归还清单　'+log.relics.length+' / 9</h3><small>最高 '+log.best+' 分　·　结局 '+log.endings.length+' / 3</small></div>'+
   '<div class="actions">'+(story?B('clRepeat','重玩故事'):'')+B('home','回到车站')+'</div></div><div class="clCollection">'+relics+'</div></div>');
 }
 function head(label,back='clHub',text='案卷室'){
  return '<div class="bar clHead"><div><div class="tag">'+officeID()+' '+state.code+'　/　'+time[state.level]+'</div><h2>'+label+'</h2></div>'+
   '<div>'+B('clHelp','手册')+B(back,text)+'</div></div>';
 }
 function office(){
  state.mode='office';save();
  const l=state.level,b=board;
  const pass=places.map((title,i)=>B('clDevice:'+i,'<span>'+pad(i+1)+'</span><b>'+title+'</b><small>'+(repaired(i)?'已取证':'待修复')+'</small>',repaired(i)?'done':'')).join('');
  const marker=places.map((title,i)=>B('clDevice:'+i,(repaired(i)?'✓ ':'')+title,'clPin clPin'+i+(repaired(i)?' done':''))).join('');
  const scene='<div class="clRoom">'+marker+B('clClock',state.memories.includes(l)?'✓ 站钟':'查看站钟','clPin clClock')+'</div>';
  const items=b.items.map((_,i)=>B('clObject:'+i,emblem(b,i))).join('');
  const body='<div class="clStory"><div class="tag">第 '+(l+1)+' 批　·　'+b.n+' 位失主</div><p>'+scenes[l]+'</p>'+
   '<p class="clRadio">'+Soundscape.line(12+l)+'</p><div class="clWork">'+pass+'</div>'+
   '<div class="actions">'+B('clCopy','分享案号')+B('clLedger','认领表 · '+countFixed()+'/3 →','hot')+'</div></div>';
  page('claim'+l,'第零站','<div class="clWrap">'+head(volumes[l])+'<div class="clScene">'+scene+body+'</div>'+
   '<div class="clShelfTop"><h3>寄存柜</h3><small>点物品查看细节，按柜号从左至右排列</small></div>'+
   '<div class="clShelf" style="--n:'+b.n+'">'+items+'</div></div>');
 }
 function inspect(g){
  Soundscape.effect('drawer',.6);
  const relic=C.goods[g];
  popup(relic[0],'<div class="clCloseup">'+illustrated(g)+'</div><p>'+relic[2]+'</p>',[['收好']]);
 }
 function clockMemory(level=state.level){
  const b=C.issue(state.code,level),j=b.memory,g=b.items[j];
  if(state.memories.includes(level)){
   popup('站钟背面 · 第 '+(level+1)+' 枚','<div class="tag">信物　'+item(b,j)+'　/　第 '+(j+1)+' 柜</div><p>'+memories[level]+'</p>',[['收好']]);
   return;
  }
  popup('站钟背面 · 第 '+(level+1)+' 枚','<p>钟里传来压低的声音。“'+C.goods[g][1]+'”</p><p>从这一批中取出符合描述的信物。</p>'+
    '<div class="clMemory">'+b.items.map((id,i)=>'<button data-memory="'+i+'">'+emblem(b,i)+'</button>').join('')+'</div><p class="bad" id="clEcho" role="status"></p>',[['稍后再看']]);
  sheet.querySelectorAll('[data-memory]').forEach(btn=>btn.onclick=()=>{
   if(+btn.dataset.memory!==j){btn.disabled=true;$('clEcho').textContent='不是这件，站钟没有动。';return}
   state.memories.push(level);Soundscape.effect('glassbell',.68);save();sheet.close();
   if(state.mode==='office')office();
   if(state.mode==='finish')finish();
   clockMemory(level);
  });
 }

 function tickets(d,a){
  const stamp=(i,cls='')=>'<span class="clPunch '+cls+'">'+d.cut[i]+'</span>';
  return '<div class="clTickets" style="--n:'+a.length+'"><div class="clCap">'+stamp(0)+'</div>'+
   a.map((v,i)=>B('clPiece:'+i,'<small>K731</small><span class="clCuts">'+stamp(v)+stamp(v+1)+'</span><em>票 根</em>',piece===i?'picked':'')).join('')+
   '<div class="clCap">'+stamp(a.length)+'</div></div>';
 }
 function lamp(d,a){
  const holes=C.stencil(d,a);
  const cells=range(d.side*d.side).map(k=>{
   const x=k%d.side,y=Math.floor(k/d.side);
   const lit=holes.includes(k),target=d.marks.includes(k),inside=x>=a[0]&&x<a[0]+d.width&&y>=a[1]&&y<a[1]+d.width;
   return '<span class="'+(inside?'glass ':'')+(lit?'dot ':'')+(target?'ring':'')+'"></span>';
  });
  const keys=['向左','向右','向上','向下','顺时针转 90 度'];
  const control=(m,label)=>'<button data-do="clMove:'+m+'" aria-label="'+keys[m]+'" '+
    (C.move(d,a,m).join()===a.join()?'disabled':'')+'>'+label+'</button>';
  return '<div class="clLamp"><div class="clPaper" style="--n:'+d.side+'" role="img" aria-label="定位孔 '+d.marks.map(k=>[Math.floor(k/d.side)+1,k%d.side+1].join('行')+'列').join('、')+'。当前光点 '+holes.map(k=>[Math.floor(k/d.side)+1,k%d.side+1].join('行')+'列').join('、')+'">'+cells.join('')+
   '</div><div><div class="clArrows">'+control(2,'↑')+control(0,'←')+control(4,'↻')+control(1,'→')+control(3,'↓')+
   '</div><small>光点入圈 '+holes.filter(v=>d.marks.includes(v)).length+' / '+d.marks.length+'</small></div></div>';
 }
 const wheel=i=>'ABC'[i];
 function tape(d,a){
  return '<div class="clTape">'+a.map((v,i)=>{
   const mark=d.marks[i],tied=d.links[i].slice(1).map(wheel);
   return '<section class="'+(v===mark?'synced':'')+'"><div class="clGauge"><div class="clReel" style="--angle:'+(v*72)+'deg"></div>'+
    '<div><b>'+wheel(i)+' 轴</b><small>'+(tied.length?'联动 '+tied.join('、'):'独立')+'</small></div></div>'+
    '<div class="clWave">'+range(d.mod).map(k=>'<span class="'+(k===mark?'peak ':'')+(k===v?'cursor':'')+'">'+(k+1)+'</span>').join('')+'</div>'+
    '<div class="clNumbers">当前 '+(v+1)+'　目标 '+(mark+1)+'</div>'+
    '<div class="clWind">'+B('clMove:'+(2*i),wheel(i)+' −')+B('clMove:'+(2*i+1),wheel(i)+' ＋')+'</div></section>';
  }).join('')+'</div>';
 }
 const prompts=[
  '两端固定。点两张票根交换位置，让每道接缝的图案都相同，包括两端。',
  '用方向键移动透明纸，中间的 ↻ 会顺时针旋转。让每个亮点都落进红圈。',
  '将每条音轨的亮格调到三角刻度。1 和 5 相连。注意轴与轴之间的联动。'
 ];
 function viewDevice(i){
  state.mode='device';state.device=i;save();piece=-1;machine();
 }
 function machine(scroll=true){
  const i=state.device,d=board.devices[i],a=state.devices[i],ok=repaired(i);
  const next=[0,1,2].find(j=>!repaired(j));
  const readout='<div class="clRecovered"><div class="tag">'+(state.assist[i]===2?'委托修复':state.assist[i]?'协助修复':'修复成功')+'　/　可信记录</div><h3>'+clue(board,i)+'</h3>'+
   '<p>这条记录已自动抄入认领表。</p><div class="actions">'+B('clOffice','返回柜台')+
   (next!==undefined?B('clDevice:'+next,'下一台 · '+places[next],'on'):'')+B('clLedger','查看认领表','hot')+'</div></div>';
  const panel=ok?readout:'<p class="clHow">'+prompts[i]+'</p>'+
    '<div class="clBench">'+[tickets,lamp,tape][i](d,a)+'</div>'+
    '<div class="clFeedback" role="status">'+(piece>=0?'再选一张票根交换。':'还原后会自动抄入认领表。')+'</div>'+
    '<div class="actions">'+B('clReset','复位')+B('clDelegate','委托修复')+B('clStep','帮走一步','on')+'</div>';
  page('claim','第零站','<div class="clWrap clMachine">'+head(places[i],'clOffice','回柜台')+
   '<section class="clHousing"><div class="tag">K731　/　'+pad(i+1)+'　'+jobs[i]+'</div>'+panel+'</section></div>',scroll);
 }
 function move(cmd){
  if(state.mode!=='device'||repaired(state.device))return;
  const i=state.device,d=board.devices[i];
  const before=state.devices[i];
  state.devices[i]=C.move(d,before,cmd);
  if(before.join()!==state.devices[i].join())state.steps++;
  piece=-1;save();machine(false);
  if(repaired(i))Soundscape.effect(['punch','rustle','spool'][i],.65);
 }
 function flip(k){
  if(piece<0||piece===k){piece=piece===k?-1:k;return machine(false)}
  move(piece*10+k);
 }
 function nextStep(all){
  const i=state.device,d=board.devices[i];
  if(repaired(i))return;
  state.assist[i]=all?2:1;
  const path=C.path(d,state.devices[i]);
  if(all){
   state.devices[i]=path.reduce((a,cmd)=>C.move(d,a,cmd),state.devices[i]);
   piece=-1;save();machine(false);
  }else move(path[0]);
 }
 function assist(all){
  if(!all&&state.assist[state.device])return nextStep(false);
  popup(all?'请站务员代修？':'请站务员走一步？',all?'<p>马上获得本条可靠记录。此设备没有修复加分，剩余设备和认领推理照常计分。</p>':
   '<p>沿最短路径走一步。本台修复奖励降到 25 分，之后可继续请他帮助。</p>',
   [['取消'],[all?'委托修复':'走一步',()=>nextStep(all),'hot']]);
 }
 function resetMachine(){
  const i=state.device;
  if(repaired(i))return;
  piece=-1;state.devices[i]=board.devices[i].start.slice();save();machine(false);
 }


 function ledger(scroll=true){
  state.mode='ledger';save();
  const b=board,who=names(b),marked=state.links.filter(v=>v>=0).length;
  const paper=places.map((title,i)=>repaired(i)?'<div><small>'+title+'</small><span>'+clue(b,i)+'</span></div>':
   B('clDevice:'+i,title+' · 修复以查看记录 →')).join('');
  const header=b.items.map((_,i)=>B('clObject:'+i,illustrated(b.items[i])+'<b>'+pad(i+1)+'</b><small>'+item(b,i)+'</small>')).join('');
  const rows=b.people.map((id,p)=>{
   const liar=state.fake===p;
   const face=frame(Math.floor(id/5),id%5,false,who[p],'clLiar:'+p,liar?'mark':'');
   const cells=b.items.map((_,j)=>{
    const crossed=Boolean(state.cross[p]&(1<<j)),linked=state.links[p]===j;
    const held=!linked&&state.links.includes(j);
    return '<button data-do="clCell:'+(10*p+j)+'" class="'+(linked?'clYes':crossed?'clNo':held?'held':'')+
     '" aria-label="'+who[p]+' · '+(j+1)+'柜 '+item(b,j)+(linked?' 已指派':crossed?' 已排除':'')+
     '" aria-pressed="'+linked+'">'+(linked?'✓':crossed?'×':pad(j+1))+'</button>';
   }).join('');
   return '<div class="clWitness"><div>'+face+'<div><span class="clWords">'+line(b,b.claims[p],true)+'</span>'+
    B('clLiar:'+p,liar?'已圈为伪人':'标为伪人',liar?'hot':'')+'</div></div><div class="clCells">'+cells+'</div></div>';
  }).join('');
  const ready=marked===b.n&&state.fake>=0&&countFixed()===3;
  const status=marked+' / '+b.n+' 已配对　·　'+(state.fake<0?'还需圈出一位伪人':'伪人　'+who[state.fake]);
  const method=exclude?'排除笔开启。点格子划去或恢复可能性。':'点柜号给每个名字配原物，点姓名圈出唯一说谎者。';
  page('claim','第零站','<div class="clWrap clLedger" style="--n:'+b.n+'">'+head('认领表','clOffice','回柜台')+
    '<div class="clRegister"><aside><div class="tag">可信记录　/　'+countFixed()+' · 3</div>'+paper+
    '<p>柜号从左往右递增。每人原先只存一件物品。现在只有冒用名字的伪人说假话。</p></aside><section>'+
    '<div class="clSticky"><div class="clObjects">'+header+'</div><div class="clTool">'+B('clAssign','配对',exclude?'':'on')+B('clExclude','排除笔',exclude?'on':'')+
    B('clUndo','撤回','',!undo.length)+B('clClean','清空')+B('clNotes','速查','clRef')+'</div></div><p class="clDesc">'+method+'</p>'+
    rows+'<div class="clJudge"><span>'+status+'</span>'+B('clSubmit','交还失物','hot',!ready)+'</div>'+
    (countFixed()===3?'':'<p>请先修好三台设备，才能交还失物。</p>')+'</section></div></div>',scroll);
 }
 function reference(){
  const records=places.map((name,i)=>'<p><b>'+name+'</b>　'+(repaired(i)?clue(board,i):'待修复')+'</p>').join('');
  const entries=names(board).map((name,i)=>{
   const v=state.links[i];
   return '<button data-row="'+i+'"><span><b>'+name+'</b>'+(state.fake===i?' · 已圈出':'')+
     '<small>'+(v<0?'待配对':pad(v+1)+' '+item(board,v))+'</small></span>'+line(board,board.claims[i],true)+'</button>';
  }).join('');
  popup('认领速查','<div class="clBrief">'+records+'<small>点证词，回到对应的配对栏。</small>'+entries+'</div>',[['返回认领表']]);
  sheet.querySelectorAll('[data-row]').forEach(button=>button.onclick=()=>{
   const row=stage.querySelectorAll('.clWitness')[+button.dataset.row];
   sheet.close();row.scrollIntoView({block:'center'});
   row.querySelector('.clCells button').focus({preventScroll:true});
  });
 }
 function snapshot(){
  undo.push({links:state.links.slice(),cross:state.cross.slice(),fake:state.fake});
  if(undo.length>64)undo.shift();
 }
 function assign(cmd){
  const i=Math.floor(cmd/10),j=cmd%10;
  if(state.mode!=='ledger'||i>=board.n||j>=board.n)return;
  const {links,cross}=state;
  if(exclude&&links[i]===j)return notify('先用配对笔取消该格');
  if(!exclude&&(cross[i]&(1<<j)))return notify('此格已排除，先用排除笔恢复');
  const old=links[i],used=links.indexOf(j);
  if(!exclude&&used!==-1&&old!==-1&&(cross[used]&(1<<old)))return notify('调换会占用已排除的格，请先取消原配对');
  snapshot();
  if(exclude)cross[i]^=1<<j;
  else if(old===j)links[i]=-1;
  else{
   if(used>=0)links[used]=old;
   links[i]=j;
  }
  ledger(false);
 }
 function submit(){
  if(state.mode!=='ledger'||!chosen()||countFixed()!==3)return;
  const rows=names(board).map((name,k)=>'<div class="clList"><b>'+name+'</b><span>'+pad(state.links[k]+1)+' '+item(board,state.links[k])+'</span></div>').join('');
  popup('封存第 '+(state.level+1)+' 批记录？',rows+'<p>拦下 <strong>'+names(board)[state.fake]+'</strong>。确认后不能更改本批答案。</p>',
   [['再核对',null],['确认封存',seal,'hot']]);
 }
 function seal(){
  if(state.mode!=='ledger'||state.results.length!==state.level||!chosen()||countFixed()!==3)return;
  const b=board,correct=b.answer.filter((v,i)=>v===state.links[i]).length;
  const bonus=state.assist.reduce((s,v)=>s+[50,25,0][v],0);
  const isFake=state.fake===b.fake;
  const points=100*correct+bonus+(isFake?200:0);
  state.results.push({points,links:state.links.slice(),fake:state.fake,ok:isFake&&correct===b.n,correct,bonus});
  const log=stats();
  for(const [p,j] of b.answer.entries()){
   const g=b.items[j];
   if(state.links[p]===j&&!log.relics.includes(g))log.relics.push(g);
  }
  write('claim-stats',log);
  state.mode='report';save();Soundscape.effect('punch');report();
 }
 function reasoning(b){
  const proofs=C.proof(b.claims,b.records),persons=names(b);
  const branches=proofs.map(log=>{
   const win=!!log.permutations.length;
   const facts=log.counts.map((n,i)=>{
    if(i>0&&!log.counts[i-1])return '';
    const p=i-3;
    const fact=i<3?places[i]+' · '+clue(b,i):persons[p]+'（应为'+(p===log.fake?'假':'真')+'）'+line(b,b.claims[p],true);
    return '<li><span>'+fact+'</span><b class="'+(n?'':'bad')+'">'+(n?'余 '+n+' 种':'矛盾')+'</b></li>';
   }).join('');
   return '<details class="clTheory"><summary>若 '+persons[log.fake]+' 冒领　<b class="'+(win?'good':'bad')+'">'+(win?'仅余 1 种':'排除')+'</b></summary><ol>'+facts+'</ol></details>';
  }).join('');
  return '<h3>还原证据</h3><p>先假设一人说谎，从 '+C.orders(b.n).length+' 种配对中依次筛去冲突项。展开可查看每一步。</p>'+branches;
 }
 function report(review=-1){
  const current=review===-1;
  const level=current?state.level:review,r=state.results[level],b=C.issue(state.code,level),who=names(b);
  const matched=r.fake===b.fake;
  const face=b.people[b.fake];
  const rows=b.answer.map((v,i)=>{
   const right=r.links[i]===v;
   return '<div class="clReturn">'+illustrated(b.items[v])+'<b>'+who[i]+'</b><span>'+pad(v+1)+' '+item(b,v)+'</span>'+
    '<small class="'+(right?'good':'bad')+'">'+(right?'✓ 正确':'你选 '+pad(r.links[i]+1))+'</small></div>';
  }).join('');
  const action=current?B('clNext',level===2?'听最后一段广播 →':'叫下一批旅客 →','hot'):B('clBack','返回结局','on');
  page('claim','第零站','<div class="clWrap clReport"><div class="tag">第 '+(level+1)+' 批　·　+'+r.points+' 分</div>'+
    '<h2>'+(r.ok?'物归原主':matched?'认出了伪人':'冒领者穿过了闸机')+'</h2>'+
    '<div class="clReveal">'+frame(Math.floor(face/5),face%5,true,who[b.fake])+'<div><p>冒用的是 <strong>'+who[b.fake]+'</strong> 的名字。'+
    (matched?'你拦住了它。':'你拦下了 '+who[r.fake]+'。')+'</p><p>假话　「'+line(b,b.claims[b.fake],true)+'」</p></div></div>'+
    '<p>原柜配对 '+r.correct+' / '+b.n+'　·　修复奖励 '+r.bonus+' 分</p><div class="clReturned">'+rows+'</div>'+
    reasoning(b)+'<div class="actions">'+B('clHub','案卷室')+action+'</div></div>');
 }
 function next(){
  if(state.mode!=='report')return;
  if(state.level<2){state.level++;begin()}
  else{state.mode='finish';save();finish()}
 }

 function finish(){
  const memoryState=range(3).map(i=>B('clRecall:'+i,'<span>第 '+(i+1)+' 批</span><b>'+(state.memories.includes(i)?'重听记忆':'寻找信物')+'</b>',state.memories.includes(i)?'on':'')).join('');
  page('claim3','第零站','<div class="clWrap clFinal"><div class="tag">00:17　/　最后的抽屉</div><h2>第十六位失主</h2>'+
    '<div class="clLast"><p>柜台上还剩一张工牌。照片是你，背面写着“信号员”。</p>'+
    '<p>十七年前的这个雨夜，隧道塌了。你整晚忙着在车上寻找伪人，忘了把信号扳回红色。后来，再没等到这趟车进站。</p>'+
    '<p class="clRadio">'+Soundscape.line(15)+'</p></div>'+
    '<h3>站钟的记忆　'+state.memories.length+' / 3</h3><div class="clTraces">'+memoryState+'</div>'+
    '<p>你也可以把工牌带回信号房。找齐三件信物，按批次回忆它们的柜号。</p><div class="actions">'+
    B('clExit:0','交还工牌')+B('clExit:1','留下值班')+B('clSignal','打开发信机','hot',state.memories.length!==3)+'</div></div>');
 }
 function signal(){
  if(state.mode!=='finish'||state.memories.length!==3)return;
  const fields=range(3).map(i=>'<label>第 '+(i+1)+' 批<select aria-label="第 '+(i+1)+' 批柜号" id="clDial'+i+'"><option value="">柜号</option>'+
    range(4+i).map(k=>'<option value="'+(k+1)+'">'+pad(k+1)+'</option>').join('')+'</select></label>').join('');
  popup('信号房 · 紧急停驶','<p>输入三件信物的柜号。确认后，信号将传回十七年前。</p><div class="clDials">'+fields+'</div>'+
   '<p id="clDialResult" role="status"></p>',[['返回查阅']]);
  const send=document.createElement('button');send.className='hot';send.textContent='发出红灯信号';
  sheet.lastElementChild.append(send);
  send.onclick=()=>{
   const ids=range(3).map(i=>Number($('clDial'+i).value));
   if(ids.some((v,i)=>v!==C.issue(state.code,i).memory+1)){
    $('clDialResult').textContent='没有接通。回到站钟的记忆，确认每批信物的柜号。';return;
   }
   sheet.close();endCase(2);
  };
 }
 const endings=[
  ['归还自己','night','你把工牌推入抽屉。潮水退去，手从袖口里一点点消失。下一趟列车到站时，失物登记簿上第一次有了你的名字。'],
  ['彻夜不打烊','vault','你把工牌重新别好，拨亮台灯。门外，一个年轻的信号员推开窗，说他好像把什么重要的事忘在了这里。你把手边的便签递给了他。'],
  ['迟了十七年的红灯','dawn','远处的灯从绿变红。急刹声划过雨夜，在坍塌的隧道口停了。玻璃上的倒影渐渐淡去。天亮时，你在候车室醒来，手里还攥着十五张平安抵达的回执。']
 ];
 function endCase(i){
  if(!['finish','ending'].includes(state.mode)||!endings[i]||(i===2&&state.memories.length!==3))return;
  const log=stats(),perfect=state.results.every(r=>r.ok);
  if(!state.recorded){
   log.wins++;log.best=Math.max(log.best,score());
   if(perfect)log.perfect++;
   state.recorded=true;
  }
  if(!log.endings.includes(i))log.endings.push(i);
  state.mode='ending';state.ending=i;save();write('claim-stats',log);
  ending();
 }
 function ending(){
  const [title,art,plot]=endings[state.ending];
  const misses=state.results.flatMap((r,i)=>{
   const b=C.issue(state.code,i);
   return r.fake===b.fake?[]:[names(b)[b.fake]];
  });
  const rows=state.results.map((r,i)=>B('clReview:'+i,'<b>'+volumes[i]+'</b><span class="'+(r.ok?'good':'gold')+'">'+r.points+' 分　复盘 ›</span>')).join('');
  const ep=misses.length?'那本旧簿上，'+misses.join('、')+'的签名各出现了两次。':state.results.every(r=>r.ok)?
    '十五件物品，十五个名字。没有一件东西留错地方。':'冒领者都已拦下。几件认错主人的物品，仍在柜台等人回来。';
  page(state.ending===2?'claim4':'claim','第零站','<div class="clWrap clFinal"><div class="tag">第零站　/　结局 '+pad(state.ending+1)+' · 03</div><h2>'+title+'</h2>'+
    '<img class="clHorizon" src="'+art+'.webp" alt="寄存处的最后一幕"><p>'+plot+'</p><p>'+ep+'</p>'+
    '<h3>'+score()+' / 2550 分　·　最佳 '+stats().best+'</h3><div class="clScores">'+rows+'</div>'+
    '<div class="actions">'+B('clHub','案卷室')+B('clRevisit','再选一次')+B('clCopy','分享案卷','hot')+'</div></div>');
 }
 function enter(){
  const hash=location.hash;
  const code=hash.match(/^#claim=([1-9][0-9]{5})$/);
  if(hash==='#claim'||hash.startsWith('#claim=')){
   invitation=code?+code[1]:0;hub();
   if(!code&&hash!=='#claim')notify('案号无效，可以重新输入');
  }
 }
 Object.assign(actions,{
  claim:()=>{invitation=0;hub()},clHub:()=>{invitation=0;hub()},clHelp:rules,clJoin:code=>launch(code),
  clRepeat:()=>launch(original,true),clNew:()=>{const code=100000+random(899999);launch(code===original?999999:code,true)},clInput:enterCode,
  clCopy:()=>share(state.code),clOffice:office,clDevice:viewDevice,clStep:()=>assist(false),clDelegate:()=>assist(true),
  clReset:resetMachine,clMove:move,clPiece:flip,clLedger:()=>ledger(),clLiar:p=>{snapshot();state.fake=state.fake===p?-1:p;ledger(false)},
  clCell:assign,clAssign:()=>{exclude=false;ledger(false)},clExclude:()=>{exclude=true;ledger(false)},
  clUndo:()=>{if(undo.length){Object.assign(state,undo.pop());ledger(false)}},
  clClean:()=>{snapshot();state.cross.fill(0);state.links.fill(-1);state.fake=-1;ledger(false)},
  clSubmit:submit,clNext:next,clReview:i=>report(i),clBack:ending,clSignal:signal,clRevisit:()=>{state.mode='finish';save();finish()},
  clExit:i=>endCase(i),clClock:()=>clockMemory(),clRecall:i=>clockMemory(i),
  clObject:i=>inspect(board.items[i]),clArchive:i=>inspect(i),clNotes:reference
 });
 window.addEventListener('hashchange',enter);
 document.addEventListener('keydown',e=>{
  if(sheet.open||!state||screen!=='claim'||state.mode!=='device'||state.device!==1||e.altKey||e.metaKey||e.ctrlKey||repaired(1))return;
  const cmd=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','r'].indexOf(e.key);
  if(cmd!==-1){e.preventDefault();move(cmd)}
 });
 enter();
})();
