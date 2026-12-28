'use strict';
const Cases=(()=>{
 const D=Deduction;
 const C=load('cases-v1',{games:{},ranks:{}});
 const save=()=>write('cases-v1',C);
 const names=['未定','人类','伪人'];
 const num=n=>pad(n+1);
 const entry=(i,stars)=>railButton('caseOpen:'+i,'<small>案卷 '+num(i)+'　·　'+(i<4?'入门':i<8?'进阶':'困难')+'</small><b>'+D.labels[i][0]+'</b><span>'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</span>');
 let id,g,b;
 function detect(){
  popup('选择推理模式','<div class="cgMode"></div>',[['返回']]);
  const choices=[
   ['经典三关','从计数到两层反证',()=>location.href='classic.html'],
   ['每日谜题','今天的三节车厢',()=>location.href='classic.html?daily=1'],
   ['值班日历','补题、复盘与连续天数',actions.calendar],
   ['同题挑战','用班次号邀请朋友',actions.cgDuel],
   ['夜班实训','六节短课与三场演练',actions.school],
   ['十二宗疑案','反向录音与分步提示',catalog],
   ['剪接室','录音错位，找回证词的主人',actions.splice],
   ['证词工坊','编写证词，分享手作题',actions.studio],
   ['工坊题匣','我的作品与挑战记录',actions.wsShelf]
  ];
  choices.forEach(([name,description,go])=>{
   const btn=document.createElement('button');
   btn.innerHTML='<b>'+name+'</b><small>'+description+'</small>';
   sheet.querySelector('.cgMode').append(btn);
   btn.onclick=()=>{sheet.close();go()};
  });
 }
 function catalog(){
  const total=Object.values(C.ranks).reduce((a,v)=>a+v,0);
  page('cases','专家推理','<div class="bar"><div><div class="tag">卷宗评级　'+total+' / 36</div><h2>十二宗疑案</h2></div><a href="classic.html">经典三关</a></div>'+
  '<p>点击乘客证词切换身份推测。每案只有一个解。独立完成得三颗星，使用提示或提交错误会降星。每案可重新出题。</p>'+
  '<div class="caseGrid">'+D.labels.map((_,i)=>entry(i,C.ranks[i]||0)).join('')+'</div><div class="actions">'+railButton('home','返回车站')+'</div>');
 }
 function open(i){
  id=i;C.last=i;
  if(!C.games[i]){
   C.games[i]={seed:1+random(99999999),marks:[0,0,0,0,0],hints:0,errors:0,revealed:0,solved:false};
  }
  g=C.games[i];b=D.make(i,g.seed);show(true);
 }
 function board(masks=false){
  return b.items.map((q,k)=>{
   if(q.id<0)return '<div class="guide">可靠热源记录　'+D.sentence(q)+'</div>';
   const label=q.lost?'损坏':q.reverse?'反向':'正常';
   const remark=masks?((b.answer&(1<<k))?'伪人':'人类'):names[g.marks[k]];
   const color=remark==='伪人'?'bad':remark==='人类'?'good':'dim';
   return '<button class="witness" data-do="caseMark:'+k+'" '+(masks?'disabled':'')+'><span>'+num(k)+' 号 <small class="'+(q.reverse?'gold':'')+'">'+label+'</small></span><span>'+D.sentence(q)+'</span><b class="'+color+'">'+remark+'</b></button>';
  }).join('');
 }
 function show(scroll=false){
  save();
  if(g.solved)return result();
  const total=b.counts.join('、');
  page('case','专家推理',`<div class="bar"><div><div class="tag">卷宗 ${num(id)}　·　${Math.max(1,3-g.hints-g.errors)} 星</div><h2>${D.labels[id][0]}</h2></div>${railButton('casebook','目录')}</div>
   <p>${D.labels[id][1]}</p>
   <div class="guessSheet"><section>
    <h3>可能的伪人数　${total}</h3>
    <p>正常录音中，人类说真话，伪人说假话。${D.labels[id][3]?'反向录音恰好相反。':''}${D.labels[id][4]?'损坏的录音不提供线索。':''}</p>
    <div class="suspects">${seats.map(i=>frame(id%4,i,false,num(i)+' '+names[g.marks[i]],'caseMark:'+i,g.marks[i]===2?'mark':'')).join('')}</div>
    <p>点选乘客或证词，在「未定、人类、伪人」之间切换。提交前将每人身份标明。</p>
    </section><section>${board()}
    <div class="actions">${railButton('caseHelp','提示')}${railButton('caseClear','清空')}${railButton('caseVerify','提交推理','hot',g.marks.includes(0))}</div></section></div>
    <div class="actions">${railButton('caseRules','查看例子')}${railButton('caseReroll','换题')}</div>`,scroll);
 }
 function caseMark(k){if(!g.solved){g.marks[k]=(g.marks[k]+1)%3;show()}}
 function explain(q,m){
   const truth=(D.pop(m&q.mask)===q.n)===q.yes;
   if(q.id===-1)return '这组身份不符合热源仪的可靠记录。';
   const fake=!!(m&(1<<q.id));
   return num(q.id)+' 号被标为'+(fake?'伪人':'人类')+'，'+(q.reverse?'录音反向':'录音正常')+'，所以播出的内容应为'+(fake===!!q.reverse?'真':'假')+'。按你的名单，这句话却为'+(truth?'真':'假')+'。';
 }
 function verify(){
   if(g.marks.includes(0))return;
   const m=g.marks.reduce((a,x,i)=>x===2?a|(1<<i):a,0);
   if(!b.counts.includes(D.pop(m)))return popup('人数不符','<p>本案允许的伪人数为 '+b.counts.join('、')+'，请检查标记。本次不计失误。</p>');
   const bad=b.items.find(q=>!D.consistent(q,m));
   if(bad){
    g.errors++;show();
    return popup('证据有冲突','<p>'+D.sentence(bad)+'</p><div class="guide">'+explain(bad,m)+'</div>',[['重新推理']]);
   }
   g.solved=true;C.ranks[id]=Math.max(C.ranks[id]||0,Math.max(1,3-g.errors-g.hints));
   tone(480,670,.23);show(true);
 }
 function help(){
  if(g.revealed===31)return notify('所有身份已经提示过了');
  popup('展开一步推导？','<p>将给出一名乘客的身份，并列出推导所需的证词。每次使用会降低一星，最低一星。</p>',[['返回'],['提示一步',()=>{
   const {set,id:k,cases}=D.deduction(b,g.revealed);
   g.revealed|=1<<k;g.hints++;g.marks[k]=b.answer&(1<<k)?2:1;show();
   const lines=set.map(q=>(q.id<0?'热源':num(q.id)+'号'+(q.reverse?'（反向）':''))+' · '+D.sentence(q));
   popup('推导出 '+num(k)+' 号是'+names[g.marks[k]],'<p>在本案人数约束下，只考虑以下线索。</p>'+lines.map(v=>'<div class="row">'+v+'</div>').join('')+
    '<p>仍然可能的伪人组合如下。每行都是一种可能。</p>'+cases.map(m=>'<div class="tag">'+D.seatsText(m)+'</div>').join('')+
    '<p>这些组合中，'+num(k)+' 号'+(g.marks[k]===2?'每次都在名单里。':'从未出现在名单里。')+'</p>');
  }]]);
 }
 function result(){
  const lines=b.items.filter(q=>!q.lost);
  let list=Array.from({length:32},(_,k)=>k).filter(m=>b.counts.includes(D.pop(m)));
  const report=lines.map(q=>{
    const before=list.length;list=list.filter(m=>D.consistent(q,m));
    return '<p>'+(q.id<0?'热源记录':num(q.id)+' 号')+'　'+D.sentence(q)+'<br>剩余组合　'+before+' → '+list.length+'</p>';
  }).join('');
  page('solved','结案记录','<div class="tag">评级　'+'★'.repeat(Math.max(1,3-g.errors-g.hints))+'</div><h2>'+D.labels[id][0]+' · 已破案</h2><div class="guide">伪人　'+D.seatsText(b.answer)+'</div><div class="guessSheet"><section>'+board(true)+'</section><section><h3>逐条排除</h3>'+report+'</section></div><div class="actions">'+railButton('casebook','目录')+railButton('caseReroll','再来一题')+(id<11?railButton('caseOpen:'+(id+1),'下一案','hot'):'')+'</div>');
 }
 Object.assign(actions,{detect,casebook:catalog,caseOpen:open,caseMark,caseHelp:help,caseVerify:verify,
   caseClear(){g.marks.fill(0);show()},
   caseRules(){popup('读懂证词','<p>“身份相同”指同时是人类或同时是伪人。标为反向的人类会播出假话，反向的伪人反而会播出真话。</p><p>例如，01 号反向说“02 号是伪人”。若 01 是人类，播出内容为假，02 也是人类。若 01 是伪人，播出内容为真，02 也是伪人。</p><p>热源记录始终准确。损坏的录音不能说明该乘客的身份。</p>')},
   caseReroll(){popup('生成新案？','<p>会替换这道题和当前标记，保留最佳星级。</p>',[['取消'],['换题',()=>{delete C.games[id];open(id)},'hot']])}
 });
 if(location.hash==='#expert')catalog();
})();
