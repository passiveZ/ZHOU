'use strict';
(()=>{
 const S=RailSchool,topics=S.topics,B=railButton,number=i=>pad(i+1);
 const guided=i=>i>=6;
 const log=()=>{
  const a=load('school-log',[]);
  return topics.map((_,i)=>[1,2,3].includes(a?.[i])?a[i]:0);
 };
 const score=a=>a.reduce((s,n)=>s+n,0);
 const stars=n=>'<span aria-label="'+n+' 星" class="scStars">'+('★'.repeat(n))+('<i>'+'☆'.repeat(3-n)+'</i>')+'</span>';
 const get=i=>{
  const a=load('lesson-'+i);
  if(!a||!Number.isInteger(a.seed)||!Array.isArray(a.picks)||a.picks.length>150||!a.picks.every(x=>[0,1,2,3].includes(x))||typeof a.shown!=='boolean')return null;
  return a;
 };
 const title=i=>number(i)+'　'+topics[i][0];
 let course,run,id;
 function keep(){write('lesson-'+id,run)}
 function catalog(){
  const a=log(),open=a.findIndex(x=>!x),next=open<0?a.findIndex(x=>x<3):open;
  const lessons=topics.map(([name,theme],i)=>{
   const pending=get(i);
   const desc=pending?'继续第 '+Math.max(1,pending.picks.length+Number(!pending.shown))+' 步':theme;
   return B('scOpen:'+i,'<i>'+number(i)+'</i><span><b>'+name+'</b><small>'+desc+'</small></span>'+stars(a[i]),pending?'scResume':'');
  });
  page('school','夜班实训','<section class="scWrap"><div class="scPoster"><div class="tag">K731　/　实训专列</div><h1>夜班实训</h1>'+
   '<p>乘客已经落座，想试一试你的耳力。<br>听懂一句话，才能认出说话的人。</p><div class="actions">'+
   B('scOpen:'+(next<0?8:next),next<0?'再练两层反证':'开始第 '+(next+1)+' 课 →','hot')+B('home','返回车站')+'</div></div>'+
   '<div class="bar scBar"><h3>读懂证词</h3><span class="gold">累计 '+score(a)+' / 27 星</span></div><div class="scList">'+lessons.slice(0,6).join('')+'</div>'+
   '<div class="bar scBar"><h3>跟车演练</h3><small>每次重练都会换题</small></div><div class="scList">'+lessons.slice(6).join('')+'</div>'+
   '<p>每课独立保存。全对得三星，错一步得两星，其余得一星。练习不消耗正式值班的时间、推演和测温。</p>'+
   '<div class="actions scLinks"><a href="classic.html">经典值班</a><a href="classic.html?daily=1">每日谜题</a>'+B('casebook','十二宗疑案')+'</div></section>');
 }
 function lesson(i,fresh=false){
  id=i;run=!fresh&&get(id)||{seed:random(2147483647),picks:[],shown:false};
  course=S.course(id,run.seed);
  if(run.picks.length>course.lessons.length||(!run.picks.length&&run.shown)||
     (!run.shown&&run.picks.length===course.lessons.length))return lesson(i,true);
  keep();display();
 }
 const ix=()=>run.picks.length-Number(run.shown);
 const identity=(q,i)=>(q.h&(1<<i))?1:(q.f&(1<<i))?2:0;
 function record(q){
  const portraits=seats.map(i=>{
   const v=identity(q,i);
   const assumed=q.branches.some(b=>b.i===i);
   const temporary=q.branches.length&&v&&!(q.branches[0].before&(1<<i));
   return '<div class="scSeat k'+v+(i===q.target?' scFocus':'')+'">'+frame(3,i,false,number(i))+
    (temporary?'<em>'+(assumed?'假设':'暂定')+'</em>':'')+
    '<span>'+['未知','人类','伪人'][v]+'</span></div>';
  }).join('');
  const path=q.branches.map((br,i)=>'<span>假设 '+(i+1)+' · '+S.who(br.i,br.fake)+'</span>').join('');
  const note=q.type==='return'?'已退回上一层，只保留上层已知的身份。':
   path?'如果这条路走不通，请撤回这层假设和由它推得的身份。':
   guided(id)?'金框是本步要判断的乘客。已知身份会写在座位下。':'每题独立。请用图上已知的身份判断。';
  return '<div class="scTrack"><div class="scPath">'+(path||'<span class="normal">无临时假设</span>')+'</div>'+
   '<div class="scSeats">'+portraits+'</div><small>'+note+'</small></div>';
 }
 function combinations(q){
  if(q.type!=='clue'||!q.possible.length)return '';
  const rows=q.possible.map(m=>'<div>'+seats.filter(j=>(1<<j)&q.scope).map(j=>{
    const lie=(1<<j)&m;
    return '<span class="'+(lie?'bad':'good')+'">'+number(j)+' '+(lie?'伪人':'人类')+'</span>';
   }).join('')+'</div>').join('');
  return '<details class="scPossible"><summary>这条证词的可行搭配 · '+q.possible.length+' 种</summary>'+rows+'</details>';
 }
 function files(){
  if(!course.clues)return '';
  const q=course.lessons[ix()];
  const rows=course.clues.map((c,i)=>'<p class="'+(q.type==='clue'&&i===q.i?'active':'')+'"><b>'+number(i)+'</b>'+describe(c)+'</p>').join('');
  return '<div class="scRoll"><h3>整节笔录</h3><small>广播确认有 '+course.total+' 名伪人</small>'+rows+'</div>';
 }
 function reading(q){
  if(q.type==='return')return '撤销这层假设后，能断定什么？';
  if(q.type==='quota')return '只核对人数，先检查有没有矛盾。';
  if(q.clue.kind==='count')return '广播确认整节有 '+q.total+' 名伪人，核对这句话。';
  return '只看这条证词。人类说真话，伪人说假话。';
 }
 function display(){
  const k=ix(),q=course.lessons[k],n=course.lessons.length;
  const line='<section class="scQuestion"><div>'+reading(q)+'</div><h3>'+q.label+'</h3></section>';
  const icons=course.lessons.map((s,i)=>'<i class="'+(i<run.picks.length?run.picks[i]===s.answer?'yes':'no':i===k?'here':'')+'"></i>').join('');
  let choice;
  if(!run.shown){
   const options=S.answers.map((a,i)=>B('scPick:'+i,'<i>'+(i+1)+'</i>'+a)).join('');
   choice='<div class="scPrompt">关于 <strong>'+number(q.target)+' 号</strong>，现在可以怎么判断？</div><div class="scAnswers">'+options+'</div>';
  }else{
   const right=run.picks[k]===q.answer;
   const result=q.answer===3?'已出现矛盾':number(q.target)+' 号'+(q.answer===2?'的身份仍不确定':S.answers[q.answer]);
   choice='<div class="scReply" role="status"><b class="'+(right?'good':'bad')+'">'+(right?'判断正确':'你选了“'+S.answers[run.picks[k]]+'”')+'</b>'+
    '<h3>'+result+'</h3><p>'+S.reasoning(q)+'</p>'+combinations(q)+'</div>'+
    B('scNext',k===n-1?'查看本课成绩 →':'下一步 →','hot scNext');
  }
  const aid='<div class="scHint"><b>'+topics[id][1]+'</b><p>'+topics[id][2]+'</p><small class="scKeys">按数字键 1–4 作答，按回车继续。</small></div>';
  const past=k>0?B('scHistory','查看已走的 '+k+' 步','scPast'):'';
  const now='<div class="scAwait">'+record(q)+line+choice+'</div>';
  page('schoolRun','夜班实训','<section class="scWrap scLesson"><div class="bar"><h2>'+title(id)+'</h2>'+B('school','课程表')+'</div>'+
   '<div class="scMeter"><span>第 '+(k+1)+' / '+n+' 步</span>'+icons+'</div><div class="scColumns">'+now+
   '<aside>'+aid+files()+past+'</aside></div></section>');
  if(run.shown){
   const button=stage.querySelector('.scNext');
   button.focus({preventScroll:true});
   if(button.getBoundingClientRect().bottom>innerHeight-8)button.scrollIntoView({block:'nearest'});
  }
 }
 function pick(i){
  if(screen!=='schoolRun'||run.shown||!S.answers[i])return;
  const s=course.lessons[ix()];
  run.picks.push(i);run.shown=true;keep();
  Soundscape.effect(s.answer===i?'punch':'rustle',.5);display();
 }
 function history(){
  const html=course.lessons.slice(0,ix()).map((s,j)=>{
   const path=s.branches.map(x=>S.who(x.i,x.fake)).join('，');
   return '<details><summary>第 '+(j+1)+' 步　'+(s.answer===run.picks[j]?'判断正确':'重新核对')+'</summary>'+
    (path?'<p>临时假设　'+path+'</p>':'')+'<p>'+s.label+'</p><p>'+S.reasoning(s)+'</p></details>';
  }).join('');
  popup('本课推理记录',html,[['继续']]);
 }
 function next(){
  if(!run.shown||screen!=='schoolRun')return;
  if(run.picks.length<course.lessons.length){run.shown=false;keep();display();return}
  const a=log(),wrong=course.lessons.filter((q,i)=>q.answer!==run.picks[i]).length;
  const outcome=Math.max(1,3-wrong);
  a[id]=Math.max(a[id],outcome);write('school-log',a);write('lesson-'+id,null);
  const rows=course.lessons.map((q,j)=>'<details><summary>'+number(j)+'　'+(run.picks[j]===q.answer?'正确':'误判')+' · '+
   (q.type==='return'?'撤销假设':q.type==='quota'?'广播人数':number(q.i)+' 号证词')+'</summary><p>'+q.label+'</p>'+
    '<p>关于 '+number(q.target)+' 号，选择了“'+S.answers[run.picks[j]]+'”。</p><p>'+S.reasoning(q)+'</p></details>').join('');
  const go=id<8?B('scOpen:'+(id+1),'下一课 →','hot'):'<a href="classic.html" class="hot">开始值班 →</a>';
  page('schoolEnd','夜班实训','<section class="scWrap scSummary"><div class="scPass"><div class="tag">K731　/　'+(a.every(Boolean)?'全课结业':'实训记录')+'</div>'+
   '<h2>'+title(id)+'</h2>'+stars(outcome)+'<p>正确 '+(run.picks.length-wrong)+' / '+run.picks.length+'　·　累计 '+score(a)+' / 27 星</p></div>'+
   '<div class="actions">'+B('school','课程表')+B('scPractice',guided(id)?'换题再练':'再练一次')+go+'</div>'+
   '<h3>逐步回看</h3>'+rows+'</section>');
 }
 Object.assign(actions,{school:catalog,scOpen:i=>lesson(i),scPractice:()=>lesson(id,true),scPick:pick,scNext:next,scHistory:history});
 document.addEventListener('keydown',e=>{
  if(screen!=='schoolRun'||sheet.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(/^[1-4]$/.test(e.key)&&!run.shown){e.preventDefault();pick(Number(e.key)-1)}
 });
 const enter=()=>{if(location.hash==='#school')catalog()};
 window.addEventListener('hashchange',enter);enter();
})();
