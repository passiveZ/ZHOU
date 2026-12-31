"use strict";
(()=>{
const $ = id=>document.getElementById(id);
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const $sheet=$('sheet');
const ASK=45, SCAN=90, BUDGET=13*60;
// Lock the issue at departure so crossing a real midnight cannot swap a puzzle.
const D=RailDates,today=D.today,issue=D.parse(location.search,location.hash);
const rawCraft=new URLSearchParams(location.search).get('craft');
const maker=()=>{location.href='index.html#studio'};
const crafted=rawCraft===null?null:RailStudio.decode(rawCraft);
if(rawCraft!==null&&!crafted){
  document.title='无效工坊题 · 末班车';
  $sheet.innerHTML='<h2 id="heading">这张题票无法查验</h2><p>可能少了几个字符，或者题目没有通过唯一解与推理校验。原有值班进度没有改变。</p><div class="actions"><button>返回车站</button><button class="red">证词工坊</button></div>';
  const buttons=$sheet.querySelectorAll('button');
  buttons[0].onclick=station;buttons[1].onclick=maker;
  $sheet.oncancel=e=>e.preventDefault();$sheet.showModal();
  return;
}
const peerFromHash=()=>D.unpack(new URLSearchParams(location.hash.slice(1)).get('vs'));
if(crafted)Object.assign(issue,{daily:false,match:'',day:'',craft:rawCraft,key:RailStudio.key+rawCraft,
  seed:RailStudio.seed(rawCraft),peer:peerFromHash(),notice:''});
const {daily,match,day,key,craft}=issue;
const duelling=!!(match||craft),locked=daily||duelling;
const calendar=()=>{location.href='index.html#daily'};
const bestKey='last-train-v1-best';
const modes=craft?'工坊题 · '+RailStudio.label(craft):daily?'每日谜题 · '+day:match?'同题挑战 · '+match:'经典值班';
const modeLink=locked?'classic.html':'classic.html?daily=1';
const capacity=level=>level===0?1:2;
const ids=m=>seats.filter(i=>m & (1<<i));
const labels=m=>ids(m).map(i=>number(i)+' 号').join('、');
const maskOK=m=>Number.isInteger(m)&&m>=0&&m<=31;
let state,timer,lastSave=null,volatile=false;
function buildRounds(seed){
  const rng=RailLogic.random(seed);
  const rounds=crafted?crafted.reports.map(r=>({clues:r.clues,answer:r.solutions[0],depth:r.depth})):
    [0,1,2].map(i=>puzzle(i,rng));
  for(const [level,r] of rounds.entries()){
    r.talk=seats.map(i=>talkChoice(level,Boolean(r.answer & (1<<i)),rng));
  }
  return rounds;
}
function newShift(){
  const seed=issue.seed??Math.floor(Math.random()*4294967296);
  return {version:3,seed,level:0,rounds:buildRounds(seed),seen:0,marked:0,selected:-1,
    scan:null,checks:[null,null,null],elapsed:0,history:[],phase:'play',notice:false};
}
function restore(){
  try{
    lastSave=localStorage.getItem(key);
    const s=JSON.parse(lastSave);
    if(!s)return newShift();
    if(![0,1,2].includes(s.level)||!['play','result','end'].includes(s.phase)||
       (s.phase==='end'&&s.level!==2)||![-1,...seats].includes(s.selected)||
       !maskOK(s.seen)||!maskOK(s.marked)||count(s.marked)>capacity(s.level)||
       !Array.isArray(s.history)||s.history.length!==s.level+Number(s.phase!=='play')||
       !s.history.every((h,i)=>maskOK(h.marked)&&count(h.marked)===capacity(i)))return newShift();
    if(!locked && !s.version && s.rounds?.length===3){
      // Keep an old player's actual questions, progress and spent thermometer.
      s.legacy=s.rounds.map(r=>r.clues);
      s.seed=0;s.checks=[null,null,null];
      s.elapsed=(5*s.level+count(s.seen))*ASK+(s.scan?SCAN:0);
      if(s.scan)s.scan={level:s.scan.level,legacy:true};
      s.version=3;s.notice=false;
    }
    if(s.version!==3||!Number.isSafeInteger(s.seed)||
       (locked&&(s.seed!==issue.seed||s.legacy))||
       !Number.isSafeInteger(s.elapsed)||s.elapsed<0||!Array.isArray(s.checks)||s.checks.length!==3||
       !s.checks.every((m,i)=>m===null||(maskOK(m)&&count(m)===capacity(i)))||
       (s.scan&&(![0,1,2].includes(s.scan.level)||(!s.scan.legacy&&(!maskOK(s.scan.pair)||count(s.scan.pair)!==2)))))return newShift();
    if(s.legacy){
      if(s.legacy.length!==3)return newShift();
      s.rounds=s.legacy.map((clues,i)=>{
        if(clues.length!==5||!clues.every(c=>maskOK(c.targets)&&[1,2].includes(c.n)&&typeof c.yes==='boolean'&&!c.kind))throw Error();
        const valid=masks(capacity(i)).filter(m=>!conflicts(clues,m).length);
        if(valid.length!==1)throw Error();
        return {clues,answer:valid[0]};
      });
    }else s.rounds=buildRounds(s.seed);
    return s;
  }catch{return newShift()}
}
function save(){
  if(volatile)return;
  try{
    // Store the seed and decisions only. A refresh cannot reset a spent check.
    const {rounds,...progress}=state;
    const data=JSON.stringify(progress);
    localStorage.setItem(key,data);lastSave=data;
    if(progress.phase!=='end')D.remember(key);
  }catch{
    volatile=true;
    toast('无法保存进度，本次值班只在当前页面有效');
  }
}
function sync(){
  if(volatile)return false;
  try{if(localStorage.getItem(key)===lastSave)return false}catch{return false}
  if($sheet.open)$sheet.close();
  state=restore();showState();
  toast('已同步另一页面的值班记录');
  return true;
}
const current=()=>state.rounds[state.level];
const quota=()=>capacity(state.level);
const person=i=>cast[state.level][i];
const names=(m,level=state.level)=>ids(m).map(i=>number(i)+' '+cast[level][i][0]).join('、');
const chat=i=>current().talk?carriageTalk[state.level][i][current().talk[i]]:person(i)[2];
const mid=()=>state.elapsed>=BUDGET;
const canPlay=()=>!sync()&&state.phase==='play';
const effect=(hz=340,duration=.07,end=70)=>Soundscape.cue(hz,end,duration);
function toast(msg){
  clearTimeout(timer);$('toast').textContent=msg;
  timer=setTimeout(()=>$('toast').textContent='',3000);
}
function timeText(){
  return new Date(((24*3600-BUDGET+state.elapsed)%86400)*1000).toISOString().slice(11,19);
}
function updateClock(){
  const left=BUDGET-state.elapsed;
  $('clock').textContent=timeText();
  $('clock').parentElement.classList.toggle('late',left<=135);
  $('pressure').textContent=mid()?'第零站 · 询问 +45 秒':(left<=135?'余 '+left+' 秒 · ':'零点前 · ')+'询问 +45 秒';
}
function spend(seconds){
  const before=mid();
  state.elapsed+=seconds;
  if(!before&&mid())state.notice=true;
}
function midnight(next){
  if(!state.notice)return next?.();
  Soundscape.announce(11,true);
  modal('零点广播','<div class="tag">K731　/　'+timeText()+'</div><p>「'+Soundscape.line(11)+'」</p>'+
    '<p>路线图的起点前亮起一盏灯，灯下多出两个字，<strong>零站</strong>。你听见一群人在空站台上念你的名字。</p>'+
    '<p>已进入特殊结局路线。座位与证词保持不变，你仍能完成隔离。</p>',
    [[next?'查看联测结果':'继续调查',()=>{state.notice=false;save();next?.()},true]],true);
}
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
  if(!canPlay()||!seats.includes(i))return;
  effect();spend(ASK);
  state.selected=i;state.seen|=1<<i;
  render();viewSeat(i);midnight();
}
function flag(i){
  if(!canPlay())return;
  if(!seats.includes(i))return toast('请先选择一名乘客');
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
    tag=(craft?modes:daily?'每日 · '+day:match?'同题挑战 · '+match:'调度广播')+'　/　车厢 '+number(level);
    title='五名乘客中，藏着 <strong>'+quota()+' 名伪人</strong>。';
    sub=state.legacy?'旧班次续查。人类说真话，伪人说假话。':level===0?'点击乘客询问。人类说真话，伪人说假话，整节人数以广播为准。':Soundscape.line(8+level);
  }else{
    const [name,job]=person(i);
    tag=number(i)+'　'+name+' · '+job+(craft?'　/　工坊':daily?'　/　每日':match?'　/　'+match:'');
    title='「'+describe(current().clues[i])+'」';
    sub='闲谈 · '+chat(i);
  }
  $('dialogue').innerHTML='<div class="tag">'+icon('wave')+tag+'</div><h1>'+title+'</h1><p>'+sub+'</p>';
  $('seen').innerHTML='已询问　<b>'+count(seen)+' / 5</b>';
  $('quota').innerHTML='标记伪人　<b>'+count(marked)+' / '+quota()+'</b>';
  $('flag').lastElementChild.textContent=i>=0 && marked & (1<<i)?'取消':'标记';
  $('flag').disabled=i<0;
  $('submit').disabled=count(marked)!==quota()||(duelling&&seen!==31);
  $('notebook').title='免费重读 · 推理草稿 · 双人测温 · 推演';
  updateClock();
}
function modal(title,html,controls,locked=false){
  $('toast').textContent='';
  $sheet.innerHTML='<h2 id="heading">'+title+'</h2>'+html+'<div class="actions"></div>';
  $sheet.oncancel=e=>{if(locked)e.preventDefault()};
  $sheet.onclick=e=>{if(e.target===$sheet&&!locked){
    const r=$sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$sheet.close();
  }};
  controls.forEach(([text,action,red,id,disabled])=>{
    const btn=document.createElement('button');
    btn.innerHTML=text;btn.className=red?'red':'';
    if(id)btn.id=id;
    btn.disabled=Boolean(disabled);
    btn.onclick=()=>{if(sync())return;$sheet.close();if(action)action()};
    $sheet.lastElementChild.append(btn);
  });
  if(!$sheet.open)$sheet.showModal();
  $sheet.scrollTop=0;
  $sheet.querySelector('.actions button:not(:disabled)')?.focus({preventScroll:true});
}
function station(){location.href='index.html'}
function switchMode(){location.href=modeLink}
function rules(){
  modal('夜班列车员守则','<div class="tag">'+modes+'</div>'+
    '<p>查完三节车厢。伪人人数依次为 <strong>1、2、2</strong>。只对「」内的正式证词应用真话规则。<strong>人类说真话，伪人说假话。</strong>谁都可能在闲谈时记错事情。</p>'+
    '<p>23:47 发车。点乘客询问，每次前进 45 秒，重复询问也计时。翻笔录、思考、标记不耗时。到零点会驶向另一座终点站，仍可继续查案。</p>'+
    '<p>笔录里可标记、推演、测温。每节车厢只有一次全量推演，测温全程一次，需同时选择两人，耗时 90 秒。确认隔离后名单锁定。</p>'+
    '<details class="guide"><summary>怎样读懂证词</summary><p>01 号说「02 号是伪人。」如果 01 是人类，02 就是伪人。如果 01 是伪人，02 就是人类。</p>'+
    '<p>“相同”包括两人都是伪人。“并非恰好”表示人数不等于所说的数字。“至少一个”允许两个都是。条件句只有前提为真、结论为假时才为假。</p></details>'+
    '<p>推理草稿可写下三组不同的假设。点格子切换未定、人类、伪人。点证词只会高亮它涉及的人，草稿不判断真假。</p>'+
    '<p>每日谜题在北京时间零点更新，单独存档，当天交卷后可复盘。快捷键　1–5 询问　M 标记　N 笔录　D 草稿　Esc 返回</p>',
    [['车站',station],['值班日历',calendar,false,'calendarLink'],['夜班实训',()=>{location.href='index.html#school'},false,'openSchool'],[locked?'经典值班':'每日谜题',switchMode],...(locked?[]:[['重新值班',restart]]),['明白了',null,true]]);
}
function restart(){
  if(locked)return;
  modal('重新值班？','<p>本次普通值班将清空，重新生成三节车厢。每日谜题进度保留。</p>',[['返回'],['重新开始',reset,true]]);
}
function reset(){
  if(locked||sync())return;
  state=newShift();showState();
}
function checkedNote(expand){
  const checked=state.checks[state.level];
  if(checked===null)return '<p class="cost">问完五人、标满后可推演一次。整趟车仅能双人测温一次。</p>';
  // Evaluate only the frozen, paid-for snapshot, never a new selection.
  const errors=conflicts(current().clues,checked);
  return '<details class="guide savedCheck" '+(expand?'open':'')+'><summary>推演已用 · 查看原名单</summary>'+
    '<p>当时的标记　<strong>'+names(checked)+'</strong></p>'+
    (errors.length?'<p class="bad">'+errors.map(i=>number(i)+' 号').join('、')+'的证词与当时的标记冲突。</p>':'<p class="good">当时的名单与五条证词全部吻合。</p>')+
    '<p>改动标记后，这份结果不会更新。</p></details>';
}
function notebookDraft(){
  if(!canPlay())return;
  const statements=seats.map(i=>{
    if(!(state.seen&(1<<i)))return null;
    const c=current().clues[i];
    const cited=c.kind==='self'?1<<c.other:c.kind==='if'?(1<<c.from)|(1<<c.to):c.targets||0;
    return {words:describe(c),scope:(1<<i)|cited};
  });
  RailNotes.open({root:$sheet,modal,names:seats.map(i=>person(i)[0]),statements,limit:quota(),
    scan:state.scan?.level===state.level?scanText():'',initial:state.draft,canEdit:canPlay,back:notes,
    save:d=>{state.draft=d;save()},apply:mask=>{
      if(!canPlay()||count(mask)!==quota())return;
      state.marked=mask;render();notes();
    }});
}
function notes(expand=false){
  if(!canPlay())return;
  const {seen,marked,scan}=state,full=count(marked)===quota();
  const available=state.checks[state.level]===null;
  let html='<div class="padTop"><div class="tag">标记 '+count(marked)+' / '+quota()+'　·　重读免费</div>'+
    '<button id="draft">'+(RailNotes.filled(state.draft)?'继续草稿':'推理草稿')+' ›</button></div>';
  html+='<p class="cost">人类说真话，伪人说假话。点姓名可重看闲谈，仅供参考。</p>';
  for(const i of seats){
    const asked=seen & (1<<i),active=marked & (1<<i);
    html+='<div class="row testimony"><span class="num">'+number(i)+'</span><div>'+
      (asked?'<details><summary>'+person(i)[0]+'</summary><p>闲谈 · '+chat(i)+'</p></details><span>'+describe(current().clues[i])+'</span>':
        '<small>'+person(i)[0]+'</small>尚未询问')+'</div>'+
      '<button data-seat="'+i+'" '+(active?'class="bad"':asked&&full?'disabled':'')+'>'+(active?'撤销':asked?'标记':'询问 +45秒')+'</button></div>';
  }
  html+=checkedNote(expand);
  if(scan)html+='<p class="scanNote">'+scanText()+'</p>';
  const controls=[['返回'],['推演 '+(available?1:0)+'/1',askCheck,false,'check',!available||!full||seen!==31]];
  if(!scan)controls.push([icon('thermo')+'双人测温',pairScan,false,'thermometer']);
  if(duelling&&seen!==31)html+='<p class="cost">挑战班次需问完五人才能隔离。</p>';
  if(full)controls.push(['隔离',submit,true,'',duelling&&seen!==31]);
  modal('询问笔录　/　'+number(state.level),html,controls);
  $('draft').onclick=notebookDraft;
  $sheet.querySelectorAll('[data-seat]').forEach(btn=>btn.onclick=()=>{
    if(!canPlay())return;
    const j=+btn.dataset.seat;
    if(!(seen & (1<<j)) && !(marked & (1<<j))){$sheet.close();select(j)}
    else {
      const y=$sheet.scrollTop;
      flag(j);notes();$sheet.scrollTop=y;
    }
  });
}
function readyToCheck(){
  return canPlay()&&state.seen===31&&count(state.marked)===quota()&&state.checks[state.level]===null;
}
function askCheck(){
  if(!readyToCheck())return;
  modal('使用本节唯一一次推演？','<p>按 <strong>'+names(state.marked)+'</strong> 是伪人，核对全部证词。之后可以改标记，但无法再次推演。</p>',
    [['返回笔录',notes],['确认推演',()=>{
      if(!readyToCheck())return;
      state.checks[state.level]=state.marked;save();notes(true);
      $sheet.querySelector('.savedCheck').scrollIntoView({block:'nearest'});
    },true,'useCheck']]);
}
function scanText(){
  const {level,pair,legacy}=state.scan;
  if(legacy)return '旧班次已使用测温仪。';
  const hit=Boolean(state.rounds[level].answer&pair);
  return '车厢 '+number(level)+' · '+labels(pair)+' 联测<br><strong>'+(hit?'两人中至少有一名伪人。':'两人中没有伪人。')+'</strong>';
}
function scanResult(){
  modal('联测记录','<p>'+scanText()+'</p><p>仪器电量已耗尽，读数已存入笔录。</p>',[['查看笔录',notes],['返回车厢',null,true]]);
}
function pairScan(){
  if(!canPlay()||state.scan)return;
  let pair=0;
  modal('双人测温','<p>选择两名不同的乘客。仪器只能判断两人中是否有伪人，无法区分是谁。<strong>全程一次，耗时 90 秒。</strong></p>'+
    '<div class="scanGrid">'+seats.map(i=>'<button data-pair="'+i+'" aria-pressed="false"><span>'+number(i)+'</span>'+person(i)[0]+'</button>').join('')+'</div>'+
    '<p id="pairStatus" role="status">已选 0 / 2</p>'+(!mid()&&state.elapsed+SCAN>=BUDGET?'<p class="bad">本次测温会跨过零点。</p>':''),
    [['取消',notes],['联测 +90秒',()=>{
      if(!canPlay()||state.scan||count(pair)!==2)return;
      state.scan={level:state.level,pair};
      spend(SCAN);render();effect(900,.4,850);midnight(scanResult);
    },true,'takePair',true]]);
  const buttons=[...$sheet.querySelectorAll('[data-pair]')];
  for(const btn of buttons)btn.onclick=()=>{
    const mask=1<<Number(btn.dataset.pair);
    if(!(pair&mask)&&count(pair)>=2)return;
    pair^=mask;
    const full=count(pair)===2;
    for(const b of buttons){
      const active=Boolean(pair&(1<<Number(b.dataset.pair)));
      b.setAttribute('aria-pressed',active);
      b.disabled=!active&&full;
    }
    $('takePair').disabled=!full;
    $('pairStatus').textContent='已选 '+count(pair)+' / 2　'+labels(pair);
  };
}
function submit(){
  if(!canPlay()||count(state.marked)!==quota()||(duelling&&state.seen!==31))return;
  modal('确认隔离？','<p>即将带离 <strong>'+names(state.marked)+'</strong>。</p><p>确认后将封锁本节车厢，无法更改。</p>'+
    (state.seen===31?'':'<p class="bad">你还有 '+(5-count(state.seen))+' 名乘客没有询问。</p>'),
    [['再想想'],['确认隔离',()=>{
      if(!canPlay()||count(state.marked)!==quota()||(duelling&&state.seen!==31))return;
      state.history.push({marked:state.marked,draft:state.draft});delete state.draft;
      state.phase='result';save();result(state.level);
    },true,'confirm']]);
}

