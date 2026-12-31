'use strict';
// Hand-authored K731 cases share the original five-seat semantics.
// The code is 15 public statements and a typo check. It carries no identity mask.
const RailStudio=(()=>{
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
 const prefix='T1',key='night-express-craft-';
 const styles=['指认','对照','全车','自指','三人','条件'];
 const depths=['直接推理','一层反证','两层反证'];
 const levels=[0,1,2],bit=i=>1<<i;
 const pop=m=>{let n=0;while(m){m&=m-1;n++}return n};
 const ids=m=>seats.filter(i=>m&bit(i));
 const quota=l=>l?2:1;
 const pool=levels.map(l=>masks(quota(l)));
 const all=pool.map(a=>bit(a.length)-1);
 const legal=(l,a)=>levels.includes(l)&&Array.isArray(a)&&a.length===5&&seats.every(i=>Number.isInteger(a[i])&&!!banks[l][i][a[i]]);
 // Append-only order for the T1 file format. IDs refer to this speaker's list.
 function bank(level,speaker){
  const out=[],others=seats.filter(j=>speaker!==j);
  function add(style,clue,args,option){
   const fit=pool[level].reduce((f,m,j)=>truth(clue,m)!==!!(m&bit(speaker))?f|bit(j):f,0);
   out.push({id:out.length,clue,style,args,option,fit,words:describe(clue)});
  }
  for(const size of [1,2])for(const m of masks(size))if(!(m&bit(speaker))){
   for(const yes of [true,false])add(size-1,{targets:m,n:1,yes},ids(m),+!yes);
  }
  for(const over of [false,true])add(2,{kind:'count',over},[],+over);
  if(level){
   for(const other of others)for(const exact of [false,true])add(3,{kind:'self',speaker,other,exact},[other],+exact);
   for(const m of masks(3))if(!(m&bit(speaker))){
    for(const n of [1,2])for(const yes of [true,false])add(4,{targets:m,n,yes},ids(m),2*(n-1)+ +!yes);
   }
  }
  if(level===2)for(const from of others)for(const to of others)if(from!==to){
   add(5,{kind:'if',from,to},[from,to],0);
  }
  return out;
 }
 const banks=levels.map(l=>seats.map(i=>bank(l,i)));
 function find(level,speaker,style,args,option){
  const same=style===5?args:args.slice().sort((a,b)=>a-b);
  return banks[level][speaker].find(q=>q.style===style&&q.option===option&&q.args.length===same.length&&q.args.every((n,i)=>n===same[i]))?.id;
 }
 const rows=(l,choices)=>choices.map((n,i)=>banks[l][i][n]);
 const eligible=(l,data,mask=31)=>data.reduce((f,q,i)=>mask&bit(i)?f&q.fit:f,all[l]);
 function check(l,codes){
  if(!legal(l,codes))return null;
  const data=rows(l,codes),clues=data.map(q=>q.clue);
  const solutions=pool[l].filter(m=>!conflicts(clues,m).length);
  const trivial=seats.filter(i=>pop(data[i].fit)<2);
  const masksBySize=[1,2,3,4,5].flatMap(masks);
  const fault=solutions.length?[]:ids(masksBySize.find(m=>!eligible(l,data,m)));
  const vital=seats.filter(i=>pop(eligible(l,data,31^bit(i)))>solutions.length);
  const proof=solutions.length===1?RailLogic.analyze(clues,quota(l),2,false):null;
  const depth=proof?.status==='solved'&&proof.f===solutions[0]?proof.depth:null;
  const status=!solutions.length?'conflict':solutions.length>1?'multiple':trivial.length?'trivial':depth===null?'deep':'ready';
  return {data,clues,solutions,trivial,vital,fault,depth,status,ok:status==='ready'};
 }
 function analyse(pack){
  if(!Array.isArray(pack)||pack.length!==3||levels.some(l=>!legal(l,pack[l])))return null;
  const reports=levels.map(i=>check(i,pack[i]));
  const ok=reports.every(r=>r.ok);
  const ranked=ok&&reports.every((r,i)=>r.depth===i);
  return {reports,ok,ranked};
 }
 function sample(l,rng=Math.random){
  return puzzle(l,rng).clues.map((c,i)=>banks[l][i].find(q=>q.words===describe(c)).id);
 }
 function generate(seed){
  const rng=RailLogic.random(seed);
  return levels.map(l=>sample(l,rng));
 }
 // Show the author specific one-line edits, including alternatives when one
 // passenger's claim alone would disclose the entire answer.
 function edits(l,codes,pins=0){
  if(!legal(l,codes))return [];
  const data=rows(l,codes),out=[];
  for(const i of seats){
   if(pins&bit(i))continue;
   const rest=eligible(l,data,31^bit(i));
   if(!rest)continue;
   for(const q of banks[l][i]){
    if(q.id===codes[i]||pop(rest&q.fit)!==1||pop(q.fit)<2)continue;
    const proposal=codes.slice();proposal[i]=q.id;
    const r=check(l,proposal);
    if(r.ok)out.push({i,id:q.id,depth:r.depth,words:q.words,vital:r.vital.length,same:q.style===data[i].style});
   }
  }
  out.sort((a,b)=>Math.abs(a.depth-l)-Math.abs(b.depth-l)||b.vital-a.vital||+b.same-+a.same);
  return out;
 }
 // Pick targets satisfying all pinned testimony first, then draw remaining
 // statements coherent with that target. Every result goes through check().
 function complete(l,codes,pins,rng=Math.random){
  if(!legal(l,codes)||!Number.isInteger(pins)||pins<0||pins>31)return {reason:'invalid'};
  if(!pins)return {codes:sample(l,rng),depth:l};
  if(pins===31)return {reason:'locked'};
  const data=rows(l,codes);
  if(ids(pins).some(i=>pop(data[i].fit)<2))return {reason:'trivial'};
  const targets=pool[l].map((_,i)=>bit(i)).filter(m=>m&eligible(l,data,pins));
  if(!targets.length)return {reason:'conflict'};
  const pick=a=>a[Math.floor(rng()*a.length)];
  let result=null,quality=-Infinity;
  const goals=[2,3,5],important=goals[l];
  const needs=!ids(pins).some(i=>data[i].style===important);
  const choices=targets.map(m=>banks[l].map(bank=>bank.filter(q=>{
   if(!(q.fit&m)||pop(q.fit)<2)return false;
   if(l===2&&q.style===2)return false;
   return true;
  })));
  const open=ids(31^pins);
  for(let t=0;t<450;t++){
   const bank=pick(choices),next=data.slice(),featured=needs?pick(open):-1;
   for(const i of open){
    let options=bank[i];
    if(i===featured&&t<300)options=options.filter(q=>q.style===important);
    if(!options.length)options=bank[i];
    next[i]=pick(options);
   }
   if(pop(eligible(l,next))!==1||next.every((q,i)=>q.id===codes[i]))continue;
   const proposal=next.map(q=>q.id),r=check(l,proposal);
   if(!r.ok)continue;
   const value=-100*Math.abs(l-r.depth)+r.vital.length*5+new Set(next.map(q=>q.style)).size+(next.some(q=>q.style===important)?6:0);
   if(value>quality){
    quality=value;result={codes:proposal,depth:r.depth};
    if(quality>=24||(r.depth===l&&t>=75))break;
   }
  }
  if(!result){
   const edit=edits(l,codes,pins)[0];
   if(edit){const next=codes.slice();next[edit.i]=edit.id;return {codes:next,depth:edit.depth}}
  }
  return result||{reason:'limited'};
 }
 function stamp(s){
  let value=731;
  for(const c of s)value=(value*67+c.charCodeAt(0))%4093;
  return alphabet[value>>6]+alphabet[value&63];
 }
 function encode(pack){
  if(!analyse(pack)?.ok)return '';
  const body=prefix+pack.flat().map(i=>alphabet[i]).join('');
  return body+stamp(body);
 }
 function decode(code){
  if(typeof code!=='string'||code.length!==19||!code.startsWith(prefix)||
    stamp(code.slice(0,17))!==code.slice(17))return null;
  const ids=Array.from(code.slice(2,17),x=>alphabet.indexOf(x));
  const pack=levels.map(i=>ids.slice(5*i,5*i+5));
  const report=analyse(pack);
  return report?.ok?{pack,...report}:null;
 }
 // Printed reference only. Storage and invitations always use the full code.
 const label=code=>'T-'+(seed(code)%2176782336).toString(36).padStart(6,'0').toUpperCase();
 function seed(code){
  let v=731;
  for(const c of code)v=(Math.imul(33,v)+c.charCodeAt(0))>>>0;
  return v;
 }
 function read(text){
  if(typeof text!=='string'||text.length>1024)return '';
  const code=text.trim().match(/(?:^|[?&]craft=)(T1[A-Za-z0-9_-]{17})(?![A-Za-z0-9_-])/);
  return code&&decode(code[1])?code[1]:'';
 }
 // Only record the best total and whether a clean sweep was unassisted.
 // Unfinished games, review notes and names never enter a transfer.
 function trophy(previous,packet,state){
  if(!packet||state?.phase!=='end'||state.history?.length!==3)return previous;
  const hits=packet.reports.filter((r,i)=>r.solutions[0]===state.history[i]?.marked).length;
  const clean=hits===3&&!state.scan&&Array.isArray(state.checks)&&state.checks.length===3&&state.checks.every(m=>m===null);
  return [Math.max(previous[0]||0,hits),Number(!!previous[1]||clean)];
 }
 return {banks,key,styles,depths,levels,pool,find,legal,quota,check,analyse,sample,generate,complete,edits,encode,decode,seed,read,label,trophy};
})();
