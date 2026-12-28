'use strict';
// A restored reel has two unknowns: the owners of all five clips and the
// impostor mask. Clips contain the words only. "I" is rebound at playback.
const Splice=(()=>{
 const S=RailStudio;
 const bit=i=>1<<i,has=(m,i)=>!!(m&bit(i));
 const positions=[
  {name:'前门铃',effect:'glassbell',mask:7},
  {name:'打票机',effect:'ticker',mask:28},
  {name:'站务哨',effect:'whistle',mask:21}
 ];
 const validOrder=a=>Array.isArray(a)&&a.length===5&&seats.every(i=>a.includes(i));
 const permutations=[];
 function visit(a,used){
  if(used===31)permutations.push(a);
  else for(const i of seats)if(!has(used,i))visit([...a,i],used|bit(i));
 }
 visit([],0);
 const ids=mask=>seats.filter(i=>has(mask,i));
 const lookup=S.banks.map(b=>b.map(list=>new Map(list.map(q=>[q.words,q]))));
 const unmask=(l,i,clip)=>lookup[l][i].get(clip.words);
 function cause(t,i,j,signals=7){
  const c=t.clips[j];
  if(c.lock>=0&&c.lock!==i)return 'lock';
  if(!unmask(t.level,i,c))return 'number';
  if(c.cue>=0&&has(signals,c.cue)&&!has(positions[c.cue].mask,i))return 'cue';
  return '';
 }
 function options(t,signals=7){
  const permitted=seats.map(i=>seats.map(j=>!cause(t,i,j,signals)));
  return permutations.filter(a=>seats.every(i=>permitted[i][a[i]]));
 }
 // No locked clip may be displaced. Negative audio is never evidence.
 function arrangements(t,signals=7){
  const l=t.level;
  const found=[];
  for(const order of options(t,signals)){
   const data=order.map((j,i)=>unmask(l,i,t.clips[j]));
   const fit=data.reduce((m,q)=>m&q.fit,1023);
   found.push({order,data,masks:S.pool[l].filter((_,i)=>has(fit,i))});
  }
  return found;
 }
 const countSolutions=rows=>rows.reduce((n,r)=>n+r.masks.length,0);
 function solve(t){
  const rows=arrangements(t);
  if(countSolutions(rows)!==1)return null;
  const row=rows.find(r=>r.masks.length);
  return {rows,order:row.order,answer:row.masks[0],clues:row.data.map(q=>q.clue)};
 }
 function same(a,b){return a.length===b.length&&a.every((j,i)=>j===b[i])}
 // A small contradictory core is more useful than a dump of every mask.
 function witnesses(t,order){
  const why=order.map((j,i)=>cause(t,i,j));
  const faults=seats.filter(i=>why[i]);
  if(faults.length)return {faults,why};
  const data=order.map((j,i)=>unmask(t.level,i,t.clips[j])),l=t.level;
  const pool=S.pool[l],all=bit(pool.length)-1;
  const core=[1,2,3,4,5].flatMap(masks).find(group=>!ids(group).reduce((m,i)=>m&data[i].fit,all));
  const steps=[];
  let viable=all;
  const left=core?ids(core):seats.slice();
  const list=f=>pool.filter((_,i)=>has(f,i));
  while(left.length){
   const cut=i=>list(viable&~data[i].fit);
   left.sort((a,b)=>cut(b).length-cut(a).length||a-b);
   const i=left.shift(),rejected=cut(i);
   viable&=data[i].fit;
   if(rejected.length)steps.push({i,rejected,kept:list(viable)});
  }
  return {faults,steps,masks:list(viable)};
 }
 // A relabeling maps the whole sound zone to another complete sound zone.
 // The clip's position alone would lose negative information at other seats.
 const variants=Array.from({length:8},(_,tags)=>permutations.map(map=>{
  const cues=positions.map(p=>{
   const moved=ids(p.mask).reduce((m,i)=>m|bit(map[i]),0);
   return positions.findIndex(z=>z.mask===moved);
  });
  return {map,cues};
 }).filter(x=>x.cues.every((n,i)=>n!==-1||!has(tags,i))));
 const validCode=c=>typeof c==='string'&&/^[1-9][0-9]{5}$/.test(c);
 function make(code){
  if(!validCode(code))return null;
  const stage=+code[0]-1,level=Math.floor(stage/3);
  const rng=RailLogic.random(+code+72308644);
  const pick=a=>a[Math.floor(rng()*a.length)];
  const base=SpliceReels[stage][+code.slice(1)%SpliceReels[stage].length];
  const tags=base.reduce((m,x)=>x<128?m:m|bit((x>>6)-2),0);
  const {map,cues}=pick(variants[tags]);
  const live=base.map((x,i)=>{
   const v=S.banks[level][i][x&63],s=map[i];
   const id=S.find(level,s,v.style,v.args.map(j=>map[j]),v.option);
   return {words:S.banks[level][s][id].words,lock:(x>>6)===1?s:-1,cue:x<128?-1:cues[(x>>6)-2]};
  });
  // Printed letters refer to the order received, independent of speakers.
  const deal=pick(permutations.filter(a=>a.every((j,i)=>live[j].lock<0||live[j].lock===i)));
  const t={code,stage,level,clips:deal.map(j=>live[j])};
  const proof=solve(t);
  if(!proof||proof.rows.length<2)throw Error('录音组合未通过唯一解检查');
  return t;
 }
 const rating=s=>s.reviewed?1:s.hint?2:3;
 function canSubmit(t,order,mask){
  return validOrder(order)&&Number.isInteger(mask)&&mask>=0&&mask<=31&&count(mask)===S.quota(t.level)
   &&seats.every(i=>!cause(t,i,order[i]));
 }
 function correct(t,order,mask){
  if(!canSubmit(t,order,mask))return false;
  const clues=order.map((j,i)=>unmask(t.level,i,t.clips[j]).clue);
  return !conflicts(clues,mask).length;
 }
 function audit(samples=1000){
  if(!Number.isSafeInteger(samples)||samples<=0)throw RangeError('请输入正整数');
  const stats=[];
  for(let stage=0;stage<9;stage++){
   let issue=0,optional=0,lo=120,hi=0;
   for(let n=0;n<samples;n++){
    const t=make(String((stage+1)*1e5+((11939*n+751)%1e5)));
    const s=solve(t);
    if(!s||!correct(t,s.order,s.answer)||RailLogic.analyze(s.clues,S.quota(t.level),2,false).depth!==t.level)issue++;
    lo=Math.min(lo,s.rows.length);hi=Math.max(hi,s.rows.length);
    for(const clip of t.clips)if(clip.cue>=0&&countSolutions(arrangements(t,7^bit(clip.cue)))===1)optional++;
   }
   stats.push({卷:stage+1,样本:samples,最少排法:lo,最多排法:hi,推理深度:Math.floor(stage/3),校验异常:issue,冗余声源:optional});
  }
  console.table(stats);return stats;
 }
 return {positions,ids,validOrder,permutations,unmask,cause,options,arrangements,solve,countSolutions,same,witnesses,make,validCode,canSubmit,correct,rating,audit};
})();
