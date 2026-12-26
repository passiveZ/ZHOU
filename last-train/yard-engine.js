'use strict';
// Compact map exchange. The alphabet, dimensions and placements are closed sets.
const Yard=(()=>{
 const P=typeof module!=='undefined'?require('./patrol-engine.js'):Patrol;
 const letters='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
 const names=['旧水厂','回声井','冷库巷','白塔东','北船厂','晚钟桥','雾港西','沉沙埠','观潮门','渔火街','旧戏院','渡鸦湾'];
 const symbols='@X?ABCDE';
 const labels={'.':'走道','#':'墙','+':'卷帘门','@':'起点',X:'提灯人','?':'手记',A:'1 号',B:'2 号',C:'3 号',D:'4 号',E:'5 号'};
 const markers=level=>symbols.slice(0,level+6);
 const dims=level=>[P.halls[level][0].length,P.halls[level].length];
 const within=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;
 const draft=(level,seed=731)=>({level,name:level,seed,hunt:false,face:0,quota:level===2?2:1,map:P.halls[level].slice()});
 const fixed=(p)=>p&&typeof p==='object'&&within(p.level,3)&&within(p.name,names.length)&&typeof p.hunt==='boolean'&&within(p.seed,16777216)&&p.seed!==0&&within(p.face,4)&&[1,2].includes(p.quota);
 const theatre={...draft(2,731124),name:10,hunt:true,face:0,quota:2,map:[
 '###################',
 '#...D.........E...#',
 '#.#..##.###.##..#.#',
 '#.#......X......#.#',
 '#.##..#######..##.#',
 '#......#.?.#......#',
 '#B.##..#...#..##.C#',
 '#..##..##+##..##..#',
 '#......#...#......#',
 '#.###..#.A.#..###.#',
 '#......#...#......#',
 '###.##.......##.###',
 '#......##.##......#',
 '#........@........#',
 '###################'
]};
 function shape(p){
  if(!fixed(p)||!Array.isArray(p.map))return false;
  const [w,h]=dims(p.level),list=markers(p.level);
  if(p.map.length!==h)return false;
  const set='.#+'+list;
  const border='#'.repeat(w),v=p.map;
  if(v[0]!==border||v[h-1]!==border)return false;
  if(v.some(row=>typeof row!=='string'||row.length!==w||row[0]!=='#'||row[w-1]!=='#'||[...row].some(ch=>!set.includes(ch))))return false;
  const grid=v.join('');
  return [...list].every(k=>grid.split(k).length===2);
 }
 function check(p){
  if(!shape(p))return {ok:false,message:'图纸格式有误，检查尺寸、外墙和标记。',cells:[]};
  const tiles=p.map.join(''),w=p.map[0].length,start=tiles.indexOf('@');
  const adj=i=>[i-1,i+1,i-w,i+w];
  function flood(film){
   const seen=new Set([start]);
   const open=film?'.+X':'.X';
   for(const i of seen)for(const j of adj(i))if(!seen.has(j)&&open.includes(tiles[j]))seen.add(j);
   return seen;
  }
  const physical=flood(false),other=flood(true);
  const errors=[],cells=[];
  const bad=(message,...idx)=>{if(!errors.length)cells.push(...idx);errors.push(message)};
  if(physical.size<2)bad('起点被封住，请留一条走道。',start);
  for(const v of markers(p.level).slice(3)){
   const k=tiles.indexOf(v);
   if(!adj(k).some(i=>physical.has(i)))bad('现实里走不到 '+labels[v]+' 旁边。',k);
  }
  const note=tiles.indexOf('?');
  if(!adj(note).some(i=>other.has(i)))bad('手记没有可接近的位置。',note);
  const block=[];
  for(let i=0;i<tiles.length;i++)if('.+X'.includes(tiles[i])&&!other.has(i))block.push(i);
  if(block.length)bad('有 '+block.length+' 格通道被隔断，请打通或填成墙。',...block);
  return {ok:errors.length===0,cells,message:errors[0]||'通道已连通，所有乘客和手记均可到达。',real:physical.size,film:other.size};
 }
 function paint(p,index,symbol){
  const map=p.map,w=map[0].length,h=map.length;
  if(!within(index,w*h)||index%w===0||index%w===w-1||index<w||index>=(h-1)*w)return p;
  const allowed=markers(p.level);
  if(typeof symbol!=='string'||symbol.length!==1||!('.#+'.includes(symbol)||allowed.includes(symbol)))return p;
  const text=[...map.join('')],old=text[index];
  if(symbol===old)return p;
  if(allowed.includes(symbol)){
   text[text.indexOf(symbol)]=allowed.includes(old)?old:'.';
  }else if(allowed.includes(old))return p;
  text[index]=symbol;
  return {...p,map:map.map((_,i)=>text.slice(i*w,(i+1)*w).join(''))};
 }
 function pack(v,n){
  let out='';
  while(n--){out=letters[v%64]+out;v=Math.floor(v/64)}
  return out;
 }
 // Three structural tiles per character plus a separate index per actor.
 function encode(p){
  if(!check(p).ok)throw Error('unreachable');
  const tiles=p.map.slice(1,-1).map(r=>r.slice(1,-1)).join('');
  let code='Y1'+[p.level,p.name,+p.hunt,p.face,p.quota].map(v=>letters[v]).join('')+pack(p.seed,4);
  for(const k of markers(p.level))code+=pack(tiles.indexOf(k),2);
  for(let i=0;i<tiles.length;i+=3){
   let v=0;
   for(let j=0;j<3;j++)v=v*4+Math.max(0,'.#+'.indexOf(tiles[i+j]));
   code+=letters[v];
  }
  return code;
 }
 function decode(code){
  if(typeof code!=='string'||code.length>105||!/^Y1[\w-]+$/.test(code))return null;
  let cur=2;
  const read=()=>letters.indexOf(code[cur++]);
  const level=read(),name=read(),hunt=read(),face=read(),quota=read();
  const seed=read()*64**3+read()*4096+read()*64+read();
  const p={level,name,hunt:!!hunt,face,quota,seed};
  if(hunt>1||!fixed(p))return null;
  const [w,h]=dims(level),n=(w-2)*(h-2),chars=markers(level);
  if(code.length!==11+chars.length*2+Math.ceil(n/3))return null;
  const positions=[...chars].map(()=>64*read()+read());
  const tiles=[];
  while(cur<code.length){
   const v=read();
   for(const k of [v>>4,(v>>2)&3,v&3]){
    if(k===3)return null;
    tiles.push('.#+'[k]);
   }
  }
  for(let i=0;i<positions.length;i++){
   const k=positions[i];
   if(k>=n||tiles[k]!=='.')return null;
   tiles[k]=chars[i];
  }
  p.map=['#'.repeat(w)];
  for(let i=0;i<n;i+=w-2)p.map.push('#'+tiles.slice(i,i+w-2).join('')+'#');
  p.map.push(p.map[0]);
  return check(p).ok&&encode(p)===code?p:null;
 }
 function remix(input){
  let seed=input.seed;
  const r=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const [w,h]=dims(input.level),cells=[];
  for(let row=1;row<h-1;row++)for(let col=1;col<w-1;col++)cells.push(row*w+col);
  let p={...input,map:input.map.map(row=>row.replace(/[#+]/g,'.')).map((row,k)=>k===0||k===h-1?'#'.repeat(w):'#'+row.slice(1,-1)+'#')};
  for(const ch of markers(input.level)){
   const pick=paint(p,cells[r(cells.length)],ch);
   if(check(pick).ok)p=pick;
  }
  const start=p.map.join('').indexOf('@'),front=start+[-w,1,w,-1][p.face];
  const order=cells.slice();
  for(let i=order.length-1;i;i--){const j=r(i+1);[order[i],order[j]]=[order[j],order[i]]}
  let placed=0;
  for(const i of order){
   if(i===front)continue;
   const next=paint(p,i,r(9)===0?'+':'#');
   if(next!==p&&check(next).ok){p=next;placed++}
   if(placed>cells.length*.31)break;
  }
  const grid=p.map.join(''),turns=[-w,1,w,-1];
  for(let i=0;i<4;i++){
   if(!'#+'.includes(grid[start+turns[p.face]]))break;
   p.face=(p.face+1)%4;
  }
  return check(p).ok?p:{...input,map:P.halls[input.level].slice()};
 }
 return {names,labels,dims,markers,draft,theatre,shape,check,paint,encode,decode,remix};
})();
if(typeof module!=='undefined')module.exports=Yard;
