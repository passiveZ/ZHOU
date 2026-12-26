'use strict';
const Mirror=(()=>{
 const questions=['你在哪一站上车？','你的腕表停在几点？','你坐在几号座位？','票背印的是什么？','口袋里装着什么？','谁在站台等你？','你把行李寄存在哪个柜子？','你和接站人约好了什么暗号？'];
 const names=['上车站','停表时间','座位','票背图案','口袋','接站人','寄存柜','接头暗号'];
 const pools=[
 ['灯塔站','雾港站','冷库巷','旧水厂','回声井','青石桥'],
 ['22:10','22:30','22:50','23:10','23:30','23:50'],
 ['02 号','04 号','06 号','08 号','10 号','12 号'],
 ['月亮','潮水','灯笼','白塔','雨伞','纸船'],
 ['一枚扣子','半张票','铜钥匙','一张旧照','三块糖','一盒火柴'],
 ['妹妹','哥哥','父亲','老同学','邻居','没有人'],
 ['甲 03','乙 07','甲 05','丙 09','乙 03','丙 07'],
 ['燕子归巢','潮水退了','灯塔熄了','月亮落了','夜班结束','雨快停了']
 ];
 const roles=[
 ['拾荒者','初始拥有 4 次回忆，可以随时重看资料。'],
 ['回声','可以改口两次。答错时暂不增加怀疑。'],
 ['影子','每关第一次回答正确可以降低 1 格怀疑。']
 ];
 const endings=[
 ['被遗忘的脸','玻璃上的手印还在。你却只剩下一团雾，在下一个夜晚寻找另一张脸。'],
 ['偷来的清晨','你用了别人的名字过了闸。站台上有人朝你挥手，你第一次知道了想家的感觉。'],
 ['归还','列车到站前，你把借来的脸放回镜中。走廊尽头，有人替你说了一声谢谢。'],
 ['两张车票','你记住了有关这个人的每一件事。闸机吐出了两张票，一张写着那个人的名字，另一张写着你的。']
 ];
 let g=load('mirror'),ends=load('mirror-ends',[]);
 const save=()=>write('mirror',g);
 function setup(){
  page('mirror','镜中来客',`<div class="bar"><h2>这一次，你是伪人。</h2>${railButton('home','返回车站')}</div>
    <div class="express reflection"><div class="tag">反向潜入　/　共三关</div><p>从车窗借来乘客的脸。记下这段记忆，回答列车员的盘问。怀疑升到四格，你就会被赶回镜子。</p></div>
    ${g&&g.phase!=='end'?'<div class="actions">'+railButton('mirrorResume','继续潜入','hot')+'</div>':''}
    <p>选择能力，开始新一局。已发现结局 ${ends.length} / 4。</p>
    <div class="choices">${roles.map(([label,p],i)=>railButton('mirrorChoose:'+i,'<b>'+label+'</b><small>'+p+'</small>')).join('')}</div>`);
 }
 function choose(i){
  if(g&&g.phase!=='end')return popup('重新潜入？','<p>当前潜入进度将被替换，保留所有结局。</p>',[['取消'],['确认',()=>init(i),'hot']]);
  init(i);
 }
 function init(role){
   const ids=shuffled(Array.from({length:15},(_,i)=>i));
   g={role,ids:ids.slice(0,3),level:0,suspicion:0,miss:0,recall:role===0?4:1,echo:role===1?2:0,phase:'select',answers:[],choice:-1};
   save();render();
 }
 function pickFace(i){
   const facts=pools.map(list=>pick(list));

   g.identity=g.ids[i];g.facts=facts;g.choice=i;
   g.phase='study';save();render();
 }
 function portrait(id){return frame(Math.floor(id/5),id%5,false,cast.flat()[id][0])}
 function dossier(){
   const [n,work]=cast.flat()[g.identity];
   return '<div class="profile">'+portrait(g.identity)+'<div><strong>'+n+' · '+work+'</strong>'+names.map((t,i)=>'<div class="row">'+t+'<span>'+g.facts[i]+'</span></div>').join('')+'</div></div>';
 }
 function plan(){
   const all=names.map((_,i)=>i);
   const order=shuffled(all);
   g.trials=order.map((q,i)=>{
     const list=pools[q],truth=g.facts[q];
     const options=shuffled([truth,...shuffled(list.filter(v=>v!==truth)).slice(0,2)]);
     return {q,options,style:i<3?0:i<6?1:2};
   });
   // The voice in the mirror repeats a past answer. It may be a lie.
   for(let j=0;j<2;j++){
     const q=order[j];
     g.trials.push({q,style:3,claim:pick([g.facts[q],pick(pools[q].filter(x=>x!==g.facts[q]))])});
   }
   g.index=0;g.phase='trial';g.retried=false;save();render();
 }
 const header=()=>'<div class="bar"><div class="tag">'+roles[g.role][0]+'　/　第 '+(g.level+1)+' 关</div><span class="bad">怀疑 '+g.suspicion+' / 4</span>'+railButton('mirror','暂离')+'</div>';
 const chapters=['借来的名字','反话检查','镜中声纹'];
 function render(){
  if(g.phase==='select')return page('mirror','镜中来客','<h2>你想成为谁？</h2><p>选择一张脸，接受三轮盘问。上车站、座位和个人记忆都要记清。</p><div class="faces">'+g.ids.map((id,i)=>frame(Math.floor(id/5),id%5,false,cast.flat()[id][0],'mirrorFace:'+i)).join('')+'</div>');
  if(g.phase==='study')return page('mirror','镜中来客',header()+'<h2>记住这八件事</h2><p>准备好后再继续。资料会被收起，途中剩余 '+g.recall+' 次回忆机会。</p>'+dossier()+'<div class="actions">'+railButton('mirrorBegin','走出镜子','hot')+'</div>');
  if(g.phase==='between')return between();
  if(g.phase==='choice')return endingChoice();
  if(g.phase==='end')return final();
  const t=g.trials[g.index],q=t.q;
  let prompt=questions[q],rule='说出真实记忆。',options=t.options;
  if(t.style===1){
   const lie=t.options.find(x=>x!==g.facts[q]);
   rule='查验员要求回答不属于这段记忆的内容。两项中选择错误的一项。';
   options=t.options.filter(x=>x===g.facts[q]||x===lie);
  }
  if(t.style===2){
   rule='镜中人倒着说话。把选项从右向左读，再选择真实记忆。';
   options=options.map(x=>[...x].reverse().join(''));
  }
  if(t.style===3){
   rule='广播正在复述你的资料。核实它是否说对了。';
   prompt='“你记忆中的'+names[q]+'是'+t.claim+'，对吗？”';options=['对','不对'];
  }
  const title=chapters[g.level];
  page('mirror','镜中来客',header()+'<div class="tag">盘问 '+(g.index+1)+' / 10</div><h2>'+title+'</h2><div class="guide">'+rule+'</div><div class="quiz"><h2>'+prompt+'</h2><div class="ballot">'+options.map((x,i)=>railButton('mirrorReply:'+i,x)).join('')+'</div></div>'+
   '<div class="actions">'+railButton('recall','重看资料 ×'+g.recall,'',g.recall<1)+railButton('mirrorRules','能力说明')+'</div>');
 }
 function reply(i){
   const t=g.trials[g.index],truth=g.facts[t.q];
   const ok=t.style===3?((t.claim===truth)===(i===0)):t.style===1?
     t.options.filter(x=>x===truth||x===t.options.find(y=>y!==truth))[i]!==truth:t.options[i]===truth;
   if(!ok&&g.echo>0&&!g.retried){
     g.echo--;g.retried=true;save();
     return popup('回声替你遮掩了失误','<p>重新回答这道题。剩余改口次数 '+g.echo+'。</p>');
   }
   g.retried=false;
   if(!ok){g.suspicion++;g.miss++}
   if(ok&&g.role===2&&!g.calm){g.suspicion=Math.max(0,g.suspicion-1);g.calm=true}
   g.answers.push({q:t.q,ok});
   g.index++;
   if(g.suspicion>=4){g.outcome=0;g.phase='end'}
   else if(g.index===3||g.index===6)g.phase='between';
   else if(g.index===10)g.phase='choice';
   save();render();tone(ok?550:95,ok?195:45,.35);
   notify(ok?'没有引起怀疑':'回答有误　·　怀疑 +1');
 }
 function between(){
  const next=g.level+1;
  page('mirror','镜中来客',header()+'<h2>'+chapters[next]+'</h2><div class="express reflection"><p>你的手开始变得透明。镜子里的人拍了拍玻璃：“用我的名字，总要还些什么吧？”</p></div><p>选择带到下一关的能力，只能选一种。</p><div class="choices">'+railButton('gift:0','<b>镇定</b><small>怀疑降低 1 格</small>','',!g.suspicion)+railButton('gift:1','<b>回想</b><small>增加 1 次重看资料的机会</small>')+'</div>');
 }
 function gift(i){
   if(i)g.recall++;else g.suspicion=Math.max(0,g.suspicion-1);
   g.level++;g.phase='trial';g.calm=false;save();render();
 }
 function endingChoice(){
   page('mirror','最后一面',header()+'<h2>列车门开了。</h2><p>你的脸仍在镜中。现在，把它还给原来的主人吗？</p><div class="choices">'+railButton('resolveFace:1','<b>戴着它离开</b>')+railButton('resolveFace:2','<b>归还这张脸</b>')+(!g.miss?railButton('resolveFace:3','<b>再买一张票</b><small>全部记忆正确</small>','hot'):'')+'</div>');
 }
 function final(){
   const n=g.outcome;
   if(!ends.includes(n))ends.push(n);
   write('mirror-ends',ends);
   page('mirrorEnd','镜中来客','<div class="tag">结局 '+number(n)+' / 04</div><h2>'+endings[n][0]+'</h2><img class="panorama" src="'+(n>=2?'dawn':'mirror')+'.webp"><div class="guide">'+endings[n][1]+'</div><p>正确回答 '+g.answers.filter(a=>a.ok).length+' / '+g.answers.length+'</p>'+
   g.answers.filter(a=>!a.ok).map(a=>'<div class="row">'+names[a.q]+'<span>'+g.facts[a.q]+'</span></div>').join('')+'<div class="actions">'+railButton('home','返回车站')+railButton('mirror','换一张脸','hot')+'</div>');
 }
 Object.assign(actions,{mirror:setup,mirrorChoose:choose,mirrorResume:render,mirrorFace:pickFace,mirrorBegin:plan,mirrorReply:reply,gift,
  recall(){if(!g.recall)return;g.recall--;save();render();popup('借来的记忆',dossier())},
  mirrorRules(){popup(roles[g.role][0],'<p>'+roles[g.role][1]+'</p><p>重复盘问时以最初资料为准。所有题都正确会出现第三个选项。</p>')},
  resolveFace(n){g.outcome=n;g.phase='end';save();final()}
 });
})();
