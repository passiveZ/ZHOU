function beginExtra(p,a){
 const q=players[1-p.j]
 if([1,3,9,10].includes(p.i))a.x=clamp(p.x+a.dir*[0,215,0,110,0,0,0,0,0,285,132][p.i])
 switch(p.i){
 case 5:a.trail=[];break
 case 7:a.drain=0;break
 case 8:a.x=q.x;break
 case 10:a.hits=2;break
 case 11:
  if((q.x-p.x)*p.dir>0&&Math.abs(q.x-p.x)<=480&&Math.abs(q.y-p.y)<165&&hit(p,q,8)){
   q.x=clamp(p.x+p.dir*148);q.stun=19;p.qi=Math.min(3,(p.qi||0)+1)
  }
  break
 case 12:p.v=p.y===600?-18:12;break
 case 13:
  if(p.hp<=6||p.en===100){
   p.field=null;p.trickCD=0;feedback(p,p.hp<=6?'生命不足':'能量已满','#ffadac')
  }else{p.hp-=6;p.en=Math.min(100,p.en+45)}
  break
 }
}
function extraTick(p,q,a,strike){
 const gap=Math.abs(a.x-q.x),ground=q.y>=570,free=!(q.evade>4||q.rush||q.roll)
 if([2,6,7,11,12,13].includes(p.i)){a.x=p.x;a.y=p.y}
 switch(p.i){
 case 0:
  a.x+=a.dir*16
  if(Math.abs(a.x-q.x)<74&&Math.abs(a.y-q.y)<205&&free){
   if(hit(p,q,11,-1,a.dir))q.v=-21
   a.life=0
  }
  break
 case 1:
  if(ground&&free&&gap<158){
   if(!a.spent){a.spent=true;strike(6)}
   q.slow=Math.max(q.slow,45)
  }
  break
 case 3:
  if(a.age>=12)for(const target of [p,q]){
   if(target.y===600&&Math.abs(target.x-a.x)<85&&!target.evade&&!target.roll&&!target.rush){
    if(target===p||strike(9))target.v=-26
    a.life=0;break
   }
  }
  break
 case 5:
  a.trail=a.trail.filter(z=>a.age-z.age<60)
  if(p.y===600&&a.age<120&&a.age%5===0)a.trail.push({x:p.x,age:a.age})
  if(ground&&free&&a.trail.some(z=>Math.abs(z.x-q.x)<77)&&!a.spent){
   a.spent=true
   if(strike(6))q.burn=81
  }
  break
 case 6:
  if(a.rebound){
   if(Math.abs(p.x-q.x)<260&&strike(10))q.x=clamp(q.x+p.dir*112)
   a.life=0
  }
  break
 case 8:if(a.age===32&&gap<102)strike(16);break
 case 9:
  if(a.age<65&&free&&gap<248)q.x=clamp(q.x+Math.sign(a.x-q.x)*Math.min(3,gap))
  if(a.age===65&&gap<110)strike(12)
  break
 case 10:
  shots=shots.filter(o=>{
   if(o.p===p||!a.hits||Math.abs(o.x-a.x)>44||o.y<275)return true
   a.hits--;return false
  })
  if(!a.hits)a.life=0
  break
 case 12:
  if(a.age===17)p.v=27
  if(!a.landed&&a.age&&p.y===600){
   a.landed=true;a.life=a.age+14
   if(ground&&Math.abs(q.x-p.x)<228&&strike(15))q.v=-15
  }
  break
 case 14:
  if(a.age===0||a.age===26)shots.push({x:p.x,y:p.y-(a.age?54:164),p,skill:14,v:17*a.dir,power:7})
  break
 case 15:
  if(gap<=233)a.inside=true
  if(a.inside&&gap>233){
   if(ground&&free)strike(14)
   a.life=0
  }
  break
 }
}
function drawExtra(p,a,f){
 c.save();c.shadowBlur=13;c.strokeStyle=c.shadowColor=f;c.lineWidth=5
 const ground=[1,3,8,10,15].includes(p.i)||p.i===12&&a.landed
 c.translate(a.x,ground?585:a.y-132)
 function oval(w,h){c.beginPath();c.ellipse(0,0,w,h,0,0,Math.PI*2);c.stroke()}
 const wave=Math.sin(a.age*.18)*6
 switch(p.i){
 case 0:for(let n=0;n<6;n++){oval(73-n*9+wave,14);c.translate(0,21)}break
 case 1:oval(158,22);for(let x=-130;x<=130;x+=52)label('❄',x,3,30,f);break
 case 3:oval(85,15);label('▲',0,-16+wave,36,f);break
 case 4:c.globalAlpha=.52;face(p.i,-56,-134,112,112,a.dir<0);oval(72,122);break
 case 5:for(const z of a.trail){c.globalAlpha=1-(a.age-z.age)/60;label('▲',z.x-a.x,720-a.y+wave,41,f)}break
 case 8:
  oval(102,18)
  if(a.age>=32){rect(-12,-490,24,490,f);rect(-4,-490,8,490,'white')}
  else label('ϟ',0,-44,60,f)
  break
 case 9:oval(Math.max(30,248-a.age*3),105);oval(26+wave,26+wave);break
 case 10:rect(-13,-310,26,315,f);label('×'+a.hits,0,-321,24);break
 case 11:
  c.scale(a.dir,1)
  for(let n=0;n<3;n++){c.translate(145-a.age*2,0);oval(62,103-n*16)}
  break
 case 12:if(a.landed)oval(228,28);else oval(89,122);break
 case 15:oval(233,27);for(let x of [-233,233])rect(x,-65,4,66,f);break
 default:oval(89+wave,136);label(tricks[p.i][0],0,-155,22,f)
 }
 c.restore()
}
