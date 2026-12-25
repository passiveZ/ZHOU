let squads=[[],[]],fallen=[0,0],bout=1
function clearTeams(){
 squads=[[],[]];fallen=[0,0];bout=1
 pick[0]=0;pick[1]=1;turn=online?+guest:0;cached=''
}
function validSquad(a){
 return Array.isArray(a)&&a.length===3&&new Set(a).size===3&&a.every(i=>Number.isInteger(i)&&i>=0&&i<count)
}
function editTeam(j,i,remove=false){
 if(mode!=='select'||online&&(j!==+guest||ready[j]))return
 const team=squads[j]
 if(remove)team.pop()
 else{
  pick[j]=i
  if(team.includes(i))return
  if(team.length===3)team.pop()
  team.push(i)
 }
 turn=!online&&team.length===3&&squads[1-j].length<3?1-j:j
 cached='';ui()
}
function shuffleTeam(j){
 if(online&&ready[j])return
 const pool=names.map((_,i)=>i)
 squads[j]=Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
 pick[j]=squads[j][0];cached='';ui()
}
function drawRoster(j){
 const hidden=online&&j!==+guest,x=j?932:60
 for(let n=0;n<3;n++){
  const i=hidden?null:squads[j][n],u=x+n*153
  rect(u,422,145,54,'#221f3c')
  rect(u,422,145,3,colors[j])
  if(i!=null)face(i,u,425,51,51,!!j)
  if(i!=null&&n>0){label(names[i],u+96,447,20);label(support[i][0],u+96,469,17,skills[i][3]);continue}
  label(hidden?'?':i==null?['先锋','中坚','大将'][n]:names[i],u+(i==null?72:96),459,23,i==null?'#b2acc9':'white')
 }
}
function startBout(){
 const continuing=mode==='round'
 if(!continuing){
  if(!squads.every(validSquad))return
  fallen=[0,0];bout=1
 }else bout++
 const old=players
 players=squads.map((team,j)=>{
  const i=pick[j]=team[fallen[j]]
  const prev=continuing&&old[j].i===i?old[j]:null
  const hp=prev?prev.hp:100
  return {i,j,x:j?1070:370,y:600,v:0,used:old?.[j]&&continuing?old[j].used:[false,false,false],callCD:continuing?old[j].callCD:0,awakened:prev?.awakened||false,guard:100,evade:0,evadeCD:0,hp,trail:hp,
   cd:prev?.cd||0,trickCD:prev?.trickCD||0,rideCD:prev?.rideCD||0,qi:prev?.qi||0,bloom:prev?.bloom,
   flash:0,slow:0,burn:0,shield:prev?prev.shield:i===10,en:prev?prev.en:i===8?50:0,stun:0,atk:0,dir:j?-1:1}
 })
 for(const k in held)held[k]=false
 impact=0;events=[];buffer={};shots=[];sparks=[];clock=3600;freeze=80;mode='play'
}
function resolveBout(){
 const [a,b]=players
 if(a.hp<=b.hp)fallen[0]++
 if(b.hp<=a.hp)fallen[1]++
 const done=fallen.includes(3)
 mode=done?'end':'round'
 if(done)msg=fallen[0]===fallen[1]?'双方全灭 · 平局':(fallen[0]===3?'2P':'1P')+' 赢得团体赛！'
 else if(a.hp===b.hp)msg='平手 · 双方换人'
 else{
  const j=a.hp<b.hp?0:1
  msg=(j+1)+'P 换人 · '+names[squads[j][fallen[j]]]+' 登场'
 }
 ui()
}
function teamHUD(j){
 const bench=squads[j].slice(fallen[j]+1)
 const text=bench.length?'候场  '+bench.map(i=>names[i]).join(' / '):fallen[j]===3?'全员出局':'最后一人'
 label(text,j?963:477,52,19,'#e4d9ff')
}

// Relay roster
skills.push(
 ['闪电滑铲','贴地冲刺，命中减速','疾驰 · 闪避冷却缩短 0.3 秒','#ffcb45'],
 ['狐焰','火符命中后持续灼烧','幻术 · 击中灼烧目标加伤 2','#ff6677'],
 ['竹林崩','近身掌击重创盾条','吐纳 · 松开防御回盾更快','#60e99e'],
 ['星轨','连发两颗不同速度星弹','星尘 · 命中回复 3 点盾值','#c998ff'])
normals.push(
 [[4,18,168,7],[8,27,220,12],'追电 · 踢中缩短闪避冷却'],
 [[5,21,182,8],[10,32,213,13],'焰爪 · 出拳延长灼烧'],
 [[8,27,177,11],[12,37,210,15],'竹劲 · 拳击额外削盾'],
 [[5,21,187,8],[9,29,228,12],'浮星 · 空中踢中额外蓄能'])
