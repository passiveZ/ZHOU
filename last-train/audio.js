'use strict';
const Soundscape=(()=>{
 const btn=document.getElementById('audio');
 const classic=!!btn.querySelector('svg');
 const key='night-express-mix';
 let mix={railbed:63,storm:45,effects:54,voice:68},enabled=false,place='home',ctx=null;
 try{Object.assign(mix,JSON.parse(localStorage.getItem(key)))}catch{}
 const tracks={};
 const levels={station:[.18,1],cabin:[.55,.95],moving:[1,.33],silent:[0,0]};
 const atStation=['shadow','shadow0','shadow1','shadow2','shadowReport','shadowFinal','shadowLast','splice','splice0','splice1','splice2','spliceReport','spliceFinal','snow','snow0','snow1','snow2','snowReview','snowEnd','snowFinal','patrol','patrolEnd','patrolRun','school','schoolEnd','calendar','home','claim','claim0','claim1','claim2','claim3','claim4','journey','archive','zero','zeroEnd','story','storyEnd','party','partyEnd','secret','duo','duoPlay','duoEnd'];
 const lines=[
   '各位旅客，这是今晚最后一趟车。请看一看，你身边的人。',
   '请出示车票，依次接受查验。请勿遮挡面部。',
   '监控室请注意，请检查监控画面。',
   '夜班开始。听到敲门声，请立即锁门。',
   '终点站，东海岸到了。请下车。',
   '车上多了一个人。',
   '站台上有三个人，使用了同一个名字。',
   '请不要照镜子。里面的那个人，跟你长得一样。',
   '第一节车厢，请用广播里的人数核对计数，伪人一定说假话。',
   '第二节车厢，听到“我和某人”时，请把说话的人也算进去。',
   '第三节车厢，只有前提成立、结论却不成立，条件证词才是假话。',
   '零点已到。下一站，时刻表上没有记载。',
   '请认领你丢失的物品。每一批旅客中，都有一位冒领者。',
   '第二批旅客，请到窗口。有人把十七年前的东西，留到了今晚。',
   '最后六位旅客，请靠近柜台。钟声响起时，千万不要回头。',
   '值班员，请把你的工牌，放进最后一个空抽屉。',
   '信号已变红。那一年的末班车，已经停下来了。',
   '雪线封闭。在风雪盖住脚印前，找到那把红伞。',
   '隧道里的回声听不远。必要时，拉下红闸，让它停一轮。',
   '前方有暴雪。还能加速一次。',
   '末班车已安全通过。值班员，辛苦了。把那把伞留在车上吧。',
   '剪接室收到五段录音。请注意，没有人会说出自己的座位号。',
   '听，录音里还有别的声音。请对照座位图。',
   '最后五段录音，请查明每一段的主人。',
   '录音已经接好。值班员，最后这句，是你说的吗？',
   '请依次开灯。灯下每多一名人类，玻璃上就多一道黑影。',
   '请留意斜向的灯光。',
   '另一排斜灯亮了。别漏掉没被照到的人。',
   '值班员，站台已经清空。您身后……'
 ];
 const caption=document.createElement('div');
 caption.className='caption';
 caption.setAttribute('role','status');
 document.body.append(caption);
 let pa=null,captionTimer,spoken=new Set();
 const channel=()=>({home:0,check:1,watch:2,live:3,story:6,cabin:6,mirror:7,moving:0,car0:8,car1:9,car2:10,midnight:11,claim0:12,claim1:13,claim2:14,claim3:15,claim4:16,snow0:17,snow1:18,snow2:19,snowFinal:20,splice0:21,splice1:22,splice2:23,spliceFinal:24,shadow0:25,shadow1:26,shadow2:27,shadowFinal:28})[place];
 function clearSpeech(){
   if(pa){pa.pause();pa=null}
   caption.textContent='';clearTimeout(captionTimer);
 }
 function announce(id,force=false){
   if(!enabled||document.hidden||id===undefined||(!force&&spoken.has(id)))return;
   clearSpeech();
   spoken.add(id);
   caption.textContent='广播　'+lines[id];
   const showFor=[6800,6700,4200,5700,4500,2900,4700,6300,6650,7000,7750,5050,7040,7860,7120,5960,6310,5620,7370,3890,7920,7180,5300,4860,7000,7160,2560,4490,4940][id];
   captionTimer=setTimeout(clearSpeech,showFor+800);
   if(mix.voice>0){
    pa=new Audio('ann'+id+'.mp3');
    pa.volume=mix.voice/100;pa.play().catch(()=>{});
   }
 }
 function change(id,force=false){
   const before=channel();
   place=id;update();
   if(!force&&before===channel())return;
   clearSpeech();
   announce(channel(),force);
 }
 function update(){
   if(pa)pa.volume=mix.voice/100;
   const [rail,rain]=levels[place==='cabin'?'cabin':atStation.includes(place)?'station':'moving'];
   if(!tracks.railbed)return;
   tracks.railbed.volume=rail*mix.railbed/100;
   tracks.storm.volume=rain*mix.storm/100;
   tracks.knock.volume=.58*mix.effects/100;
 }
 function resume(){
   if(!enabled||document.hidden)return;
   ctx?.resume().catch(()=>{});
   for(const el of [tracks.railbed,tracks.storm])el.play().catch(()=>{});
 }
 function stop(){
   clearSpeech();
   ctx?.suspend().catch(()=>{});
   Object.values(tracks).forEach(el=>el.pause());
 }
 function cue(from=290,to=60,duration=.09){
   if(!enabled||document.hidden||!ctx||!mix.effects)return;
   const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
   oscillator.frequency.setValueAtTime(from,t);
   oscillator.frequency.exponentialRampToValueAtTime(to,t+duration);
   gain.gain.setValueAtTime(.0017*mix.effects,t);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   oscillator.connect(gain).connect(ctx.destination);
   oscillator.start();oscillator.stop(t+duration);
 }
 function set(on){
   if(on&&!tracks.railbed){
    for(const name of ['railbed','storm','knock']){
      const el=tracks[name]=new Audio(name+'.mp3');
      el.loop=name!=='knock';
    }
    try{ctx=new AudioContext()}catch{}
    update();
   }
   enabled=on;
   btn.setAttribute('aria-pressed',String(on));
   if(classic)btn.querySelector('use').setAttribute('href',on?'#sound':'#silent');
   else btn.textContent=on?'音效 开':'音效 关';
   if(on){resume();cue();announce(channel(),true)}else stop();
 }
 function knock(){
   if(!enabled||document.hidden)return;
   const el=tracks.knock;el.currentTime=0;
   el.play().catch(()=>{});
 }
 // Lazily load footsteps and camera effects. Local files can play directly.
 function effect(name,gain=1,pan=0,pitch=1){
   if(!enabled||document.hidden||!mix.effects)return;
   let el=tracks[name];
   if(!el){
    el=tracks[name]=new Audio(name+'.mp3');
    if(location.protocol!=='file:'&&ctx?.createStereoPanner){
     try{
      el.balance=ctx.createStereoPanner();
      ctx.createMediaElementSource(el).connect(el.balance).connect(ctx.destination);
     }catch{}
    }
   }
   if(el.balance)el.balance.pan.value=Math.max(-1,Math.min(1,pan));
   el.volume=Math.min(1,mix.effects*gain/100);
   el.preservesPitch=false;el.playbackRate=pitch;
   el.currentTime=0;
   el.play().catch(()=>{});
 }
 function audition(name,gain=1){
   if(!enabled)set(true);
   clearSpeech();
   for(const id of ['glassbell','ticker','whistle','reels'])tracks[id]?.pause();
   effect(name,gain);
 }
 function settings(){
   const names={railbed:'列车',storm:'雨声',effects:'交互和警报',voice:'列车广播'};
   popup('声音设置',Object.keys(names).map(k=>'<label class="row">'+names[k]+'<input type="range" style="width:47%;margin-left:auto" min="0" max="100" data-vol="'+k+'" value="'+mix[k]+'"><output>'+mix[k]+'</output></label>').join('')+'<p>音量会保留。每次重新打开页面时声音默认关闭。</p>',[[enabled?'全部静音':'开启声音',()=>set(!enabled)],['完成']]);
   document.querySelectorAll('[data-vol]').forEach(el=>{
     el.oninput=()=>{
       mix[el.dataset.vol]=+el.value;
       el.nextElementSibling.textContent=el.value;update();
       try{localStorage.setItem(key,JSON.stringify(mix))}catch{}
     };
     el.onchange=()=>cue();
   });
 }
 btn.onclick=()=>set(!enabled);
 document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',resume);
 function radio(){
   const labels=['末班车','请出示车票','监控室','夜班开始','东海岸','多出的乘客','同名者','镜子','计数证词','自指证词','条件证词','零点广播','寄存处','第二批旅客','不要回头','空抽屉','红色信号','雪线封闭','隧道红闸','前方暴雪','留在车上','剪接室','背景声','五段录音','最后一句','验影灯','斜向灯光','暗处的旅客','您身后'];
   popup('车站广播','<p>选择一条回放。播放会开启声音，广播音量沿用当前设置。</p><div class="ballot" id="program">'+labels.map((v,i)=>'<button data-n="'+i+'">'+v+'</button>').join('')+'</div><p id="subtitle"></p>',[['停止播放',clearSpeech]]);
   document.getElementById('program').onclick=e=>{
     if(!e.target.dataset.n)return;
     const i=Number(e.target.dataset.n);
     if(!enabled)set(true);
     announce(i,true);
     document.getElementById('subtitle').textContent=lines[i];
   };
   document.getElementById('sheet').addEventListener('close',clearSpeech,{once:true});
 }
 return {line:id=>lines[id],cue,knock,settings,announce,place:change,radio,effect,audition};
})();
