let online=false,guest=false
const c=cv.getContext('2d'),art=new Image,colors=['#ff345d','#29bdff'],names='烈风 霜刃 铁山 桃乐 影蛇 炎舞 赤铠 夜魅 雷克 星岚 零度 云宗 虎魄 绯鬼 音速 金狮 月绫 熔拳 白牙 翠翎 沙鹰 澜电 玄岳 铃心 闪橙 狐隐 竹山 星渊 焰翼 沧浪 犀锋 蔷薇 斩夜'.split(' '),types=['疾速型','均衡型','力量型','敏捷型'],keys=['adwsfgh',['arrowleft','arrowright','arrowup','arrowdown','j','k','l']],held={},pick=[0,1]
art.src='faces.jpg'
const newArt=new Image
newArt.src="relay.jpg"
const extraArt=new Image
extraArt.src='challengers.jpg'
const season=new Image
season.src='season.jpg'
const count=names.length,cols=Math.ceil(count/2)
function moveCursor(i,n){
 if(n<2)return (i+(n?1:count-1))%count
 return i<cols?Math.min(count-1,i+cols):i-cols
}
const stage=new Image
stage.src='arena.jpg'
let buffer={},impact=0,events=[]
function consume(k){
 const tap=buffer[k]>0
 delete buffer[k]
 return tap||held[k]
}
let mode='select',turn=0,players,clock,shots,msg,t=0,freeze,tiles=[],sparks=[]
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function label(s,x,y,size,f='white',align='center'){c.fillStyle=f;c.font='italic 1000 '+size+'px Arial,sans-serif';c.textAlign=align;c.fillText(s,x,y)}
function face(i,x,y,w,h,mirror=false){
 const [sheet,n,rowCount,slot]=i===11||i>=28?[season,3,2,i===11?0:i-27]:
  i<16?[art,4,4,i]:i<24?[extraArt,4,2,i-16]:[newArt,2,2,i-24]
 if(!sheet.naturalWidth)return
 const a=sheet.width/n,b=sheet.height/rowCount
 c.save();c.translate(x+(mirror?w:0),y);c.scale(mirror?-1:1,1)
 c.drawImage(sheet,(slot%n)*a+4,Math.floor(slot/n)*b+4,a-8,b-8,0,0,w,h)
 c.restore()
}
function select(){
c.clearRect(0,0,1440,720)
for(let j=0;j<2;j++){
drawRoster(j)
if(online&&j!==+guest){
 const cx=j?1150:290
 label('?',cx,228,148,'#605886')
 label(ready[j]?'对手已锁定':'对手选人中',cx,307,32,colors[j])
 label('阵容保密',cx,355,22,'#c1bad9')
 continue
}
let i=pick[j],f=colors[j];c.save();if(j){c.translate(1440,0);c.scale(-1,1)}
c.beginPath();c.moveTo(0,0);c.lineTo(594,0);c.lineTo(478,419);c.lineTo(0,419);c.closePath();c.fillStyle=f;c.fill();c.clip();face(i,0,-42,588,588)
let g=c.createLinearGradient(0,230,0,420);g.addColorStop(0,'transparent');g.addColorStop(1,'#08081bee');rect(0,220,590,200,g);c.restore()
c.save();c.translate(j?846:594,0);c.transform(1,0,j?.28:-.28,1,0,0);rect(-4,0,8,419,f);rect(j?-17:15,0,2,419,f);c.restore()
let x=j?1325:115;rect(x-44,300,88,39,f);label((j+1)+'P',x,330,30);label(names[i],j?1373:67,396,61,'white',j?'right':'left');let [name,desc,trait,tint]=skills[i],u=j?1149:291
rect(u-242,196,484,98,'#09081be6')
label((online||j?'U':'R')+'  '+name+' · '+desc,u,235,22,tint)
label(trait,u,273,22)
rect(u-226,51,452,47,'#100c24eb')
label('援护 · '+support[i][0]+'  '+support[i][3],u,82,20,tint)
label(types[i%4],j?1161:279,388,23,f)
rect(u-242,103,484,41,'#0b081fe6')
label(normals[i][2],u,131,21,'#ffe490')
{
 const [move,desc]=tricks[i]
 rect(u-242,146,484,48,'#0b081ff0')
 label((online||j?'O':'Q')+'  '+move+' · '+desc,u,178,21,tint)
}
}
label('三人接力',720,77,40);label('TEAM SELECT',720,109,17,'#bcaad6')
c.shadowBlur=28;c.shadowColor='#a542ff';label('VS',711,291,134);c.shadowBlur=0
label(online?'仅自己可见':'点击头像加入 '+(turn+1)+'P',720,365,21,colors[turn])
label(online?'J 加入 · K 撤回':'F / J 加入 · G / K 撤回',720,405,20)
label('点击队员可移除',720,454,19,'#aca3c6')
tiles=[]
for(let i=0;i<count;i++){
 const x=(i<cols?10:52)+i%cols*84,y=498+Math.floor(i/cols)*111
 tiles.push([x,y])
 rect(x-2,y-2,80,80,i>=28||i===11?'#ffc456':'#655d80')
 face(i,x,y,76,76)
 rect(x,y+78,76,23,'#140e21dc');label(names[i],x+38,y+96,18,i>=28||i===11?'gold':'white')
 pick.forEach((p,j)=>{
  if(online&&j!==+guest)return
  const slot=squads[j].indexOf(i)
  if(p===i){c.strokeStyle=colors[j];c.lineWidth=4;c.strokeRect(x-2,y-2,80,80)}
  if(slot<0)return
  let u=x+j*38;rect(u,y,38,21,colors[j]);label((j+1)+'P·'+(slot+1),u+19,y+16,14)
 })
}}
cv.onclick=e=>{
 if(mode!='select')return
 const a=cv.getBoundingClientRect(),x=e.offsetX*1440/a.width,y=e.offsetY*720/a.height
 if(y>=422&&y<476){
  for(let j=0;j<2;j++){
   const n=Math.floor((x-(j?932:60))/153)
   if(n<0||n>2||online&&(j!==+guest||ready[j]))continue
   squads[j].splice(n,1);turn=j;cached='';ui()
  }
 }
 tiles.forEach(([u,v],i)=>{if(x>=u&&x<u+76&&y>=v&&y<v+101)editTeam(turn,i)})
}
function ui(){
if(online){netUI();return}
go.disabled=mode==='select'&&!squads.every(validSquad)
random.disabled=false
random.textContent=mode=='select'?'⚄　随机组队':'重新选人'
go.textContent=({select:'开始对战　↵',play:'暂停　Esc',pause:'继续对战',end:'再战一场',round:'下一回合'})[mode]
bar.innerHTML=['A D|W|S|F|G|R|Q|H|V','← →|↑|↓|J|K|U|O|L|M'].map((s,j)=>'<span><b style="color:'+colors[j]+'">'+(j+1)+'P　</b>'+s.split('|').map((k,i)=>'<kbd>'+k+'</kbd>'+['移动','跳','防','拳','踢','技一','技二','必杀','闪'][i]).join(' ')+'</span>').join('')
}
ui()
random.onclick=()=>{if(mode==='select'){shuffleTeam(0);shuffleTeam(1)}else{mode='select';clearTeams();ui()}}
function action(){
 if(mode==='play')mode='pause'
 else if(mode==='pause')mode='play'
 else startBout()
 ui()
}
go.onclick=action
help.onclick=()=>{if(mode=='play')action();info.showModal()}
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>full.textContent='请按 F11')
onkeydown=e=>{if(info.open)return;let k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey)return
if(k.startsWith('arrow')||k=='enter')e.preventDefault()
held[k]=true;if(e.repeat)return
if(mode==='play'&&['z','x','b','n','v','m','q','o','e','i','w','arrowup','f','g','h','r','j','k','l','u'].includes(k))buffer[k]=8
if(k=='enter'||k=='escape'&&['play','pause'].includes(mode))action()
if(mode=='select')keys.forEach((s,j)=>{let n=s.indexOf(k);if(n===4||n===5)editTeam(j,pick[j],n===5);if(n>=0&&n<4)pick[j]=moveCursor(pick[j],n)})}
onkeyup=e=>held[e.key.toLowerCase()]=false
onblur=()=>{buffer={};for(let k in held)held[k]=false;if(mode=='play')action()}
const clamp=x=>Math.max(75,Math.min(1365,x))
function heal(p,n){if(p.hp>0)p.hp=Math.min(100,p.hp+n)}
function hit(p,q,d,skill=-1,direction=p.dir,extra=0){
if(q.evade>4)return false
q.evade=0
if(q.block&&(q.dir===direction||!q.guard||q.broken))q.block=false
if(q.rush||q.roll)return false
if(q.i===11&&q.parry&&q.dir===-direction){
 q.parry=0;q.atk=0;q.flash=0;q.qi=3;q.stun=0
 feedback(q,'化劲','#83fff1')
 q.counter=1
 return false
}
if(!q.block&&q.i===25&&q.field){
 q.field=null;q.x=clamp(q.x+direction*140);feedback(q,'替身','#ff6677');return false
}
if(!q.block&&q.shield){q.shield=false;feedback(q,'格挡','#88efff');return false}
if(!q.block){
if(p.i===28&&p.y<600)d+=2
if(p.i===29&&q.slow)d+=2
if(p.i===31&&q.mark)heal(p,2)
if(skill===29)q.slow=90
if(skill===31)q.mark=160
if(p.i===25&&q.burn)d+=2
if(skill===25)q.burn=61
if(p.i===27){
 if(!p.broken)p.guard=Math.min(100,p.guard+3)
 if(p.field&&(skill===27||skill===30))q.slow=60
}
if(p.i===16&&p.y<600)d+=3
if(p.i===18&&q.hp<=35)d+=2
if(p.i===20&&Math.abs(p.x-q.x)>500)d+=2
if(p.i===23&&p.window)d+=2
if(p.i===1&&q.slow)d+=3
if(p.i===5&&p.hp<=50)d+=3
if(p.i===12&&q.y<600)d+=5
if(p.i===13&&p.hp<30)heal(p,3)
if(q.i===30&&q.field&&q.field.age<60)d=Math.ceil(d*.55)
if(q.i===2)d=Math.max(1,d-2)
if(q.i===2&&q.field)d=Math.max(1,Math.ceil(d*.5))
if(p.i===7&&p.field&&p.field.drain<9){
 const n=Math.min(3,100-p.hp)
 heal(p,n);p.field.drain+=n
}
if(skill===1)q.slow=120
if(skill===5)q.burn=101
if(skill===7)heal(p,8)

if(skill===21)q.slow=80
}
if(!q.block){
 p.chain=p.window?p.chain+1:1
 p.window=36
 impact=Math.max(impact,d>=15?5:3)
 feedback(q,'−'+Math.min(q.hp,d),d>=15?'#ffe06c':'white')
}else feedback(q,'防御','#72edff')
if(q.block&&q.i===6)q.armored=!q.armored
q.hp=Math.max(0,q.hp-(q.block?(q.armored?0:1):d));q.stun=q.block?5:13;q.x=clamp(q.x+direction*(q.block?20:d*(q.i===22?2.5:5)));q.en=skill===16&&!q.block?Math.max(0,q.en-15):Math.min(100,q.en+(q.i===17?16:10));p.en=Math.min(100,p.en+(p.i===14?24:16))
for(let i=0;i<22;i++)sparks.push({x:q.x,y:q.y-140,a:Math.random()*24-12,b:Math.random()*24-12,l:14,f:q.block?'cyan':'gold'})
const defended=q.block
if(defended&&q.i===11)q.qi=Math.min(3,(q.qi||0)+1)
if(defended&&q.i===6&&q.field)q.field.rebound=true
if(defended)spendGuard(q,Math.min(42,9+d+extra+(p.i===30?5:0)))
return !defended
}
function feedback(q,text,color){
 events.push({x:q.x,y:q.y-218,text,color,ttl:34})
}
function tick(){
if(impact){impact--;return}
if(freeze>0){freeze--;return}
clock--
const attacks=[]
events=events.filter(e=>--e.ttl)
for(const p of players){
 if(p.parry)p.parry--
 if(p.mark)p.mark--
 if(p.counter){
  p.counter=0
  shots.push({x:p.x,y:p.y-120,v:p.dir*28,p,skill:11,power:15})
 }
 defense(p)
 updateTrick(p)
 if(p.window)p.window--
 if(p.i===19&&p.hp<40&&!p.bloom&&p.hp>0){p.bloom=true;heal(p,5);feedback(p,'+5','#74ffba')}
 if(p.haste)p.haste--
 if(p.rideCD)p.rideCD--
 if(p.roll)p.roll--
 const key=p.j?'i':'e'
 if(p.i===3&&!p.evade&&!p.broken&&!p.rideCD&&buffer[key]){
  delete buffer[key]
  p.rideCD=240
  p.rush=24
  p.stun=p.atk=p.cancel=p.burn=p.slow=p.flash=0
  p.block=false
 }
 if(p.cancel)p.cancel--
 p.trail=Math.max(p.hp,p.trail-.65)
}
players.forEach((p,j)=>{
let q=players[1-j],down=n=>held[keys[j][n]]
if(p.cd)p.cd--
if(p.rush){attacks.push(()=>rush(p,q));return}
if(p.roll)return
if(p.flash)p.flash--
if(p.slow)p.slow--
status(p)
p.y=Math.min(600,p.y+(p.v+=1));if(p.y==600){p.v=0;p.extra=true}
if(p.evade)return
if(p.atk)p.atk--
if(p.stun){p.stun--;p.walk=0;p.cancel=0;return}
const special=j?'u':'r'
if(p.cancel&&((!p.cd&&buffer[special])||buffer[keys[j][5]])){
 p.atk=0;p.cancel=0
}
if(!p.atk){
p.block=!!down(3)&&p.y===600&&p.guard>0&&!p.broken;p.walk=0
if(p.block){spendGuard(p,.42);return}
if(!p.cd&&consume(special)){attacks.push(Object.assign(()=>cast(p,q),{special:true}));return}
p.walk=(+!!down(1)-!!down(0))*[8,7,6,7.5][p.i%4]*(p.i===0?1.2:1)*(p.slow?.45:1)*(p.haste?1.35:1)*(p.i===2&&p.field ? .6 : 1)
p.x=clamp(p.x+p.walk)
if(p.y===600&&consume(keys[j][2]))p.v=p.i===21?-27:p.i%4==3?-26:-23
else if(p.i===3&&p.extra&&buffer[keys[j][2]]&&consume(keys[j][2])){p.extra=false;p.v=-21}
p.jumping=down(2)
p.kind=p.en>=100&&consume(keys[j][6])?3:consume(keys[j][5])?2:consume(keys[j][4])?1:0
if(p.kind===3){p.atk=p.length=40;p.en=0}else if(p.kind)startNormal(p,q)
}
if(p.atk&&p.kind!==4&&p.length-p.atk===(p.kind===3?8:p.wind)){
if(p.i===18&&p.field&&!p.field.kind&&p.kind!==3){
 p.field.kind=p.kind;p.field.echo=21;p.field.life=p.field.age+32
}
if(p.kind==3)shots.push({x:p.x,y:p.y-130,v:p.dir*(13+((p.i>>2)%4)*2),p})
else attacks.push(()=>normalHit(p,q,poses))
}
})
const poses=players.map(({x,y})=>({x,y}))
if(attacks.length===2&&attacks.every(a=>a.special)&&Math.abs(players[0].x-players[1].x)<180&&Math.abs(players[0].y-players[1].y)<140){
 for(const p of players){p.cd=60;p.x=clamp(p.x-p.dir*95);p.stun=10;p.flash=0;feedback(p,'对撞','#ffed70')}
 impact=5
}else for(const attack of attacks)attack()
players.forEach(fieldTick)
players.forEach(assistTick)
for(const k in buffer)if(--buffer[k]<=0)delete buffer[k]
let [a,b]=players,d=b.x-a.x;if(!a.evade&&!b.evade&&Math.abs(d)<108&&Math.abs(a.y-b.y)<185){let m=(108-Math.abs(d))/2*(d<0?-1:1);a.x=clamp(a.x-m);b.x=clamp(b.x+m)}
shots=shots.filter(o=>{o.x+=o.v;let q=players[1-o.p.j];if(Math.abs(q.x-o.x)<75&&o.y>q.y-254&&o.y<q.y+20){if(hit(o.p,q,o.power||27,o.skill??30,Math.sign(o.v))&&o.assist!=null)assistEffect(o,q);return false}return o.x>0&&o.x<1440})
sparks=sparks.filter(o=>{o.x+=o.a;o.y+=o.b;return --o.l})
players.forEach(lastStand)
if(!clock||!a.hp||!b.hp)resolveBout()
}
function fighter(p){
let {x,y,i,j,atk,kind,block}=p,f=colors[j],ink='#080719',cloth=['#c52632','#255fbc','#a26921','#a53691','#176b46','#e46518','#a6362c','#652190','#426034','#216081','#5487ac','#949ca5','#c36222','#911d44','#147780','#b8801a','#7633ac','#c54018','#82b2c6','#17815e','#b26d2c','#184fac','#4e4566','#e63989','#ef9a17','#bd3146','#357959','#7134cf','#d95118','#146b8e','#925737','#bf276d','#6942ae'][i]
c.save();c.translate(x,y);c.scale(p.dir,1)
if(p.evade){
 c.globalAlpha=p.evade>4?.5:.85
 for(let n=0;n<5;n++)rect(-p.slide*p.dir*125,-50-n*35,95,4,f)
 c.transform(1,0,-p.slide*p.dir*.3,.8,0,0)
}
const basic=atk&&(kind===1||kind===2)
const reach=basic?normal(p)[2]:200
let swing=atk?Math.sin(Math.PI*Math.min(1,(p.length-atk)/(basic?p.wind*2:22))):0,k=kind==2?swing:0,h=kind!=2?swing:0,r=y<600?25:p.walk?Math.sin(t*.24)*23:0
if(basic&&swing>.4){
 c.save();c.globalAlpha=.7*swing;c.lineWidth=7;c.strokeStyle=skills[i][3]
 c.beginPath();c.arc(10,-129,reach-60,kind===1?-.65:-.3,kind===1?.1:.68);c.stroke();c.restore()
}
function limb(a,b,u,v,w,col){c.lineCap='round';c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=ink;c.lineWidth=w+9;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
limb(-6,-89,-56+r,-16,40,'#302946');limb(-62+r,-12,-43+r,-12,22,cloth)
limb(0,-92,49-r+(reach-115)*k,-16-120*k-r,42,'#454064');limb(46-r+(reach-115)*k,-13-120*k-r,67-r+(reach-115)*k,-13-120*k-r,24,cloth)
c.translate(p.stun&&!block?-17:0,block?22:4*Math.sin(t*.1))
limb(0,-97,5,-159,76,cloth);rect(-40,-102,82,10,f)
limb(25,-156,60+(reach-105)*h,-132-23*h,29,cloth);limb(60+(reach-105)*h,-132-23*h,68+(reach-105)*h,-175+20*h,31,f)
c.save();c.beginPath();c.arc(3,-218,62,0,7);c.strokeStyle=ink;c.lineWidth=10;c.stroke();c.clip();face(i,-61,-282,128,128);if(p.stun>7&&p.stun<14)rect(-65,-285,140,140,'#fff8');c.restore()
limb(-30,-155,-24,-119,32,cloth);limb(-24,-119,block?57:16,block?-207:-163,33,'#242137');limb(block?57:16,block?-207:-163,block?60:21,block?-212:-170,40,f)
c.restore()}
function draw(){
if(stage.naturalWidth)c.drawImage(stage,0,0,1440,720)
else {
let g=c.createLinearGradient(0,0,0,560);g.addColorStop(0,'#100e35');g.addColorStop(.65,'#8c3997');g.addColorStop(1,'#ff704f');rect(0,0,1440,720,g)
c.fillStyle='#ffcc87';c.beginPath();c.arc(720,335,155,0,7);c.fill()
for(let i=0;i<30;i++){let y=275+Math.sin(i*54)*105+Math.sin(i*7)*60;rect(i*50,y,48,550,'#211839');for(let z=y+10;z<530;z+=23)rect(i*50+6,z,29,4,i%3?'#65428f':'#fa6699')}
rect(0,520,1440,200,'#15112d');rect(0,520,1440,5,'#fe5492')
for(let i=-12;i<=12;i++){c.beginPath();c.moveTo(720+i*72,520);c.lineTo(720+i*156,720);c.strokeStyle='#44315b';c.lineWidth=2;c.stroke()}
for(let y of [542,577,630,706])rect(0,y,1440,2,'#473664')
}
let shade=c.createLinearGradient(0,0,0,720)
shade.addColorStop(0,'#070619fa');shade.addColorStop(.22,'#08071b66');shade.addColorStop(.48,'#10061c11');shade.addColorStop(1,'#09061980')
rect(0,0,1440,720,shade)
players.forEach(drawSupport)
for(const p of players){
 c.fillStyle='#09061eb0';c.beginPath();c.ellipse(p.x,603,96,15,0,0,7);c.fill()
 c.save();c.translate(p.x,p.y-14);c.scale(p.dir,1)
 c.beginPath();c.moveTo(72,-22);c.lineTo(100,-11);c.lineTo(72,0);c.closePath()
 c.fillStyle=colors[p.j];c.fill();c.restore()
 fighter(p)
 if(p.rush||p.roll)drawRide(p)
}
players.forEach((p,j)=>{let f=colors[j];c.save();if(j){c.translate(1440,0);c.scale(-1,1)}face(p.i,28,28,92,92);rect(130,64,510,32,'#421934');rect(130,64,5.1*p.trail,32,'#ffdb89');rect(130,64,5.1*p.hp,32,f);rect(130,64,5.1*p.hp,5,'#fff6');rect(130,106,250,12,'#403357');rect(130,106,p.en*2.5,12,p.en==100?'gold':'cyan');c.restore()
label((j+1)+'P   '+names[p.i],j?1309:131,54,33,'white',j?'right':'left')
teamHUD(j)
if(p.i===11)label('云气 '+'●'.repeat(p.qi||0)+'○'.repeat(3-(p.qi||0)),j?862:578,120,19,'#88ffed')
if(p.en==100)label('必杀 '+(online||j?'L':'H'),j?1000:440,124,22,'gold')
label(p.hp+' / 100',j?854:586,55,22)
if(p.window&&p.chain>1){
 c.save();c.shadowBlur=10;c.shadowColor='#11051e'
 label(p.chain+' 连击',j?1300:140,200,46,'#ffe355');c.restore()
}
})
label(Math.ceil(clock/60),720,92,64,clock<600?'#ff4560':'white')
label('第 '+(bout)+' 回合',720,126,21)
for(const e of events){
 c.save();c.globalAlpha=Math.min(1,e.ttl/12);c.shadowColor='#13072b';c.shadowBlur=8
 label(e.text,e.x,Math.max(170,e.y-2*(34-e.ttl)),39,e.color);c.restore()
}
players.forEach(guardHUD);players.forEach(skillUI);players.forEach(drawTrick);for(let o of shots){c.shadowBlur=35;c.shadowColor=c.fillStyle=o.power?skills[o.assist??o.skill][3]:colors[o.p.j];c.beginPath();c.arc(o.x,o.y,o.power?30:43,0,7);c.fill();c.shadowBlur=0;rect(o.x-23,o.y-6,46,12,'white')}
sparks.forEach(o=>rect(o.x,o.y,10,6,o.f))
players.forEach(drawCallPanel)
if(mode!='play'||freeze){rect(0,260,1440,140,'#090619c9');label(mode=='pause'?(online?(guest?'暂停 · 等待房主':'暂停 · Esc 继续'):'暂停 · Esc 继续'):mode!='play'?msg:freeze>30?'ROUND '+(bout):'开战！',720,354,66)}
}
let last=0
let cached=''
function frame(now){if(mode==='select'){
 const state=pick.join(',')+':'+turn+':'+art.naturalWidth+':'+extraArt.naturalWidth+':'+newArt.naturalWidth+':'+season.naturalWidth
 if(state!==cached){select();cached=state}
 last=now
}else{cached='' ;last=Math.max(last,now-100);while(last<now){if(!guest&&mode=='play'){tick();if(!impact)t++}last+=1000/60}draw()}if(online&&!guest)broadcast(now);requestAnimationFrame(frame)}
requestAnimationFrame(frame)

// Some browsers consume Escape while leaving fullscreen.
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&mode==='play'){
  if(online)pauseMatch();else action()
 }
})
