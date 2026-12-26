'use strict';
const Soundscape=(()=>{
 const btn=document.getElementById('audio');
 const classic=!!btn.querySelector('svg');
 const key='night-express-mix';
 let mix={railbed:63,storm:45,effects:54},enabled=false,place='home',ctx=null;
 try{Object.assign(mix,JSON.parse(localStorage.getItem(key)))}catch{}
 const tracks={};
 const levels={station:[.18,1],cabin:[.55,.95],moving:[1,.33],silent:[0,0]};
 const atStation=['home','journey','archive','zero','zeroEnd','story','storyEnd','party','partyEnd','secret','duo','duoPlay','duoEnd'];
 function update(){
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
   if(on){resume();cue()}else stop();
 }
 function knock(){
   if(!enabled||document.hidden)return;
   const el=tracks.knock;el.currentTime=0;
   el.play().catch(()=>{});
 }
 function settings(){
   const names={railbed:'列车',storm:'雨声',effects:'交互和警报'};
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
 return {cue,knock,settings,place(id){place=id;update()}};
})();
