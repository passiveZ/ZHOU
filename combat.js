// 每招依次为起手帧、总帧数、触及距离、伤害。最后一列为角色普攻特色。
const normals=[
 [[5,19,179,8],[9,29,222,12],'追风 · 出拳前滑'],
 [[6,22,185,8],[10,33,225,13],'薄冰 · 踢中短暂减速'],
 [[9,30,172,13],[14,42,202,18],'碎岩 · 拳脚额外削盾'],
 [[4,18,160,7],[8,28,216,12],'蹦跳 · 空中踢中反弹'],
 [[4,18,184,7],[9,30,211,12],'背刺 · 背后拳脚伤害 +6'],
 [[6,23,180,9],[11,35,222,12],'火花 · 踢中引燃'],
 [[8,27,188,11],[12,38,210,15],'铁靴 · 重踢额外削盾'],
 [[5,21,171,8],[10,34,231,12],'汲取 · 踢中回复生命'],
 [[6,22,189,8],[10,32,218,13],'充能 · 拳中额外蓄能'],
 [[4,16,168,7],[8,28,220,12],'快拳 · 连拳收招极快'],
 [[8,26,183,10],[12,36,217,15],'冰锋 · 减速敌人时增伤'],
 [[5,20,188,8],[9,31,232,12],'云腿 · 每层气加伤 3，满气击飞'],
 [[5,22,174,9],[9,32,212,13],'虎爪 · 拳击可打高空'],
 [[6,21,176,8],[10,31,225,13],'狂怒 · 残血出拳更快'],
 [[4,17,164,7],[8,26,217,11],'音步 · 踢击快速前滑'],
 [[8,26,166,12],[12,37,204,15],'擒拿 · 重拳命中拉近'],
 [[5,20,174,8],[9,29,228,12],'弦月 · 高踢拦截跳跃'],
 [[9,29,183,12],[13,40,214,16],'熔锤 · 拳中击飞'],
 [[6,22,185,9],[10,34,230,16],'撕咬 · 前扑出拳'],
 [[5,21,205,7],[10,32,234,12],'扇舞 · 长拳击退'],
 [[7,24,222,8],[10,32,218,12],'枪托 · 踢中后撤'],
 [[5,20,174,8],[9,29,222,12],'落雷 · 空中踢击加伤'],
 [[9,31,178,12],[14,41,214,17],'重踏 · 踢中震飞'],
 [[4,17,170,7],[8,27,205,11],'节拍 · 连击时拳脚增伤']
]
function normal(p){return normals[p.i][p.kind-1]}
function startNormal(p,q){
 const [wind,total]=normal(p)
 const fast=p.i===13&&p.hp<40&&p.kind===1
 p.wind=wind-(fast?2:0)
 p.atk=p.length=total-(fast?4:0)
 const advance=p.kind===1?(p.i===0?30:p.i===18?42:0):p.i===14?34:0
 const gap=(q.x-p.x)*p.dir
 p.x=clamp(p.x+p.dir*(gap>0?Math.min(advance,Math.max(0,gap-110)):advance))
}
function normalHit(p,q,poses){
 const [,,range,base]=normal(p),kick=p.kind===2,i=p.i
 const high=(i===12&&!kick)||(i===16&&kick)
 const a=poses[p.j],b=poses[q.j],gap=(b.x-a.x)*p.dir
 if(gap<0||gap>range||a.y-b.y>(high?320:150)||b.y-a.y>155)return
 let damage=base
 if(i===11&&kick)damage+=3*(p.qi||0)
 if(i===28&&kick&&p.y<600)damage+=2
 if(i===32&&gap>=190)damage+=3
 if(i===4&&p.dir===q.dir)damage+=6
 if(i===10&&q.slow)damage+=3
 if(i===21&&kick&&p.y<600)damage+=4
 if(!hit(p,q,damage,-1,p.dir,i===2||i===6&&kick||i===26&&!kick?12:0))return
 if(!kick)p.cancel=11
 if(i===11&&kick){if(p.qi===3)q.v=-18;p.qi=0}
 if(i===29&&!kick)q.x=clamp(q.x-p.dir*55)
 if(i===30&&kick)q.x=clamp(q.x+p.dir*95)
 if(i===31&&!kick&&q.mark)q.mark=Math.min(180,q.mark+30)
 if(i===32)p.evadeCD=Math.max(0,p.evadeCD-12)
 if(i===24&&kick)p.evadeCD=Math.max(0,p.evadeCD-20)
 if(i===25&&!kick&&q.burn)q.burn=Math.min(100,q.burn+20)
 if(i===27&&kick&&p.y<600)p.en=Math.min(100,p.en+9)
 if(i===1&&kick)q.slow=42
 if(i===3&&kick&&p.y<600)p.v=-16
 if(i===5&&kick)q.burn=Math.max(q.burn,41)
 if(i===7&&kick)heal(p,2)
 if(i===8&&!kick)p.en=Math.min(100,p.en+8)
 if(i===19&&!kick)q.x=clamp(q.x+p.dir*45)
 if(i===15&&!kick)q.x=clamp(p.x+p.dir*120)
 if(i===17&&!kick||i===22&&kick)q.v=-14
 if(i===20&&kick)p.x=clamp(p.x-75*p.dir)
}
function spendGuard(p,n){
 p.guard=Math.max(0,p.guard-n)
 p.rest=42
 if(!p.guard){
  p.block=false;p.broken=true;p.stun=36
  feedback(p,'破盾','#ff9657')
 }
}
function defense(p){
 const s=keys[p.j],axis=Number(!!held[s[1]])-Number(!!held[s[0]])
 if(!held[s[3]])p.block=false
 if(p.evadeCD)p.evadeCD--
 if(p.evade)p.evade--
 if(p.rest)p.rest--
 if(!held[s[3]]&&!p.rest){
  p.guard=Math.min(100,p.guard+(p.i===26?.68:.48))
  if(p.guard>=25)p.broken=false
 }
 if(!p.stun&&p.atk<=1&&!p.evade&&!p.rush&&!p.roll){
  if(axis)p.dir=axis
  const key=p.j?'m':'v'
  if(buffer[key]&&!p.evadeCD&&p.y===600){
   delete buffer[key]
   p.atk=0;p.evade=16;p.evadeCD=p.i===24?60:78;p.slide=axis||-p.dir
   p.walk=0;p.block=false
  }
 }
 if(p.evade>4)p.x=clamp(p.x+p.slide*20)
}
function guardHUD(p){
 const x=p.j?1055:385
 rect(x-255,134,510,28,'#100f26e8')
 rect(x-250,139,Math.ceil(3*p.guard),17,p.broken?'#ff655d':p.guard<30?'#ffc056':'#48dcaa')
 label(p.broken?'破盾 · 松开防御':'盾 '+Math.ceil(p.guard),x-100,155,17)
 label((online?'I':p.j?'M':'V')+' 闪避 '+(p.evadeCD?(p.evadeCD/60).toFixed(1)+'s':'就绪'),x+153,155,18,p.evadeCD?'#b4b2cc':'white')
 if(p.block){
  c.save();c.translate(p.x,p.y-136);c.scale(p.dir,1)
  c.lineWidth=8;c.strokeStyle='#67ffda';c.beginPath();c.ellipse(42,0,69,136,0,-1.4,1.4);c.stroke();c.restore()
 }
}
