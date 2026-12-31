'use strict';
// v2 saved the individual hand-made runs before a career summary existed.
function importWorkshopResults(){
 let best=load('studio-best',[0,0]);
 if(best?.[1]===1)return;
 const before=JSON.stringify(best);
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(!key?.startsWith(RailStudio.key))continue;
   const run=RailDates.read(key);
   if(run?.phase!=='end')continue;
   best=RailStudio.trophy(best,RailStudio.decode(key.slice(RailStudio.key.length)),run);
   if(best[1])break;
  }
  if(JSON.stringify(best)!==before)write('studio-best',best);
 }catch{}
}
function badgeEvidence(book){
 let best=0;
 try{best=Number(localStorage.getItem('last-train-v1-best'))}catch{}
 const p=book||Passbook.collect((k,empty)=>k==='classic'?best:load(k,empty));
 const {classic,vigil:guard,sixth:storyEnds,mirror:mask}=p;
 const progress={found:p.found,runs:p.watch[1]};
 const stats={best:p.route[0],win:p.route[1]};
 const gate={best:p.gate[0],wins:p.gate[1]};
 const ranks=p.cases.filter(v=>v>0);
 const joined=p.badges.includes(24)||load('two')?.stage===5;
 const patrol={pages:p.notes,wins:p.night.slice(0,2),perfect:p.night[2]};
 const lab={count:p.yard[0],perfect:p.yard[1]};
 const calendar=RailDates.stats(p.puzzles);
 const independent=r=>r[1]===7&&r[2]===0&&r[3]===0;
 const works=Array.isArray(p.works)?p.works:[];
 const snow=p.snow.slice(0,3),splice=Array.isArray(p.splice)&&p.splice.length===9?p.splice:Array(9).fill(0);
 return [
  ['初见','首次取证成功',progress.found.length>=1],
  ['放映员','收录 5 份异常',progress.found.length>=5],
  ['全知之眼','收齐 15 份异常',progress.found.length===15],
  ['最后一帧','完成九段录像',progress.runs>0],
  ['辨谎','经典值班答对一节并完成结算',classic>=1],
  ['到站平安','经典值班三节全对',classic===3],
  ['路线员','封锁线结算达 500 分',stats.best>=500],
  ['潮声','封锁线抵达海岸',stats.win>0],
  ['日历','每日挑战结算取得分数',p.daily.some(([,x])=>x>0)],
  ['寻人','调查故事完成一次结局',storyEnds.length>0],
  ['家书','找到故事的隐藏结局',storyEnds.includes(3)],
  ['逆时针','收齐调查故事四种结局',storyEnds.length===4],
  ['快门','守夜结算达 500 分',Math.max(...guard)>=500],
  ['不眠','深夜或无尽结算达 2000 分',Math.max(guard[1],guard[2])>=2000],
  ['同行者','完成一局谁没车票',p.group],
  ['摆渡人','通过零号车厢',p.zero],
  ['检票员','三夜检票坚持到最后一位乘客离站',gate.wins>0],
  ['分毫不差','连续 20 人检票全部正确',gate.best>=2950],
  ['借来的脸','在镜中来客经历一种结局',mask.length>0],
  ['第二张票','镜中来客全对后再买一张票',mask.includes(3)],
  ['千面','收集镜中来客全部四种结局',mask.length===4],
  ['见习侦探','破解十二宗疑案的任意一案',ranks.length>0],
  ['卷宗归档','完成十二宗疑案的全部案件',ranks.length===12],
  ['星夜','十二宗疑案收齐 36 颗星',ranks.reduce((x,y)=>x+y,0)===36],
  ['接线员','在隔窗密语完成五关核验',joined],
  ['留声','夜巡时找回第一篇手记',patrol.pages.length>0],
  ['夜巡员','在主线夜巡完成三站',patrol.wins.some(n=>n>0)],
  ['逐影','在追猎模式下通过主线夜巡',patrol.wins[1]>0],
  ['第四张底片','找回主线夜巡的三篇手记',patrol.pages.length===3],
  ['孤灯','单次主线巡查中找齐手记，无失误且未点提示差异',patrol.perfect>0],
  ['异乡人','通过任一图纸室挑战',lab.count>0],
  ['领航员','图纸室挑战取回暗号，无失误且未点提示差异',lab.perfect>0],
  ['开闸','暗格牌局结算时至少通过一站',p.cards[0]>0],
  ['末票','在暗格牌局通过全部五站',p.cards[1]>0],
  ['不动声色','暗格牌局五站零失误，不查询出牌建议',!!p.cards[2]],
  ['有主之物','在第零站归还一件失物',p.relics.length>0],
  ['九格抽屉','收集九种失物的归还记录',p.relics.length===9],
  ['第十六人','在第零站完成一次结局',p.claim[0]>0],
  ['信号员','在第零站接通十七年前的信号',p.claimEnds.includes(2)],
  ['物归原主','在第零站亲手修好全部设备，取得 2550 分',p.claim[1]===2550],
  ['跟车生','完成任意一课夜班实训',p.school.some(Boolean)],
  ['结业','完成全部九课夜班实训',p.school.every(Boolean)],
  ['独当一面','夜班实训集齐 27 星',p.school.every(v=>v===3)],
  ['出勤','在值班日历留下任意一份成绩',calendar.total>0],
  ['整周夜班','每日谜题连续七天当日交卷',calendar.longest>=7],
  ['只凭证词','每日谜题三节全对，未使用推演和测温',p.puzzles.some(independent)],
  ['另一班车','完成一次同题挑战',p.races.length>0],
  ['同路人','同题挑战三节全对，未使用推演和测温',p.races.some(independent)],
  ['雪地足迹','在雪线回声首次截获红伞',p.snow[3]>0],
  ['出隧道','雪线回声通过三个故事区段',snow.every(Boolean)],
  ['九盏灯','雪线回声集齐九星',snow.every(n=>n===3)],
  ['雪中巡查','雪线回声累计五次三星截获，含自由线路',p.snow[4]>=5],
  ['印票员','在工坊题匣保存第一套作品',works.length>0],
  ['层层追问','题匣里有一套直接、一层、两层反证递进的三阶题',works.some(code=>RailStudio.decode(code)?.ranked)],
  ['三张请柬','在工坊题匣同时收录三套不同的作品',works.length>=3],
  ['应邀赴约','手作班次三节全对，未使用推演和测温',p.studio[1]===1],
  ['带尾','修好一卷剪接室故事录音',splice.some(Boolean)],
  ['第六声道','修好全部九卷故事录音',splice.every(Boolean)],
  ['无缝接带','剪接室九卷集齐 27 星',splice.every(n=>n===3)],
  ['电话那端','听过第六声道的全部三种尾声',p.spliceEnds.length===3]
 ];
}
const Career=(()=>{
 importWorkshopResults();
 const dataKey='career-v1';
 const state=load(dataKey,{owned:[],unread:[],wear:-1,cover:0});
 const btn=railButton;
 const art=[
  ['night','雾港末班',0,50],['dawn','日出时分',2,52],['platform','三个她',4,51],
  ['mirror','镜中倒影',6,56],['zero','沉没的时钟',8,50],['lantern','花灯夜渡',12,79],
  ['vault','寄存处',16,50],['dispatch','夜班调度',24,66],['cabin','隧道尽头',32,56],['snow','雪线回声',40,68],
  ['printer','车站印票室',48,72],['splice','第六声道',54,70],['keeper','守灯人',60,52]
 ];
 const rank=['见习列车员','夜班乘务员','巡查员','站务长','雾港督察','特级调度员','终身站长','雪线领航员','雾港守望者','夜航总调度','全线守灯人'];
 const min=[0,3,6,10,16,24,32,40,48,54,60];
 const route=[...Array(4).fill('watch'),'classic','classic','journey','journey','journey','story','story','story',
   'vigil','vigil','party','zero','checkpoint','checkpoint','mirror','mirror','mirror',
   'casebook','casebook','casebook','duo','patrol','patrol','patrol','patrol','patrol','yard','yard',
   'cards','cards','cards','claim','claim','claim','claim','claim','school','school','school',
   'calendar','calendar','calendar','cgDuel','cgDuel',
   ...Array(4).fill('snow'),...Array(4).fill('studio'),...Array(4).fill('splice')];
 const place={watch:'异常监控',classic:'经典三关',journey:'封锁线',story:'第六张票',vigil:'守夜',
  party:'谁没车票',zero:'零号车厢',checkpoint:'检票口',mirror:'镜中来客',casebook:'十二宗疑案',duo:'隔窗密语',patrol:'地下夜巡',yard:'图纸室',
  cards:'暗格牌局',claim:'第零站',school:'夜班实训',calendar:'值班日历',cgDuel:'同题挑战',
  snow:'雪线回声',studio:'证词工坊',splice:'剪接室'};
 const records=new Set(['records','line-stats','sixth-ends','vigil-best','party-finished','zero-win','gate-stats','mirror-ends','cases-v1','two','patrol-log','yard-log','cards-best','claim-stats','school-log','classic-journal']);
 for(const key of ['snow-log','studio-book','studio-best','splice-log'])records.add(key);
 const rankId=()=>min.filter(n=>n<=state.owned.length).length-1;
 const read=()=>state.unread.length;
 const save=()=>write(dataKey,state);
 let table=[],filter=0,ready=false,category='';
 function certificate(){
  refresh();
  const cover=art[state.cover]?.[2]<=state.owned.length?art[state.cover]:art[0];
  RailCertificate.show({rank:rank[rankId()],cover:cover[0],
   earned:state.owned.slice(),total:table.length,day:RailDates.today(),
   pin:state.owned.includes(state.wear)?table[state.wear]?.[0]||'':''});
 }
 function refresh(){
  const saved=load(dataKey);
  if(Array.isArray(saved?.owned)&&Array.isArray(saved.unread)){
   state.owned=[...new Set([...state.owned,...saved.owned])].filter(k=>Number.isInteger(k)&&k>=0&&k<route.length);
   state.unread=saved.unread.filter(k=>state.owned.includes(k));
   state.wear=saved.wear;state.cover=saved.cover;
  }
  table=badgeEvidence();
  const before=state.owned.length;
  table.forEach((badge,i)=>{
   if(state.owned.includes(i))badge[2]=true;
   else if(badge[2]){state.owned.push(i);state.unread.push(i)}
  });
  if(state.owned.length>before){
   save();
   if(ready&&!sheet.open&&screen!=='live'&&screen!=='patrolRun'){
    const n=state.owned.length-before;
    const reward=art.find(a=>before<a[2]&&a[2]<=state.owned.length);
    notify('获得徽章 · '+(n===1?table[state.owned.at(-1)][0]:n+' 枚')+(reward?'　解锁封面「'+reward[1]+'」':''));
   }
  }
  $('files').classList.toggle('unread',read()>0);
  ready=true;
  return table;
 }
 function markRead(){
  if(!read())return;
  state.unread=[];save();$('files').classList.remove('unread');
 }
 function title(){
  if(screen!=='home')return;
  const artId=art[state.cover]&&art[state.cover][2]<=state.owned.length?state.cover:0;
  const [img,,,focus]=art[artId];
  stage.style.setProperty('--cover','url('+img+'.webp)');
  stage.style.setProperty('--focus',focus+'%');
  const label=stage.querySelector('.poster>.tag');
  if(label){
   label.innerHTML='K731　/　23:47　·　雾港线'+
    (state.owned.includes(state.wear)?'<button class="pinned" data-do="medalInfo:'+state.wear+'">✦ '+table[state.wear][0]+'</button>':'');
  }
  const info=stage.querySelector('.facts span');
  if(info&&state.owned.length)info.textContent='徽章 '+state.owned.length+' / '+table.length;
 }
 function summary(){
  const n=state.owned.length,now=rankId();
  return '<div class="rankHeader"><div class="tag">K731　/　通行证</div><div class="bar"><h2>'+rank[now]+'</h2><strong>'+n+' / '+table.length+' 枚</strong></div>'+
   '<div class="stampTrack" aria-hidden="true">'+table.map(b=>'<i class="'+(b[2]?'stamped':'')+'"></i>').join('')+'</div>'+
   '<div class="stampLink">'+btn('certificate','印制通行证　↗')+'</div>'+
   '<small>'+(now===rank.length-1?'全部徽章已收集':('再得 '+(min[now+1]-n)+' 枚晋升「'+rank[now+1]+'」'))+
   (state.owned.includes(state.wear)?'　·　佩戴中　'+table[state.wear][0]:'')+'</small></div>';
 }
 function panel(){
  refresh();
  const n=state.owned.length;
  $('badges').innerHTML=summary()+
    '<div class="actions">'+btn('medals','值班徽章'+(read()?' · '+read()+' 枚新获得':'')+' →','on')+btn('covers','更换车站封面')+btn('passbook','成绩迁移')+'</div>'+
    '<div class="secretLine"><div><div class="tag">CAM 00　/　隐藏线路</div><h2>零号车厢</h2><p>'+(n<3?'获得任意 3 枚值班徽章即可进入。':'穿过积水，避开巡逻，找齐月、雨、灯。')+'</p></div>'+
    btn('zero',n<3?n+' / 3':zero&&!zero.finished?'继续':'进入','hot',n<3)+'</div>';
 }
 function room(choice=0,scroll=true){
  refresh();filter=choice;
  const order=table.map((_,i)=>i).filter(i=>(!category||category===route[i])&&(!choice||(choice===1?!table[i][2]:table[i][2])));
  const options=Object.keys(place).map(key=>{
   const group=table.filter((_,i)=>route[i]===key);
   return '<option value="'+key+'" '+(key===category?'selected':'')+'>'+place[key]+'　'+group.filter(b=>b[2]).length+' / '+group.length+'</option>';
  }).join('');
  order.sort((a,b)=>Number(state.unread.includes(b))-Number(state.unread.includes(a)));
  const tiles=order.map(i=>{
   const [name,desc,got]=table[i],tag=state.wear===i?'佩戴中':state.unread.includes(i)?'新获得':got?'已获得':'未获得';
   return btn('medalInfo:'+i,'<span><em>'+pad(i+1)+'</em>'+place[route[i]]+'<small>'+tag+'</small></span>'+
    '<b>'+name+'</b><small>'+desc+'</small>',got?'earned':'');
  });
  page('medals','值班徽章','<div class="bar"><h2>值班徽章</h2>'+btn('archive','返回档案')+'</div>'+summary()+
   '<div class="tabs medalTabs">'+['全部','未获得','已获得'].map((label,i)=>btn('filterMedals:'+i,label,i===choice?'on':'')).join('')+btn('covers','更换封面')+'</div>'+
   '<div class="medalSelect"><label>按玩法查看<select id="medalSource"><option value="">全部玩法</option>'+options+'</select></label><small>显示 '+order.length+' 枚</small></div>'+
   (tiles.length?'<div class="honors">'+tiles.join('')+'</div>':'<div class="guide">'+(choice===1?(category?'本玩法徽章已收齐。':'所有徽章已收齐。'):'在对应模式完成徽章条件，就能在这里佩戴。')+'</div>')+
   '<div class="actions">'+btn('archive','返回档案')+btn('home','返回车站')+'</div>',scroll);
  $('medalSource').onchange=e=>{category=e.target.value;room(filter,false);$('medalSource').focus({preventScroll:true})};
  markRead();
 }
 function detail(i){
  const [name,desc,got]=table[i];
  const buttons=[['关闭']];
  if(got){
   buttons.push([state.wear===i?'摘下徽章':'佩戴徽章',()=>{
    state.wear=state.wear===i?-1:i;save();
    if(screen==='home')title();else room(filter,false);
   },'on']);
  }
  if(route[i]!=='zero'||state.owned.length>=3)buttons.push(['前往'+place[route[i]],()=>{
    if(route[i]==='classic')location.href='classic.html';
    else actions[route[i]]();
  },'hot']);
  popup(pad(i+1)+'　'+name,'<div class="tag">'+place[route[i]]+'　/　'+(got?'已获得':'未获得')+'</div><p>'+desc+'</p>'+
   (got?'<p>可将这枚徽章佩戴在车站首页。</p>':route[i]==='zero'&&state.owned.length<3?'<p>先获得 3 枚徽章，解锁零号车厢。</p>':''),buttons);
 }
 function chooseCover(){
  refresh();
  const tiles=art.map(([img,name,min],i)=>{
   const locked=min>state.owned.length;
   const tag=locked?'需 '+min+' 枚':i===state.cover?'当前封面':'可用';
   return btn('coverPreview:'+i,'<img src="'+img+'.webp" alt=""><span>'+name+'<small>'+tag+'</small></span>',locked?'sealed':i===state.cover?'on':'');
  });
  page('covers','车站封面','<div class="bar"><h2>车站封面</h2>'+btn('archive','返回档案')+'</div>'+
   '<p>已获得 '+state.owned.length+' 枚徽章。点击画面可预览，应用后在当前浏览器生效。</p>'+
   '<div class="coverWall">'+tiles.join('')+'</div><div class="actions">'+btn('medals','收集徽章')+btn('home','返回车站')+'</div>');
 }
 function preview(i){
  const [img,name,min]=art[i],need=min-state.owned.length;
  const buttons=[['返回']];
  if(need<=0)buttons.push(['设为封面',()=>{state.cover=i;save();home()},'hot']);
  else buttons.push(['查看徽章',()=>room(1)]);
  popup(name,'<img class="full" src="'+img+'.webp" alt="'+name+'">'+(need>0?'<p>还需 '+need+' 枚徽章。</p>':''),buttons);
 }
 Object.assign(actions,{certificate,medals:()=>{category='';room()},medalInfo:detail,covers:chooseCover,coverPreview:preview,filterMedals:i=>room(i,false)});
 refresh();title();
 window.addEventListener('station-home',()=>{refresh();title()});
 window.addEventListener('record-save',e=>{if(records.has(e.detail))refresh()});
 window.addEventListener('pageshow',e=>{if(e.persisted){refresh();title()}});
 if(location.hash==='#medals')room();
 if(location.hash==='#covers')chooseCover();
 return {panel,refresh};
})();
function badgePanel(){Career.panel()}
function badges(){return Career.refresh()}
