'use strict';
(()=>{
 const D=Deck,btn=railButton;
 const codes=m=>D.people(m).map(number).join(' · ');
 const cardName=id=>D.cards[id][0];
 const stats=()=>load('cards-best',{score:0,wins:0});
 const levelName=i=>'第 '+(i+1)+' 站　'+D.stops[i];
 const total=()=>run.history.reduce((sum,h)=>sum+h.score,0);
 let run,index=-1,focusMask=0,selectedLog=-1,tip='';
 function save(){
  const {secret,...board}=run.board;
  write('cards',{...run,board});
 }
 function loadRun(){
  const old=load('cards');
  if(!old||old.version!==1||!D.stops[old.level])return null;
  try{
   // The hidden answer is reproducible, even after permanent card upgrades.
   old.board.secret=D.deal(old.seed,old.level,old.deck).secret;
   if(!D.possible(old.board).includes(old.board.secret))return null;
   return old;
  }catch{return null}
 }
 function resetFocus(){
  index=-1;focusMask=0;selectedLog=-1;tip='';
 }
 function start(){
  run={version:1,seed:random(1000000000),deck:D.starter.slice(),life:3,level:0,history:[]};
  deal();
 }
 function deal(){
  resetFocus();
  Object.assign(run,{board:D.deal(run.seed,run.level,run.deck),phase:'play',marks:0,hints:[],errors:0,emergency:false});
  save();show(true);
 }
 function open(){
  run=loadRun();resetFocus();
  if(!run)return start();
  if(run.phase==='reward')return reward();
  if(run.phase==='end')return end();
  show(true);
 }
 function newGame(){
  popup('重新发牌？','<p>当前五站调查的进度会清空。历史最高分保留。</p>',[['继续本局'],['重新开始',start,'hot']]);
 }
 function help(){
  popup('暗格牌局 · 调查规则',
   '<p><strong>九人一局，连过五站。</strong>先读闸机记录。例如“01 · 04 · 07　伪人 1”表示三人里恰好有一名伪人。</p>'+
   '<p>点一张手牌，再点头像选择范围。浅绿框是本次取证对象。按「出牌」会消耗这张牌，得到准确的人数。每到新站补满手牌。</p>'+
   '<p>后四站会换座。<strong>编号跟人走</strong>，红色标记与旧证据始终对应原来的人。点记录可在新座位上回看范围。</p>'+
   '<p>切到「标记」点选伪人，再确认隔离。每次误判扣一张车票，耗尽则下车。每站可消耗一张车票紧急换取一张临时电台，至少保留一张车票。</p>'+
   '<p>建议只依据已知人数和移座后的布局，帮你挑选下一张牌。每轮首次查看扣 5 分，不会替你作答。每张剩余手牌加 10 分，误判扣 20 分，应急扣 15 分。</p>',
   [['重新发牌',newGame],['明白了',null,'hot']]);
 }
 function card(type,i){
  const [name,range]=D.cards[type];
  const art='<i aria-hidden="true" style="background-position:'+type%3*50+'% '+Math.floor(type/3)*100+'%"></i>';
  return '<button data-do="cardPick:'+i+'" aria-pressed="'+(index===i)+'" class="deckCard">'+art+'<b>'+name+'</b><small>'+range+'</small></button>';
 }
 function portrait(id){
  const face=run.board.faces[id],bit=D.bits[id];
  const marked=Boolean(run.marks&bit),target=Boolean(focusMask&bit);
  const label=number(id)+(marked?' ×':'');
  const cls=(marked?'mark ':'')+(target?'scope ':'');
  return frame(Math.floor(face/5),face%5,false,label,'cardSeat:'+id,cls).replace('<button ','<button aria-label="乘客 '+number(id)+(marked?' 已标记':'')+(target?' 已框选':'')+'" aria-pressed="'+(index<0?marked:target)+'" ');
 }
 function record(r,i){
  const name=r.type===-1?'闸机':cardName(r.type);
  return btn('cardLog:'+i,'<small>'+name+'</small><b>'+codes(r.mask)+'</b><span>伪人 <strong>'+r.n+'</strong></span>','deckRecord'+(i===selectedLog?' on':''));
 }
 function upcoming(b){
  const next=D.shiftTurns[run.level].find(t=>t>b.turn);
  if(!next)return '本轮座位固定';
  return '再出 '+(next-b.turn)+' 张 · '+D.changes[b.shifts[next]][0];
 }
 function show(scroll=false){
  const b=run.board,id=b.hand[index],active=index!==-1;
  const count=D.possible(b).length,marked=D.pop[run.marks],ready=active&&D.choices(id,b.order).includes(focusMask);
  const advice=tip||(selectedLog>=0?'浅绿框标出记录中的乘客。编号跟人走。':
    active?D.cards[id][2]:!b.turn?'先读闸机记录，选一张牌，再点头像取证。':'点头像标记伪人，或再选一张牌取证。');
  const shift=b.shifts[b.turn];
  const moved=shift===undefined?'':'<div class="deckMove">刚刚换座 · '+D.changes[shift][0]+'，编号跟人走</div>';
  const prior=stage.querySelector('.deckHand')?.scrollLeft||0;
  const types=[...new Set(b.hand)];
  const hand=types.map(t=>{
   const first=b.hand.indexOf(t);
   const amount=b.hand.filter(item=>item===t).length;
   const tile=card(t,b.hand[index]===t?index:first);
   return amount===1?tile:tile.replace('</button>','<em>×'+amount+'</em></button>');
  }).join('')||'<p>手牌已用完，可根据记录隔离或用车票换电台。</p>';
  const ledger=b.records.map(record).reverse().join('');
  const route=D.stops.map((stop,i)=>'<span class="'+(i===run.level?'current':i<run.level?'passed':'')+'">'+stop+'</span>').join('');
  const recommended=run.hints.includes(b.turn);
  page('cards','暗格牌局',
    '<div class="deckShell"><div class="bar"><div><div class="tag">暗格牌局　/　0'+(run.level+1)+' · 05</div><h2>'+D.stops[run.level]+'</h2></div>'+
    '<div class="deckScore"><span>车票 <strong>× '+run.life+'</strong></span><span>得分 '+total()+'</span>'+btn('cardHelp','规则')+'</div></div>'+
    '<div class="deckStops">'+route+'</div><div class="deckLayout"><section>'+
    '<div class="deckCap"><b>伪人 '+b.quota+' 名</b><span>'+upcoming(b)+'</span></div>'+
    '<div class="deckBoard">'+b.order.map(portrait).join('')+'</div>'+
    '<div class="deckControl">'+btn('cardMark',(active||selectedLog>=0?'切回标记':'标记')+' '+marked+' / '+b.quota,active||selectedLog>=0?'':'on')+
    btn('cardSubmit','确认隔离','hot',marked!==b.quota)+'</div>'+moved+'</section>'+
    '<section class="deckDesk"><div class="deckCap"><b>调查手牌 · '+b.hand.length+'</b>'+
    '<span>'+btn('cardSOS','应急电台','',run.emergency||run.life<2)+'</span></div>'+
    '<div class="deckHand'+(types.length===6?' six':'')+'">'+hand+'</div>'+
    '<div class="deckTip" role="status">'+advice+(focusMask?'<br><strong>选中 '+codes(focusMask)+'</strong>':'')+'</div>'+
    '<div class="deckControl">'+btn('cardSuggest',recommended?'重看建议':'出牌建议 −5','',!b.hand.length||count===1)+
    btn('cardPlay','出牌'+(active?' · '+cardName(id):''),'on',!ready)+'</div>'+
    '<div class="deckCap deckCount"><b>取证记录</b><span>还剩 <strong>'+count+'</strong> 种名单</span></div>'+
    '<div class="deckLogs">'+ledger+'</div>'+
    '<p class="deckNote">点记录回看范围。只有出牌与隔离会改变候选数量。</p></section></div></div>',scroll);
  const strip=stage.querySelector('.deckHand');
  strip.scrollLeft=prior;
  const el=strip.querySelector('[aria-pressed=true]');
  if(el)strip.scrollLeft=Math.max(0,el.offsetLeft-(strip.clientWidth-el.clientWidth)/2);
 }
 function choose(i){
  if(!D.cards[run.board.hand[i]])return;
  const toggle=index===i;
  resetFocus();
  if(!toggle)index=i;
  show();
 }
 function actor(id){
  const b=run.board,bit=D.bits[id];
  if(!bit)return;
  if(index<0){
   resetFocus();
   if(!(run.marks&bit)&&D.pop[run.marks]>=b.quota)return notify('名单已满，先点红色编号撤销一个标记');
   run.marks^=bit;save();
  }else{
   const type=b.hand[index];
   const mask=D.target(type,b.order,id,focusMask);
   if(!mask&&(type===3||type===4))return notify('请点九宫格的四个角之一');
   focusMask=mask;tip='';
  }
  show();
 }
 function log(i){
  const rec=run.board.records[i],same=selectedLog===i;
  resetFocus();
  if(!same&&rec){selectedLog=i;focusMask=rec.mask}
  show();
 }
 function play(){
  if(index<0)return;
  const next=D.play(run.board,index,focusMask);
  if(!next)return;
  run.board=next;resetFocus();save();
  const r=next.records.at(-1);
  tip=cardName(r.type)+'读数　'+codes(r.mask)+' 中有 '+r.n+' 名伪人。';
  if(next.shifts[next.turn]!==undefined)Soundscape.effect('shutter',.4);
  show();
 }
 function suggest(){
  const b=run.board,hint=D.suggest(b);
  if(!hint)return notify('剩余手牌无法再缩小范围，可考虑应急电台');
  if(!run.hints.includes(b.turn)){run.hints.push(b.turn);save()}
  resetFocus();index=hint.index;focusMask=hint.mask;
  tip='建议用「'+cardName(hint.type)+'」。不论读数如何，最多还剩 '+hint.worst+' 种名单。';
  show();
 }
 function emergency(){
  if(run.emergency||run.life<2)return;
  popup('换取应急电台？','<p>交出 1 张车票，本站扣 15 分。换来的电台可以任选 2 到 4 人取证，只在本站有效。</p>',
   [['取消'],['换取电台',()=>{
     if(run.emergency||run.life<2)return;
     run.life--;run.emergency=true;run.board.hand.push(5);
     resetFocus();index=run.board.hand.length-1;save();show();
   },'hot']]);
 }
 function submit(){
  const b=run.board;
  if(D.pop[run.marks]!==b.quota||run.phase!=='play')return;
  if(b.excluded.includes(run.marks))return notify('这组名单已经排除');
  popup('隔离这组乘客？','<p>乘客编号　<strong>'+codes(run.marks)+'</strong></p><p>确认后若有漏放，将失去一张车票。现有 '+run.life+' 张。</p>',
   [['返回'],['确认隔离',verify,'hot']]);
 }
 function verify(){
  if(run.phase!=='play')return;
  const b=run.board;
  if(D.pop[run.marks]!==b.quota||b.excluded.includes(run.marks))return;
  if(run.marks!==b.secret){
   const error=D.against(b,run.marks);
   run.life--;run.errors++;b.excluded.push(run.marks);
   if(!run.life)return finish(false);
   const info=error?'记录显示 '+codes(error.mask)+' 中有 '+error.n+' 名伪人。你的名单在这里标了 '+D.pop[error.mask&run.marks]+' 名。':
    '现有证据允许这份名单，但仍有其他可能。请继续取证。';
   resetFocus();run.marks=0;save();show();
   popup('隔离有误','<p>'+info+'</p><p>已排除这份名单。还剩 <strong>'+run.life+'</strong> 张车票。</p>',[['重新调查']]);
   return;
  }
  const score=100+run.level*20+b.hand.length*10-run.hints.length*5-run.errors*20-Number(run.emergency)*15;
  run.history.push({score,turn:b.turn,hints:run.hints.length,errors:run.errors});
  if(run.level===4)return finish(true);
  run.phase='reward';save();reward();
 }
 function reward(){
  const gift=D.gift(run.seed,run.level),i=run.deck.findIndex(t=>t!==5);
  const item=(n,title,desc,off=false)=>btn('cardGift:'+n,'<b>'+title+'</b><small>'+desc+'</small>','',off);
  page('cardsReward','暗格牌局','<section class="deckBreak"><div class="tag">'+levelName(run.level)+'　·　+'+run.history.at(-1).score+' 分</div>'+
   '<h2>隔离成功</h2><p>找到 '+codes(run.board.secret)+'。下一站「'+D.stops[run.level+1]+'」有 '+D.quota[run.level+1]+' 名伪人。选择一项补给。</p>'+
   '<div class="deckGifts">'+item(0,'增加「'+cardName(gift)+'」','以后每站多一张'+D.cards[gift][1]+'调查牌。')+
   item(1,'改装为电台',i<0?'所有手牌均已改装。':'把「'+cardName(run.deck[i])+'」永久换成任选两至四人的电台。',i<0)+
   item(2,'补一张车票','当前 '+run.life+' / 4 张。可用于容错或紧急取证。',run.life>=4)+'</div></section>');
 }
 function take(n){
  if(run.phase!=='reward')return;
  if(n===0)run.deck.push(D.gift(run.seed,run.level));
  else if(n===1){
   const i=run.deck.findIndex(t=>t!==5);
   if(i<0)return;
   run.deck[i]=5;
  }else if(n===2&&run.life<4)run.life++;
  else return;
  run.level++;deal();
 }
 function finish(win){
  run.phase='end';run.win=win;
  const old=stats();
  const clean=!!old.clean||win&&run.history.every(h=>h.errors===0&&h.hints===0);
  write('cards-best',{score:Math.max(old.score,total()),wins:old.wins+Number(win),clean});
  save();end();
 }
 function end(){
  const top=stats();
  const title=run.win?'最后一张车票':'车票用尽';
  const summary=run.win?'列车驶过第五道闸门。你摊开手，最后一张车票的背面，九个座位都空了。':
    levelName(run.level)+' 的伪人是 '+codes(run.board.secret)+'。你的名单是 '+codes(run.marks)+'。';
  const rows=run.history.map((h,i)=>'<div class="deckReport"><b>'+D.stops[i]+'</b><small>出牌 '+h.turn+' · 建议 '+h.hints+' · 失误 '+h.errors+'</small><strong>+'+h.score+'</strong></div>').join('');
  page('cardsEnd','暗格牌局','<section class="deckBreak"><div class="tag">暗格牌局　/　通过 '+run.history.length+' 站</div><h2>'+title+' · '+total()+' 分</h2><p>'+summary+'</p>'+rows+
   '<p>最高 '+top.score+' 分　·　通关 '+top.wins+' 次</p><div class="actions">'+btn('home','返回车站')+btn('cardStart','再来一局','hot')+'</div></section>');
 }
 Object.assign(actions,{cards:open,cardStart:start,cardHelp:help,cardMark:()=>{resetFocus();show()},cardPick:choose,cardSeat:actor,cardLog:log,
   cardSuggest:suggest,cardPlay:play,cardSOS:emergency,cardSubmit:submit,cardGift:take});
 const enter=()=>{if(location.hash==='#cards')open()};
 window.addEventListener('hashchange',enter);enter();
})();
