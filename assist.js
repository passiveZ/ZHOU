// One call per reserve for the whole match. Slot 1 is the middle fighter, slot 2 the anchor.
const support=[
 ['风刃','wave',11,'向前发射高速风刃'],
 ['冰矢','ice',7,'冰矢减速 1.5 秒'],
 ['破山','crush',12,'近击额外削 26 盾'],
 ['弹射','lift',10,'近身弹飞对手'],
 ['蛇袭','dash',12,'从前方突进刺击'],
 ['火种','fire',6,'火球点燃对手'],
 ['铠盾','guard',48,'恢复 48 盾并修复破盾'],
 ['噬月','leech',7,'暗球命中回复 7 血'],
 ['充能','energy',42,'补充 42 必杀能量'],
 ['星索','pull',7,'命中将敌人拉近'],
 ['凝霜','ice',9,'寒流减速 1 秒'],
 ['云起','clean',30,'解除硬直与灼烧，回 30 盾'],
 ['虎啸','lift',12,'上勾拳击飞近敌'],
 ['赤焰','fire',8,'发射燃烧血焰'],
 ['超频','speed',150,'加速 2.5 秒并刷新闪避'],
 ['狮吼','crush',14,'重击额外削 18 盾'],
 ['月弧','drain',8,'命中额外削 30 能量'],
 ['熔岩','crush',13,'重击额外削 22 盾'],
 ['狼扑','dash',13,'向前飞扑撕咬'],
 ['春风','heal',11,'回复 11 点生命'],
 ['快枪','wave',10,'高速低弹压制地面'],
 ['电网','ice',8,'闪电减速 1.25 秒'],
 ['铁幕','wall',36,'清除敌方普通飞弹，回 36 盾'],
 ['疾拳','dash',11,'快速冲拳压制'],
 ['超载','speed',120,'加速 2 秒并刷新闪避'],
 ['狐火','fire',7,'飞火符点燃对手'],
 ['竹露','heal',9,'回复 9 血并解除灼烧'],
 ['星蚀','drain',10,'命中额外削 20 能量'],
 ['升焰','lift',11,'升空击飞近敌'],
 ['潮汐','pull',9,'水流命中将敌人拉近'],
 ['冲角','crush',11,'撞击额外削 30 盾'],
 ['荆刺','leech',9,'荆刺命中回复 5 血'],
 ['刀光','wave',12,'发射远程剑气']
]
const supportKeys=['zx','bn']
function assistTick(p){
 const q=players[1-p.j],keys=supportKeys[p.j]
 if(p.callCD)p.callCD--
 if(p.alert)p.alert--
 if(!p.callCD&&!p.call&&!p.evade&&!p.rush&&!p.roll&&p.hp>0){
  for(let slot=1;slot<=2;slot++){
   const key=keys[slot-1]
   if(!buffer[key]||fallen[p.j]>=slot||p.used[slot])continue
   const i=squads[p.j][slot],kind=support[i][1]
   if(p.stun&&kind!=='clean')continue
   delete buffer[key]
   p.used[slot]=true
   p.callCD=180
   p.call={i,age:0,dir:p.dir,x:clamp(p.x-p.dir*98),y:600}
   if(kind==='clean'){p.stun=p.burn=p.slow=0;p.broken=false;p.guard=Math.min(100,p.guard+30)}
   break
  }
 }
 const a=p.call
 if(!a)return
 const [name,kind,power]=support[a.i],d=a.dir
 a.age++
 if(['dash','crush','lift'].includes(kind)&&a.age<=15){
  const speed=kind==='dash'?31:15
  a.x=clamp(a.x+d*Math.min(speed,Math.max(0,(q.x-a.x)*d-102)))
 }
 if(a.age===15&&p.hp>0){
  const gap=(q.x-a.x)*d
  switch(kind){
  case 'clean':break
  case 'heal':heal(p,power);if(a.i===26)p.burn=0;break
  case 'energy':p.en=Math.min(100,p.en+power);break
  case 'speed':p.evadeCD=0;p.haste=Math.max(p.haste||0,power);break
  case 'wall':case 'guard':
   if(kind==='wall')shots=shots.filter(o=>o.p===p)
   p.broken=false;p.guard=Math.min(100,p.guard+power);break
  case 'lift':case 'crush':case 'dash':
   if(gap>=0&&gap<=210&&q.y>(kind==='lift'?268:425)){
    const extra=kind==='crush'?({2:26,15:18,17:22,30:30})[a.i]:0
    if(hit(p,q,power,-2,d,extra)&&kind==='lift')q.v=-21
   }
   break
  default:
   shots.push({x:a.x,y:a.i===20?538:463,p,skill:-2,assist:a.i,power,v:d*(a.i===20?35:kind==='wave'?24:17)})
  }
 }
 if(a.age>=42)p.call=null
}
function assistEffect(o,q){
 const i=o.assist,kind=support[i][1]
 if(kind==='ice')q.slow=Math.max(q.slow,[90,60,75][[1,10,21].indexOf(i)])
 if(kind==='fire')q.burn=Math.max(q.burn,61)
 if(kind==='leech')heal(o.p,i===7?7:5)
 if(kind==='drain')q.en=Math.max(0,q.en-(i===16?30:20))
 if(kind==='pull')q.x=clamp(o.p.x+Math.sign(o.v)*140)
}
function lastStand(p){
 if(fallen[p.j]!==2||p.awakened||p.hp>30||p.hp<=0)return
 p.awakened=true;p.alert=64;p.stun=0;p.broken=false
 p.guard=Math.min(100,p.guard+45);p.en=Math.min(100,p.en+35)
}
function drawSupport(p){
 const a=p.call
 if(!a)return
 c.save()
 const f=skills[a.i][3]
 c.globalAlpha=Math.min(.86,a.age/6,(42-a.age)/12)
 c.shadowColor=f;c.shadowBlur=14
 const x=a.x-a.dir*Math.max(0,8-a.age)*14
 c.translate(x,590);c.scale(.77,.77)
 fighter({i:a.i,j:p.j,x:0,y:0,dir:a.dir,kind:1,atk:Math.max(0,25-a.age),length:25,wind:15})
 c.restore()
}
function drawCallPanel(p){
 const j=p.j,x=j?732:462,keys=online?'zx':supportKeys[j]
 if(fallen[j]>=2){
  rect(x,623,246,68,'#130e24ea')
  label(p.awakened?'背水一战 · 已触发':'背水一战 · 30 血触发',x+123,664,20,p.awakened?'#ffd264':'#c6bfd8')
 }else for(let n=1;n<=2;n++){
  const i=squads[j][n],y=609+(n-1)*48
  const spent=p.used[n]||fallen[j]>=n
  rect(x,y,246,43,'#0b0920e8')
  c.save();if(spent)c.globalAlpha=.45
  face(i,x+2,y+2,39,39,!!j)
  label(keys[n-1].toUpperCase()+'  '+names[i],x+89,y+29,20,colors[j])
  label(fallen[j]>=n?'出战中':spent?'已用':p.callCD?Math.ceil(p.callCD/60)+'s':support[i][0],x+190,y+29,20,skills[i][3])
  c.restore()
 }
 const a=p.call
 if(!p.alert&&!a)return
 const age=p.alert?64-p.alert:a.age,i=p.alert?p.i:a.i
 const f=p.alert?'#ffcf59':skills[i][3]
 c.save()
 c.translate(j?1440:0,212);c.scale(j?-1:1,1)
 c.translate(-Math.max(0,6-age)*62,0)
 c.beginPath();c.moveTo(0,0);c.lineTo(416,0);c.lineTo(362,92);c.lineTo(0,92);c.closePath();c.clip()
 rect(0,0,420,92,'#0d0825ee');rect(0,86,416,6,f);face(i,0,-25,150,150)
 if(j){c.translate(522,0);c.scale(-1,1)}
 label(p.alert?'背水一战':names[i]+' · '+support[i][0],261,41,29,f)
 label(p.alert?'盾 +45   能量 +35':'队  友  援  护',261,72,19)
 c.restore()
}
