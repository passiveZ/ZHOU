'use strict';
const rooms=[
 {name:'驾驶室',art:'cabin',spots:[
  ['clock','墙钟',10,18],['phone','专线电话',9,44],['journal','行车日志',20,81],
  ['fuse','配电箱',92,33],['radio','收音机',53,60],['brake','发车手柄',85,63],['iron','铁盒',15,66],['signal','信号灯',67,28]
 ]},
 {name:'失物处',art:'lost',spots:[
  ['locker','蓝铁柜',14,50],['board','照片墙',56,25],['umbrella','伞架',94,56],
  ['case','皮箱',23,80],['key','票根和钥匙',49,85],['tape','录音机',74,83],['lamp','台灯',72,52]
 ]},
 {name:'雨站台',art:'platform',spots:[
  ['woman0','红伞',24,64],['woman1','提灯',49,55],['woman2','皮箱',77,76]
 ]}
];
const items={
 clock:['停摆的钟','两根指针停在夜里十一点五十分。外壳上刻着「蓝柜用铁路时间，四位」。'],
 journal:['行车日志','23:47　五位乘客已上车。第六张票留给失踪的列车员江岚。她若回来，问两件旧事。照相的东西只能学会一件。'],
 locker:['一盒磁带','蓝柜里只有一卷标着「江岚自述」的磁带。用失物处桌上的录音机播放。'],
 board:['照片背面','按拍摄时间从早到晚：春天看山，夏天坐火车，秋天在站台告别，冬天看梅。皮箱的搭扣换成了四块图章。'],
 umbrella:['红伞上的名签','江岚，雾港站。伞是昨天捡到的。水珠沿着伞骨向上爬。'],
 case:['一节干电池','皮箱夹层里找到一节干电池。背面有一张小纸条：录音机容易接触不良，别把电池插反。'],
 key:['铜钥匙和半张票','钥匙柄刻着「驾驶室配电」。四格票孔，从左到右，有孔拨上，无孔拨下。'],
 fuse:['电源恢复','广播、电话、信号系统通电。电箱内侧写着：频率由三位数字组成，前两位是列车号末两位颠倒，末位是合照前排人数。'],
 signal:['挡风玻璃上的倒影','玻璃上反着列车号 K731，隧道前的站台没有尽头。'],
 tape:['磁带 · 第一件旧事','“我和妹妹在白塔下分别。那天她把一枚月亮形的扣子缝进我袖口。后来所有人都说那是一颗星星。”'],
 radio:['电台 · 第二件旧事','“这里是雾港调度。江岚的第一个夜班，我用搪瓷杯给她倒了一杯桂花茶。台账写的是红糖水，那是假记录。”'],
 phone:['接站许可','车门已开。三个一模一样的江岚站在雨里。真人记得两件事，伪人只记得其中一件。拿在手里的东西不能证明身份。'],
 iron:['旧信封','给江岚的妹妹：如果她还记得两件事，替我把这封信带给她。父亲在海岸等她。'],
 lamp:['台灯下的暗字','有一行字浮在光里：铁盒的暗扣藏在驾驶室的信号灯倒影下，连续按信号灯三次。']
};
const endings=[
 ['空座','你没接任何人。第六张票孤零零留在椅子上。清晨，你在失踪名单末尾看见自己的名字。'],
 ['随车的影子','列车穿过隧道。她把脸贴上玻璃，倒影却迟了整整一站才追上来。'],
 ['第六张票','江岚把月亮形的扣子放在你手里。清晨的海岸，她对着人群喊了一声“爸”。'],
 ['迟到的家书','江岚读着信，眼泪打湿了第六张票。站台尽头，一位老人正举着一只搪瓷杯。杯口升起的热气，有桂花的味道。']
];
const witnesses=['红伞','提灯','皮箱'];
let story=load('sixth'),storyEnds=load('sixth-ends',[]);
function freshStory(){
 return {room:0,notes:[],holes:1+random(14),switches:0,stamps:[],frequency:100,roles:shuffled([0,1,2]),asked:[0,0,0],hints:0,presses:0,chosen:-1,outcome:-1};
}
const has=id=>story.notes.includes(id);
const saveStory=()=>write('sixth',story);
const record=id=>{if(!has(id)){story.notes.push(id);tone(530,330,.25)}saveStory()};
function clueText(id){
 return items[id][1]+(id==='key'?'<br><strong>票孔　'+[0,1,2,3].map(k=>story.holes&(1<<k)?'●':'○').join('　')+'</strong><br>● 有孔　○ 无孔':'');
}
function readClue(id){
 record(id);roomView(false);
 const crop={board:['lost',56,25],signal:['cabin',67,28],clock:['cabin',10,18],umbrella:['lost',94,56],key:['lost',49,85]}[id];
 const photo=crop?'<div class="evidence" style="background-image:url('+crop[0]+'.webp);background-position:'+crop[1]+'% '+crop[2]+'%"></div>':'';
 popup(items[id][0],photo+'<div class="paper">'+clueText(id)+'</div><p>已收入随身笔记</p>',[['收好']]);
}
function chapter(){
 if(!story){
   story=freshStory();
   roomView();
   popup('第六张票','<p>23:47。最后一班列车停在了不存在的站台。</p><p>你是今晚的代班司机。调度员要你找到失踪的列车员江岚，带她上车。你手里只有一张多余的票。</p><p>点击白色圆点检查物件。已收集的证物会自动使用。点击笔记可回看线索。</p>',[['开始调查',null,'hot']]);
 }else roomView();
}
function objective(){
 if(!has('key'))return '先去失物处，找一找桌上的票根。';
 if(!has('fuse'))return '用铜钥匙打开驾驶室配电箱，恢复电力。';
 if(!has('radio'))return '找出调度电台的三位频率，恢复通信。';
 if(!has('tape'))return '在失物处还原江岚的录音。';
 if(!has('phone'))return '用驾驶室专线电话申请接站。';
 if(story.chosen<0)return '到站台询问三个人，决定把第六张票给谁。';
 return '持票人：'+witnesses[story.chosen]+'。回驾驶室拉动手柄，或在站台改选。';
}
function roomView(scroll=true){
 saveStory();
 if(story.outcome!==-1)return storyEnd();
 const r=rooms[story.room];
 page('story','第六张票',`<div class="bar"><div class="tabs">${rooms.map((v,i)=>railButton('room:'+i,v.name,i===story.room?'on':'',i===2&&!has('phone'))).join('')}</div>
 <div class="tabs">${railButton('book','笔记 '+story.notes.length)}${railButton('storyHint','提示')}</div></div>
 <div class="room"><img src="${r.art}.webp" alt="${r.name}"><div>${r.spots.map(([id,label,x,y],i)=>'<button aria-label="'+label+'" title="'+label+'" style="left:'+x+'%;top:'+y+'%" data-do="spot:'+i+'" class="'+(has(id)?'checked':'')+'"><i></i><span>'+label+'</span></button>').join('')}</div></div>
 <div class="guide">${objective()}</div>
 <div class="objects">${r.spots.map(([id,name],i)=>railButton('spot:'+i,(has(id)?'✓ ':'')+name)).join('')}</div>
 <div class="actions">${railButton('home','保存并退出')}${railButton('newCase','重新调查')}</div>`,scroll);
 Soundscape.place(story.room===0?"cabin":"story");
}
function room(i){story.room=i;roomView()}
function book(){
 popup('随身笔记',story.notes.map(id=>'<details><summary>'+items[id][0]+'</summary><p>'+clueText(id)+'</p></details>').join('')||'<p>还没有线索，点击场景里的圆点开始调查。</p>');
}
function storyHint(){
 const tips=[
 ['key','找失物处桌子正中间。','点击那张票，可以拿到电箱钥匙。'],
 ['fuse','票孔对应开关位置。','从左到右拨成 '+[0,1,2,3].map(i=>story.holes&(1<<i)?'上':'下').join('、')+'。'],
 ['radio','看挡风玻璃上的列车号，再数照片墙上合照第一排的人。','731 的末两位颠倒是 13，合照前排 2 人。调至 132。'],
 ['locker','用蓝柜的提示和驾驶室墙钟。','夜里十一点五十用 24 小时制写作 2350。'],
 ['case','依次点皮箱上的图案，对照照片背面的季节。','山、列车、站台、梅花。'],
 ['tape','拿齐磁带和电池，回失物处。','录音机在桌子右侧。'],
 ['phone','驾驶室的红色电话通电了。','选择“月亮”和“桂花茶”。']
 ];
 const tip=tips.find(([id])=>!has(id))||['final','两次回答都符合线索的才是真人。','把票交给'+witnesses[story.roles.indexOf(0)]+'，回驾驶室拉动手柄。'];
 popup('线索提示','<p>'+tip[1]+'</p>',[['返回'],['直接提示',()=>{story.hints++;saveStory();popup('进一步提示','<p>'+tip[2]+'</p>')}]]);
}
function spot(i){
 const id=rooms[story.room].spots[i][0];
 if(id.startsWith('woman'))return question(+id.at(-1));
 if(id==='signal'){
   story.presses++;saveStory();
   if(story.presses===3)return popup('咔哒','<p>一个暗扣弹开了。桌上那只小铁盒似乎松动了一下。</p>');
 }else if(story.presses<3)story.presses=0;
 if(has(id))return readClue(id);
 if(id==='iron'&&story.presses<3)return popup('生锈的小铁盒','<p>没有锁眼，盒盖纹丝不动。盒底的图案像一盏灯。</p>');
 if(id==='locker')return locker();
 if(id==='case')return suitcase();
 if(id==='tape'&&(!has('locker')||!has('case')))return popup('便携录音机','<p>磁带 '+(has('locker')?'已放入':'缺失')+'　/　电池 '+(has('case')?'已装好':'缺失')+'</p>');
 if(id==='fuse')return fuseBox();
 if(id==='radio')return radioDial();
 if(id==='phone')return callDesk();
 if(id==='brake')return depart();
 readClue(id);
}
function locker(msg=''){
 popup('蓝柜 · 四位密码','<p>柜门贴着一张褪色的照片，拍的是驾驶室里停摆的那只钟。</p><input id="lock" maxlength="4" inputmode="numeric" autocomplete="off" aria-label="四位密码"><p class="bad">'+msg+'</p>',[['返回'],['开锁',()=>$('lock').value==='2350'?readClue('locker'):locker('锁没有打开。试试 24 小时制。'),'hot']]);
 $('lock').addEventListener('keydown',e=>{if(e.key==='Enter')sheet.querySelector('.hot').click()});
}
function suitcase(){
 const symbols=['山','列车','站台','梅花'];
 const code=story.stamps;
 popup('皮箱 · 四季印章','<p>搭扣上刻着四幅画，按春夏秋冬的顺序盖章。</p><div class="entry">'+(code.length?code.map(i=>symbols[i]).join(' · '):'＿ ＿ ＿ ＿')+'</div><div class="tabs" id="seals">'+[2,0,3,1].map(i=>'<button data-k="'+i+'" '+(code.includes(i)?'disabled':'')+'>'+symbols[i]+'</button>').join('')+'</div>',[['返回'],['清空',()=>{story.stamps=[];saveStory();suitcase()}]]);
 $('seals').onclick=e=>{
   if(!e.target.dataset.k)return;
   code.push(+e.target.dataset.k);tone();
   if(code.length<4){saveStory();return suitcase()}
   story.stamps=[];saveStory();
   if(code.join('')==='0123')readClue('case');
   else popup('搭扣弹回原位','<p>翻看照片墙，找一找这些图案。</p>',[['返回'],['再试',suitcase]]);
 };
}
function fuseBox(msg=''){
 if(!has('key'))return popup('一把铜锁','<p>贴纸上写着：遗失钥匙已送到失物招领处。</p>');
 popup('驾驶室配电','<p>四个电闸，用票根校准。</p><div class="tabs" id="toggles">'+seats.slice(0,4).map(i=>'<button data-k="'+i+'" class="'+(story.switches&1<<i?'on':'')+'">'+(story.switches&1<<i?'↑ 上':'↓ 下')+'</button>').join('')+'</div><p>'+clueText('key')+'</p><p class="bad">'+msg+'</p>',[['返回'],['送电',()=>story.switches===story.holes?readClue('fuse'):fuseBox('跳闸。请检查四个开关。'),'hot']]);
 $('toggles').onclick=e=>{if(!e.target.dataset.k)return;story.switches^=1<<Number(e.target.dataset.k);saveStory();tone();fuseBox()};
}
function radioDial(msg=''){
 if(!has('fuse'))return popup('没有电','<p>先恢复配电箱电源。</p>');
 popup('调度频段','<div class="dial">'+story.frequency+' MHz</div><div class="tabs" id="dialBtns">'+[-10,-1,1,10].map(i=>'<button data-k="'+i+'">'+(i>0?'+':'')+i+'</button>').join('')+'</div><p>'+clueText('fuse')+'</p><p class="bad">'+msg+'</p>',[['返回'],['收听',()=>story.frequency===132?readClue('radio'):radioDial('沙沙声中听不见任何话。'),'hot']]);
 $('dialBtns').onclick=e=>{if(!e.target.dataset.k)return;story.frequency=Math.min(199,Math.max(100,story.frequency+Number(e.target.dataset.k)));tone(600,230);saveStory();radioDial()};
}
function callDesk(){
 if(!has('radio')||!has('tape'))return popup('接站专线','<p>'+(has('fuse')?'“请先收听调度广播，找到江岚的磁带，两样都需要。”':'话筒里只有冰冷的水声。')+'</p>');
 const fail=()=>popup('身份验证失败','<p>调度员挂断了电话。请核对磁带与广播。</p>');
 popup('专线 · 袖扣的样子','<p>“你要找的人，袖扣是什么形状？”</p>',[['星星',fail],['月亮',()=>popup('专线 · 第一杯饮料','<p>“第一晚，她喝了什么？”</p>',[['桂花茶',()=>readClue('phone')],['红糖水',fail]])]]);
}
function question(i){
 const role=story.roles[i],m=story.asked[i];
 const replies=['“妹妹给我缝的，像'+(role===1?'一颗星星':'一弯月亮')+'。”','“是'+(role===2?'红糖水':'桂花茶')+'，盛在搪瓷杯里。”'];
 function ask(bit){story.asked[i]|=bit;saveStory();question(i)}
 const buttons=[['返回'],['问袖扣',()=>ask(1)],['问夜班',()=>ask(2)]];
 if(m===3)buttons.push(['交出票',()=>{story.chosen=i;roomView(false)},'hot']);
 popup(witnesses[i]+' · 江岚','<p>“是我啊，怎么认不出来了？”</p>'+replies.map((s,k)=>m&(1<<k)?'<div class="guide">'+s+'</div>':'').join(''),buttons);
}
function depart(){
 if(!has('phone'))return popup('手柄锁止','<p>需要先获得接站许可。</p>');
 const i=story.chosen;
 popup('拉动发车手柄？','<p>'+(i<0?'还没有交出票。现在发车会留下所有人。':'你把第六张票给了拿'+witnesses[i]+'的人。')+'发车后将记录结局。</p>',[['再等等'],['发车',()=>{
  story.outcome=i<0?0:story.roles[i]!==0?1:has('iron')?3:2;
  if(!storyEnds.includes(story.outcome))storyEnds.push(story.outcome);
  write('sixth-ends',storyEnds);saveStory();storyEnd();
 },'hot']]);
}
function storyEnd(){
 const n=story.outcome;
 page('storyEnd','第六张票','<div class="tag">结局 '+number(n)+' / 04　·　已收集 '+storyEnds.length+' 种</div><h2>'+endings[n][0]+'</h2><img class="panorama" src="'+(n>=2?'dawn':'night')+'.webp"><div class="guide">'+endings[n][1]+'</div><p>笔记 '+story.notes.length+' 份　·　直接提示 '+story.hints+' 次</p><div class="actions">'+railButton('home','返回车站')+railButton('rewind','回到发车前')+railButton('newCase','重新调查','hot')+'</div>');
}
Object.assign(actions,{story:chapter,room,book,spot,storyHint,
 rewind(){story.outcome=-1;story.room=2;story.chosen=-1;roomView()},
 newCase(){popup('重新调查？','<p>重置本案和人物身份，保留已解锁结局。</p>',[['取消'],['重新开始',()=>{story=null;chapter()},'hot']])}
});
