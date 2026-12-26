'use strict';
const Workshop=(()=>{
 const Y=Yard,P=Patrol,btn=railButton;
 const name='yard-drafts';
 const files=load(name,{});
 const log=load('yard-log',{count:0,perfect:0,records:[]});
 const arrows=['↑','→','↓','←'],tools=['.','#','+','@','X','?','A','B','C','D','E'];
 const icons={'.':'·','#':'▦','+':'▥','@':'↑',X:'追','?':'?','A':'1','B':'2','C':'3','D':'4','E':'5'};
 const classes={'.':'hallway','#':'concrete','+':'shutter','@':'you',X:'hunter','?':'find'};
 const seed=()=>1+random(16777215);
 const glyph=(v,q)=>v==='@'?arrows[q.face]:icons[v];
 const heading=q=>Y.names[q.name]+'站';
 const format=t=>Math.floor(t/60)+' 分 '+pad(Math.floor(t%60))+' 秒';
 const phrase=q=>{
  const parts=['月台','灯塔','雨伞','旧钟','西风','雾笛','夜航','纸船','白鸽'];
  return parts[q.seed%parts.length]+' · '+('0000'+(q.seed*73+q.name*9)%10000).slice(-4);
 };
 const about=q=>[q.hunt?'追猎':'慢巡',q.level+3+' 人',q.quota+' 名伪人',P.rules[q.level]].join(' · ');
 const localBest=q=>log.records.find(entry=>entry.code===Y.encode(q));
 let plan,slot,brush='#',stroke=null,back=[],next=[],offerMap,review;
 function board(q,edit=false){
  const w=q.map[0].length,h=q.map.length,tag=edit?'button':'span';
  const cells=[...q.map.join('')].map((v,k)=>{
   const fixed=k<w||k>=(h-1)*w||k%w===0||k%w===w-1;
   return '<'+tag+' class="sq '+(classes[v]||'commuter')+'" '+
    (edit?'data-pos="'+k+'" aria-label="'+(Math.floor(k/w)+1)+' 行 '+(k%w+1)+' 列 '+Y.labels[v]+'" '+(fixed?'disabled':''):'')+'>'+glyph(v,q)+'</'+tag+'>';
  });
  return '<div class="drawing'+(edit?' editing':'')+'" style="--wide:'+w+'" '+(edit?'id="draftArea"':'aria-hidden="true"')+'>'+cells.join('')+'</div>';
 }
 function savedRun(){
  const data=load('yard-run');
  return data&&Y.check(data.plan).ok?data:null;
 }
 function hub(){
  const run=savedRun();
  const drawers=[0,1,2].map(i=>{
   const saved=Y.shape(files[i])?files[i]:null,q=saved||Y.draft(i);
   const [w,h]=Y.dims(i);
   return btn('draft:'+i,'<span class="tag">'+(i+3)+' 位乘客　/　'+w+'×'+h+'</span>'+board(q)+
    '<b>'+(saved?heading(saved):['新建小站','新建中站','新建大站'][i])+'</b><small>'+(saved?'继续编辑':'从样板开始')+'　·　'+P.rules[i]+'</small>');
  });
  page('yard','夜巡图纸室','<div class="bar"><h2>夜巡图纸室</h2>'+btn('patrol','回到夜巡')+'</div>'+
   '<p>为朋友设计一座车站。三张图纸独立保存，每种尺寸一张。分享时只带地图和出题设置，自己的巡查记录留在本机。</p>'+
   '<div class="actions">'+btn('yardInput','输入好友关卡码','on')+btn('yardRandom','随机挑战')+btn('yardTheatre','精选 · 旧戏院')+
   (run?btn('yardContinue',(run.state==='walking'?'继续挑战 · ':'上次结果 · ')+heading(run.plan),'hot'):'')+'</div>'+
   '<div class="drawers">'+drawers.join('')+'</div>'+
   '<div class="bar"><small>自建关卡通过 '+log.count+' 次　·　完美 '+log.perfect+' 次</small>'+btn('yardHelp','图纸说明')+'</div>');
 }
 function help(){
  popup('设计自己的夜巡','<p>选择地砖、墙或卷帘门后在图上涂画。选择起点、乘客、手记或提灯人，再点目的地即可移动。移到另一名角色身上会交换位置。外墙固定。</p>'+
   '<p>起点要留出一步。现实中须能走到每名乘客旁边，所有通道在底片里必须连通。卷帘门只能在底片里通过，适合藏手记或开近路。</p>'+
   '<p>修改图纸会自动保存。分享时生成的是此刻的快照，之后编辑不会影响已发出的关卡。玩家可从相同车次拿到相同的车票与乘客。点击「换一批票」改变身份和证据。</p>'+
   '<p>三种尺寸各有一份草稿。自建挑战与主线独立，保留最近的一局。提交正确、拿到手记且没有失误或提示，记为完美。只有追猎模式会按时间扣分。</p>');
 }
 function open(i){
  slot=i;plan=Y.shape(files[i])?files[i]:Y.draft(i,seed());
  back=[];next=[];stroke=null;brush='#';save();draw();
 }
 function options(key,list,first=0){
  return '<select data-setting="'+key+'">'+list.map((t,i)=>'<option value="'+(i+first)+'" '+(Number(plan[key])===i+first?'selected':'')+'>'+t+'</option>').join('')+'</select>';
 }
 function draw(scroll=true){
  const toolsHtml=tools.slice(0,9+slot).map(v=>'<button data-brush="'+v+'" aria-pressed="'+(brush===v)+'" class="'+(brush===v?'on':'')+'"><i class="sq '+(classes[v]||'commuter')+'">'+glyph(v,plan)+'</i>'+Y.labels[v]+'</button>').join('');
  page('draft','夜巡图纸室','<div class="bar"><div><div class="tag">图纸 '+pad(slot+1)+'　/　真票'+P.rules[slot]+'</div><h2>布置站厅</h2></div>'+btn('yard','收起图纸')+'</div>'+
   '<div class="plotter"><section>'+board(plan,true)+
   '<div id="planInfo" role="status"></div><div class="pDocs">'+btn('rewindDraft','撤销')+btn('redoDraft','重做')+btn('remixDraft','随机布局')+btn('yardHelp','说明')+'</div></section>'+
   '<section><div class="brushes" id="brushes">'+toolsHtml+'</div><p id="toolInfo"></p>'+
   '<div class="ySettings"><label>站名'+options('name',Y.names)+'</label><label>规则'+options('hunt',['慢巡','追猎'])+'</label>'+
   '<label>伪人数'+options('quota',['一名','两名'],1)+'</label><label>入口朝向'+options('face',['北 ↑','东 →','南 ↓','西 ←'])+'</label></div>'+
   '<div class="actions">'+btn('rerollDraft','换一批票')+btn('previewDraft','试玩')+btn('shareDraft','生成链接','hot')+'</div>'+
   '<small id="yStatus"></small></section></div>',scroll);
  connect();sync();
 }
 function remember(before){
  if(before===plan)return;
  back.push(before);if(back.length>50)back.shift();
  next=[];save();
 }
 function save(){files[slot]=plan;write(name,files)}
 function sync(){
  const valid=Y.check(plan);
  const w=plan.map[0].length,tiles=plan.map.join('');
  const bad=new Set(valid.cells);
  const grid=$('draftArea');
  for(let k=0;k<tiles.length;k++){
   const v=tiles[k],el=grid.children[k];
   const cls='sq '+(classes[v]||'commuter')+(bad.has(k)?' blocked':'');
   if(el.className!==cls)el.className=cls;
   if(el.textContent!==glyph(v,plan))el.textContent=glyph(v,plan);
   el.setAttribute('aria-label',(Math.floor(k/w)+1)+' 行 '+(k%w+1)+' 列 '+Y.labels[v]);
  }
  $('planInfo').className=valid.ok?'good':'bad';
  $('planInfo').textContent=valid.message;
  $('toolInfo').textContent='已选'+Y.labels[brush]+'。'+('.#+'.includes(brush)?'在格子上点按或拖动涂画。':'点击一个位置进行移动或交换。');
  for(const el of $('brushes').children){
   const on=el.dataset.brush===brush;
   el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));
   el.firstElementChild.textContent=glyph(el.dataset.brush,plan);
  }
  $('yStatus').textContent='车次 '+plan.seed+'　·　'+(files[slot]?'本机草稿':'样板图纸');
  for(const [cmd,off] of [['rewindDraft',!back.length],['redoDraft',!next.length],['previewDraft',!valid.ok],['shareDraft',!valid.ok]]){
   stage.querySelector('[data-do="'+cmd+'"]').disabled=off;
  }
 }
 function apply(k){
  const n=Y.paint(plan,k,brush);
  if(n!==plan){plan=n;sync()}
 }
 function connect(){
  const grid=$('draftArea');
  $('brushes').onclick=e=>{
   const tool=e.target.closest('[data-brush]');
   if(tool){brush=tool.dataset.brush;sync()}
  };
  stage.querySelectorAll('[data-setting]').forEach(el=>{
   el.onchange=()=>{
    const key=el.dataset.setting,before=plan;
    plan={...plan,[key]:key==='hunt'?!!Number(el.value):Number(el.value)};
    remember(before);sync();
   };
  });
  grid.onpointerdown=e=>{
   const el=e.target.closest('[data-pos]');
   if(!el||stroke||e.button!==0||el.disabled)return;
   e.preventDefault();
   grid.setPointerCapture(e.pointerId);
   stroke={id:e.pointerId,before:plan,k:+el.dataset.pos};
   apply(stroke.k);
  };
  grid.onpointermove=e=>{
   if(e.pointerId!==stroke?.id||!'.#+'.includes(brush))return;
   const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pos]');
   if(!el||el.disabled)return;
   const w=plan.map[0].length,k=+el.dataset.pos,old=stroke.k;
   const dx=k%w-old%w,dy=Math.floor(k/w)-Math.floor(old/w);
   const count=Math.max(Math.abs(dx),Math.abs(dy));if(!count)return;
   for(let t=1;t<=count;t++){
    plan=Y.paint(plan,old+Math.round(dx*t/count)+w*Math.round(dy*t/count),brush);
   }
   stroke.k=k;sync();
  };
  grid.onlostpointercapture=e=>{
   if(e.pointerId!==stroke?.id)return;
   remember(stroke.before);stroke=null;sync();
  };
  grid.oncontextmenu=e=>e.preventDefault();
  grid.onclick=e=>{
   const el=e.target.closest('[data-pos]');
   if(el&&!e.detail){const prev=plan;apply(+el.dataset.pos);remember(prev);sync()}
  };
  grid.onkeydown=e=>{
   const width=plan.map[0].length;
   const d={ArrowDown:width,ArrowUp:-width,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(!d)return;
   e.preventDefault();grid.children[+e.target.dataset.pos+d]?.focus();
  };
 }
 function undo(forward){
  const src=forward?next:back,dest=forward?back:next;
  if(!src.length)return;
  dest.push(plan);plan=src.pop();save();draw(false);
 }
 function replace(remix){
  const prev=plan;
  plan={...plan,seed:seed()};
  if(remix)plan=Y.remix(plan);
  remember(prev);sync();
 }
 function challenge(q){
  const previous=savedRun();
  const other=previous?.state==='walking'&&Y.encode(previous.plan)!==Y.encode(q);
  const same=previous?.state==='walking'&&!other;
  const buttons=[['返回']];
  if(same)buttons.push(['接着玩',()=>NightPatrol.revisit(previous)]);
  buttons.push([same?'重开挑战':'出发',()=>NightPatrol.custom(q),'hot']);
  popup(heading(q)+' · '+(q.hunt?'追猎':'慢巡'),'<p>'+about(q)+'</p>'+
   '<div class="guide">走近每位乘客，两面各拍一次，正常车票的孔位应'+P.rules[q.level]+'。打开相册标出 '+q.quota+' 位伪人。问号处藏着出站暗号。</div>'+
   (q.hunt?'<p class="bad">底片里会有人追你。信号只有三格，切回现实可避开他。</p>':'')+
   (other?'<p class="gold">开始后将替换上一局自建挑战，主线和图纸都保留。</p>':''),buttons);
 }
 function present(q){
  offerMap=q;
  const best=localBest(q);
  page('challenge','好友挑战','<div class="bar"><h2>来自雾港的邀请</h2>'+btn('yard','图纸室')+'</div>'+
   '<div class="plotter invitation"><section>'+board(q)+'</section><section><div class="tag">车次 '+q.seed+'</div><h2>'+heading(q)+'</h2>'+
   '<p>'+about(q)+'</p><div class="guide">数字是乘客，箭头是入口。沿着相机里的道路调查，带回手记上的暗号。'+(q.hunt?'小心红色的追兵。':'')+'</div>'+
   (best?'<p>本机最高 '+best.score+' 分　·　'+format(best.time)+'</p>':'')+
   '<div class="actions">'+btn('offerSave','存为草稿')+btn('offerShare','复制邀请')+btn('offerPlay','挑战','hot')+'</div></section></div>');
 }
 function put(q){
  const commit=()=>{
   files[q.level]=q;write(name,files);open(q.level);
  };
  if(!files[q.level])return commit();
  popup('替换这张图纸？','<p>这会替换第 '+(q.level+1)+' 格的草稿。已经分享的旧链接和另两张图纸不受影响。</p>',[['取消'],['替换并编辑',commit,'hot']]);
 }
 function read(){
  popup('接收图纸','<p>输入关卡码，或粘贴朋友发来的完整挑战链接。</p>'+
    '<textarea id="blueprintCode" aria-label="关卡码或链接" maxlength="680" rows="4" spellcheck="false"></textarea>',
    [['取消'],['查看挑战',()=>{
      const str=$('blueprintCode').value.trim();
      const code=str.includes('#yard=')?str.split('#yard=').at(-1):str;
      const q=Y.decode(code);
      if(q)present(q);else invalid();
    },'hot']]);
 }
 function invalid(){
  popup('无法读取图纸','<p>请检查关卡码是否完整。地图必须有封闭的外墙，每位乘客和手记都要能到达。</p>',[['前往图纸室',hub],['重新输入',read]]);
 }
 function share(q){
  const code=Y.encode(q);
  const url=new URL(location.protocol==='file:'?'https://passivez.github.io/ZHOU/last-train/':location.href);
  url.search='';url.hash='yard='+code;
  function copy(id){
   return async()=>{
    const field=$(id);
    try{await navigator.clipboard.writeText(field.value);notify(id==='yLink'?'邀请链接已复制':'关卡码已复制')}
    catch{show();$(id).focus();$(id).select()}
   };
  }
  function show(){
   popup('邀请朋友来'+heading(q),'<p>'+about(q)+'</p><label>链接<textarea id="yLink" rows="3" readonly></textarea></label><label>关卡码<textarea id="yCode" rows="2" readonly></textarea></label><p>朋友点链接即可挑战。也可以在图纸室输入关卡码。不会自动发送。</p>',
    [['关闭'],['复制关卡码',copy('yCode')],['复制链接',copy('yLink'),'hot']]);
   $('yCode').value=code;$('yLink').value=url.href;
  }
  show();
 }
 function record(g){
  const score=Math.max(0,1000+(g.hunt?400-Math.floor(g.elapsed):0)+(g.memo?200:0)+g.level*150-150*g.mistakes-Number(g.helped)*250);
  g.points=score;log.count++;
  if(!g.helped&&!g.mistakes&&g.memo)log.perfect++;
  const code=Y.encode(g.plan),old=localBest(g.plan);
  const best=(!old||old.score<score||old.score===score&&old.time>g.elapsed)?{code,score,time:g.elapsed}:old;
  log.records=[best,...log.records.filter(r=>r.code!==code)].slice(0,30);
  write('yard-log',log);
 }
 function finish(g,b){
  review=g.plan;
  const failed=g.state==='failed',best=localBest(review);
  page('customEnd','好友挑战','<div class="tag">'+heading(review)+'　/　'+g.seed+'</div><h2>'+(failed?'夜巡中断':'识破伪人 · '+g.points+' 分')+'</h2>'+
   '<div class="plotter invitation"><section>'+board(review)+'</section><section>'+
   '<div class="guide">伪人是 '+b.odd.map(i=>(i+1)+' 号').join('、')+'。'+(g.memo?'取回的暗号为「'+phrase(review)+'」。':'问号处仍有手记。')+'</div>'+
   '<p>用时 '+format(g.elapsed)+'　·　失误 '+g.mistakes+' 次　·　'+(g.helped?'使用过提示':'未用提示')+'</p>'+
   (best?'<p>本图本机最高 '+best.score+' 分</p>':'')+
   '<div class="actions">'+btn('yard','图纸室')+btn('againMap','重新挑战')+btn('sendMap','邀请好友','hot')+'</div></section></div>');
 }
 function enter(){
  const hash=location.hash;
  if(hash==='#yard')return hub();
  if(hash==='#theatre')return present(Y.theatre);
  if(!hash.startsWith('#yard='))return;
  const plan=Y.decode(hash.slice(6));
  if(!plan){hub();invalid()}else present(plan);
 }
 Object.assign(actions,{yard:hub,yardTheatre:()=>present(Y.theatre),draft:open,yardHelp:help,rewindDraft:()=>undo(false),redoDraft:()=>undo(true),
  shareDraft:()=>share(plan),previewDraft:()=>challenge(plan),rerollDraft:()=>replace(false),remixDraft:()=>replace(true),
  yardInput:read,yardContinue:()=>NightPatrol.revisit(savedRun()),
  offerSave:()=>put(offerMap),offerShare:()=>share(offerMap),offerPlay:()=>challenge(offerMap),
  againMap:()=>challenge(review),sendMap:()=>share(review),
  yardRandom(){const q=Y.draft(random(3),seed());q.hunt=!!random(2);q.name=random(Y.names.length);present(Y.remix(q))}
 });
 window.addEventListener('hashchange',()=>{
  const hash=location.hash;
  if(sheet.open)sheet.close();
  if(hash==='#patrol')actions.patrol();
  else if(hash==='#expert')actions.casebook();
  else if(hash==='#files')actions.archive();
  else if(hash==='#medals')actions.medals();
  else if(hash==='#covers')actions.covers();
  else if(hash==='')home();
  else enter();
 });
 if(location.hash==='#files')actions.archive();
 else enter();
 return {hub,record,finish,phrase};
})();
