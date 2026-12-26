'use strict';
const Party=(()=>{
 // This party is deliberately local. No names, secret cards or ballots leave this page.
 const packs=[
  ['随身物品','折叠伞','保温杯','旧手表','耳机','红围巾','旅行箱','学生证','打火机','口琴','纸扇','胶片相机','钱包','手电筒','旧钥匙','发夹','地图'],
  ['深夜场所','候车室','售票厅','天桥','地下隧道','换乘通道','失物处','检票口','列车驾驶室','卧铺车厢','货场','小卖部','站台','公交站','报刊亭','停车场','行李寄存柜'],
  ['旅途声音','列车鸣笛','雨声','车轮声','脚步声','开门声','手机铃声','打呼噜','广播','猫叫','敲窗声','钟摆声','汽笛声','拉链声','键盘声','收音机杂音','硬币落地'],
  ['夜宵摊','烤红薯','茶叶蛋','泡面','火腿肠','关东煮','奶茶','烤玉米','糯米鸡','小笼包','鸡蛋饼','烤串','冰糖葫芦','酸辣粉','豆浆','馄饨','凉皮'],
  ['奇怪的职业','司机','检票员','修表匠','护士','侦探','园丁','魔术师','摄影师','演员','邮递员','气象员','电工','调香师','裁缝','木匠','图书管理员'],
  ['不祥的征兆','空白车票','倒走的钟','没有影子','断线电话','会动的照片','红色脚印','镜中人','黑色眼泪','多出的手指','无脸乘客','无人驾驶','消失的站台','自言自语的广播','反向落雨','永不熄灭的灯','重复的隧道']
 ];
 let config={n:5,pack:-1,anonymous:false,names:[]},g=null;
 const safe=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const player=i=>pad(i+1)+' · '+safe(g.names[i]);
 const ids=n=>Array.from({length:n},(_,i)=>i);
 function party(){
   if(g&&g.state!=='done')return curtain();
   setup();
 }
 function readNames(){
   document.querySelectorAll('.names input').forEach((el,i)=>config.names[i]=el.value.trim());
 }
 function setup(){
   page('party','谁没车票',`<div class="bar"><h2>把手机传给下一位</h2>${railButton('partyRules','规则')}</div>
   <p>围坐一圈。每人看一次自己的身份牌，用一句话描述车票上的暗号。只有伪人不知道暗号，要靠听别人说话混过去。</p>
   <div class="tag">人数</div><div class="tabs">${ids(6).map(i=>railButton('partySize:'+(i+3),i+3,config.n===i+3?'on':'')).join('')}</div>
   <div class="names">${ids(config.n).map(i=>'<label>'+number(i)+'<input maxlength="10" autocomplete="off" placeholder="乘客 '+number(i)+'" value="'+safe(config.names[i]||'')+'"></label>').join('')}</div>
   <div class="tag">车票主题</div><div class="tabs">${['随机',...packs.map(p=>p[0])].map((s,i)=>railButton('partyPack:'+(i-1),s,config.pack===i-1?'on':'')).join('')}</div>
   <div class="tag">难度</div><div class="tabs">${railButton('partyStyle:0','明示主题',config.anonymous?'':'on')}${railButton('partyStyle:1','主题保密',config.anonymous?'on':'')}</div>
   <div class="actions">${railButton('home','返回车站')}${railButton('deal','开始发票','hot')}</div>
   <p>只需一台设备。信息仅在当前页面内使用，刷新会结束牌局。昵称可不填。</p>`);
 }
 function deal(){
   readNames();
   const n=config.n,pack=config.pack<0?pick(packs):packs[config.pack];
   const first=shuffled(ids(n)),words=shuffled(pack.slice(1)).slice(0,6);
   g={n,names:ids(n).map(i=>config.names[i]||'乘客'),topic:pack[0],spy:random(n),words,word:pick(words),state:'card',i:0,order:first,votes:[],allowed:ids(n),round:1,turn:0};
   curtain();
 }
 function curtain(){
   if(g.state==='talk')return debate();
   if(g.state==='runoff')return tie();
   if(g.state==='guess')return guess();
   if(g.state==='done')return verdict();
   page('party','谁没车票',`<section class="passcard"><div class="tag">${g.state==='card'?'秘密验票':'无记名投票'}　/　${g.i+1} · ${g.n}</div>
   <h2>请交给 ${player(g.i)}</h2><p>确认旁边没人偷看后，点下方按钮。</p>
   ${railButton('uncover',g.state==='card'?'查看我的票':'查看候选人','hot')}</section>
   <div class="actions">${railButton('partyRules','规则')}${railButton('fold','结束本局')}</div>`);
 }
 function uncover(){
   if(g.state==='vote'){
    page('secret','投票',`<h2>${player(g.i)} 的选择</h2><p>谁是伪人？选中后需确认。不能投给自己。</p><div class="ballot">${g.allowed.filter(i=>i!==g.i).map(i=>railButton('ballot:'+i,player(i))).join('')}</div><div class="actions">${railButton('hideCard','遮住屏幕')}</div>`);
    return;
   }
   const spy=g.i===g.spy;
   page('secret','私人车票',`<div class="passcard"><div class="tag">${player(g.i)}</div><div class="paper"><small>K731 · ${config.anonymous?'主题保密':g.topic}</small>
    <h2>${spy?'你是伪人':g.word}</h2>
    <div>${spy?'你没有车票。听其他人描述，猜到暗号，藏好身份。':'你是乘客。记住暗号，发言时不能直接念出它。'}</div></div>
    ${railButton('nextCard','我记住了，隐藏并传递','hot')}</div>`);
 }
 function nextCard(){
   g.i++;
   if(g.i===g.n){g.i=0;g.state='talk'}
   curtain();
 }
 function debate(){
   const i=g.order[g.turn],last=g.turn===g.n-1;
   page('party','公开讨论',`<div class="passcard"><div class="tag">第 ${g.round} 轮　/　${g.turn+1} · ${g.n}</div>
   <h2>${player(i)} 发言</h2><p>${g.round===1?'描述一项特征。禁止直接说暗号、谐音或拆字，也不能重复之前的描述。':'请补充一条新线索，或者解释你怀疑谁。'}</p>
   ${railButton('nextSpeaker',last?'开始秘密投票':'下一位 →','hot')}
   ${last&&g.round===1?railButton('moreTalk','再讨论一轮'):''}</div><div class="actions">${railButton('partyRules','规则')}${railButton('fold','结束本局')}</div>`);
 }
 function nextSpeaker(){
   if(++g.turn===g.n){g.i=0;g.state='vote'}
   curtain();
 }
 function ballot(i){
   popup('投给 '+player(i)+'？','<p>确认后不可更改。</p>',[['取消'],['投票',()=>{
    g.votes.push(i);
    if(++g.i===g.n)tally();else curtain();
   },'hot']]);
 }
 function tally(){
   const count=ids(g.n).map(i=>g.votes.filter(v=>i===v).length);
   const top=Math.max(...count),who=ids(g.n).filter(i=>count[i]===top);
   g.count=count;
   if(who.length>1){
     if(g.revote){g.reason='复投再次平票，伪人趁乱下车。';g.winner='伪人';return verdict()}
     g.allowed=who;g.state='runoff';return tie();
   }
   if(who[0]!==g.spy){
     g.reason=player(who[0])+' 被误认，伪人带着车票溜走了。';g.winner='伪人';return verdict();
   }
   g.state='guess';guess();
 }
 function tie(){
   page('party','平票复投','<div class="passcard"><h2>最高票相同</h2><p>'+g.allowed.map(player).join('、')+' 各有 '+Math.max(...g.count)+' 票。请他们各自辩解一句，全员再投一次。再次平票则伪人胜。</p>'+railButton('revote','重新投票','hot')+'</div>');
 }
 function guess(){
   page('party','最后机会','<div class="passcard"><div class="tag">身份暴露</div><h2>伪人 '+player(g.spy)+'</h2><p>现在只有伪人可以看屏幕。请从六个暗号中选出其他人的车票内容，猜对则翻盘。</p>'+railButton('showGuess','交给伪人查看','hot')+'</div>');
 }
 function showGuess(){
   page('secret','反猜','<h2>哪一个是暗号？</h2><p>只有一次机会。</p><div class="ballot">'+g.words.map((s,i)=>railButton('attempt:'+i,s)).join('')+'</div>');
 }
 function attempt(i){
   const correct=g.words[i]===g.word;
   g.winner=correct?'伪人':'乘客';g.reason='伪人猜了「'+g.words[i]+'」，'+(correct?'成功反败为胜。':'没能猜出真正的暗号。');verdict();
 }
 function verdict(){
   g.state='done';write('party-finished',true);
   page('partyEnd','谁没车票','<div class="tag">车票主题 · '+g.topic+'</div><h2>'+g.winner+'获胜</h2><img class="panorama" src="'+(g.winner==='乘客'?'dawn':'night')+'.webp"><div class="guide">车票暗号　<strong>'+g.word+'</strong><br>伪人　'+player(g.spy)+'<br>'+g.reason+'</div>'+
   ids(g.n).map(i=>'<div class="row">'+player(i)+'<span>'+g.count[i]+' 票</span></div>').join('')+'<div class="actions">'+railButton('home','返回车站')+railButton('party','更改设置')+railButton('deal','原班人马再来','hot')+'</div>');
 }
 function protect(){
   if(screen==='secret'&&g){
    if(sheet.open)sheet.close();
    curtain();
   }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)protect()});
 window.addEventListener('blur',protect);
 window.addEventListener('pagehide',protect);
 Object.assign(actions,{party,deal,uncover,nextCard,nextSpeaker,ballot,hideCard:curtain,showGuess,attempt,
  partySize(n){readNames();config.n=n;setup()},
  partyPack(i){readNames();config.pack=i;setup()},
  partyStyle(i){readNames();config.anonymous=!!i;setup()},
  moreTalk(){g.turn=0;g.round=2;g.order.reverse();debate()},
  revote(){g.revote=true;g.i=0;g.votes=[];g.state='vote';curtain()},
  fold(){popup('结束本局？','<p>身份和投票全部作废。</p>',[['取消'],['结束',()=>{g=null;setup()},'hot']])},
  partyRules(){popup('同机聚会规则','<p>全部玩家共用一台设备，面对面口头讨论。身份牌中只有一名伪人，其他人看到相同暗号。</p><p>按随机顺序发言。不能说出暗号、谐音或拆字。可追加一轮逆序发言。</p><p>每人秘密投一票，不能投自己。平票时让候选人解释，所有人复投，仍平票则伪人胜。若伪人得票最多，必须从六个暗号中猜对才能翻盘。</p>')}
 });
})();
