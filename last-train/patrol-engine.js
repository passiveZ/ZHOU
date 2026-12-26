'use strict';
// Coordinates are in station tiles. The camera looks north at the entrance.
const Patrol=(()=>{
 const halls=[
  [
   '#############',
   '#..B..#..X..#',
   '#.....#.....#',
   '#.##..+..##.#',
   '#.....#....C#',
   '###.#####.###',
   '#.....A.....#',
   '#..#.....#..#',
   '#..#.....#..#',
   '#?....@.....#',
   '#############'
  ],[
   '#################',
   '#...C......#?...#',
   '#.###.#.##.##+###',
   '#.....#.........#',
   '#.##.###...###..#',
   '#..#..X..#...#..#',
   '#B.#.##..#.#.#.D#',
   '#..#...#..A..#..#',
   '#..##+##..#..##.#',
   '#......#..#.....#',
   '#.##.#......###.#',
   '#....#..@.......#',
   '#################'
  ],[

   '###################',
   '#C....#...X.#....D#',
   '#.###.#.#.#.#.###.#',
   '#...#.#.#.#.#.#...#',
   '#.#.#.+.#.#.+.#.#.#',
   '#.#.###.#.#.###.#.#',
   '#.#.....#?#.....#.#',
   '#...#.##.####.#...#',
   '#.B.#....A....#.E.#',
   '#.#.###.....###.#.#',
   '#.#.....#.#.....#.#',
   '#.#####.#.#.#####.#',
   '#.................#',
   '#........@........#',
   '###################'
  ]
 ];
 const names=['地下票厅','折返通道','封存站台'];
 const rules=['完全一致','左右翻转','顺时针转 90°'];
 const people=['维修工','送信人','退休职员','列车员','雨衣旅客'];
 const statements=[
  '停电时，灯还在亮。我把灯泡卸下来，里面是湿的。',
  '这封信写的是明早的事。寄件人叫我千万别拆。',
  '包里的锁匙能开所有的门。只有我家的那扇不行。',
  '我检完最后一张票，他们又排回了队尾。',
  '在隧道里走了一整夜，雨是从地下往上落的。'
 ];
 const stories=[
  ['前任夜巡员的底片 · 甲','同事们都说那个人不会眨眼。其实他眨过，在我按下快门的前一瞬。他在等我闭眼。'],
  ['前任夜巡员的底片 · 乙','底片里的门没有上锁。我走过去，听见检票钳在背后响了一声。有人替我打了卡。'],
  ['前任夜巡员的底片 · 丙','如果我没回来，请把工号牌留在出口。那个东西可以学我的走路姿势，但它不知道我已经辞职了。']
 ];
 const pos=(x,y)=>({x:x+.5,y:y+.5});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const locate=(map,v)=>{
  const y=map.findIndex(r=>r.includes(v));
  return pos(map[y].indexOf(v),y);
 };
 const at=(map,x,y)=>map[Math.floor(y)]?.[Math.floor(x)]||'#';
 const wall=(v,film=false)=>v==='#'||(v==='+'&&!film);
 const solid=(v,film)=>wall(v,film)||'ABCDE?'.includes(v);
 const angle=(o,p)=>Math.atan2(p.y-o.y,p.x-o.x);
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function rotate(mask,level,back=false){
  let out=0;
  for(let i=0;i<9;i++)if(mask&(1<<i)){
   const x=i%3,y=Math.floor(i/3);
   const k=level===0?i:level===1?3*y+2-x:back?(2-x)*3+y:x*3+2-y;
   out|=1<<k;
  }
  return out;
 }
 function scene(level,seed,plan=null){
  const map=plan?.map||halls[level],count=3+level,quota=plan?.quota??(level===2?2:1);
  let s=seed+level*731;
  function draw(n){
   s=(Math.imul(1664525,s)+1013904223)>>>0;
   return Math.floor(n*s/4294967296);
  }
  function mix(n){
   const deck=Array.from({length:n},(_,i)=>i);
   for(let j=n-1;j>0;j--){const i=draw(j+1);[deck[j],deck[i]]=[deck[i],deck[j]]}
   return deck;
  }
  const ids=mix(5),odd=mix(count).slice(0,quota);
  const targets=Array.from({length:count},(_,i)=>{
   const holes=mix(9),a=holes.slice(0,4).reduce((m,z)=>m|(1<<z),0);
   const counterfeit=odd.includes(i)?a^(1<<holes[0])^(1<<holes[4]):a;
   const b=rotate(counterfeit,level);
   return {...locate(map,'ABCDE'[i]),id:ids[i],a,b,index:i};
  });
  const memo={...locate(map,'?'),index:count,id:5};
  return {level,map,targets,memo,quota,count,odd,objects:[...targets,memo],
   start:{...locate(map,'@'),a:((plan?.face||0)-1)*Math.PI/2},spawn:locate(map,'X')};
 }
 function safe(map,x,y,film){
  const r=.19;
  for(const i of [-r,r])for(const j of [-r,r])if(solid(at(map,x+i,y+j),film))return false;
  return true;
 }
 function walk(map,p,dx,dy,film){
  if(safe(map,p.x+dx,p.y,film))p.x+=dx;
  if(safe(map,p.x,p.y+dy,film))p.y+=dy;
 }
 // Trace one ray to the first wall or closed turnstile. dx,dy need not be normalized.
 function cast(map,p,dx,dy,film){
  let x=Math.floor(p.x),y=Math.floor(p.y);
  const sx=dx<0?-1:1,sy=dy<0?-1:1,rx=dx?Math.abs(1/dx):Infinity,ry=dy?Math.abs(1/dy):Infinity;
  let ax=(sx>0?x+1-p.x:p.x-x)*rx,ay=(sy>0?y+1-p.y:p.y-y)*ry;
  for(let i=0;i<64;i++){
   const side=ax<ay,d=side?ax:ay;
   if(side){x+=sx;ax+=rx}else{y+=sy;ay+=ry}
   const v=map[y]?.[x]||'#';
   if(wall(v,film)){
    const u=side?p.y+d*dy:p.x+d*dx;
    return {x,y,v,side,d,u:(side?dx<0:dy>0)?1-u%1:u%1};
   }
  }
  return {d:100,u:0,x:0,y:0,v:'#',side:true};
 }
 function focus(b,p,film){
  let best=null,score=Infinity;
  for(const t of b.objects){
   const d=dist(p,t),a=Math.abs(wrap(angle(p,t)-p.a));
   if(d>2.32||a>.46||a+d*.06>=score)continue;
   const dx=t.x-p.x,dy=t.y-p.y;
   if(cast(b.map,p,dx,dy,film).d<1)continue;
   score=a+d*.06;best=t;
  }
  return best;
 }
 // Use the same walkable tiles for chase AI, touch navigation and route checks.
 function path(b,p,t,film,hunt=false){
  const map=b.map,w=map[0].length,idx=v=>Math.floor(v.y)*w+Math.floor(v.x);
  const start=idx(p),goal=idx(t),queue=[start],prev=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++){
   const key=queue[i],x=key%w,y=Math.floor(key/w);
   if(hunt?key===goal:(t.id===5||map[y][x]!=='+')&&Math.abs(x-Math.floor(t.x))+Math.abs(y-Math.floor(t.y))===1){
    const points=[];
    for(let k=key;k!==null;k=prev.get(k))points.push(pos(k%w,Math.floor(k/w)));
    return points.reverse();
   }
   for(const next of [key+1,key-1,key-w,key+w]){
    if(prev.has(next)||solid(map[Math.floor(next/w)][next%w],film))continue;
    prev.set(next,key);queue.push(next);
   }
  }
  return null;
 }
 function stalk(b,ghost,p,dt){
  const way=path(b,ghost,p,true,true);
  if(!way)return;
  const waypoint=way[1]||p;
  // Keep an enemy following tile centers from cutting the inside of corners.
  const dx=waypoint.x-ghost.x,dy=waypoint.y-ghost.y;
  const step=dt*(.68+.17*b.level);
  if(way.length>=2){
   if(Math.abs(dx)<Math.abs(dy)&&Math.abs(dx)>.01)ghost.x+=Math.sign(dx)*Math.min(step,Math.abs(dx));
   else if(Math.abs(dy)<=Math.abs(dx)&&Math.abs(dy)>.01)ghost.y+=Math.sign(dy)*Math.min(step,Math.abs(dy));
   else if(Math.abs(dx)>Math.abs(dy))ghost.x+=Math.sign(dx)*Math.min(step,Math.abs(dx));
   else ghost.y+=Math.sign(dy)*Math.min(step,Math.abs(dy));
  }else{
   const f=Math.min(1,step/Math.max(.001,dist(ghost,p)));
   ghost.x+=dx*f;ghost.y+=dy*f;
  }
 }
 return {halls,names,rules,people,statements,stories,rotate,scene,walk,cast,path,stalk,focus,angle,wrap,dist,at,wall,safe};
})();
if(typeof module!=='undefined')module.exports=Patrol;
