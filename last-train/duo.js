'use strict';
const Duo=(()=>{
 const roles=['司机','调度员'],stages=['按序送电','迷雾路网','核查乘车凭证','双重取证','最后一次通话'];
 const icons=['月','雨','灯','伞','星','桥','船','山','塔'];
 const dirs=['上','右','下','左'];
 const stops=['云溪','东海','白岩','古街','林场','长桥','新港','书院','渡口','前山'];
 const info=[
  '司机从左到右读出四个符号，调度员查出对应数字。两边都按此顺序输入四位数字。',
  '调度员提供起点坐标与四次移动。司机找出每次移动后抵达的站号。两边输入这四个站号，不包括起点。',
  '司机持有五张车票，调度员持有实名登记表。按姓名对照终点和票号。只有一处不符，两边都输入该乘客真正登记的四位票号。',
  '五位乘客中有两名伪人。两台仪器都可靠。合并读数，找出唯一一对伪人，各自选中这两人。',
  '双方分别拿到两份编号各异的回执。按编号从一到四排列，输入四个数字，即可开门。'
 ];
 function generate(seed){
  let n=seed;
  const rng=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
  const perm=a=>shuffled(a,rng),int=n=>Math.floor(rng()*n);
  const digits=perm([1,2,3,4,5,6,7,8,9]),lights=perm(icons).slice(0,4);
  const start=int(9),path=[],numbers=perm(digits);
  let x=start;
  const moves=[];
  for(let i=0;i<4;i++){
   const choices=[0,1,2,3].filter(d=>Zero.step(x,d,3)>=0&&Zero.step(x,d,3)!==(path.at(-2)??start));
   const d=choices[int(choices.length)];moves.push(d);
   x=Zero.step(x,d,3);path.push(x);
  }
  const car=int(3),dest=perm(stops),clash=int(5),fakeStation=int(2);
  const table=perm(seats).map((v,i)=>({id:v,name:cast[car][v][0],n:String(1000+1700*i+int(1500)),stop:dest[v]}));
  const tickets=perm(table.map(t=>t.id!==clash?t:{...t,n:fakeStation?t.n:String(9800+int(199)),stop:fakeStation?dest[6]:t.stop}));
  const [a,b,c,d,e]=perm(seats),mask=(1<<a)|(1<<b);
  const scans=[[[a,c],[b,d]],[[a,d],[b,e]]].map(part=>part.map(indices=>indices.reduce((m,k)=>m|(1<<k),0)));
  const receipt=perm(digits).slice(0,4),split=perm([0,1,2,3]);
  return {digits,lights,numbers,start,moves,car,table,tickets,mask,scans,receipt,split,answers:[
   lights.map(s=>digits[icons.indexOf(s)]).join(''),path.map(k=>numbers[k]).join(''),table.find(t=>t.id===clash).n,String(mask),receipt.join('')
  ]};
 }
 let data=load('two'),puzzle;
 function duo(){
  page('duo','隔窗密语',`<div class="bar"><h2>双人专线</h2>${railButton('home','返回车站')}</div>
  <div class="express dispatch"><div class="tag">K731 · 两台设备</div><h2>“司机，能听见吗？”</h2><p>两人各用一台设备。创建一趟列车，把邀请链接或六位车次告诉搭档。两边各有一半情报，用当面交流或自己的通话工具合作。</p></div>
  ${data?'<div class="actions">'+railButton('duoResume','继续 '+data.seed+' · '+roles[data.role]+' · '+(data.stage===5?'已抵达':'第 '+(data.stage+1)+' 关'),'hot')+'</div>':''}
  <div class="actions">${railButton('duoCreate','创建车次 · 司机')}${railButton('duoJoin','输入车次 · 调度员')}</div>
  <p>相同车次对应相同谜题。游戏不传送语音和答案，两端分别验证、保存进度。每关过后等对方也答对再继续。</p>`);
 }
 function invite(role,seed){
   if(data&&data.role===role&&seed===data.seed)return resume();
   const numberInput=role&&!seed?'<input id="lineCode" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="六位车次" aria-label="六位车次">':'<div class="dial">'+seed+'</div>';
   popup('接入专线 · '+roles[role],numberInput+'<p>'+(data&&data.stage<5?'接入会替换当前双人进度。其他模式不受影响。':'确认与搭档使用同一车次。')+'</p>',[['取消'],['接入',()=>{
    const raw=seed||$('lineCode').value.trim();
    if(!/^[1-9]\d{5}$/.test(raw))return popup('请输入六位车次','<p>例如 731024，不能以 0 开头。</p>',[['返回',()=>invite(role)]]);
    const code=Number(raw);
    if(data&&data.role===role&&code===data.seed)return resume();
    data={role,seed:code,stage:0,errors:0,input:'',review:-1};
    save();if(role)resume();else send();
   },'hot']]);
 }
 const save=()=>write('two',data);
 function send(){
  const text='https://passivez.github.io/ZHOU/last-train/?duo='+data.seed+'&role='+(1-data.role);
  popup('请把车次告诉搭档','<div class="dial">'+data.seed+'</div><p>搭档担任'+roles[1-data.role]+'。复制下方链接给对方即可，不需要登录。</p><textarea readonly id="duoLink" rows="3">'+text+'</textarea>',[['复制链接',async()=>{
    try{await navigator.clipboard.writeText(text);notify('邀请链接已复制');resume()}catch{send();$('duoLink').select()}
  }],['进入专线',resume,'hot']],true);
 }
 function evidence(level){
   const a=data.role===0,p=puzzle;
   const mat=arr=>'<div class="symbols '+(arr.length<5?'twoCol':'')+'">'+arr.map(x=>'<div>'+x+'</div>').join('')+'</div>';
   if(level===0)return a?'<div class="tag">车头指示灯 · 先上排，后下排</div>'+mat(p.lights):'<div class="tag">信号对照表</div>'+mat(icons.map((s,i)=>s+'　'+p.digits[i]));
   if(level===1)return a?'<div class="tag">正北朝上 · 从左上角开始数行列</div>'+mat(p.numbers):'<div class="tag">起点　第 '+(Math.floor(p.start/3)+1)+' 行　第 '+(p.start%3+1)+' 列</div>'+mat(p.moves.map((d,i)=>(i+1)+' · '+dirs[d]));
   if(level===2)return '<div class="tag">'+(a?'已出示车票':'车站原始登记')+'</div>'+(a?p.tickets:p.table).map(t=>'<div class="row"><span>'+t.name+'</span><span>'+t.stop+'</span><strong>'+t.n+'</strong></div>').join('');
   if(level===3)return '<div class="tag">'+(a?'车内热成像':'闸机通行记录')+'</div>'+p.scans[data.role].map(m=>'<div class="guide">'+seatList(m)+' 之中正好有 1 名伪人。</div>').join('');
   return mat(p.split.slice(data.role*2,data.role*2+2).map(i=>'第 '+(i+1)+' 份<br><strong>'+p.receipt[i]+'</strong>'));
 }
 function resume(){puzzle=generate(data.seed);data.review=-1;render(true)}
 function render(scroll=false){
   save();
   const {role,stage:i,review,seed,input}=data;
   const lvl=review<0?i:review;
   if(lvl===5){
     page('duoEnd','隔窗密语','<h2>通话结束 · '+roles[role]+'</h2><img class="panorama" src="dawn.webp"><div class="guide">“谢谢你，'+roles[role]+'。已经有十二年，没有人接这条线了。”<br>车次 '+seed+' · 校验错误 '+data.errors+' 次</div><div class="actions">'+railButton('duoReview:4','回看情报')+railButton('duo','返回专线')+railButton('home','返回车站','hot')+'</div>');return;
   }
   const mask=Number(input);
   const choose=seats.map(k=>railButton('duoSeat:'+k,number(k)+' 号',mask&(1<<k)?'on':'')).join('');
   const codeBox='<input id="answer" inputmode="numeric" autocomplete="off" maxlength="4" value="'+input+'" placeholder="四位数字" aria-label="四位答案">';
   const inputs=review<0?'<div class="tabs">'+(i===3?choose:codeBox)+'</div><div class="actions">'+railButton('duoCheck','核验','hot')+'</div>':'<div class="guide">该关已完成。可以把本页线索读给搭档。</div><div class="actions">'+railButton('duoResume','回到当前进度')+'</div>';
   const earlier=Array.from({length:i},(_,j)=>railButton('duoReview:'+j,'第 '+(j+1)+' 关')).join('');
   page('duoPlay','隔窗密语',`<div class="bar"><div><div class="tag">${seed}　/　${roles[role]}</div><h2>${lvl+1} · ${stages[lvl]}</h2></div>${railButton('duoSend','邀请')}</div>
     <p>${info[lvl]}</p><div class="intel ${role?'dispatch':'driver'}">${evidence(lvl)}</div>${inputs}
     ${earlier?'<details><summary>回看已完成关卡</summary><div class="tabs">'+earlier+'</div></details>':''}
     <div class="actions">${railButton('duo','保存并退出')}</div>`,scroll);
   if($('answer')){
    $('answer').oninput=()=>{data.input=$('answer').value.replace(/\D/g,'');save()};
    $('answer').onkeydown=e=>{if(e.key==='Enter')check()};
   }
 }
 function check(){
   const i=data.stage;
   if(i===3?R.pop(Number(data.input))!==2:data.input.length!==4)return notify(i===3?'请选择两个人':'请填写四位数字');
   if(data.input!==puzzle.answers[i]){
     data.errors++;save();return notify('校验失败，请与搭档再次核对');
   }
   data.input='';data.stage++;save();tone(640,290,.26);
   popup('本端已确认','<p>等搭档也通过第 '+(i+1)+' 关后，再继续。已完成的情报可以回看。</p>',[['回看情报',()=>{data.review=i;render(true)}],['继续',resume,'hot']],true);
 }
 Object.assign(actions,{duo,duoCreate:()=>invite(0,100000+random(900000)),duoJoin:()=>invite(1),duoSend:send,duoResume:resume,duoCheck:check,
  duoReview(n){data.review=n;render(true)},
  duoSeat(k){
   const m=Number(data.input);
   if(R.pop(m)>=2&&!(m&(1<<k)))return notify('请先取消一人');
   data.input=String(m^(1<<k));render();
  }
 });
 const query=new URLSearchParams(location.search);
 if(/^[1-9]\d{5}$/.test(query.get('duo'))&&!query.has('line')){duo();invite(query.get('role')==='0'?0:1,Number(query.get('duo')))}
 return {generate};
})();
