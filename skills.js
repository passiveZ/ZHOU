const skills=[
['疾风突拳','突进 320，近身重击','顺风 · 移速提升 20%','#ffad57'],
['冰棱','发射冰刺，减速 2 秒','冷锋 · 攻击减速目标加伤 3','#87faff'],
['裂地震','震击地面，跳跃可躲','钢骨 · 受到伤害减少 2','#ffd352'],
['弹跳踢','飞踢命中后向后弹开','轻盈 · 可空中二段跳','#ff83d5'],
['蛇影步','中距绕背，命中快速收招','潜行 · 冷却缩短半秒','#68ff92'],
['火轮','火球灼烧，持续扣血','燃心 · 半血后伤害增加 3','#ff7734'],
['破城斩','贴身破防，破防伤害 8','坚甲 · 每两次格挡免伤一次','#ff5951'],
['月蚀','暗球命中回复 8 血','夜宴 · 每次踢中回复 2 血','#df82ff'],
['雷霆炮','发射高速直线炮弹','蓄电 · 开局获得 50 能量','#fff170'],
['引星索','拉近对手，方便接拳','连击 · 拳击收招更快','#6effee'],
['极寒领域','近距离冻结对手 1 秒','冰盾 · 每局首次受击免伤','#84dfff'],
['化劲','半秒内接正面攻击，反击满气','云气 · 格挡攒气，最多三层','#88ffed'],
['猛虎升龙','升空上勾拳，击飞敌人','猎空 · 对空伤害增加 5','#ffa03a'],
['血焰','消耗 5 血释放强力血球','逆鳞 · 低于 30 血时吸血 3','#ff476c'],
['双重音爆','发射高低两道音波','共振 · 命中额外获得 8 能量','#4fffe2'],
['狮王摔','贴身抓摔，破防换位','重拳 · 普通拳伤害增加 3','#ffc448'],
['蚀月弹','命中削减对手能量','凌空 · 空中攻击加伤 3','#e5a1ff'],
['熔岩重锤','近身击飞，推向远处','怒火 · 受击额外积攒 6 能量','#ff9359'],
['狼牙扑','扑击后加速 2 秒','追猎 · 对手血量≤35 加伤 2','#abeafa'],
['回春扇','命中推敌并回复 5 血','春芽 · 首次低于 40 血回复 5','#75ffb3'],
['落日枪','后撤并射出低弹','鹰眼 · 距离超过 500 加伤 2','#ffd087'],
['惊雷跃','跃起发射减速电球','踏云 · 跳跃高度提升','#8abcff'],
['玄铁壁','震退近敌，抵挡下次攻击','磐石 · 受击后退距离减半','#ff817f'],
['闪光拳','短冲刺命中可接招','节拍 · 连击加伤 2','#ff96d8']]
function cooldown(i){return i===4?270:i===6?360:300}
function cast(p,q){
 let i=p.i,d=p.dir,gap=Math.abs(q.x-p.x),front=(q.x-p.x)*d>=0,near=(r,h=160)=>(front||[10,19,22].includes(i))&&gap<=r&&Math.abs(q.y-p.y)<h
 p.cd=cooldown(i);p.flash=32;p.atk=p.length=24;p.kind=4;p.walk=0
 function fire(v,h,power){shots.push({p,v:v*d,x:p.x,y:p.y-h,skill:i,power})}
 function dash(r){p.x=clamp(p.x+d*Math.min(r,Math.max(0,front?gap-110:r)))}
 switch(i){
 case 0:dash(320);if(near(470))hit(p,q,16);break
 case 1:fire(16,145,11);break
 case 2:if(gap<500&&q.y===600){if(hit(p,q,18,-1,Math.sign(q.x-p.x)||d))q.v=-13}break
 case 3:dash(230);if(near(385,240)){hit(p,q,15);p.v=-17;p.x=clamp(p.x-d*140)}break
 case 4:{
  if(!front||gap>480){dash(300);break}
  const behind=clamp(q.x+d*112)
  p.x=Math.abs(behind-q.x)<100?clamp(q.x-d*112):behind
  const strikeDir=Math.sign(q.x-p.x)
  if(near(480,125)&&hit(p,q,11,-1,strikeDir)){
   p.atk=p.length=7
  }
  break
 }
 case 5:fire(13,100,10);break
 case 6:{
  p.atk=p.length=30
  if(!near(205,130))break
  const breaksGuard=q.block&&gap<=160
  if(breaksGuard)q.block=false
  hit(p,q,breaksGuard?8:15)
  break
 }
 case 7:fire(12,155,11);break
 case 8:fire(32,140,15);break
 case 9:if(near(640)){if(hit(p,q,10)){q.x=clamp(p.x+d*125);q.stun=31}}break
 case 10:if(near(305,245)){if(hit(p,q,7,-1,Math.sign(q.x-p.x)||d))q.stun=60}break
 case 11:p.parry=30;p.atk=p.length=40;break
 case 12:p.v=-19;if(near(225,380)){if(hit(p,q,20))q.v=-24}break
 case 13:p.hp=Math.max(1,p.hp-5);fire(17,125,24);break
 case 14:fire(19,205,9);fire(15,50,9);break
 case 15:if(near(176,90)){q.block=false;if(!hit(p,q,23))break;let x=p.x;p.x=clamp(x+d*115);q.x=clamp(x-d*145);q.v=-16}break
 case 16:fire(18,140,12);break
 case 17:
  if(near(200,120)&&hit(p,q,18)){q.v=-15;q.x=clamp(q.x+d*130)}
  break
 case 18:
  dash(260);p.haste=120
  if(near(415,145))hit(p,q,13)
  break
 case 19:
  if(near(300)&&hit(p,q,10,-1,Math.sign(q.x-p.x)||d)){
   heal(p,5)
   q.x=clamp(q.x+Math.sign(q.x-p.x)*150)
  }
  break
 case 20:
  p.x=clamp(p.x-d*110);fire(25,65,12)
  break
 case 21:
  p.v=-17;fire(20,110,12)
  break
 case 22:
  p.shield=true
  if(near(210))hit(p,q,9,-1,Math.sign(q.x-p.x)||d)
  break
 case 24:
  dash(310)
  if(near(435,88)&&hit(p,q,13))q.slow=70
  break
 case 25:fire(18,135,10);break
 case 26:if(near(218))hit(p,q,16,-1,d,20);break
 case 28:dash(200);p.v=-17;if(near(390,235)&&hit(p,q,14))q.v=-19;break
 case 29:fire(16,78,12);break
 case 30:dash(240);if(near(410,140)&&hit(p,q,16,-1,d,10))q.x=clamp(q.x+d*112);break
 case 31:fire(18,160,11);break
 case 32:if(near(290,150)&&hit(p,q,14))p.x=clamp(p.x-d*120);break
 case 27:fire(21,150,8);fire(11,98,8);break
 case 23:
  dash(185)
  if(near(340,130)&&hit(p,q,10)){p.atk=p.length=7;q.stun=21}
  break
 }
}
function status(p){
 if(p.burn)p.burn--
 if(p.burn&&p.burn%20===0)p.hp=Math.max(0,p.hp-2)
}
function skillUI(p){
 let [name,,,f]=skills[p.i],x=p.j?1190:250
 rect(x-188,645,376,56,'#0c0925')
 rect(x-188,697,376*(1-p.cd/cooldown(p.i)),4,f)
 label((online||p.j?'U':'R')+'   '+name+'   '+(p.cd?(p.cd/60).toFixed(1)+'s':'就绪'),x,681,25,p.cd?'#aba6bd':f)
 let state=p.parry?'化劲':p.mark?'花印':p.stun>35?'冻结':p.burn?'灼烧':p.slow?'减速':p.shield?(p.i===22?'铁壁':'冰盾'):p.haste?'疾跑':p.flash?name:''
 if(state)label(state,p.x,Math.max(165,p.y-305),24,p.burn?'orange':p.slow?'cyan':'white')
 if(!p.flash)return
 c.save();c.translate(p.x,p.y-130);c.scale(p.dir,1);c.globalAlpha=p.flash/32;c.strokeStyle=f;c.lineWidth=9;c.shadowBlur=18;c.shadowColor=f
 let r=32-p.flash
 c.beginPath()
 if(p.i===2||p.i===10)c.ellipse(0,p.i===2?125:0,100+r*(p.i===2?18:9),p.i===2?25:135,0,0,7)
 else if(p.i===9){c.moveTo(0,0);c.lineTo(640,0)}
 else if([0,4,3].includes(p.i)){for(let y=-80;y<=80;y+=40){c.moveTo(-310,y);c.lineTo(90,y+20)}}
 else c.arc(0,0,110+r*4,-1.6,1.5)
 c.stroke();c.restore()
}

