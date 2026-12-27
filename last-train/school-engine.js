'use strict';
// Guided exercises use their own scenarios and RNG, never a live shift's state.
const RailSchool=(()=>{
 const topics=[
  ['真话与假话','判断说话者','人类的正式证词为真，伪人的正式证词为假。闲谈不在这条规则里。'],
  ['两个人的关系','相同和不同','“相同”包括两人都是伪人。说话者是伪人时，把相同和不同对调。'],
  ['数一数','整节和局部','整节人数以广播为准。说“并非恰好一个”时，零个和两个都符合。'],
  ['把自己算进去','自指证词','“我”也在计数里。试着让说话者是伪人，看看他说的能不能是假话。'],
  ['只在一种情况下为假','如果与那么','只有前提为真而结论为假，整句才是假话。前提不成立时，整句仍为真。'],
  ['试一条走不通的路','辨认矛盾','假设一人的身份，若推到矛盾，就撤回分支里的临时判断，只留下与假设相反的身份。'],
  ['第一次独立值班','直接推理','只按当前框出的证词或广播判断。每一步会把所有能确定的身份写回座位。'],
  ['在岔道上回头','一层反证','金色标签是临时假设。假设走不通时，撤回整条分支，再看哪些事实还成立。'],
  ['第二重回声','两层反证','第一层假设还不够时，先在里面再试一层。只撤回最内层的临时判断，再回到外层继续。']
 ];
 const answers=['是人类','是伪人','还不能确定','已经矛盾'];
 const bit=i=>1<<i;
 const first=m=>seats.find(i=>m&bit(i));
 const list=m=>seats.filter(i=>m&bit(i)).map(i=>number(i)+' 号').join('、');
 const who=(i,fake)=>number(i)+' 号是'+(fake?'伪人':'人类');
 const membership=(targets,yes,n=1)=>({targets,n,yes});
 function evaluate(s){
  if(s.type==='return')return {answer:s.fake?0:1};
  let scope,possible;
  if(s.type==='quota'){
   scope=31;
   possible=masks(s.total).filter(v=>!(v&s.h)&&!(~v&s.f));
  }else{
   const rel=RailLogic.relation(s.clue,s.i,s.total);
   scope=rel.scope;
   possible=rel.rows.filter(v=>!(v&s.h)&&!(~v&scope&s.f));
  }
  let h=scope,f=scope;
  for(const v of possible){h&=~v;f&=v}
  if(!possible.length)return {scope,possible,answer:3,h:0,f:0};
  const answer=h&bit(s.target)?0:f&bit(s.target)?1:2;
  return {answer,h,f,possible,scope};
 }
 function entry(s){
  const e=evaluate(s);
  const label=s.type==='quota'?'广播 · 整节 5 人中有 '+s.total+' 名伪人':s.type==='return'?
    '假设「'+who(s.i,s.fake)+'」已经推出矛盾。':number(s.i)+' 号说　「'+describe(s.clue)+'」';
  return {...s,label,scope:e.scope,possible:e.possible,answer:e.answer,humanResult:e.h,fakeResult:e.f};
 }
 function examples(id){
  const next=(i,c,target,h,f,explain,total=2)=>entry({type:c?'clue':'quota',i,clue:c,target,h,f,branches:[],explain,total});
  switch(id){
   case 0:return [
    next(0,membership(2,true),1,1,0,'01 号是人类，所以他说的“02 号是伪人”成立。'),
    next(1,membership(4,true),2,0,2,'02 号是伪人，“03 号是伪人”必须是假话。所以 03 号是人类。'),
    next(2,membership(8,true),2,8,0,'04 号已经确定是人类。03 号说他是伪人，说的是假话。')
   ];
   case 1:return [
    next(0,membership(6,false),2,1,2,'01 号说真话，02、03 号相同。已知 02 号是伪人，所以 03 号也是。'),
    next(1,membership(12,false),3,4,2,'说话者是伪人。“相同”应当翻转为“不同”。03 号是人类，04 号只能是伪人。'),
    next(3,membership(17,true),0,8,0,'两人身份不同，但还不知道谁是哪种。01 和 05 可以互换。')
   ];
   case 2:return [
    next(3,{kind:'count',over:true},3,0,0,'广播确认有两名伪人。“不止一个”是真话，说话者是人类。'),
    next(1,membership(21,true,1),4,3,4,'01、03、05 里只有一个伪人。03 已是伪人，名额用完了。'),
    next(1,membership(21,false,1),4,11,0,'仅凭这条证词，03 和 05 可以全是人类，也可以全是伪人。没有给出全车人数。')
   ];
   case 3:return [
    next(0,{kind:'self',speaker:0,other:1,exact:false},0,0,0,'假如 01 是伪人，这句话反而是真的。伪人不能说真话，所以 01 必须是人类。'),
    next(0,{kind:'self',speaker:0,other:1,exact:false},1,1,0,'01 是人类，至少一个伪人只能落在 02 号身上。'),
    next(2,{kind:'self',speaker:2,other:4,exact:true},4,0,0,'03 是人类时，05 必须是伪人。03 是伪人时，“恰好一个”为假，两人都得是伪人。两条路上的 05 相同。')
   ];
   case 4:return [
    next(0,{kind:'if',from:1,to:2},2,3,0,'01 号说真话，02 是人类，前提成立。因此 03 是伪人。'),
    next(0,{kind:'if',from:1,to:2},2,1,2,'02 号是伪人，前提不成立。无论 03 是谁，01 说的条件句都是真话。'),
    next(3,{kind:'if',from:0,to:4},4,0,8,'04 号说假话。条件句为假只有一种情况，01 是人类，05 也是人类。')
   ];
   case 5:return [
    next(0,null,2,0,3,'01 和 02 已经占满广播的两个名额。其余人都必须是人类。'),
    next(0,null,2,0,7,'临时假设下有三个伪人，广播只允许两个，出现矛盾。'),
    entry({type:'return',i:2,fake:true,h:0,f:1,target:2,branches:[],explain:'假设 03 号是伪人导致矛盾，故 03 是人类。分支里临时推得的身份都要撤回。'})
   ];
  }
 }
 function guided(id,seed){
  const level=id-6,total=level?2:1;
  const round=puzzle(level,RailLogic.random(seed));
  const proof=analyzePuzzle(round.clues,total);
  const lessons=[];
  function expand(node,branches){
   for(const s of node.steps){
    const base={h:s.h,f:s.f,branches,total,i:s.i};
    if(s.type==='assume'){
     expand(s.trial,branches.concat({i:s.i,fake:s.fake,before:s.h|s.f}));
     lessons.push(entry({...base,type:'return',fake:s.fake,target:s.i}));
    }else{
     const scope=s.type==='quota'?31:s.scope;
     const target=first((s.addH|s.addF)||((~(s.h|s.f))&scope)||bit(s.i??0));
     // Never include the final identity vector in the UI question.
     const row=entry({...base,type:s.type,target,clue:round.clues[s.i]});
     if(s.contradiction?row.answer!==3:row.answer!==Number(!!(s.addF&bit(target))))throw Error('实训题与反证步骤不符');
     lessons.push(row);
    }
   }
  }
  expand(proof,[]);
  return {lessons,clues:round.clues,total};
 }
 function course(id,seed){
  if(!Number.isInteger(id)||!topics[id])throw Error('未知练习');
  return id<6?{lessons:examples(id)}:guided(id,seed);
 }
 function reasoning(s){
  if(s.explain)return s.explain;
  if(s.type==='return')return '这条假设已被排除。撤销它引出的全部临时身份，只留下相反的判断，'+who(s.i,!s.fake)+'。';
  const known=s.h|s.f;
  if(s.type==='quota'){
   if(s.answer===3)return '广播只允许 '+s.total+' 名伪人和 '+(5-s.total)+' 名人类。这一分支已有 '+count(s.f)+' 名伪人、'+count(s.h)+' 名人类，超出了名额。';
   return '广播说有 '+s.total+' 名伪人。'+(s.answer===0?'伪人名额已满，其余全是人类。':'人类名额已满，其余全是伪人。');
  }
  if(s.answer===3){
   if((s.scope&known)===s.scope)return '按本分支，'+who(s.i,!!(s.f&bit(s.i)))+'，却说了'+(s.f&bit(s.i)?'真话':'假话')+'。';
   return '这句话涉及 '+list(s.scope)+'。无论怎样补齐未知身份，都无法让人类说真话、伪人说假话。';
  }
  if(s.clue.kind==='count')return '广播确认整节有 '+s.total+' 名伪人。数目与证词'+(s.answer?'不符，发言者是伪人。':'相符，发言者是人类。');
  const h=s.humanResult&~known,f=s.fakeResult&~known;
  const facts=[h?list(h)+' 是人类':'',f?list(f)+' 是伪人':''].filter(Boolean).join('，');
  return (s.possible.length===1?'这条证词只剩一种可行搭配。':'所有可行搭配都有相同的部分。')+facts+'。';
 }
 return {topics,answers,course,reasoning,who,evaluate};
})();
