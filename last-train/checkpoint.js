'use strict';
const Checkpoint=(()=>{
 const passengers=[...cast.flat(),...[
  ['苏梅','检修员','上个班次我刚换过这扇窗，玻璃上怎么又有手印？'],
  ['丁寻','外卖员','送餐地址写着第零车厢。我已经绕了三趟。'],
  ['顾川','钟表匠','这座车站所有的表，快的慢的都停在了同一分。'],
  ['季灵','花鼓演员','你看过戏里的人走下来吗？'],
  ['邵磊','护林员','山里有东西喜欢学人说话。别让它听见你的名字。']
 ]];
 const changes=descriptions.flat().concat(['瞳孔消失，双眼泛白','一只耳环变成三只','白胡须变成了黑色','额头多了一只眼睛','脸颊的旧伤里长出了牙齿']);
 const reasons=['放行','外貌或物品变化','票面与底档不符','口供与底档不符','紫外水印错误','答错通行口令'];
 const stations=['北船厂','灯塔','冷库巷','东海岸','雾港','回声井'];
 const marks=['星','月','雨','雾','灯','潮'];
 const fortune=['三更','归人','落雪','纸船','晚钟','旧梦'];
 const answer=['天明','远客','生花','归港','长夜','初醒'];
 const spans=[0,5,12,20];
 const tabs=['实名底档','乘车票','询问','紫外灯','口令'];
 const wrong=(v,arr)=>pick(arr.filter(x=>x!==v));
 let save=load('gate'),record=load('gate-stats',{wins:0,best:0});
 function fresh(){
   const first=15+random(5);
   const ids=[first,...shuffled(Array.from({length:20},(_,i)=>i).filter(i=>i!==first))];
   const rules=[0,1,2].map(()=>({stamps:shuffled(marks),responses:shuffled(answer)}));
   const deck=[];
   for(let day=0;day<3;day++){
     const size=spans[day+1]-spans[day];
     const possible=[1,2,3,4,5].slice(0,day+3);
     const faults=shuffled([1,0,...shuffled(possible.slice(1)).slice(0,1+day),...Array.from({length:size-3-day},()=>pick([0,0,...possible]))]);
     faults.forEach(fault=>{
       const id=ids[deck.length],stop=random(6),car=1+random(3),seat=1+random(24),code=random(6);
       const actual={stop,car,seat,serial:1000+random(9000)};
       const ticket={...actual};
       if(fault===2){
         switch(random(4)){
           case 0:ticket.stop=wrong(stop,[0,1,2,3,4,5]);break;
           case 1:ticket.seat=seat%24+1;break;
           case 2:ticket.car=car%3+1;break;
           default:ticket.serial=actual.serial===9999?9998:actual.serial+1;
         }
       }
       const mark=rules[day].stamps[ticket.stop],reply=rules[day].responses[code];
       const talk={stop,seat};
       if(fault===3){if(random(2))talk.stop=wrong(stop,[0,1,2,3,4,5]);else talk.seat=seat%24+1}
       deck.push({id,day,fault,actual,ticket,talk,code,mark:fault===4?wrong(mark,marks):mark,reply:fault===5?wrong(reply,answer):reply});
     });
   }
   return {deck,rules,i:0,life:4,score:0,combo:0,log:[],tab:0,visited:1,phase:'brief',aids:3};
 }
 const person=()=>save.deck[save.i];
 const dayOf=()=>person()?.day??2;
 const storeGame=()=>write('gate',save);
 const start=()=>{save=fresh();checkpoint()};
 const btn=(name,text,cls='',off=false)=>railButton(name,text,cls,off);
 const markTable=()=>save.rules[dayOf()].stamps.map((v,i)=>'<span>'+stations[i]+'「'+v+'」</span>').join('　');
 const phrases=()=>save.rules[dayOf()].responses.map((v,i)=>'<span>'+fortune[i]+' → '+v+'</span>').join('　');
 function briefText(day){
  return '<p>每人最多一项异常。人类全部相符，伪人一定露出一处破绽。普通闲谈不参与判断。拦截必须选对理由。</p><div class="guide">① 对比进站留影与眼前的人，注意脸部和手里的物品。<br>② 核对实名底档与车票的票号、车厢、座位和终点。<br>③ 问话时对照底档核实终点与座位。'+(day>=1?'<br>④ 紫外灯下的水印必须对应票面终点。':'')+(day>=2?'<br>⑤ 回答必须符合当夜口令表。':'')+'</div><p>所有证据一致才放行。四次失误将关停闸机。全程可请求三次复核，复核指向应查的项目。</p>';
 }
 function checkpoint(){
   if(!save){save=fresh();storeGame()}
   if(save.phase==='finish')return final();
   const day=dayOf();
   if(save.phase==='brief')return page('check','检票口','<div class="bar"><h2>第 '+(day+1)+' 夜 · '+['末班旅客','仿制的印章','它也会说话'][day]+'</h2>'+btn('home','返回车站')+'</div><div class="express gateIntro"><div class="tag">雾港车站　/　人工通道</div><h2>'+[5,7,8][day]+' 位乘客正在排队</h2><p>'+['接到通报，有东西披着旅客的外衣混进了站台。','假票上的字已经和真票一样了。打开紫外灯，检查水印。','有些东西连证件都是真的。问它今晚的口令。'][day]+'</p></div>'+briefText(day)+'<div class="actions">'+btn('beginInspection','开启闸机','hot')+'</div>');
   if(save.phase==='review')return review();
   inspect(true);
 }
 function facts(t){
   return '<div class="dataGrid"><span>终点<b>'+stations[t.stop]+'</b></span><span>票号<b>'+t.serial+'</b></span><span>车厢<b>'+pad(t.car)+'</b></span><span>座位<b>'+pad(t.seat)+'</b></span></div>';
 }
 function panel(p){
   const [name,job,line]=passengers[p.id];
   if(save.tab===0)return '<div class="paper"><div class="docTitle">雾港铁路　·　实名底档</div><h3>'+name+'　/　'+job+'</h3>'+facts(p.actual)+'</div><p>闲谈 · '+line+'</p>';
   if(save.tab===1)return '<div class="paper ticketStub"><div class="docTitle">K731 次　·　单程</div><h3>起点　白塔站　/　'+name+'</h3>'+facts(p.ticket)+'</div><div class="miniRef">底档　'+summary(p.actual)+'</div>';
   if(save.tab===2)return '<div class="quote"><div class="tag">你要去哪里，坐几号？</div><h3>“我去'+stations[p.talk.stop]+'，坐 '+pad(p.talk.seat)+' 号。”</h3></div><div class="miniRef">底档　'+summary(p.actual)+'</div>';
   if(save.tab===3)return '<div class="ultraviolet">终点　'+stations[p.ticket.stop]+'<b>'+p.mark+'</b></div><p>当夜水印表</p><div>'+markTable()+'</div>';
   return '<div class="quote"><div class="tag">你说　'+fortune[p.code]+'</div><h3>“'+p.reply+'。”</h3></div><p>当夜口令表</p><div>'+phrases()+'</div>';
 }
 const summary=t=>stations[t.stop]+' · '+t.serial+' · '+pad(t.car)+' 车 '+pad(t.seat)+' 座';
 const evidence=p=>'<div class="compare">'+[false,p.fault===1].map((odd,k)=>frame(Math.floor(p.id/5),p.id%5,odd,k?'眼前乘客':'进站留影','gateZoom')).join('')+'</div>';
 function inspect(scroll=false){
   const p=person();
   storeGame();
   page('check','检票口',`<div class="bar"><div><div class="tag">第 ${p.day+1} 夜　·　${save.i+1} / 20</div><h2>${passengers[p.id][0]}</h2></div><div><strong>${save.score} 分</strong>　<span class="bad">容错 ${save.life}</span></div>${btn('gateRules','守则')}</div>
   <div class="windowGate">${evidence(p)}<section>
    <div class="tabs">${tabs.slice(0,p.day+3).map((t,j)=>btn('gateTab:'+j,(save.visited&(1<<j)?'✓ ':'')+t,j===save.tab?'on':'')).join('')}</div>
    <div class="gatePanel">${panel(p)}</div>
    <div class="actions">${btn('gateHelp','复核 ×'+save.aids,'',!save.aids||save.aided)}${btn('gateDeny','拦截','hot')}${btn('gatePass','放行','on')}</div>
    <div class="actions">${btn('home','保存并退出')}${btn('gateRestart','重新开局')}</div>
   </section></div>`,scroll);
 }
 function gateZoom(){
   const p=person();
   popup('对照照片',pair(Math.floor(p.id/5),p.id%5,p.fault===1,'眼前乘客'));
 }
 function gateDeny(){
   const p=person();
   popup('哪里露出了破绽？','<p>请指认异常。选定理由后将立即记录。</p><div id="reasons" class="ballot">'+reasons.slice(1,p.day+4).map((v,i)=>'<button data-why="'+(i+1)+'">'+v+'</button>').join('')+'</div>',[['再检查']]);
   $('reasons').onclick=e=>{if(e.target.dataset.why){sheet.close();judge(+e.target.dataset.why)}};
 }
 function gatePass(){
   const p=person();
   if(save.visited!==(1<<(p.day+3))-1)return popup('还有项目未查','<p>你确定现在放行吗？</p>',[['再检查'],['放行',()=>judge(0),'hot']]);
   judge(0);
 }
 function judge(reason){
   if(save.phase!=='play')return;
   const p=person(),ok=p.fault===reason;
   save.combo=ok?save.combo+1:0;
   const points=ok?100+(save.combo-1)*5:0;
   if(!ok)save.life--;
   save.score+=points;
   save.log.push({reason,ok,points});save.phase='review';storeGame();
   tone(ok?690:180,ok?270:43,.35);review();
 }
 function details(p){
   const rules=save.rules[p.day];
   return ['所有项目一致，乘客是人类。',changes[p.id]+'。','底档为 '+summary(p.actual)+'，车票写的是 '+summary(p.ticket)+'。','回答是 '+stations[p.talk.stop]+'、'+pad(p.talk.seat)+' 座，底档是 '+stations[p.actual.stop]+'、'+pad(p.actual.seat)+' 座。','前往'+stations[p.ticket.stop]+'应印「'+rules.stamps[p.ticket.stop]+'」，票面却是「'+p.mark+'」。','「'+fortune[p.code]+'」应答「'+rules.responses[p.code]+'」，乘客却说了「'+p.reply+'」。'][p.fault];
 }
 function review(){
   const p=person(),r=save.log.at(-1);
   page('check','检票复盘','<div class="bar"><h2 class="'+(r.ok?'good':'bad')+'">'+(r.ok?'正确　+'+r.points:'误判　−1 容错')+'</h2><strong>'+save.score+' 分</strong></div><div class="windowGate">'+evidence(p)+'<section><div class="tag">'+passengers[p.id][0]+'　/　'+(p.fault?'伪人':'人类')+'</div><p>你的判断　'+reasons[r.reason]+'</p><div class="guide">'+details(p)+'</div><div class="actions">'+btn('gateNext',!save.life||save.i===19?'结算':spans.includes(save.i+1)?'下一夜':'下一位 →','hot')+'</div></section></div>');
 }
 function gateNext(){
   if(save.phase!=='review')return;
   save.i++;
   if(save.life===0||save.i===20){
     if(save.life)record.wins++;record.best=Math.max(record.best,save.score);write('gate-stats',record);save.phase='finish';
   }else{save.tab=0;save.visited=1;save.aided=false;save.phase=spans.includes(save.i)?'brief':'play'}
   storeGame();checkpoint();
 }
 function final(){
   const ok=save.life>0;
   page('checkEnd','检票口','<div class="tag">通行记录　/　'+save.i+' 人</div><h2>'+(ok?'最后一班车开走了':'闸机停用')+'</h2><img class="panorama" src="'+(ok?'dawn':'night')+'.webp"><div class="guide">'+save.score+' 分　·　最高 '+record.best+' 分　·　通关 '+record.wins+' 次<br>正确 '+save.log.filter(r=>r.ok).length+' 人，复核 '+(3-save.aids)+' 次。</div>'+
    save.log.map((r,i)=>r.ok?'':'<details><summary>'+passengers[save.deck[i].id][0]+' · '+reasons[save.deck[i].fault]+'</summary><p>'+details(save.deck[i])+'</p></details>').join('')+
    '<div class="actions">'+btn('home','返回车站')+btn('gateFresh','再值三夜','hot')+'</div>');
   Soundscape.announce(ok?4:5,true);
 }
 Object.assign(actions,{checkpoint,gateFresh:start,gateDeny,gatePass,gateZoom,gateNext,
  beginInspection(){save.phase='play';inspect(true)},
  gateTab(n){save.tab=n;save.visited|=1<<n;inspect()},
  gateRules(){popup('检票守则',briefText(dayOf()))},
  gateHelp(){const p=person();save.aided=true;save.aids--;inspect();popup('值班长复核','<p>'+(p.fault?'请重点检查「'+['外貌与物品','乘车票','询问','紫外灯','口令'][p.fault-1]+'」。':'没有发现异常，可以放行。')+'</p>')},
  gateRestart(){popup('重置检票进度？','<p>三夜重新开始，最高分保留。</p>',[['取消'],['重置',start,'hot']])}
 });
 return {fresh};
})();