// 桃乐的隐藏冲锋。使用独立计时，保留弹跳踢和必杀能量。
function rush(p,q){
 const dx=q.x-p.x
 const travel=Math.sign(dx)||p.dir
 p.x=clamp(p.x+travel*Math.min(68,Math.max(0,Math.abs(dx)-114)))
 p.y=q.y
 p.v=0
 p.walk=0
 p.block=false
 if(Math.abs(q.x-p.x)<=145){
  p.rush=0
  p.roll=16
  q.block=false
  if(hit(p,q,32,-1,travel)){
   heal(p,10)
   q.v=-16
  }
 }else p.rush--
}
function drawRide(p){
 c.save()
 c.translate(p.x,p.y)
 c.scale(p.dir,1)
 c.shadowColor='#ff4bbb'
 c.shadowBlur=14
 for(let k=0;k<5;k++)rect(-225+k*22,-110+k*19,149,4,'#ff9ae8')
 rect(-78,-154,16,110,'#ff49ab')
 rect(-76,-87,170,19,'#ff49ab')
 rect(78,-80,10,55,'#fff')
 for(const [x,r] of [[-40,59],[88,24]]){
  c.save();c.translate(x,-r);c.rotate(t*.52)
  c.beginPath();c.arc(0,0,r,0,7);c.fillStyle='#211332';c.fill()
  c.lineWidth=7;c.strokeStyle='#ff67c8';c.stroke()
  for(let n=0;n<4;n++){c.rotate(Math.PI/4);rect(-r+4,-2,2*r-8,4,'#ffd0f6')}
  c.restore()
 }
 c.restore()
}
