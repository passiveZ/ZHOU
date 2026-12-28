'use strict';
// A dated issue and a six-digit challenge always have independent save slots.
const RailDates=(()=>{
 const publicGame='https://passivez.github.io/ZHOU/last-train/classic.html';
 const regular='last-train-v1',datePrefix='night-express-classic-day-',matchPrefix='night-express-classic-match-';
 const journal='night-express-classic-journal';
 const oneDay=86400000;
 const today=(t=Date.now())=>new Date(t+8*3600000).toISOString().slice(0,10);
 const dayOf=s=>Date.parse(s+'T00:00:00Z');
 const offset=(date,d)=>new Date(dayOf(date)+d*oneDay).toISOString().slice(0,10);
 const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='2000-01-01'&&Number.isFinite(dayOf(s))&&offset(s,0)===s;
 const code=s=>/^[1-9][0-9]{5}$/.test(String(s));
 const dateNum=s=>Number(s.replaceAll('-',''));
 const matchSeed=n=>2300000000+Number(n);
 const digits=()=>String(100000+Math.floor(Math.random()*900000));
 const parts=mask=>[0,1,2].map(i=>!!(mask&(1<<i)));
 const good=row=>parts(row[1]).filter(Boolean).length;
 const badges=row=>parts(row[1]).map(v=>v?'🟩':'🟥').join('');
 const elapsed=row=>new Date((23*3600+47*60+row[4]%86400)*1000).toISOString().slice(11,19);
 const read=(key,def=null)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
 const recentKey='night-express-recent';
 function recent(){
  const items=read(recentKey,[]);
  return Array.isArray(items)?items.filter(k=>typeof k==='string').slice(0,24):[];
 }
 function remember(key){
  const before=recent();
  if(before[0]===key)return;
  try{localStorage.setItem(recentKey,JSON.stringify([key,...before.filter(k=>k!==key)].slice(0,24)))}catch{}
 }
 function parse(search,hash='',now=today()){
  const q=new URLSearchParams(search),asked=q.get('date');
  const daily=q.get('daily')==='1',raw=q.get('match');
  const match=!daily&&code(raw)?raw:'';
  const day=daily&&valid(asked)&&asked<=now?asked:now;
  const key=daily?datePrefix+day:match?matchPrefix+match:regular;
  const seed=daily?dateNum(day):match?matchSeed(match):null;
  const peer=match?unpack(new URLSearchParams(hash.replace(/^#/,'')).get('vs')):null;
  const notice=daily&&asked!==null&&day!==asked?'日期无效或还没到，已打开今日谜题':!daily&&raw!==null&&!match?'班次号无效，已回到普通值班':'';
  return {daily,match,day,key,seed,peer,notice};
 }
 // Compact, spoiler-free score sent by a friend, not an authenticated ranking.
 // [number of correct cars, full checks, used scanner, elapsed seconds].
 const summary=row=>[good(row),row[2],row[3],row[4]];
 const pack=row=>summary(row).join('.');
 function unpack(s){
  if(typeof s!=='string'||!/^([0-3])\.([0-3])\.([01])\.([0-9]{1,8})$/.test(s))return null;
  const a=s.split('.').map(Number);
  return a[3]%45===0&&a[3]>=675+a[2]*90?a:null;
 }
 function compare(a,b){
  return Math.sign(a[0]-b[0] || b[1]+b[2]-a[1]-a[2] || b[3]-a[3]);
 }
 function shareLink(issue,row){
  if(issue.craft)return publicGame+'?craft='+issue.craft+(row?'#vs='+pack(row):'');
  if(issue.daily)return publicGame+'?daily=1&date='+issue.day;
  if(issue.match)return publicGame+'?match='+issue.match+(row?'#vs='+pack(row):'');
  return publicGame;
 }
 // [issue, three green flags, checks, used scanner, seconds, finished that day].
 function isRow(row,duel=false){
  if(!Array.isArray(row)||row.length!==6)return false;
  const [id,flags,checks,scan,seconds,present]=row;
  return typeof id==='string'&&(duel?code(id):valid(id))&&Number.isInteger(flags)&&flags>=0&&flags<8&&
   Number.isInteger(checks)&&checks>=0&&checks<=3&&[0,1].includes(scan)&&Number.isSafeInteger(seconds)&&seconds>=checks*225+scan*90&&
   seconds%45===0&&seconds<=99999999&&(duel?present===0:[0,1].includes(present));
 }
 function record(issue,hits,state,now=today()){
  const flags=hits.reduce((v,ok,i)=>ok?v|(1<<i):v,0);
  return [issue.match||issue.day,flags,state.checks.filter(m=>m!==null).length,Number(!!state.scan),state.elapsed,Number(issue.daily&&issue.day===now)];
 }
 function clean(input,duel=false){
  const all=new Map();
  if(Array.isArray(input))for(const r of input)if(isRow(r,duel)&&!all.has(r[0]))all.set(r[0],r);
  return Array.from(all.values());
 }
 function fetchBook(){
  const data=read(journal,{});
  return {days:clean(data.days),matches:clean(data.matches,true)};
 }
 function saveBook(book){
  try{localStorage.setItem(journal,JSON.stringify(book));return true}catch{return false}
 }
 function log(issue,row){
  if(!(issue.daily||issue.match)||!isRow(row,!!issue.match))return true;
  const a=fetchBook(),set=issue.daily?a.days:a.matches;
  if(set.some(v=>v[0]===row[0]))return true;
  set.unshift(row);return saveBook(a);
 }
 function stats(days,now=today()){
  const list=clean(days).filter(r=>r[0]<=now);
  const ontime=new Set(list.filter(r=>r[5]).map(r=>r[0]));
  let longest=0,chain=0,prev=null,current=0;
  for(const stamp of [...ontime].sort()){
   chain=prev&&offset(prev,1)===stamp?chain+1:1;
   longest=Math.max(longest,chain);prev=stamp;
  }
  for(let day=ontime.has(now)?now:offset(now,-1);ontime.has(day);day=offset(day,-1))current++;
  return {total:list.length,perfect:list.filter(r=>r[1]===7).length,ontime:ontime.size,longest,current};
 }
 return {publicGame,regular,recent,remember,datePrefix,matchPrefix,journal,valid,today,offset,dayOf,code,dateNum,digits,matchSeed,parse,
  compare,pack,unpack,parts,summary,good,badges,elapsed,shareLink,read,record,isRow,fetchBook,saveBook,log,stats};
})();
if(typeof module!=='undefined')module.exports=RailDates;
