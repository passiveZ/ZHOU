'use strict';
// Transfer only persistent achievements. Imported keys never select storage entries.
const Passbook=(()=>{
 const dates=typeof module!=='undefined'&&module.exports?require('./calendar.js'):RailDates;
 const signature='K731/pass/3',limit=640*1024,capacity=24;
 const oldSets={badges:32,found:15,sixth:4,mirror:4,notes:3};
 const oldTuples={watch:2,gate:2,route:2,vigil:3,night:3,yard:2,cases:12};
 const v2Sets={...oldSets,badges:48,claimEnds:3,relics:9};
 const v2Tuples={...oldTuples,school:9,cards:3,claim:3};
 const sets={...v2Sets,badges:60,spliceEnds:3};
 const tuples={...v2Tuples,snow:5,splice:9,studio:2};
 const flags=['group','zero'];
 const main=['game','classic','daily','charts',...flags];
 const oldFields=[...main,...Object.keys(oldSets),...Object.keys(oldTuples)];
 const v2Fields=[...main,...Object.keys(v2Sets),...Object.keys(v2Tuples),'puzzles','races'];
 const fields=[...main,...Object.keys(sets),...Object.keys(tuples),'puzzles','races','works'];
 const max=Number.MAX_SAFE_INTEGER;
 function clean(v,n=max){return Number.isSafeInteger(v)&&v>=0&&v<=n}
 function valid(p,decode,readWork=code=>typeof RailStudio!=='undefined'&&RailStudio.decode(code)){
  if(!p||Object.getPrototypeOf(p)!==Object.prototype||p.game!==signature||Object.keys(p).length!==fields.length||
   fields.some(k=>!Object.hasOwn(p,k))||!clean(p.classic,3))return false;
  for(const [k,size] of Object.entries(sets)){
   const a=p[k];
   if(!Array.isArray(a)||a.length>size||a.some(v=>!clean(v,size-1))||new Set(a).size!==a.length)return false;
  }
  for(const [k,len] of Object.entries(tuples)){
   if(!Array.isArray(p[k])||p[k].length!==len||!p[k].every(n=>clean(n,k==='cases'||k==='school'?3:max)))return false;
  }
  if(p.claim[1]>2550||p.claim[2]>p.claim[0]||p.cards[2]>1)return false;
  if(p.snow.slice(0,3).some(v=>v>3)||p.snow[4]>p.snow[3]||p.splice.some(v=>v>3)||
     p.studio[0]>3||p.studio[1]>1||(p.studio[1]&&p.studio[0]!==3))return false;
  if(!Array.isArray(p.works)||p.works.length>capacity||new Set(p.works).size!==p.works.length||
     p.works.some(code=>typeof code!=='string'||code.length!==19||!readWork(code)))return false;
  for(const set of ['puzzles','races']){
   const rows=p[set];
   if(!Array.isArray(rows)||rows.length>4800||!rows.every(v=>dates.isRow(v,set==='races'))||
    new Set(rows.map(v=>v[0])).size!==rows.length)return false;
  }
  if(flags.some(k=>typeof p[k]!=='boolean'))return false;
  if(!Array.isArray(p.daily)||p.daily.length>4800||!Array.isArray(p.charts)||p.charts.length>30)return false;
  const days=new Set(),codes=new Set();
  for(const row of p.daily){
   if(!Array.isArray(row)||row.length!==2||!clean(row[0],99991231)||row[0]<10000101||!clean(row[1])||days.has(row[0]))return false;
   const y=Math.floor(row[0]/10000),m=Math.floor(row[0]/100)%100,d=row[0]%100;
   if(m<1||m>12||d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate())return false;
   days.add(row[0]);
  }
  for(const item of p.charts){
   if(!Array.isArray(item)||item.length!==3||!clean(item[1])||!Number.isFinite(item[2])||item[2]<0||item[2]>max||
      codes.has(item[0])||!decode(item[0]))return false;
   codes.add(item[0]);
  }
  return true;
 }
 function collect(read){
  const watch=read('records',{found:[],best:0,runs:0}),gate=read('gate-stats',{best:0,wins:0});
  const route=read('line-stats',{best:0,win:0,daily:{}});
  const patrol=read('patrol-log',{pages:[],wins:[0,0],perfect:0}),lab=read('yard-log',{count:0,perfect:0,records:[]});
  const ranks=read('cases-v1',{ranks:{}}).ranks;
  const cards=read('cards-best',{score:0,wins:0}),last=read('cards',null);
  const cleanRun=last?.phase==='end'&&last.win&&Array.isArray(last.history)&&last.history.length===5&&last.history.every(h=>h?.errors===0&&h?.hints===0);
  const claim=read('claim-stats',{wins:0,best:0,perfect:0,endings:[],relics:[]});
  const book=read('classic-journal',{days:[],matches:[]});
  const snow=read('snow-log',{stars:[0,0,0],wins:0,clean:0});
  const splice=read('splice-log',{stars:Array(9).fill(0),endings:0});
  return {
   game:signature,
   classic:read('classic',0),badges:read('career-v1',{owned:[]}).owned,
   found:watch.found,sixth:read('sixth-ends',[]),mirror:read('mirror-ends',[]),notes:patrol.pages,
   watch:[watch.best,watch.runs],gate:[gate.best,gate.wins],route:[route.best,route.win],
   vigil:read('vigil-best',[0,0,0]),night:[...patrol.wins,patrol.perfect],yard:[lab.count,lab.perfect],
   cases:Array.from({length:12},(_,i)=>ranks[i]||0),
   daily:Object.entries(route.daily).map(([day,v])=>[+day,v]),
   charts:lab.records.map(v=>[v.code,v.score,v.time]),
   group:read('party-finished',false),zero:read('zero-win',false),
   school:read('school-log',Array(9).fill(0)),cards:[cards.score,cards.wins,Number(!!cards.clean||!!cleanRun)],
   claim:[claim.wins,claim.best,claim.perfect],claimEnds:claim.endings,relics:claim.relics,
   puzzles:book.days,races:book.matches,
   snow:[snow.stars?.[0],snow.stars?.[1],snow.stars?.[2],snow.wins,snow.clean],
   splice:splice.stars,spliceEnds:[0,1,2].filter(i=>splice.endings&(1<<i)),
   works:read('studio-book',[]),studio:read('studio-best',[0,0])
  };
 }
 const both=(a,b)=>[...new Set([...a,...b])];
 function combine(local,other){
  const merged={...local,classic:Math.max(local.classic,other.classic)};
  for(const key in sets)merged[key]=both(local[key],other[key]);
  for(const key in tuples)merged[key]=local[key].map((v,i)=>Math.max(v,other[key][i]));
  for(const key of flags)merged[key]=local[key]||other[key];
  merged.works=both(local.works,other.works).slice(0,capacity);
  const daily=new Map(local.daily);
  for(const [k,v] of other.daily)daily.set(k,Math.max(v,daily.get(k)||0));
  merged.daily=[...daily].sort((a,b)=>a[0]-b[0]);
  const charts=new Map(local.charts.map(t=>[t[0],t]));
  for(const item of other.charts){
   const [code,score,time]=item,old=charts.get(code);
   if(old?(old[1]<score||(old[1]===score&&old[2]>time)):charts.size<30)charts.set(code,item);
  }
  merged.charts=[...charts.values()];
  for(const key of ['puzzles','races']){
   const rows=new Map(local[key].map(r=>[r[0],r]));
   for(const item of other[key]){
    const previous=rows.get(item[0]);
    if(!previous)rows.set(item[0],item);
    else if(key==='puzzles'&&item[5]&&!previous[5])rows.set(item[0],[...previous.slice(0,5),1]);
   }
   merged[key]=[...rows.values()];
  }
  return merged;
 }
 function parse(str,decode,readWork){
  if(typeof str!=='string'||str.length>limit)return null;
  try{
   let p=JSON.parse(str);
   if(p?.game==='K731/pass/1'||p?.game==='K731/pass/2'){
    const first=p.game==='K731/pass/1',required=first?oldFields:v2Fields;
    if(Object.keys(p).length!==required.length||required.some(k=>!Object.hasOwn(p,k))||
       !Array.isArray(p.badges)||p.badges.some(n=>!clean(n,first?31:47)))return null;
    p={...collect((k,d)=>d),...p,game:signature};
   }
   return valid(p,decode,readWork)?p:null;
  }catch{return null}
 }
 function entries(p,read){
  const c=read('career-v1',{owned:[],wear:-1,cover:0,unread:[]});
  const added=p.badges.filter(n=>!c.owned.includes(n));
  const ranks={};p.cases.forEach((v,i)=>{if(v)ranks[i]=v});
  return {
   'classic':p.classic,
   'career-v1':{...c,owned:p.badges,unread:both(c.unread,added)},
   'records':{found:p.found,best:p.watch[0],runs:p.watch[1]},
   'sixth-ends':p.sixth,'mirror-ends':p.mirror,'vigil-best':p.vigil,
   'gate-stats':{best:p.gate[0],wins:p.gate[1]},
   'line-stats':{best:p.route[0],win:p.route[1],daily:Object.fromEntries(p.daily)},
   'patrol-log':{wins:p.night.slice(0,2),perfect:p.night[2],pages:p.notes},
   'yard-log':{count:p.yard[0],perfect:p.yard[1],records:p.charts.map(([code,score,time])=>({code,score,time}))},
   'cases-v1':{...read('cases-v1',{games:{}}),ranks},
   'cards-best':{score:p.cards[0],wins:p.cards[1],clean:!!p.cards[2]},
   'claim-stats':{wins:p.claim[0],best:p.claim[1],perfect:p.claim[2],endings:p.claimEnds,relics:p.relics},
   'school-log':p.school,'classic-journal':{days:p.puzzles,matches:p.races},
   'snow-log':{stars:p.snow.slice(0,3),wins:p.snow[3],clean:p.snow[4]},
   'splice-log':{stars:p.splice,endings:p.spliceEnds.reduce((n,i)=>n|(1<<i),0)},
   'studio-book':p.works,'studio-best':p.studio,
   'party-finished':p.group,'zero-win':p.zero
  };
 }
 function apply(storage,changes,getKey){
  const undo=[];
  try{
   for(const [key,value] of Object.entries(changes)){
    const name=getKey(key),before=storage.getItem(name),after=JSON.stringify(value);
    if(before===after)continue;
    storage.setItem(name,after);undo.push([name,before]);
   }
  }catch(e){
   for(const [name,before] of undo.reverse()){
    if(before===null)storage.removeItem(name);
    else storage.setItem(name,before);
   }
   throw e;
  }
 }
 return {valid,parse,collect,combine,entries,apply,limit,capacity};
})();
if(typeof module!=='undefined')module.exports=Passbook;