// Every branch below is the actual solver trace. Retain all nested contradictions,
// including those that happen after the last unknown seat has been assigned.
function facts(h,f){
  return [h?labels(h)+' 是人类':'',f?labels(f)+' 是伪人':''].filter(Boolean).join('，');
}
function hintFor(c,quota){
  if(c.kind==='count')return '广播确认本节有 '+quota+' 名伪人，这句话为'+(truth(c,masks(quota)[0])?'真，发言者必须是人类。':'假，发言者必须是伪人。');
  if(c.kind==='self')return c.exact?'如果说话者是人类，另一人必须是伪人。如果说话者是伪人，要让“恰好一个”变假，另一人也得是伪人。':
    '如果说话者是伪人，“至少一个”反而为真。因此说话者是人类，另一人是伪人。';
  if(c.kind==='if')return '只有 '+number(c.from)+' 号是人类且 '+number(c.to)+' 号也是人类时，前提为真而结论为假。其余情况下整句话都为真。';
  if(count(c.targets)===1)return '说话者为人类就按原话判断，为伪人就将原话反过来判断。';
  if(count(c.targets)===2)return '比较两人的身份。说话者是伪人时，“相同”和“不同”要对调。';
  return '数出这几人中的伪人。人数等于 '+c.n+' 时，“恰好”为真，“并非恰好”为假。';
}
function traceHTML(proof,clues,total,prefix=''){
  return proof.steps.map((s,k)=>{
    const key=prefix+(k+1);
    let title,body;
    if(s.type==='assume'){
      const premise=number(s.i)+' 号是'+(s.fake?'伪人':'人类');
      title='反证 · 假设 '+premise;
      body='<p>暂时假设 '+premise+'。展开下面的分支，找出它在哪里与规则冲突。</p>'+
        '<div class="branch">'+traceHTML(s.trial,clues,total,key+'.')+'</div>'+
        '<p>这条分支出现矛盾，撤销它里面的临时判断，保留相反的结论。</p>';
    }else if(s.type==='quota'){
      title='核对广播人数';
      body='<p>广播给出 '+total+' 名伪人、'+(5-total)+' 名人类。当前已推得 '+facts(s.h,s.f)+'。</p>'+
        '<p>'+(s.contradiction?'人数已经超出广播给出的上限。':'其中一类已经满员，剩下的人只能属于另一类。')+'</p>';
    }else{
      const c=clues[s.i],known=facts(s.h&s.scope,s.f&s.scope);
      title=number(s.i)+' 号的证词';
      body='<blockquote>「'+describe(c)+'」</blockquote><p>'+hintFor(c,total)+'</p>';
      if(known)body+='<p>代入已知身份，'+known+'。</p>';
      if(s.contradiction){
        if(((s.h|s.f)&s.scope)===s.scope){
          const liar=s.f&(1<<s.i);
          body+='<p>按这条分支，'+number(s.i)+' 号是'+(liar?'伪人，却说了真话。':'人类，却说了假话。')+'</p>';
        }else body+='<p>无论怎样补齐这句话里其余人的身份，都无法让人类说真话、伪人说假话。</p>';
      }else if(s.possible.length>1){
        body+='<p>只看这条证词，以下搭配都可行，取它们一致的部分。</p><ul>'+
          s.possible.map(m=>'<li>'+facts(s.scope^m,m)+'</li>').join('')+'</ul>';
      }
    }
    body+=s.contradiction?'<b class="bad">出现矛盾，排除这一假设。</b>':'<b class="good">因此，'+facts(s.addH,s.addF)+'。</b>';
    return '<details class="step"><summary><span>'+key+'</span>'+title+'</summary>'+body+'</details>';
  }).join('');
}
function review(level,marked){
  const {clues,answer}=state.rounds[level];
  const proof=analyzePuzzle(clues,capacity(level),state.legacy?5:2);
  const wrong=conflicts(clues,marked);
  const depthLabel=['直接推理','一层反证','两层反证'][proof.depth]||proof.depth+' 层反证';
  let html='<section class="review"><h3>推理复盘 <small>'+depthLabel+'</small></h3>';
  if(wrong.length){
    html+='<div class="mistake">'+wrong.map(i=>'<p>你把 '+number(i)+' 号当作'+(marked&(1<<i)?'伪人，但按你的名单，这句话为真。':'人类，但按你的名单，这句话为假。')+
      '<br>「'+describe(clues[i])+'」</p>').join('')+'</div>';
  }
  html+='<p>从广播的 '+capacity(level)+' 名伪人出发。点开每一步，查看证词、假设和结论。</p>'+
    traceHTML(proof,clues,capacity(level))+
    '<details class="step"><summary>核对五条证词</summary>'+
    seats.map(i=>'<div class="row"><span class="'+(answer & (1<<i)?'bad':'good')+'">'+number(i)+' '+(answer & (1<<i)?'假话':'真话')+'</span><div>'+describe(clues[i])+'</div></div>').join('')+
    '</details></section>';
  return html;
}
function result(level,again=false){
  const {answer}=state.rounds[level],{marked}=state.history[level],ok=answer===marked;
  if(!again)effect(ok?250:90,.9,ok?50:25);
  if(level===2)new Image().src=(!mid()&&tally().every(Boolean)?'dawn':'night')+'.webp';
  const html='<div class="portraits">'+ids(answer).map(i=>
    '<div style="background-image:url(a'+(level+1)+'.webp);background-position:'+i*25+'% '+([0,10,11,13].includes(level*5+i)?75:32)+'%"><b>'+number(i)+' '+cast[level][i][0]+'</b></div>'
  ).join('')+'</div><p>真正的伪人　<strong>'+names(answer,level)+'</strong></p><p>你的隔离名单　'+names(marked,level)+'</p>'+
    RailNotes.archived(state.history[level].draft,cast[level].map(x=>x[0]))+review(level,marked);
  const controls=again?[['返回结局',()=>ending(false),true]]:[[level===2?'抵达终点':'下一节车厢 '+icon('arrow'),()=>{
    if(state.phase!=='result'||state.level!==level)return;
    if(level===2){state.phase='end';save();ending();return}
    Object.assign(state,{level:level+1,selected:-1,seen:0,marked:0,phase:'play'});
    showState();effect(95,.8,45);
  },true,'advance']];
  modal(ok?'隔离成功':'伪人混入了人群',html,controls,true);
}
function tally(){
  return state.history.map((h,i)=>h.marked===state.rounds[i].answer);
}
function epilogue(score){
  const endings=[
    ['无人归来','站台上挤满了接你下班的人。他们摘下帽子，每一张脸都和你一样。'],
    ['逆行','车门开启，雨水向天上落去。对面的末班车里，你正隔着玻璃向自己招手。'],
    ['漏网之影','乘客散尽，广播里多出一道呼吸声。值班簿的下一页，有人替你签了到。'],
    state.scan?['到站平安','最后一扇车门合拢。你踩进站台上的积水，倒影终于和你同时迈出了左脚。']:
      ['凭证词归来','隔离室里的五道声音终于静了。天亮时，站长从你的笔录里抽出一张回程票。']
  ];
  const [title,story]=endings[score];
  const path=mid()?(score===3?'第零站 · 最后的乘客':'第零站 · 无人接班'):title;
  const late=mid()?'<p>列车越过终点，停在一座没有刻度的钟下。'+(score===3?'你抓住了所有伪人。可空车上的广播还要你查验最后一人。玻璃里只剩你的倒影。':
    '站台上，漏过查验的乘客排好队，向你递上他们的新工牌。下一班由他们值守。')+'</p>':'';
  const instrument=state.scan?'测温仪早就没电了，封存时却又响了一声。':'测温仪还封着。你把最后一格电留给了下一班人。';
  const missed=state.history.flatMap((h,i)=>ids(state.rounds[i].answer & ~h.marked).map(j=>missedStories[i][j]));
  return {title:path,html:late+'<p>'+(mid()?'你想起越过终点前的画面。':'')+story+'</p><p>'+instrument+'</p>'+
    (missed.length?'<section class="lost"><h3>漏放乘客的去向</h3>'+missed.map(line=>'<p>'+line+'</p>').join('')+'</section>':'')};
}
function shareText(){
  const results=tally();
  const url=D.shareLink(issue,D.record(issue,results,state));
  return ['《末班车 · 查无此人》'+modes,results.map(ok=>ok?'🟩':'🟥').join('')+'　'+results.filter(Boolean).length+' / 3',
    '推演 '+state.checks.filter(m=>m!==null).length+' / 3　'+(state.scan?'已测温':'未测温'),
    timeText()+'　'+(mid()?'驶入第零站':'零点前交卷'),url].join('\n');
}
function share(){
  const text=shareText();
  modal('分享值班成绩','<p>每格代表一节车厢。绿色表示全部找对，红色表示有漏放。分享内容不含座号和答案。</p>'+
    '<textarea id="record" rows="6" readonly aria-label="成绩文本"></textarea><p id="copyStatus" role="status"></p>',
    [['返回结局',()=>ending(false)]],true);
  const field=$('record');field.value=text;
  const image=document.createElement('button');image.id='photoTicket';image.textContent='生成车票';
  $sheet.lastElementChild.append(image);
  image.onclick=()=>{if(!sync())RailTicket.show({issue,row:D.record(issue,tally(),state),modal,back:share,root:$sheet})};
  const copy=document.createElement('button');copy.id='copy';copy.className='red';copy.textContent='复制成绩';
  $sheet.lastElementChild.append(copy);
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(text);
      if(field.isConnected)$('copyStatus').textContent='已复制，可粘贴分享。';
    }catch{
      if(!field.isConnected)return;
      field.focus();field.select();field.setSelectionRange(0,text.length);
      $('copyStatus').textContent='成绩已选中，请长按或按 Ctrl / ⌘ + C 复制。';
    }
  };
}
function compareMatch(row){
  if(!duelling)return '';
  const peer=issue.peer||D.unpack(state.opponent);
  if(!peer)return '<p>分享成绩给朋友。对方完成同一班次后，能看到两人的成绩对照。</p>';
  const me=D.summary(row),compare=D.compare(me,peer);
  const print=(title,a)=>'<tr><th>'+title+'</th><td>'+a[0]+' / 3</td><td>'+a[1]+'</td><td>'+(a[2]?'用过':'未用')+'</td><td>'+Math.floor(a[3]/60)+'分'+String(a[3]%60).padStart(2,'0')+'秒</td></tr>';
  return '<div class="vsReport"><h3>'+(compare>0?'你领先':compare<0?'朋友领先':'本次平分')+'</h3>'+
   '<table><thead><tr><th>班次</th><th>正确</th><th>推演</th><th>测温</th><th>用时</th></tr></thead><tbody>'+print('你',me)+print('朋友',peer)+'</tbody></table>'+
   '<p>先比正确车厢数，再比推演和测温总次数，最后比行动用时。朋友的成绩来自邀请链接。</p></div>';
}
function ending(announce=true){
  const resultList=tally(),score=resultList.filter(Boolean).length;
  let best=score;
  if(craft)try{
    const id='night-express-studio-best';
    localStorage.setItem(id,JSON.stringify(RailStudio.trophy(D.read(id)||[0,0],crafted,state)));
  }catch{}
  if(!craft)try{best=Math.max(score,Number(localStorage.getItem(bestKey))||0);localStorage.setItem(bestKey,best)}catch{}
  const ep=epilogue(score);
  if(announce)Soundscape.announce(mid()?11:score===3?4:5,true);
  const newDay=daily&&today()!==day;
  const row=D.record(issue,resultList,state);
  const noted=craft||D.log(issue,row);
  const dateNote=newDay?'<p>往期谜题已完成。可以去值班日历查阅记录。</p>':daily?'<p>本期已完成。下一期将在北京时间零点开放。</p>':'';
  const rows=resultList.map((ok,i)=>'<button class="endrow" data-review="'+i+'"><span>车厢 '+number(i)+'</span>'+
    (ok?'<b class="good">安全</b>':'<b class="bad">失守</b>')+'<span>查看复盘 ›</span></button>').join('');
  modal(ep.title,'<img class="finalArt" alt="终点站" src="'+(score===3&&!mid()?'dawn':'night')+'.webp">'+
    '<div class="tag">'+modes+'　·　'+timeText()+'</div><p>正确 <strong>'+score+' / 3</strong>'+(craft?'　·　手作班次':'　·　最佳 '+best+' / 3')+'　·　'+(state.scan?'已测温':'未测温')+'</p>'+
    compareMatch(row)+ep.html+rows+dateNote+(!noted?'<p class="bad">未能写入值班日历，请保留成绩。</p>':''),
    [...(mid()?[['追查第零站',()=>{location.href='index.html#claim'},false,'enterClaim']]:[]),['返回车站',station],...(craft?[['改编此题',()=>{location.href='index.html#remix='+craft},false,'remixCraft']]:[['值班日历',calendar,false,'endCalendar']]),[newDay?'今日谜题':locked?'经典值班':'再值一班',newDay?()=>{location.href='classic.html?daily=1'}:locked?switchMode:reset],['分享成绩',share,true,'share']],true);
  $sheet.querySelectorAll('[data-review]').forEach(btn=>btn.onclick=()=>{
    if(!sync())result(+btn.dataset.review,true);
  });
}
function showState(){
  render();fit();
  if(state.phase==='result')result(state.level);
  else if(state.phase==='end')ending();
  else{
    Soundscape.place('car'+state.level,true);
    if(state.notice)midnight();
  }
}
state=restore();
if(duelling&&issue.peer)state.opponent=issue.peer.join('.');
$('mode').textContent=locked?'普通值班':'每日谜题';
$('mode').href=modeLink;
$('mode').title=locked?'返回普通值班':'北京时间每日零点更新，自动保存普通值班';
if(daily)document.title='每日谜题 '+day+' · 末班车';
if(craft)document.title=modes+' · 末班车';
if(match)document.title='同题挑战 '+match+' · 末班车';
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
  if(e.key.toLowerCase()==='d')notebookDraft();
});
window.addEventListener('storage',e=>{if(e.key===key)sync()});
window.addEventListener('hashchange',()=>{
  if(!duelling)return;
  const updated=peerFromHash();
  if(!updated)return;
  issue.peer=updated;
  sync();state.opponent=updated.join('.');save();
  if(state.phase==='end')ending(false);
});
window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
showState();
if(issue.notice)toast(issue.notice);
if(duelling&&!state.briefed&&state.phase==='play'){
  modal(modes,(craft?'<p>这三节车厢由玩家编写。全都通过了唯一解校验。工坊成绩与普通、每日及同题挑战分别保存。</p>':'')+'<p>同一班次的乘客、证词和闲谈相同。每节必须问完五人才能隔离。交卷后只能复盘。</p>'+
    '<p>先比正确车厢数，再比推演和测温总次数，最后比行动用时。读题和思考不计时。</p>'+
    (issue.peer?'<p class="good">已收到朋友的成绩，终点揭晓对比。</p>':'<p>结算时可以发送挑战，朋友答完就能看到对比。</p>'),
    [craft?['证词工坊',maker]:['值班日历',calendar],['接班',()=>{state.briefed=true;save()},true,'acceptMatch']],true);
}
new ResizeObserver(fit).observe($('viewport'));
for(const n of [2,3])new Image().src=n+'.webp';
})();
