'use strict';
(()=>{
 const S=RailStudio,B=railButton,D=RailDates;
 const draftKey='studio-draft',shelfKey='studio-book',maxWorks=24;
 const levels=S.levels,people=i=>cast[level][i];
 const words={3:'自指要把说话人也算进去。',5:'只有前提为真且结论为假时，条件句才为假。'};
 const flips=[['是伪人','是人类'],['身份不同','身份相同'],['恰好一名','不止一名'],['至少一个','恰好一个'],['恰好一名','并非一名','恰好两名','并非两名'],[]];
 const size=[1,2,0,1,3,2];
 const seed=()=>Math.floor(Math.random()*4294967296);
 const id=i=>pad(i+1);
 const seatsText=a=>a.map(i=>id(i)+' 号').join('、');
 const fakeText=m=>seatsText(seats.filter(i=>m&(1<<i)));
 const from=m=>S.key+m;
 const url=code=>'classic.html?craft='+code;
 const lockShape=locked=>'<svg class="wsLock" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10H19V21H5ZM12 14V17'+
  (locked?'M8 10V7A4 4 0 0 1 16 7V10':'M8 10V6A4 4 0 0 1 16 6')+'"/></svg>';
 let draft,level=0,speaker=0,report,undo=[],redo=[],message='',packed='';
 const stored=()=>{
  const list=load(shelfKey,[]);
  return Array.isArray(list)?[...new Set(list.filter(s=>S.decode(s)))].slice(0,maxWorks):[];
 };
 function safe(s){
  return s?.version===1&&S.analyse(s.pack)&&levels.includes(s.level)&&seats.includes(s.speaker)&&
   Array.isArray(s.pins)&&s.pins.length===3&&levels.every(l=>Number.isInteger(s.pins[l])&&s.pins[l]>=0&&s.pins[l]<=31);
 }
 function blank(pack=S.generate(seed())){
  return {version:1,pack,pins:[0,0,0],level:0,speaker:0};
 }
 function keep(){
  draft.level=level;draft.speaker=speaker;
  write(draftKey,draft);
  packed=JSON.stringify(draft);
 }
 function open(){
  const saved=load(draftKey);
  if(!draft||JSON.stringify(saved)!==packed){
   draft=safe(saved)?saved:blank();undo=[];redo=[];
  }
  level=draft.level;speaker=draft.speaker;message='';
  keep();render(true);
 }
 function sync(){
  const saved=load(draftKey);
  if(!safe(saved)||JSON.stringify(saved)===packed)return false;
  draft=saved;level=saved.level;speaker=saved.speaker;undo=[];redo=[];packed=JSON.stringify(saved);
  message='另一页面更改了草稿，已载入最新版本。请重新选择。';render();return true;
 }
 function change(edit,note=''){
  if(sync())return;
  undo.push(JSON.stringify(draft));if(undo.length>60)undo.shift();redo=[];
  edit();message=note;keep();render();
 }
 function history(reverse){
  const take=reverse?redo:undo,give=reverse?undo:redo;
  if(!take.length||sync())return;
  give.push(JSON.stringify(draft));draft=JSON.parse(take.pop());
  speaker=draft.speaker;level=draft.level;message=reverse?'已重做。':'已撤销。';keep();render();
 }
 function go(l,i){
  if(sync())return;
  level=l;speaker=i;message='';keep();render();
 }
 const pinned=i=>!!(draft.pins[level]&(1<<i));
 const row=()=>report.reports[level];
 const current=()=>row().data[speaker];
 const codes=()=>draft.pack[level];
 function lock(i){
  change(()=>{draft.pins[level]^=1<<i},pinned(i)?'已允许补题时调整这句。':'已锁定，自动补齐时保留这句。');
 }
 function use(n){
  if(!S.banks[level][speaker][n]||n===current().id)return;
  change(()=>{codes()[speaker]=n;draft.pins[level]|=1<<speaker},'已存草稿。手动改写的句子会自动锁定。');
 }
 function style(t){
  const q=current();
  if(t===q.style)return;
  const args=[...new Set([...q.args,...seats.filter(i=>i!==speaker)])].slice(0,size[t]);
  use(S.find(level,speaker,t,args,0));
 }
 function argument(k,i){
  const q=current();
  if(!seats.includes(i)||i===speaker)return;
  const args=q.args.slice(),was=args.indexOf(i);
  if(was>=0)args[was]=args[k];
  args[k]=i;
  use(S.find(level,speaker,q.style,args,q.option));
 }
 function option(j){const q=current();use(S.find(level,speaker,q.style,q.args,j))}
 function randomize(){
  popup('换一套新题？','<p>生成三节难度递增的新题，清除锁定。题匣里的作品保留。本页可以撤销这次操作。</p>',
   [['取消'],['换新题',()=>change(()=>{draft=blank();level=0;speaker=0},'三节新题已就绪。'),'hot']]);
 }
 function fill(){
  if(sync())return;
  const v=S.complete(level,codes(),draft.pins[level]);
  const why={
   locked:'五句都已锁定。点一把锁，让出至少一句供自动补齐。',
   trivial:'锁住的句子中，有一句能单独泄露整份名单。请改写或解锁。',
   conflict:'仅看锁住的句子就已经矛盾。请先解锁或改写其中一句。',
   limited:'这次没找到合适的改写。可以解锁一句再试，或查看单句修订。'
  };
  if(!v.codes){message=why[v.reason]||'这次没有可替换的句子。';render();return}
  change(()=>{draft.pack[level]=v.codes},
   '已保留 '+count(draft.pins[level])+' 句。补题结果为'+S.depths[v.depth]+'。'+(v.depth!==level?'锁定条件下本次未达到推荐深度。':''));
 }
 function repairs(){
  const pins=draft.pins[level];
  const list=S.edits(level,codes(),pins),shown=[];
  for(const q of list)if(!shown.some(v=>v.i===q.i))shown.push(q);
  for(const q of list)if(shown.length<10&&!shown.includes(q))shown.push(q);
  const info=shown.length?'可选 '+list.length+' 种修订。每种都只改一句，保留锁定内容并通过唯一解校验。':'没有只改一句的方案。可以解锁更多证词，或让系统同时补齐几句。';
  const buttons=shown.map((v,k)=>'<button data-fix="'+k+'"><small>'+id(v.i)+' 号　'+people(v.i)[0]+'　·　'+S.depths[v.depth]+'</small><span>'+v.words+'</span></button>').join('');
  popup('单句修订','<p>'+info+'</p><div class="wsFix">'+buttons+'</div>',[['返回']]);
  sheet.querySelectorAll('[data-fix]').forEach(el=>el.onclick=()=>{
   sheet.close();
   const fix=shown[+el.dataset.fix];
   change(()=>{speaker=fix.i;codes()[fix.i]=fix.id},'已采用修订。可以撤销。');
  });
 }
 function inspect(){
  const r=row(),matches=r.solutions;
  const title=r.ok?'唯一答案':matches.length?'候选名单':'矛盾证词';
  const entries=matches.map((m,k)=>'<div class="wsSolution"><span>'+id(k)+'</span><b>'+fakeText(m)+'</b></div>').join('');
  const core=r.fault.map(i=>'<p>'+id(i)+' 号　'+r.data[i].words+'</p>').join('');
  const role=matches.length===1?'<p>只有以上名单能让人类全说真话、伪人全说假话。</p>':'';
  const guide=!matches.length?'即使暂时忽略其他人，下面几句也无法同时成立。这是一组最小矛盾。':
   matches.length>1?'下面每份名单都符合当前全部证词。可以让一名乘客说出能区分两份名单的话。':'按广播核对，伪人是';
  popup(title,'<p>'+guide+'</p>'+core+entries+role,[['返回编辑']]);
 }
 function guide(){
  popup('怎样出一套好题','<div class="wsGuide"><p>先给一名乘客选句式、对象与说法。手动改写会锁定该句。点锁可切换，锁定只限制自动补题。</p>'+
   '<p><strong>按锁定补齐</strong>会重写未锁定的证词。优先寻找本节的推荐难度，找不到时会说明实际深度。<strong>单句修订</strong>列出改动最小的方案。</p>'+
   '<p>每节只允许一份合法名单，并且不能靠一句证词就确定所有伪人。求解器必须能给出最多两层反证的完整复盘。难度依次为直接、一层和两层时会盖上“三阶”章。</p>'+
   '<p>三节合格后可以生成邀请票，试做或发给朋友。自动保存的草稿只有一份。出票的作品保存在本机题匣，最多 '+maxWorks+' 套。</p></div>',[['明白了',null,'hot']]);
 }
 const status=r=>r.ok?S.depths[r.depth]:({conflict:'互相矛盾',multiple:r.solutions.length+' 组解',trivial:'单句泄题',deep:'推理过深'})[r.status];
 const warn=(r,i)=>r.trivial.includes(i)||r.fault.includes(i);
 function banner(){
  return '<div class="wsBanner"><div><div class="tag">K731　/　印票室</div><h1>证词工坊</h1>'+
   '<p>给十五位乘客写证词，印一张送给朋友的谜题车票。</p></div><div class="wsBtns">'+
   B('wsHelp','出题指南')+B('wsShelf','题匣 · '+stored().length)+B('wsInput','接收题票')+'</div></div>';
 }
 function tabs(){
  return '<div class="wsTabs" role="group" aria-label="选择车厢">'+levels.map(l=>{
   const r=report.reports[l];
   return '<button class="'+(r.ok?'':'wsFault')+'" data-do="wsLevel:'+l+'" aria-pressed="'+(l===level)+'">'+
    '<b>'+id(l)+' 车厢</b><span>'+S.quota(l)+' 名伪人</span><small>'+(r.ok?'✓ ':'! ')+status(r)+'</small></button>';
  }).join('')+'</div>';
 }
 function portrait(i){
  return '<span class="wsFace" style="--face:url('+(level+1)+'.webp);--seat:'+25*i+'%"></span>';
 }
 function list(){
  const r=row();
  return '<div class="wsList" role="group" aria-label="选乘客写证词">'+seats.map(i=>
   '<div class="wsEntry'+(warn(r,i)?' wsFault':'')+'"><button data-do="wsSpeaker:'+i+'" aria-pressed="'+(i===speaker)+'">'+
   portrait(i)+'<span class="wsPhrase"><b>'+id(i)+' '+people(i)[0]+'</b><em>'+r.data[i].words+'</em></span>'+
   (pinned(i)?'<span class="wsPinned">'+lockShape(true)+'</span>':'')+'</button>'+
   '<button data-do="wsLock:'+i+'" class="wsLockBtn" aria-label="'+(pinned(i)?'解锁':'锁定')+id(i)+' 号" aria-pressed="'+pinned(i)+'">'+lockShape(pinned(i))+'</button></div>'
   ).join('')+'</div>';
 }
 function full(){
  popup('车厢 '+id(level)+'　·　全稿',list(),[['返回']]);
  sheet.querySelectorAll('[data-do]').forEach(el=>el.onclick=()=>{
   const [cmd,i]=el.dataset.do.split(':');sheet.close();actions[cmd](+i);
  });
 }
 function widgets(){
  const q=current(),p=people(speaker),k=q.style;
  const choices=S.styles.slice(0,[3,5,6][level]);
  const control=(name,i,label,on)=>'<button data-do="'+name+':'+i+'" aria-pressed="'+on+'">'+label+'</button>';
  const select=q.args.map((v,j)=>{
   const subject=k===5?['如果','那么'][j]:'对象 '+(j+1);
   return '<label><span>'+subject+'</span><select data-arg="'+j+'" aria-label="'+subject+'">'+
    seats.filter(i=>i!==speaker).map(i=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+id(i)+' '+people(i)[0]+'</option>').join('')+'</select></label>';
  }).join('');
  const pin=pinned(speaker);
  return '<div class="wsEditor"><div class="wsIdentity"><h3>'+id(speaker)+'　'+p[0]+' <small>'+p[1]+'</small></h3>'+
   '<button class="wsPin" data-do="wsLock:'+speaker+'" aria-pressed="'+pin+'">'+lockShape(pin)+(pin?'已锁定':'锁定此句')+'</button></div>'+
   '<blockquote>'+q.words+'</blockquote>'+
   '<div class="wsChoice" role="group" aria-label="句式">'+choices.map((name,i)=>control('wsStyle',i,name,i===k)).join('')+'</div>'+
   (select?'<div class="wsArgs">'+select+'</div>':'')+
   (flips[k].length?'<div class="wsChoice wsSay" role="group" aria-label="说法">'+flips[k].map((label,i)=>control('wsOption',i,label,q.option===i)).join('')+'</div>':'')+
   '<div class="wsHint">'+(words[k]|| (pin?'锁定后，自动补题会保留这句。':'手动改写会锁定这句。'))+'</div></div>';
 }
 function verdict(){
  const r=row(),text=r.ok?'恰有一份名单成立。建议难度为'+S.depths[level]+'。':
   r.status==='conflict'?seatsText(r.fault)+' 的证词无法同时成立。':
   r.status==='multiple'?'有多份名单成立，试着增加能区分它们的证词。':
   r.status==='trivial'?seatsText(r.trivial)+' 的单条证词就能暴露整份答案。':'还没有两层以内的复盘，请简化推理链。';
  return '<div class="wsVerdict'+(r.ok?'':' wsFault')+'"><div><h3>'+(r.ok?'唯一解　·　':'')+status(r)+'</h3><p>'+text+'</p></div>'+
   B('wsInspect',r.ok?'看答案':r.solutions.length?'看名单':'看矛盾')+'</div>';
 }
 function render(scroll=false){
  report=S.analyse(draft.pack);
  const n=report.reports.filter(r=>r.ok).length;
  const hint=report.ranked?'三阶　·　难度逐节递增':report.ok?'三节均有唯一解':'还有 '+(3-n)+' 节需要调整';
  const actions='<div class="wsControls">'+B('wsFix','单句修订')+B('wsFill','按锁定补齐','on')+B('wsUndo','撤销','',!undo.length)+B('wsRedo','重做','',!redo.length)+'</div>';
  page('studio','车站印票室','<section class="wsWrap">'+banner()+tabs()+
   '<div class="wsBody"><section class="wsScript"><div class="wsTitle"><h2>乘客证词</h2><span>已锁 '+count(draft.pins[level])+' / 5</span>'+B('wsFull','看全稿')+'</div>'+
   list()+'</section><section class="wsForm">'+widgets()+actions+verdict()+
   '<div class="wsNote" role="status">'+message+'</div></section></div>'+
   '<div class="wsPrint"><div><b>合格 '+n+' / 3</b><span>'+hint+'</span></div>'+
   '<div class="wsBtns">'+B('wsRandom','换新题')+B('wsIssue','保存并出票　→','hot',!report.ok)+'</div></div>'+
   '<div class="wsEnds">'+B('home','返回车站')+'<small>草稿仅保存在本机浏览器</small></div></section>',scroll);
  stage.querySelectorAll('[data-arg]').forEach(el=>el.onchange=()=>argument(+el.dataset.arg,+el.value));
 }
 function makeTicket(){
  if(sync())return;
  const code=S.encode(draft.pack);
  if(!code)return;
  const list=stored();
  if(!list.includes(code)&&list.length>=maxWorks)return popup('题匣已满','<p>草稿仍在。请先在题匣移除一套旧作，或仅生成这次的邀请票。</p>',[['返回'],['去题匣',shelf],['仅出票',()=>ticket(code,false),'hot']]);
  const next=[code,...list.filter(x=>x!==code)];
  write(shelfKey,next);Soundscape.effect('punch',.74);
  render();ticket(code,stored().includes(code));
 }
 async function ticket(code,saved=true){
  const label=S.label(code);
  const invite='《末班车 · 查无此人》手作班次 '+label+'\n三节车厢，五名伪人。请查验。\n'+D.shareLink({craft:code});
  popup('工坊邀请票','<div class="wsOutput"><div id="wsPaper" aria-live="polite">正在印票…</div>'+
   '<div><div class="tag">'+label+'</div><p>'+(saved?'已放入本机题匣。':'这张邀请票没有放入题匣。')+'朋友可以直接扫码。试做进度与每日谜题分开保存。</p>'+
   '<textarea id="wsGift" rows="5" aria-label="邀请文字" readonly></textarea><div id="wsCopied" role="status"></div>'+
   '<div class="wsActions"><button id="wsCopy">复制邀请</button><a class="hot" id="wsPlay" href="'+url(code)+'">试做　→</a></div></div></div>',[['关闭']]);
  const box=$('wsGift'),paper=$('wsPaper'),tip=$('wsCopied');box.value=invite;
  $('wsCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(invite);tip.textContent='邀请已复制。'}
   catch{if(box.isConnected){box.focus();box.select();box.setSelectionRange(0,invite.length);tip.textContent='已选中，请复制这段文字。'}}
  };
  try{
   const canvas=await RailTicket.paint({craft:code},null);
   if(!paper.isConnected)return;
   const image=new Image();image.alt='工坊邀请票，扫码挑战手作题 '+label;
   image.src=canvas.toDataURL('image/png');
   const a=document.createElement('a');a.href=image.src;a.download='K731-'+label+'.png';a.id='wsDownload';a.textContent='保存题票图片';
   paper.replaceChildren(image,a);
  }catch{paper.textContent='当前无法印制图片，仍可使用文字链接。'}
 }
 function input(){
  popup('接收工坊题','<p>粘贴邀请文字、链接或 19 位题码。接题不会替换你的出题草稿。</p>'+
   '<textarea rows="4" id="wsTake" maxlength="1024" aria-label="工坊题码"></textarea><p id="wsErr" class="bad" role="alert"></p>',
   [['取消'],['查验题票',()=>{
    const value=$('wsTake').value,code=S.read(value);
    if(!code){input();$('wsTake').value=value;$('wsErr').textContent='题码不完整，或题面未通过验证。';return}
    const peer=D.unpack(value.match(/#vs=([\d.]+)/)?.[1]);
    location.href=url(code)+(peer?'#vs='+peer.join('.'):'');
   },'hot']]);
  $('wsTake').focus();
 }
 function queue(){
  const keys=new Set();
  try{
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k?.startsWith(S.key))keys.add(k);
   }
  }catch{}
  return [...new Set([...D.recent().filter(k=>keys.has(k)),...keys])].map(k=>{
   const code=k.slice(S.key.length),save=D.read(k);
   if(!levels.includes(save?.level)||!['play','result','end'].includes(save.phase))return null;
   const packet=S.decode(code);
   if(!packet)return null;
   const done=save.phase==='end';
   const good=done?packet.reports.filter((r,i)=>r.solutions[0]===save.history?.[i]?.marked).length:null;
   return {code,done,result:done?'正确 '+good+' / 3':'第 '+(save.level+1)+' 节'};
  }).filter(Boolean);
 }
 function replace(code){
  const data=S.decode(code);if(!data)return;
  const work=stored().includes(code);
  if(!work&&D.read(from(code))?.phase!=='end')return popup('先完成挑战','<p>完整玩过朋友的工坊题后，可以在终点打开改编功能。</p>',[['返回'],['开始挑战',()=>{location.href=url(code)},'hot']]);
  popup(work?'载入这份作品？':'改编这套手作题？','<p>当前草稿会被替换，本页可以撤销。已经保存的作品与原题成绩保留。</p>',
   [['取消'],['载入',()=>{
    open();change(()=>{draft=blank(data.pack);level=0;speaker=0},'已载入 '+S.label(code)+'。原作不会随草稿改变。');window.scrollTo(0,0);
   },'hot']]);
 }
 function remove(code){
  popup('将 '+S.label(code)+' 移出题匣？','<p>只移除本机收藏。已经发出的题票和试做记录仍然有效。</p>',[['取消'],['移除',()=>{
   write(shelfKey,stored().filter(c=>c!==code));shelf();
  },'hot']]);
 }
 function shelf(){
  const list=stored(),runs=queue();
  const works=list.map((code,i)=>{
   const data=S.decode(code);
   return '<article><div><b>'+S.label(code)+'</b><small>'+data.reports.map(r=>S.depths[r.depth]).join(' · ')+'</small></div>'+
    '<div class="wsBtns">'+B('wsEdit:'+i,'编辑')+B('wsReissue:'+i,'出示题票','on')+B('wsRemove:'+i,'移除')+'</div></article>';
  }).join('');
  const played=runs.map((r,i)=>'<article><div><b>'+S.label(r.code)+'</b><small>'+r.result+'</small></div><div class="wsBtns">'+
    (r.done?B('wsRemix:'+i,'改编'):'')+'<a class="on" href="'+url(r.code)+'">'+(r.done?'复盘':'续玩')+'</a></div></article>').join('');
  Object.assign(actions,{wsEdit:i=>replace(list[i]),wsRemove:i=>remove(list[i]),wsReissue:i=>ticket(list[i]),wsRemix:i=>replace(runs[i].code)});
  page('studioShelf','工坊题匣','<section class="wsWrap wsCollection"><div class="wsTitle"><h2>工坊题匣</h2><div class="wsBtns">'+B('wsInput','接收题票')+B('studio','去出题','hot')+'</div></div>'+
   '<h3>我的作品　'+list.length+' / '+maxWorks+'</h3>'+(works||'<p>还没有作品。在证词工坊点「保存并出票」，作品会保存在这里。</p>')+
   '<h3>挑战记录　'+runs.length+'</h3>'+(played||'<p>打开工坊题票开始挑战，可在这里续玩，完成后能复盘或改编。</p>')+
   '<div class="wsEnds">'+B('home','返回车站')+'</div></section>');
 }
 function enter(){
  if(location.hash==='#studio')return open();
  if(location.hash==='#works')return shelf();
  if(location.hash.startsWith('#remix=')){
   const code=location.hash.slice(7);shelf();
   if(!S.decode(code))notify('这张工坊题票无效');else replace(code);
  }
 }
 Object.assign(actions,{studio:open,wsShelf:shelf,wsHelp:guide,wsInput:input,wsIssue:makeTicket,wsFill:fill,wsStyle:style,
  wsOption:option,wsLock:lock,wsLevel:l=>go(l,0),wsSpeaker:i=>go(level,i),wsFull:full,wsFix:repairs,wsInspect:inspect,
  wsUndo:()=>history(false),wsRedo:()=>history(true),wsRandom:randomize});
 window.addEventListener('hashchange',enter);
 window.addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  if(screen==='studioShelf')shelf();else if(screen==='studio')open();
 });
 document.addEventListener('keydown',e=>{
  if(screen!=='studio'||sheet.open||!(e.metaKey||e.ctrlKey)||e.altKey||e.key.toLowerCase()!=='z')return;
  e.preventDefault();history(e.shiftKey);
 });
 enter();
})();
