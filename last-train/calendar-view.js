'use strict';
(()=>{
 const D=RailDates,B=railButton;
 const dateKey=id=>'classic.html?daily=1&date='+id;
 const matchKey=(code,vs='')=>'classic.html?match='+code+(vs?'#vs='+vs:'');
 const calendarMonth=(year,month)=>new Date(Date.UTC(year,month,1)).toISOString().slice(0,7);
 let month,chosen,today,work,marks,pending,duels;
 function entries(prefix){
  const out=[];
  try{
   for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(prefix))out.push(key.slice(prefix.length));
   }
  }catch{}
  return out;
 }
 function resume(id,isMatch){
  const s=D.read((isMatch?D.matchPrefix:D.datePrefix)+id);
  if(s?.version!==3||s.seed!==(isMatch?D.matchSeed(id):D.dateNum(id))||
    ![0,1,2].includes(s.level)||!['play','result','end'].includes(s.phase))return;
  return s;
 }
 function restoreDay(id){
  const s=resume(id,false);
  if(!s)return;
  if(s.phase!=='end'){pending.set(id,s.level+1);return}
  if(marks.has(id)||!Array.isArray(s.history)||s.history.length!==3||!Array.isArray(s.checks)||s.checks.length!==3)return;
  // Reconstruct pre-calendar results only for this browser's completed daily slots.
  const rng=RailLogic.random(s.seed);
  const hits=s.history.map((record,i)=>puzzle(i,rng).answer===record?.marked);
  const r=D.record({daily:true,day:id},hits,s,today);
  if(D.isRow(r)){marks.set(id,r);work.days.push(r)}
 }
 function openCalendar(match=false){
  today=D.today();
  month=today.slice(0,7);chosen=today;
  work=D.fetchBook();marks=new Map(work.days.map(r=>[r[0],r]));pending=new Map();
  const n=work.days.length;
  entries(D.datePrefix).filter(v=>D.valid(v)&&v<=today).forEach(restoreDay);
  if(work.days.length!==n)D.saveBook(work);
  duels=new Map(work.matches.map(r=>[r[0],{row:r}]));
  entries(D.matchPrefix).filter(D.code).forEach(id=>{
   const s=resume(id,true);
   if(s&&s.phase!=='end')duels.set(id,{level:s.level+1});
  });
  if(match)lounge();else calendar();
 }
 function status(stamp){
  const row=marks.get(stamp);
  if(row)return (row[5]?'已值班':'已补题')+' · '+D.good(row)+' / 3';
  if(pending.has(stamp))return '继续第 '+pending.get(stamp)+' 节';
  return stamp===today?'今日值班':'补做往期';
 }
 function ticks(row){
  return '<span class="cgTicks" aria-hidden="true">'+D.parts(row[1]).map(ok=>'<i class="'+(ok?'ok':'no')+'"></i>').join('')+'</span>';
 }
 function dates(){
  const [y,m]=month.split('-').map(Number);
  const offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
  const n=new Date(Date.UTC(y,m,0)).getUTCDate();
  const days=['一','二','三','四','五','六','日'].map(name=>'<small>'+name+'</small>').join('');
  let items='<span></span>'.repeat(offset);
  for(let i=1;i<=n;i++){
   const stamp=month+'-'+pad(i),row=marks.get(stamp),future=stamp>today,progress=pending.has(stamp);
   const flag=future?'':row?ticks(row):progress?'<span class="cgBusy">续</span>':stamp===today?'<span class="cgNow">今</span>':'';
   items+='<button data-do="cgPick:'+i+'" data-date="'+stamp+'" class="'+(stamp===today?'cgToday ':'')+(row?.[5]?'cgSeal':'')+
    '" aria-label="'+stamp+' '+(future?'尚未开放':status(stamp))+'" aria-pressed="'+(stamp===chosen)+'" '+(future?'disabled':'')+'>'+i+flag+'</button>';
  }
  const keys='<div class="cgMonth">'+B('cgPrev','‹ 上月','',month==='2000-01')+'<b>'+y+' 年 '+m+' 月</b>'+B('cgNext','下月 ›','',month===today.slice(0,7))+'</div>';
  return keys+'<div class="cgGrid">'+days+items+'</div>';
 }
 function details(){
  const r=marks.get(chosen);
  const live=resume(chosen,false);
  const label=live?.phase==='end'?'复盘':live?'继续值班':r?'本机练习':chosen===today?'开始今日题':'开始补题';
  const text=r?'<p>'+D.elapsed(r)+'　·　推演 '+r[2]+' 次　·　'+(r[3]?'已测温':'未测温')+'</p>':
   '<p>'+(today===chosen?'北京时间每天零点开放。':'可补做往期题，按日期单独保存。')+'</p>';
  return '<div class="cgChoice"><div><small>'+chosen+(r&&!live?' · 已导入':'')+'</small><b>'+status(chosen)+'</b>'+text+'</div>'+
   '<a href="'+dateKey(chosen)+'" class="hot" id="cgEnter">'+label+' →</a></div>';
 }
 function calendar(scroll=true){
  const st=D.stats(work.days,today);
  const facts=[['连续值班',st.current],['最长连续',st.longest],['完成天数',st.total],['全对天数',st.perfect]];
  const numbers=facts.map(([t,v])=>'<div><b>'+v+'</b><small>'+t+'</small></div>').join('');
  const head='<div class="cgHero"><div class="tag">K731　/　北京时间 '+today+'</div><h1>值班日历</h1>'+
   '<div class="actions">'+B('cgToday','回到今天')+B('cgDuel','同题挑战 →','hot')+'</div></div>';
  const info='<section class="cgRecord"><h3>我的班表</h3><div class="cgNumbers">'+numbers+'</div>'+
   '<div class="cgNotes"><p>格子里的三点对应三节车厢。绿色是安全，红色是失守。金色边条表示当天完成，续表示还在调查。</p>'+
   '<p>只有在题面日期当天交卷才会累计连续天数。补题保留成绩和复盘，不补签。今天尚未交卷时，会显示截至昨天的连续记录。</p></div>'+
   '<div class="actions">'+B('home','车站')+B('school','夜班实训')+'<a href="classic.html">普通值班</a></div></section>';
  page('calendar','每日谜题','<section class="cgWrap">'+head+'<div class="cgTwo"><section class="cgBoard">'+dates()+details()+'</section>'+info+'</div></section>',scroll);
 }
 function move(by){
  const [y,m]=month.split('-').map(Number);
  const next=calendarMonth(y,m-1+by);
  if(next>'1999-12'&&next<=today.slice(0,7)){
   month=next;chosen=next===today.slice(0,7)?today:next+'-01';calendar(false);
  }
 }
 function invite(code,peer=''){
  if(!D.code(code))return;
  const url=D.shareLink({match:code})+(peer?'#vs='+peer:'');
  const content='末班车 · 同题挑战 '+code+'\n'+url;
  const existing=resume(code,true);
  const hint=existing?(existing.phase==='end'?'本机已交卷，打开可复盘。':'从本机的第 '+(existing.level+1)+' 节继续。'):'发给朋友，你们会拿到完全相同的三节车厢。';
  popup('班次 '+code,'<p>'+hint+(peer?' 已收到对方成绩。':'')+'</p><textarea id="cgInvite" rows="4" readonly aria-label="挑战邀请"></textarea>'+
    '<div class="cgMessage" role="status"></div>',[['取消'],['复制邀请',null],['打开班次',()=>{location.href=matchKey(code,peer)},'hot']]);
  const field=$('cgInvite');field.value=content;
  const message=sheet.querySelector('.cgMessage');
  sheet.querySelectorAll('.actions button')[1].onclick=async()=>{
   try{await navigator.clipboard.writeText(content);message.textContent='已复制，粘贴给朋友即可。'}
   catch{field.focus();field.select();field.setSelectionRange(0,content.length);message.textContent='已选中，请手动复制。'}
  };
 }
 function lounge(){
  const recap=[...duels].sort((a,b)=>Number(!!a[1].row)-Number(!!b[1].row));
  const rows=recap.map(([code,run])=>'<a href="'+matchKey(code)+'"><b>'+code+'</b>'+
    (run.row?ticks(run.row)+'<small>'+D.good(run.row)+' / 3　'+(resume(code,true)?'复盘':'本机练习')+' ›</small>':'<small>继续第 '+run.level+' 节 ›</small>')+'</a>').join('');
  page('calendar','同题挑战','<section class="cgWrap"><div class="cgHero cgGroup"><div class="tag">K731　/　六位班次</div><h1>同题挑战</h1>'+
   '<p>各自上车，终点对照成绩。</p><div class="actions">'+B('calendar','值班日历')+B('cgNew','新建班次 →','hot')+'</div></div>'+
   '<div class="cgTwo"><section class="cgRecord"><h3>接收挑战</h3><p>输入六位班次号，或粘贴完整的挑战链接或成绩文字。</p>'+
   '<div class="cgJoin"><input id="cgCode" type="text" inputmode="numeric" autocomplete="off" maxlength="500" placeholder="六位班次号或分享链接" aria-label="六位班次号或分享链接">'+
   B('cgJoin','接收','on')+'</div><div class="cgMessage" id="cgError" role="alert"></div>'+
   '<h3>玩法</h3><p>同一班次题目和闲谈相同，每节要问完五人才能交卷。全程只有一次双人测温，每节只有一次推演。</p>'+
   '<p>打完三节后把成绩文字或车票发给朋友，对方打开后会在结算时看到对比。先比正确车厢数，再比辅助总次数，最后比游戏内用时。</p>'+
   '<small>邀请里只有班次号和可选的成绩。没有服务器排名，成绩由双方自行分享。</small></section>'+
   '<section class="cgRecord"><h3>我的班次</h3><div class="cgHistory">'+(rows||'<p>还没有记录，打开班次后会自动保存。</p>')+'</div>'+
   '<div class="actions">'+B('home','返回车站')+'<a href="classic.html?daily=1">每日谜题</a></div></section></div></section>');
  $('cgCode').onkeydown=e=>{if(e.key==='Enter')accept()};
 }
 function accept(){
  const text=$('cgCode').value.trim();
  if(D.code(text))return invite(text);
  const match=text.match(/(?:\?|&)match=([1-9]\d{5})(?:#vs=([\d.]+))?\s*$/);
  if(!match||match[2]&&!D.unpack(match[2])){$('cgError').textContent='请确认六位班次号或完整邀请链接。';return}
  invite(match[1],match[2]);
 }
 function fresh(){
  let code=D.digits();
  for(let i=0;i<duels.size+1&&duels.has(code);i++)code=String(Number(code)===999999?100000:Number(code)+1);
  invite(code);
 }
 Object.assign(actions,{
  calendar:()=>openCalendar(),cgDuel:()=>openCalendar(true),cgPick:n=>{const day=month+'-'+pad(n);if(D.valid(day)&&day<=today){chosen=day;calendar(false)}},
  cgPrev:()=>move(-1),cgNext:()=>move(1),cgToday:()=>openCalendar(),cgJoin:accept,cgNew:fresh
 });
 const enter=()=>{
  if(location.hash==='#daily')openCalendar();
  if(location.hash==='#match')openCalendar(true);
 };
 enter();window.addEventListener('hashchange',enter);
 window.addEventListener('pageshow',e=>{if(e.persisted&&screen==='calendar')openCalendar(!!$('cgCode'))});
})();
