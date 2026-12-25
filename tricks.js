const tricks=[
 ['卷风','旋风向前推进，卷起对手'],
 ['霜径','前方铺冰，踩中减速'],
 ['山岳身','两秒减伤，移动变慢'],
 ['蹦床','弹起先踩上来的角色'],
 ['替身','三秒内再按回位并刷新闪避'],
 ['燎原','移动留下火迹，灼伤追兵'],
 ['反震甲','两秒内首次格挡震退敌人'],
 ['血契','三秒内命中吸血，最多 9 点'],
 ['落雷','锁定敌方脚下，延迟劈落'],
 ['星核','放出引力场，收缩后爆炸'],
 ['冰墙','在前方拦截两发飞弹'],
 ['揽云','前方牵引，命中攒一层气'],
 ['虎坠','腾空后砸地，震飞近敌'],
 ['血祭','消耗 6 血换取 45 能量'],
 ['错拍','向前发出两道间隔音浪'],
 ['擂台','画圈，敌人越界触发冲击'],
 ['逆时月','回到两秒前，最多挽回 10 血'],
 ['地心雷','埋雷，半秒后踩中会被炸飞'],
 ['狼影','留分身，延迟复刻下一拳或踢'],
 ['共生花','花开 3 秒，双方都能回血'],
 ['回旋弹','子弹撞墙折返，来回各打一次'],
 ['雷标','放置雷标，再按传回并放电'],
 ['吞星','两秒内吸收飞弹转为能量'],
 ['三拍拳','跟着光圈再按两次，逐拳增伤']
]
function trickKey(p){return p.j?'o':'q'}
function updateTrick(p){
 if(p.trickCD)p.trickCD--
 if(p.i===16){
  p.history??=[]
  p.history.push({x:p.x,y:p.y,hp:p.hp,v:p.v})
  if(p.history.length>121)p.history.shift()
 }
 const key=trickKey(p),a=p.field
 const recall=a&&p.i===4&&p.kind<=2&&p.length-p.atk>=p.wind
 if(p.evade||p.rush||p.roll||!buffer[key]||p.stun||(p.atk&&!recall)||p.block)return
 if(a&&p.i===4){
  delete buffer[key]
  p.x=a.x;p.y=a.y;p.v=0;p.field=null
  p.atk=p.cancel=p.evadeCD=0
  feedback(p,'闪避就绪',skills[4][3])
 }else if(a&&p.i===21){
  delete buffer[key]
  p.x=a.x;p.y=a.y;p.v=0
  a.burst=true
 }else if(a&&p.i===23&&a.beat<=48){
  delete buffer[key]
  if(Math.abs(a.age-a.beat)<=6){
   a.punch=a.beat===24?7:11
   a.beat+=24
  }else{feedback(p,'失拍','#ffd584');p.field=null}
 }else if(!p.trickCD){
  delete buffer[key]
  p.trickCD=480
  const f=p.field={age:0,x:p.x,y:p.y,dir:p.dir,life:[54,180,120,240,180,180,120,180,46,84,210,30,90,32,55,210,24,330,200,180,180,240,120,56,120,64,120,120,65,90,70,50,46][p.i]}
  if(p.i===24){p.evadeCD=0;p.haste=120}
  if(p.i===28)p.v=-15
  if(p.i===30){p.atk=p.length=60;p.kind=4;p.walk=0;p.v=0}
  if(p.i===31)f.x=players[1-p.j].x
  if(p.i===32)f.x=clamp(p.x+p.dir*202)
  if(p.i<16)beginExtra(p,f)
  if(p.i===16){
   const h=p.history[0]
   p.x=h.x;p.y=h.y;p.v=h.v
   heal(p,Math.max(0,Math.min(10,h.hp-p.hp)))
  }
  if(p.i===17)f.x=clamp(p.x+100*p.dir)
  if(p.i===20){f.v=p.dir*23;f.y-=120}
  if(p.i===23){f.beat=24;f.punch=4}
 }
}
function fieldTick(p){
 const a=p.field
 if(!a)return
 const q=players[1-p.j],f=skills[p.i][3]
 const close=(r,h)=>Math.abs(q.x-a.x)<r&&Math.abs(q.y-a.y)<h
 const strike=d=>hit(p,q,d,-1,Math.sign(q.x-a.x)||p.dir)
 if(p.i>=28)seasonTick(p,a)
 else if(p.i>=24)relayField(p,a)
 if(p.i<16)extraTick(p,q,a,strike)
 switch(p.i){
 case 17:
  if(a.age>=30&&Math.abs(q.x-a.x)<85&&q.y>=575){
   if(strike(15))q.v=-22
   a.life=0
  }
  break
 case 18:
  if(a.echo&&!--a.echo){
   if(close(a.kind===1?190:235,155))strike(a.kind===1?9:13)
   a.life=a.age+10;a.swing=true
  }
  break
 case 19:
  if(a.age%60===30)for(const u of players){
   if(Math.abs(u.x-a.x)<134&&u.y>560&&u.hp>0&&u.hp<100){
    heal(u,3);feedback(u,'+3',f)
   }
  }
  break
 case 20:
  a.x+=a.v
  if(a.x<0||a.x>1440){
   if(a.back){p.field=null;return}
   a.back=true;a.v*=-1;a.hit=false;a.x=Math.max(0,Math.min(1440,a.x))
  }
  if(q.i===10&&q.field&&a.y>=275&&Math.abs(q.field.x-a.x)<44){
   if(!--q.field.hits)q.field=null
   p.field=null;return
  }
  if(q.i===22&&q.field&&Math.hypot(a.x-q.x,a.y-q.y+130)<=186){
   q.en=Math.min(100,q.en+35)
   feedback(q,'吸收',skills[22][3]);p.field=null;return
  }
  if(!a.hit&&Math.abs(a.x-q.x)<65&&a.y>q.y-250&&a.y<q.y+15){
   hit(p,q,7,-1,Math.sign(a.v));a.hit=true
  }
  break
 case 21:
  if(a.burst){if(close(225,175))strike(14);a.life=0}
  break
 case 22:
  a.x=p.x;a.y=p.y
  shots=shots.filter(o=>{
   if(o.p===p||Math.hypot(o.x-p.x,o.y-p.y+130)>186)return true
   p.en=Math.min(100,p.en+35);feedback(p,'吸收',f);return false
  })
  break
 case 23:
  a.x=p.x;a.y=p.y
  if(a.punch){
   if(!p.stun){
    const dir=p.dir
    p.x=clamp(p.x+dir*Math.min(85,Math.max(0,Math.abs(q.x-p.x)-115)))
    a.x=p.x
    if((q.x-p.x)*dir>=0&&close(200,145))strike(a.punch)
    a.pulse=9
   }
   a.punch=0
  }
  if(a.age>a.beat+6)a.life=0
  if(a.pulse)a.pulse--
  break
 }
 if(++a.age>=a.life)p.field=null
}
function drawTrick(p){
 const a=p.field,f=skills[p.i][3],x=p.j?1190:250
 const again=a&&(p.i===4||p.i===21||p.i===23&&a.beat<=48)
 rect(x-188,607,376,36,'#09071de6')
 label((online?'O':trickKey(p).toUpperCase())+'   '+tricks[p.i][0]+'   '+(again?'再按':p.trickCD?(p.trickCD/60).toFixed(1)+'s':'就绪'),x,633,22,again||!p.trickCD?f:'#c7c1dd')
 if(!a)return
 if(p.i>=28)return drawSeason(p,a,f)
 if(p.i<16)return drawExtra(p,a,f)
 c.save();c.translate(a.x,[17,19].includes(p.i)?588:p.i===20?a.y:a.y-130)
 c.strokeStyle=c.shadowColor=f;c.shadowBlur=12;c.lineWidth=5
 function ring(r,h=r){c.beginPath();c.ellipse(0,0,r,h,0,0,Math.PI*2);c.stroke()}
 switch(p.i){
 case 24:case 25:case 26:case 27:
  if(p.i!==26)c.translate(p.x-a.x,p.y-a.y)
  if(p.i===26)c.translate(0,118)
  ring(p.i===26?65:90,p.i===26?18:135)
  label(tricks[p.i][0],0,p.i===26?-35:-153,23,f)
  break
 case 16:c.globalAlpha=1-a.age/24;ring(92);c.rotate(-a.age*.2);rect(-3,-80,6,80,f);break
 case 17:ring(85,15);label(a.age<30?'…':'✹',0,-12,44,a.age<30?'white':f);break
 case 18:c.globalAlpha=.55;face(p.i,-50,-125,100,100,p.dir<0);ring(a.echo?190:70,60);if(a.swing)rect(p.dir>0?0:-190,a.kind===1?-20:40,190,26,f);break
 case 19:ring(134,24);label('✿',0,-15,56,f);break
 case 20:ring(25);rect(a.v>0?-85:0,-4,85,8,f);break
 case 21:ring(74,136);label('ϟ',0,25,72,f);break
 case 22:ring(186);c.rotate(a.age*.07);ring(186,60);break
 case 23:
  ring(90)
  if(a.beat<=48){c.strokeStyle=Math.abs(a.beat-a.age)<=6?'#fff':f;ring(90+(a.beat-a.age)*4)}
  if(a.pulse)rect(p.dir>0?0:-180,-10,180,20,f)
  break
 }
 c.restore()
}