tricks.push(
 ['过载','两秒加速，立刻刷新闪避'],
 ['纸替身','短暂替身挡下一击并后撤'],
 ['扎根','原地站稳两秒，逐步回血'],
 ['星门','两秒内用飞弹命中可减速'])
function relayField(p,a){
 if(p.i===26&&a.age%30===29&&p.y===600&&!p.stun&&Math.abs(p.x-a.x)<65){
  if(p.hp<100){heal(p,3);feedback(p,'+3',skills[26][3])}
 }
}

skills.push(
 ['焰翼冲','冲刺升空，挑飞敌人','空袭 · 腾空攻击加伤 2','#ff963d'],
 ['浪涌','贴地水弹命中减速','乘潮 · 攻击减速目标加伤 2','#53e8ff'],
 ['犀角撞','冲撞击退，重创盾条','重压 · 格挡犀锋多耗 5 盾','#ffce71'],
 ['花印','飞花命中标记对手','汲露 · 攻击花印目标回 2 血','#ff83ae'],
 ['月牙斩','中距斩击，命中后撤','残步 · 拳脚命中缩短闪避冷却','#bd97ff'])
normals.push(
 [[4,19,170,7],[9,30,210,12],'飞踢 · 空中踢再加伤 2'],
 [[6,23,189,9],[10,32,216,13],'潮钩 · 拳击拉近敌人'],
 [[9,29,181,12],[13,39,209,16],'重蹄 · 踢击大幅击退'],
 [[5,21,178,8],[9,30,225,12],'蔓生 · 拳击延长花印'],
 [[6,22,186,9],[11,35,246,12],'剑尖 · 远端踢击加伤 3'])
tricks.push(
 ['俯冲','跃起后向前俯冲砸地'],
 ['逆潮','召唤回流拖向原地'],
 ['铁阵','定身一秒减伤，结束时震地'],
 ['荆棘','脚下种刺，延迟缠住地面敌人'],
 ['留痕','前方留剑痕，延迟再斩'])
function seasonTick(p,a){
 const q=players[1-p.j],free=q.evade<=4&&!q.rush&&!q.roll
 const strike=n=>hit(p,q,n,-1,Math.sign(q.x-a.x)||a.dir)
 switch(p.i){
 case 28:
  if(a.age===12)p.v=22
  if(a.age>=12&&!a.landed){
   if(p.y<600&&!p.stun)p.x=clamp(p.x+a.dir*14)
   if(p.y===600){
    a.landed=true;a.life=a.age+12
    if(Math.abs(q.x-p.x)<193&&q.y>540&&hit(p,q,14,-1,Math.sign(q.x-p.x)||a.dir))q.v=-14
   }
  }
  a.x=p.x;a.y=p.y;break
 case 29:
  if(free&&Math.abs(q.x-a.x)<430&&q.y>540&&!q.block){
   q.x=clamp(q.x+Math.sign(a.x-q.x)*Math.min(5,Math.abs(a.x-q.x)))
   q.slow=Math.max(q.slow,18)
  }
  break
 case 30:
  if(a.age===59&&Math.abs(q.x-a.x)<260&&q.y===600&&strike(13))q.v=-15
  break
 case 31:
  if(a.age===35&&q.y>555&&Math.abs(q.x-a.x)<145&&strike(10))q.stun=29
  break
 case 32:
  if((a.age===1||a.age===33)&&Math.abs(q.x-a.x)<156&&Math.abs(q.y-a.y)<170)strike(8)
  break
 }
}
function drawSeason(p,a,f){
 c.save();c.strokeStyle=c.shadowColor=f;c.lineWidth=5;c.shadowBlur=12
 const slash=p.i===32
 c.translate(a.x,slash?a.y-135:p.i===28&&!a.landed?p.y-125:584)
 const radius=[193,430,260,145,156][p.i-28]
 c.beginPath();c.ellipse(0,0,radius,slash?114:26,0,0,7);c.stroke()
 if(slash){
  c.globalAlpha=a.age<10||a.age>=33?1:.3
  c.rotate(-a.dir*.48);rect(-148,-5,296,10,f)
 }else if(p.i===31){
  for(let i=-2;i<=2;i++)label('▲',i*52,0,a.age<35?23:58,f)
 }else if(p.i===29){
  for(let j of [-1,1])label(j<0?'≫':'≪',j*(380-a.age%30*11),-24,42,f)
 }else label(tricks[p.i][0],0,-33,24,f)
 c.restore()
}
