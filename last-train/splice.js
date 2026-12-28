'use strict';
(()=>{
 const E=Splice,B=railButton,letters='ABCDE',bit=i=>1<<i;
 const id=i=>pad(i+1),label=o=>o.map(i=>letters[i]).join(' ');
 const title=['雨夜回带','车窗起雾','空白标签'];
 const scripts=[
  ['剪断的报站声','剪口刚好落在“下一站”和站名之间。断带的两头各粘着半个指纹，合起来却是你自己的食指。'],
  ['没有车票的手','售票窗里伸出的那只手，戴着和你一样的旧表。秒针回跳一格。玻璃那边的人先收回了手。'],
  ['第三次停车','一张工作证从纸袋夹层滑了出来。罗音，录音师。背面是她留下的字迹。“听见自己的名字，别急着回头。”'],
  ['门边的静电','纸盒里躺着一张座位图。罗音在边上画了个小铃铛。“人会说谎。门铃不会。”'],
  ['点票','旧机芯里卡着两张票。票号相同，一张写着乘客，一张写着值班员。两张票的检票口都还没打过孔。'],
  ['穿过雾的哨音','站台远处有人举着红旗。录音里响起三声哨。你隔着玻璃看见他把哨子含进嘴里，才吹出第一声。'],
  ['没有姓名的盒子','罗音把盒子上最后一张标签揭掉了。底下是你的笔迹。“五个人，为什么要用六个话筒？”'],
  ['第六只话筒','前五只话筒收的是车内的声音。第六根线从桌底穿过，爬进剪接室，另一端就在你的衣领旁边。'],
  ['红灯','录音带已经走到尽头，红灯却还亮着。空白的带尾沙沙转了两圈。一个和你一模一样的声音在呼叫值班员。']
 ];
 const words='请别回答自己的声音';
 const first=['102731','210909','302731','402731','502731','602731','702731','802731','902731'];
 const ends=[
  ['按下通话键','换班','你说了一个“在”字。门外的人点头，摘下你的工牌，从里面把门锁上。翌晨，车站的失物清单上多了一笔。一名值班员，无人认领。'],
  ['剪断第六轨','空白的带尾','剪刀合拢时，门外那张嘴还在动。五道脚步沿站台远去。天亮以后，你把没有录过人声的第六盘带子，寄给了罗音。'],
  ['把警告接回片头','发车以前','你把九个字接回最早的报站声。窗外的时钟倒退，车门重新打开。上车的你在门边站了片刻，抬手，摘下了衣领上的话筒。罗音终于按下停止键。']
 ];
 const rootKey='splice-log',slot=i=>'splice-'+i;
 const scores=()=>{
  const v=load(rootKey),stars=Array.from({length:9},(_,i)=>{
   const n=v?.stars?.[i];return [1,2,3].includes(n)?n:0;
  });
  const endings=Number.isInteger(v?.endings)?v.endings&7:0;
  return {stars,endings};
 };
 const total=a=>a.reduce((n,x)=>n+x,0);
 const medals=n=>'<span class="spStars" aria-label="'+n+' 星">'+'★'.repeat(n)+'<i>'+'☆'.repeat(3-n)+'</i></span>';
 const listing=m=>E.ids(m).map(id).join('、');
 const rowWords=(t,order)=>order.map(j=>t.clips[j].words);
 const initial=code=>({version:1,code,phase:'play',order:seats.slice(),mask:0,cross:0,hint:false,reviewed:false});
 const valid=(g,i)=>{
  if(!g||g.version!==1||!E.validCode(g.code)||(i<9&&+g.code[0]!==i+1)||!E.validOrder(g.order)||
   !['play','review','done'].includes(g.phase)||!Number.isInteger(g.mask)||g.mask<0||g.mask>31||
   !Number.isInteger(g.cross)||g.cross<0||g.cross>=128||typeof g.hint!=='boolean'||typeof g.reviewed!=='boolean')return false;
  const t=E.make(g.code);
  if(t.clips.some((c,j)=>c.lock>=0&&g.order[c.lock]!==j)||count(g.mask)>RailStudio.quota(t.level))return false;
  if(g.phase==='play')return true;
  return E.canSubmit(t,g.order,g.mask)&&E.correct(t,g.order,g.mask)===(g.phase==='done')&&
   (g.phase!=='review'||g.reviewed);
 };
 const read=i=>{const g=load(slot(i));return valid(g,i)?g:null};
 const tint=i=>['#efc38d','#b1ded0','#accbe0'][i];
 let index=0,s,t,solution,selected=-1,packed='',past=[],future=[],note='',drag=null;
 const campaign=()=>index!==9;
 const here=()=>index===9?'加班 '+s.code:'第 '+(index+1)+' 卷';
 const quota=()=>RailStudio.quota(t.level);
 const name=i=>cast[t.level][i][0];
 const current=()=>solution.rows.findIndex(r=>E.same(s.order,r.order));
 const errors=()=>seats.filter(i=>E.cause(t,i,s.order[i]));
 const fresh=k=>String((k+1)*100000+random(100000));
 function keep(){
  packed=JSON.stringify(s);write(slot(index),s);
 }
 function stale(){
  const latest=load(slot(index));
  if(!latest||JSON.stringify(latest)===packed||!valid(latest,index))return false;
  start(index,latest,false);notify('另一页面已更新这一卷，已载入最新进度');return true;
 }
 function listenWord(i){
  const c=E.positions[i];
  if(!c)return;
  Soundscape.audition(c.effect,[.72,.74,.53][i]);
  const player=$('spDeck');
  if(player){player.classList.remove('spMoving');void player.offsetWidth;player.classList.add('spMoving')}
  const subtitle=c.name+'　仅在 '+listing(c.mask)+' 号附近';
  if($('spListen'))$('spListen').textContent=subtitle;
  else notify(subtitle);
 }
 function catalog(){
  const a=scores(),n=total(a.stars),all=a.stars.every(Boolean),spare=read(9);
  const found=a.stars.filter(Boolean).length;
  const panel=title.map((v,l)=>{
   const entries=seats.slice(0,3).map(k=>{
    const i=l*3+k,g=read(i);
    const msg=g?.phase==='play'?'续接':g?.phase==='review'?'复核':g?'复盘':'打开';
    return '<button class="spEntry" data-do="spOpen:'+i+'">'+
     '<span class="spTag">'+id(i)+'</span><span><b>'+scripts[i][0]+'</b><small>'+medals(a.stars[i])+'　'+msg+' ›</small></span></button>';
   }).join('');
   return '<div class="spShelf" style="--stripe:'+tint(l)+'"><h3>'+v+'</h3><small>'+['两段原封　·　一名伪人','一段原封　·　一处声源','五段散落　·　两处声源'][l]+'</small>'+entries+'</div>';
  }).join('');
  page('splice','第六声道　/　剪接室','<section class="spWrap"><div class="spPoster"><div class="tag">K731　/　第六声道</div>'+
   '<h1>剪接室</h1><p>谁动了乘客的录音？<br>归还证词，找出伪人。</p><div class="spTopActions">'+B('spRules','怎样剪接')+B('spFree','输入卷号')+'</div></div>'+
   '<div class="spStrip"><div><small>带尾的字　'+found+' / 9</small><div class="spCipher">'+a.stars.map((z,i)=>'<b>'+(z?words[i]:'·')+'</b>').join('')+'</div></div>'+
   '<div class="spStarTotal"><b>★ '+n+' / 27</b>'+(all?B('spFinal','接通话筒','hot'):'<small>修好九卷开启尾声</small>')+'</div></div>'+
   '<div class="spShelves">'+panel+'</div>'+
   '<div class="spBottom">'+B('home','返回车站')+(spare?B('spOpen:9','加班 '+spare.code+' ›'):'')+B('spFree','自由剪接　→','on')+'</div></section>');
 }
 function start(i,game,save=true){
  index=i;s=game;t=E.make(s.code);solution=E.solve(t);
  selected=-1;past=[];future=[];note='';drag=null;
  if(save)keep();else packed=JSON.stringify(s);
  if(s.phase!=='play')return report();
  render(true);
  if(save)Soundscape.effect('reels',.57);
 }
 function open(i){
  if(!Number.isInteger(i)||i<0||i>9)return;
  const g=read(i);
  if(i===9&&!g)return free();
  start(i,g||initial(first[i]),!g);
 }
 function join(code){
  if(!E.validCode(code))return free('卷号为六位数字，第一位是 1 到 9。');
  const old=read(9);
  if(old?.code===code)return start(9,old,false);
  if(old&&old.phase!=='done')return popup('更换加班录音？','<p>加班卷 '+old.code+' 还未完成。打开 '+code+' 会替换这份加班进度，九卷故事与星数都会保留。</p>',
   [['保留原卷',()=>open(9)],['换卷',()=>start(9,initial(code)),'hot']]);
  start(9,initial(code));
 }
 function free(err=''){
  popup('自由剪接','<p>第一位指定难度，1 最浅，9 最深。可输入朋友的卷号或粘贴整段邀请。加班卷单独保存，不计入故事星数。</p>'+
   '<input id="spCode" inputmode="numeric" maxlength="320" placeholder="六位卷号" aria-label="加班卷号"><div id="spError" class="bad" role="alert">'+err+'</div>'+
   '<div class="spDraws">'+scripts.map((_,i)=>'<button data-sp-new="'+i+'">'+(i+1)+' 级</button>').join('')+'</div><small>点等级随机抽一卷。</small>',
   [['返回'],['按卷号打开',()=>{
    const v=$('spCode').value.trim().match(/(?:^|#splice=)([1-9]\d{5})(?!\d)/);
    join(v?.[1]);
   },'hot']]);
  sheet.querySelectorAll('[data-sp-new]').forEach(b=>b.onclick=()=>{sheet.close();join(fresh(+b.dataset.spNew))});
  $('spCode').onkeydown=e=>{if(e.key==='Enter')sheet.querySelector('.hot').click()};
 }
 function help(){
  popup('剪接守则','<div class="spHelp"><p><strong>① 先把录音还给说话人</strong><br>左边是固定座位，纸条上是录音。点两段散带交换，也可拖动字母。印着「原封」的不能动。每人只说一句，没人会念出自己的座号，伪人也遵守。</p>'+
   '<p><strong>② 声源范围是可靠的</strong><br>标有背景声的录音只能来自图中亮起的座位。没有标记时不限制位置。静音仍然能看全线索。</p>'+
   '<p><strong>③ 点右边标伪人</strong><br>人类说真话，伪人说假话。录音里的“我”随主人改变。只有前后两人均为人类，“如果甲是人类，那么乙是伪人”才为假。</p>'+
   '<p><strong>④ 用排列纸比较各种可能</strong><br>这里只按座号、原封和声源列出排法。可试排、手动划去，均不扣星。标记跟座位走。</p>'+
   '<p><strong>⑤ 封卷后看完整推理</strong><br>独立答对三星，用提示两星。答错会公开推理，照此修复得一星。可以换新卷重新争取三星，保留最高记录。</p>'+
   '<small>键盘 1–5 选两段互换，Shift + 数字标记，P 打开排列纸，Esc 取消选择。</small></div>',[['知道了',null,'hot']]);
 }
 function deck(){
  const reel='<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#837466" stroke="#dec6a2"/>'+
   '<circle cx="40" cy="40" r="33" fill="none" stroke="#443833"/>'+
   [0,120,240].map(a=>'<path transform="rotate('+a+' 40 40)" d="M20 21Q40 4 60 21L49 30Q40 23 31 30Z" fill="#1a1714" stroke="#c7b197"/>').join('')+
   '<circle cx="40" cy="40" r="12" fill="#29211d" stroke="#d6af76" stroke-width="2"/><circle cx="40" cy="40" r="4" fill="#c4b6a0"/></svg>';
  return '<div class="spDeck" id="spDeck">'+reel+reel+'<i></i></div>';
 }
 function trace(j){
  const rng=RailLogic.random(+s.code*6+j),wave=Array.from({length:28},(_,i)=>{
   const h=1.2+Math.sin(Math.PI*i/28)*(2+5*rng());
   return '<path d="M'+(2*i+1)+' '+(8-h).toFixed(1)+'v'+(2*h).toFixed(1)+'"/>';
  }).join('');
  return '<svg class="spWave" viewBox="0 0 56 16" aria-hidden="true">'+wave+'</svg>';
 }
 function zone(){
  const tags=t.clips.flatMap((c,j)=>c.cue<0?[]:[{j,cue:c.cue}]);
  if(!tags.length)return '<div class="spPrimer"><b>第一条守则</b><span>说话人不会念出自己的座号，伪人也一样。</span><span>点两段散带互换。原封录音与座位已核准。</span></div>';
  return '<div class="spMap"><div class="spMapTitle">声源范围 · 亮格可录到</div>'+tags.map(({cue,j})=>{
   const r=E.positions[cue];
   return '<div class="spDevice"><button data-do="spSound:'+cue+'" aria-label="开启声音并试听 '+letters[j]+' 带的'+r.name+'">▷ '+letters[j]+' '+r.name+'</button><div class="spLights">'+
    seats.map(i=>'<span class="'+(r.mask&bit(i)?'spLit':'')+'">'+id(i)+'</span>').join('')+'</div></div>';
  }).join('')+'<small id="spListen">亮格是可录到的座位。无标记不限。点 ▷ 开声试听。</small></div>';
 }
 const active=(i,j)=>' aria-pressed="'+(selected===i)+'" aria-label="'+id(i)+' 号的 '+letters[j]+' 带"';
 function rack(){
  return '<div class="spRack">'+seats.map(i=>{
   const j=s.order[i],c=t.clips[j],fixed=c.lock>=0,suspect=!!(s.mask&bit(i));
   const fault=E.cause(t,i,j);
   const lamp=fault==='cue'?'范围外':fault==='number'?'报了座号':'';
   const status=fixed?'原封':c.cue>=0?E.positions[c.cue].name:'散带';
   return '<article class="spTrack'+(selected===i?' spSelected':'')+(fault?' spFault':'')+'" data-sp-row="'+i+'">'+
    '<div class="spOwner"><div class="spFace" style="--sp-face:url('+(t.level+1)+'.webp);--sp-x:'+25*i+'%"></div>'+
     '<div><b>'+id(i)+'</b><small>'+name(i)+'</small></div></div>'+
    '<button class="spClip'+(fixed?' spFixed':'')+'" data-do="spPick:'+i+'" data-sp-clip="'+j+'"'+active(i,j)+'>'+
    '<span class="spGrip" '+(fixed?'':'data-grip="'+i+'"')+'>'+letters[j]+'</span>'+
    '<span class="spText"><span class="spMeta"><b data-sp-cue="'+c.cue+'">'+status+'</b>'+trace(j)+(lamp?'<em>'+lamp+'</em>':'')+'</span>'+
    '<span class="spWords">'+c.words+'</span></span></button>'+
    '<button class="spMark" aria-label="标记 '+id(i)+' 号为伪人" data-do="spMark:'+i+'" aria-pressed="'+suspect+'"><i></i>'+(suspect?'伪人':'标记')+'</button></article>';
  }).join('')+'</div>';
 }
 function render(scroll=false){
  const faults=errors(),ready=E.canSubmit(t,s.order,s.mask);
  const currentOrder=current(),hint=s.hint?'重看提示':s.reviewed?'看解答':'提示';
  const task=faults.length?faults.map(id).join('、')+' 号的录音不合座位规则':count(s.mask)===quota()?'封卷将同时查验录音和名单':'已排好座位，请标出 '+quota()+' 名伪人';
  const msg=selected>=0?'已选 '+letters[s.order[selected]]+' 带，再选一段散带交换':note||task;
  const level=t.level;
  page('splice'+level,'第六声道　/　'+here(),'<section class="spWrap spWork" style="--stripe:'+tint(level)+'">'+
   '<div class="spHeading"><div><div class="tag">'+here()+'　/　'+RailStudio.depths[level]+' <span class="spMobileScore">'+medals(E.rating(s))+'</span></div><h2>'+scripts[t.stage][0]+'</h2></div><div class="spTopActions">'+B('spRules','守则')+B('splice','卷架')+'</div></div>'+
   '<div class="spLayout"><aside class="spSide"><div class="spMachine">'+deck()+'<div><span>录音　'+s.code+'</span><b>'+quota()+' 名伪人　'+medals(E.rating(s))+'</b></div></div>'+
   '<div class="spMaster"><b>人类说真话，伪人说假话。</b><small>没人念出自己的座号。“我”指该段录音的主人。</small></div>'+zone()+
   '<div class="spKeys">'+B('spPaper','排列纸　'+(currentOrder<0?'—':currentOrder+1)+' / '+solution.rows.length,'on')+B('spHint',hint)+B('spShare','分享卷号')+'</div>'+
   '<div class="spInfo">只有一份排法与名单同时成立。答错会公开本卷推理，换新卷可再争三星。</div></aside>'+
   '<section class="spTable"><div class="spHeaders"><span>座号</span><b>点两段互换，或拖动字母</b><span>伪人 '+count(s.mask)+'/'+quota()+'</span></div>'+
   rack()+'<div role="status" class="spMessage'+(faults.length&&selected<0&&!note?' bad':'')+'">'+msg+'</div></section></div>'+
   '<div class="spConsole">'+B('spUndo','撤销','',!past.length)+B('spRedo','重做','',!future.length)+B('spReset','复位')+
   '<div class="spCodePreview">'+label(s.order)+'</div>'+B('spSubmit','封卷　'+count(s.mask)+' / '+quota(),'hot',!ready)+'</div></section>',scroll);
  for(const el of stage.querySelectorAll('[data-grip]'))el.onpointerdown=dragStart;
 }
 const snapshot=()=>({order:s.order.slice(),mask:s.mask,cross:s.cross});
 function change(fn,text=''){
  if(s.phase!=='play'||stale())return;
  past.push(snapshot());if(past.length>64)past.shift();future=[];
  fn();selected=-1;note=text;keep();render();
 }
 function history(back){
  const a=back?past:future,b=back?future:past;
  if(!a.length||s.phase!=='play'||stale())return;
  b.push(snapshot());Object.assign(s,a.pop());selected=-1;note=back?'已撤销':'已重做';keep();render();
 }
 function swap(i,j){
  if(i===j||!seats.includes(i)||!seats.includes(j))return;
  if(t.clips[s.order[i]].lock>=0||t.clips[s.order[j]].lock>=0)return notify('原封录音不能移动');
  change(()=>{[s.order[i],s.order[j]]=[s.order[j],s.order[i]]});
  Soundscape.effect('snip',.67);
 }
 function pick(i){
  if(stale()||s.phase!=='play')return;
  if(t.clips[s.order[i]].lock>=0)return notify(id(i)+' 号的原封录音不能移动');
  if(selected>=0&&selected!==i)return swap(selected,i);
  selected=selected===i?-1:i;note='';render();
 }
 function mark(i){
  if(count(s.mask)===quota()&&!(s.mask&bit(i))&&quota()>1)return notify('已标满。再点一名伪人取消标记');
  change(()=>{if(quota()===1&&!(s.mask&bit(i)))s.mask=0;s.mask^=bit(i)});
 }
 function dragStart(e){
  if(e.button!==0||!e.isPrimary)return;
  const el=e.currentTarget,i=Number(el.dataset.grip);
  drag={i,x:e.clientX,y:e.clientY,j:-1,moved:false};
  el.setPointerCapture(e.pointerId);
  el.onpointermove=ev=>{
   if(!drag)return;
   const dy=ev.clientY-drag.y;
   if(Math.abs(dy)<7&&!drag.moved)return;
   drag.moved=true;
   const clip=el.closest('.spClip');
   clip.style.transform='translateY('+dy+'px) rotate(-1deg)';clip.classList.add('spLift');
   drag.j=-1;
   stage.querySelectorAll('.spTrack').forEach((r,k)=>{
    const box=r.getBoundingClientRect(),ok=ev.clientY>=box.top-2&&ev.clientY<=box.bottom+2&&t.clips[s.order[k]].lock<0&&i!==k;
    r.classList.toggle('spDrop',ok);if(ok)drag.j=k;
   });
  };
  el.onpointerup=()=>{
   const d=drag;drag=null;if(!d?.moved)return;
   if(d.j>=0)swap(d.i,d.j);else render();
  };
  el.onpointercancel=()=>{drag=null;if(s?.phase==='play'&&screen.startsWith('splice'))render()};
 }
 function paper(){
  const k=current();
  const options=solution.rows.map(({order},i)=>{
   const crossed=!!(s.cross&bit(i));
   return '<div class="spPlan'+(crossed?' spStruck':'')+'"><button data-sp-plan="'+i+'" aria-pressed="'+(k===i)+'">'+
    '<small>'+id(i)+'</small>'+order.map(j=>'<b>'+letters[j]+'</b>').join('')+'<i>'+(k===i?'当前':'试排')+'</i></button>'+
    '<button data-sp-x="'+i+'" aria-pressed="'+crossed+'">'+(crossed?'恢复':'划去')+'</button></div>';
  }).join('');
  popup('排列纸','<p>从左到右是 01–05 号。已按原封、座号和声源筛选，证词真假由你判断。试排保留伪人标记。</p>'+
   '<div class="spPlanHead"><span>排法</span>'+seats.map(i=>'<b>'+id(i)+'</b>').join('')+'</div>'+options+
   '<p>“划去”是私人笔记，随进度保存，不影响提交。</p>',[['回到录音台']]);
  sheet.querySelectorAll('[data-sp-plan]').forEach(el=>el.onclick=()=>{
   sheet.close();
   const n=+el.dataset.spPlan;
   change(()=>{s.order=solution.rows[n].order.slice()},'试排 '+id(n)+'　·　伪人标记仍在原座位');
  });
  sheet.querySelectorAll('[data-sp-x]').forEach(el=>el.onclick=()=>{
   const pos=sheet.scrollTop;
   sheet.close();
   if(stale())return;
   change(()=>{s.cross^=bit(+el.dataset.spX)});
   paper();sheet.scrollTop=pos;
  });
 }
 function proof(order){
  const test=E.witnesses(t,order);
  const lists=a=>a.map(m=>'<span>'+listing(m)+'</span>').join('');
  const steps=test.steps.map(({i,rejected,kept},n)=>{
   const j=order[i],words=t.clips[j].words;
   const faults=rejected.map(m=>'<li><b>'+listing(m)+'</b>　'+id(i)+' 号'+(m&bit(i)?'是伪人却说了真话':'是人类却说了假话')+'</li>').join('');
   return '<section><b>'+(n+1)+'. '+letters[j]+' 带在 '+id(i)+' 号</b><blockquote>“'+words+'”</blockquote>'+
    '<details><summary>排除 '+rejected.length+' 份名单</summary><ul>'+faults+'</ul></details>'+
    (kept.length?'<div class="spRemain">还可能是 '+lists(kept)+'</div>':'<p class="bad">名单全部排除。这种接法不成立。</p>')+'</section>';
  }).join('');
  return '<div class="spProof"><small>从 '+(t.level?10:5)+' 份符合人数的名单开始。方框内是伪人的座号。</small>'+steps+'</div>';
 }
 function solutionRows(){
  const best=solution.order;
  const rows=solution.rows.map(({order},i)=>{
   const ok=E.same(order,best);
   const tried=E.same(order,s.order);
   return '<details class="spReason"><summary><span>'+id(i)+'</span><b>'+label(order)+'</b>'+(tried?'<small>所选</small>':'')+
    '<em class="'+(ok?'good':'dim')+'">'+(ok?'成立':'排除')+'</em></summary>'+proof(order)+'</details>';
  }).join('');
  return '<div class="spReasons"><h3>逐项复盘</h3><p>先排除念出自己座号、声源不符和改动原封的排列。再逐项核对下列 '+solution.rows.length+' 种排法。点开看是哪句话排除了哪份名单。</p>'+rows+'</div>';
 }
 const hintIndex=()=>solution.rows.map((r,i)=>[i,r]).filter(([i,r])=>!r.masks.length)
  .sort((a,b)=>E.witnesses(t,a[1].order).steps.length-E.witnesses(t,b[1].order).steps.length)[0][0];
 function hint(){
  if(stale())return;
  if(s.reviewed)return popup('本卷解答','<p>从 01 号到 05 号依次接入 <strong>'+label(solution.order)+'</strong>。伪人是 '+listing(solution.answer)+' 号。</p>'+solutionRows());
  const show=()=>{
   const i=hintIndex(),r=solution.rows[i];
   popup('排除第 '+id(i)+' 种接法','<h3>'+label(r.order)+'</h3>'+proof(r.order),[['回到录音台'],['划去这行',()=>change(()=>{s.cross|=bit(i)},'已划去 '+id(i)+' 号排法'),'on']]);
  };
  if(s.hint)return show();
  popup('听取剪接建议？','<p>指出一种无法成立的接法，逐步讲解矛盾。这卷最多获得两星。再次打开仍是同一份建议。</p>',
   [['独立思考'],['听取建议',()=>{if(stale())return;s.hint=true;keep();render();show()},'hot']]);
 }
 function share(){
  const link='https://passivez.github.io/ZHOU/last-train/#splice='+s.code;
  const caption='《末班车 · 第六声道》卷号 '+s.code+'\n'+(s.phase==='done'?'我已修复 '+('★'.repeat(E.rating(s))):'把五段录音还给说话的人。')+'\n'+link;
  popup('分享录音卷','<p>对方会收到相同的录音与声源分布。链接不包含答案，使用独立的加班进度。</p>'+
   '<textarea id="spShareText" rows="4" readonly aria-label="分享文字"></textarea><button id="spCopy" class="on">复制邀请</button>',[['返回']]);
  const box=$('spShareText'),btn=$('spCopy');box.value=caption;
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(caption);btn.textContent='已复制'}
   catch{box.focus();box.select();box.setSelectionRange(0,caption.length);btn.textContent='已选中，请复制'}
  };
 }
 function check(){
  if(stale()||s.phase!=='play'||!E.canSubmit(t,s.order,s.mask))return;
  popup('确认封卷？','<p>录音次序　<strong>'+label(s.order)+'</strong><br>伪人名单　<strong>'+listing(s.mask)+' 号</strong></p>'+
   '<p>五段录音和名单都要正确。答错会公开完整推理，本卷按复盘修复计一星。</p>',[['再看看'],['确认封卷',()=>{
    if(stale())return;
    if(E.correct(t,s.order,s.mask)){
     s.phase='done';
     if(campaign()){
      const a=scores();a.stars[index]=Math.max(a.stars[index],E.rating(s));write(rootKey,a);
     }
     Soundscape.effect('glassbell',.62);
    }else{
     s.phase='review';s.reviewed=true;Soundscape.cue(130,49,.25);
    }
    keep();report();
   },'hot']]);
 }
 function again(){
  popup('抽一卷新录音？','<p>更换同级的五段录音。旧卷的最高星数、故事和尾声都会保留。新卷可以重新争取三星。</p>',
   [['取消'],['换卷',()=>{
    if(stale())return;
    let code=fresh(t.stage);
    if((+code.slice(1)- +s.code.slice(1))%96===0)code=String(+code+(code.endsWith('9')?-1:1));
    start(index,initial(code));
   },'hot']]);
 }
 function report(){
  const ok=s.phase==='done',mask=solution.answer,order=solution.order;
  const story=campaign()&&ok?'<div class="spMemory"><b>'+words[index]+'</b><p>'+scripts[index][1]+'</p></div>':'';
  const failed=ok?'':s.order.flatMap((j,i)=>{
   const value=truth(E.unmask(t.level,i,t.clips[j]).clue,s.mask),fake=!!(s.mask&bit(i));
   return fake===value?['<p>按你的名单，'+id(i)+' 号'+(fake?'是伪人，':'是人类，')+'但 '+letters[j]+' 带的“'+t.clips[j].words+'”是'+(value?'真话':'假话')+'。</p>']:[];
  }).join('');
  const lines=rowWords(t,order).map((words,i)=>{
   const fake=!!(mask&bit(i));
   return '<div class="spSolved"><b>'+letters[order[i]]+'</b><span><small>'+id(i)+'　'+name(i)+'</small>'+words+'</span><em class="'+(fake?'bad':'good')+'">'+(fake?'伪人':'人类')+'</em></div>';
  }).join('');
  const all=scores().stars.every(Boolean);
  const next=ok?(campaign()?all?B('spFinal','第六声道　→','hot'):B('spNext','下一卷　→','hot'):B('spFree','继续加班','hot')):B('spRetry','按复盘修复','hot');
  page('spliceReport','剪接记录','<section class="spWrap spReview"><div class="spHeading"><div><div class="tag">'+here()+'　/　'+scripts[t.stage][0]+'</div><h2>'+
   (ok?'录音归位　'+medals(E.rating(s)):'声轨冲突')+'</h2></div>'+B('splice','卷架')+'</div>'+
   story+(ok?'':'<div class="spFailed"><b>你的排法　'+label(s.order)+'　／　'+listing(s.mask)+' 号</b>'+failed+'</div>')+
   '<div class="spResult"><section><h3>正确接法　'+label(order)+'</h3>'+lines+'</section>'+solutionRows()+'</div>'+
   '<div class="spBottom">'+B('spShare','分享卷号')+B('spNew','换新卷')+next+'</div></section>');
 }
 function final(choice){
  const a=scores(),sum=total(a.stars);
  if(!a.stars.every(Boolean))return catalog();
  const chosen=[0,1,2].includes(choice)&&!(choice===2&&sum<27);
  if(chosen){a.endings|=bit(choice);write(rootKey,a)}
  const text=chosen?ends[choice][2]:'沙沙声停了。第六只话筒的指示灯亮起。耳机里传来你自己的声音，轻轻地问了一遍。';
  const buttons=chosen?B('spFinal','重听来电')+B('splice','回到卷架','hot'):
   ends.map(([v],i)=>B('spEnd:'+i,(a.endings&bit(i)?'✓ ':'')+(i===2&&sum<27?'隐藏接法　'+sum+' / 27 ★':v),i===1?'on':'',i===2&&sum<27)).join('');
  page(chosen?'spliceReport':'spliceFinal','第六声道','<section class="spLast"><div class="spScene" style="--scene:url('+
   (chosen?['night','dawn','platform'][choice]:'splice')+'.webp)"></div><div class="tag">第六声道　／　尾声 '+count(a.endings)+' / 3</div>'+
   '<h2>'+(chosen?ends[choice][1]:'“'+words+'。”')+'</h2><p>'+text+'</p>'+(chosen?'':'<blockquote>“值班员，你在吗？”</blockquote>')+
   '<div class="spLastButtons">'+buttons+'</div>'+(chosen?'':B('splice','回到卷架'))+'</section>');
  if(chosen)Soundscape.effect(choice===1?'snip':choice===2?'glassbell':'reels',.78);
 }
 function route(){
  if(location.hash==='#splice')catalog();
  else if(location.hash.startsWith('#splice=')){catalog();join(location.hash.slice(8))}
 }
 Object.assign(actions,{splice:catalog,spRules:help,spOpen:open,spPick:pick,spMark:mark,spPaper:paper,spShare:share,
  spFree:()=>free(),spNew:again,spHint:hint,spSound:listenWord,spSubmit:check,spFinal:()=>final(),spEnd:final,
  spUndo:()=>history(true),spRedo:()=>history(false),spReset:()=>change(()=>{s.mask=0;s.order=seats.slice();s.cross=0},'排位与标记已复位。提示记录保留。'),
  spNext:()=>{const a=scores();for(let i=1;i<=9;i++){const k=(index+i)%9;if(!a.stars[k])return open(k)}final()},
  spRetry:()=>{if(!stale()&&s.phase==='review'){s.phase='play';start(index,s)}}
 });
 window.addEventListener('hashchange',route);
 window.addEventListener('pageshow',e=>{if(!e.persisted)return;if(screen==='splice')catalog();else if(s&&/^splice[012]$/.test(screen))stale()});
 document.addEventListener('keydown',e=>{
  if(sheet.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!/^splice[012]$/.test(screen))return;
  const i=/^Digit[1-5]$/.test(e.code)?+e.code.slice(-1)-1:-1;
  if(i!==-1){e.preventDefault();if(e.shiftKey)mark(i);else pick(i)}
  else if(e.key==='Escape'&&selected>=0){selected=-1;render()}
  else if(e.key.toLowerCase()==='p')paper();
 });
 route();
})();
