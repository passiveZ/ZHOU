"use strict";
// A set bit is a mimic. These helpers are shared with the station.
const seats = [0,1,2,3,4];
const count = mask => seats.filter(i => mask & (1 << i)).length;
const number = i => '0' + (i+1);
const pick = list => list[Math.floor(Math.random()*list.length)];
const masks = n => Array.from({length:32},(_,i)=>i).filter(i=>count(i)===n);

function truth(clue,mask) {
  switch(clue.kind){
    case 'count': return clue.over ? count(mask)>1 : count(mask)===1;
    case 'self': {
      const n=count(mask & ((1<<clue.speaker)|(1<<clue.other)));
      return clue.exact ? n===1 : n>=1;
    }
    // A material implication fails only for a human antecedent and a human consequent seat.
    case 'if': return Boolean(mask & (1<<clue.from)) || Boolean(mask & (1<<clue.to));
    default: return (count(mask & clue.targets) === clue.n) === clue.yes;
  }
}
function conflicts(clues,mask) {
  return seats.filter(i=>truth(clues[i],mask)===Boolean(mask & (1<<i)));
}
function describe(clue) {
  if(clue.kind==='count')return clue.over?'这节车厢里伪人不止一个。':'这节车厢里恰好有一名伪人。';
  if(clue.kind==='self')return '我和 '+number(clue.other)+' 号中'+(clue.exact?'恰好':'至少')+'有一个伪人。';
  if(clue.kind==='if')return '如果 '+number(clue.from)+' 号是人类，那么 '+number(clue.to)+' 号是伪人。';
  const {targets,n,yes}=clue;
  const people=seats.filter(i=>targets & (1<<i)).map(i=>number(i)+'号');
  if(people.length===1) return people[0]+(yes?'是伪人。':'是人类。');
  const who=people.join('、');
  if(people.length===2 && n===1) return who+(yes?'的身份不同。':'的身份相同。');
  return who+'中，'+(yes?'恰好':'并非恰好')+'有'+n+'名伪人。';
}

const RailLogic=(()=>{
  const all=31, bit=i=>1<<i;
  const population=Array.from({length:32},(_,i)=>count(i));
  const choices=Array.from({length:6},(_,n)=>masks(n));
  const choose=(list,rng)=>list[Math.floor(rng()*list.length)];
  function random(seed){
    let x=seed>>>0;
    return ()=>{
      x=(x+0x6D2B79F5)>>>0;
      let t=Math.imul(x^(x>>>15),x|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function mix(items,rng){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }

  // A table covers ONE testimony and its speaker only. Each row is one locally
  // consistent combination of identities. The public headcount is a separate rule.
  function relation(c,i,total){
    let scope=bit(i);
    if(c.kind==='self')scope|=bit(c.other);
    else if(c.kind==='if')scope|=bit(c.from)|bit(c.to);
    else if(c.kind!=='count')scope|=c.targets;
    const rows=[];
    for(let row=scope;;row=(row-1)&scope){
      const value=truth(c,c.kind==='count'?choices[total][0]:row);
      if(value!==Boolean(row&bit(i)))rows.push(row);
      if(!row)break;
    }
    return {i,scope,rows};
  }
  // No answer, no cross-product of clues and no list of global solutions here.
  // Exhaust direct deductions before trying the smallest simultaneous assumption budget.
  function analyze(clues,total,limit=2,record=true){
    const rules=clues.map((c,i)=>relation(c,i,total));
    const humans=5-total;
    function run(h,f,budget){
      const steps=[];
      let depth=0;
      const result=status=>({status,h,f,depth,steps});
      while(true){
        const unknown=all&~(h|f);
        if(population[h]>humans || population[f]>total){
          if(record)steps.push({type:'quota',h,f,contradiction:true});
          return result('contradiction');
        }
        if(unknown && (population[h]===humans || population[f]===total)){
          const addH=population[f]===total?unknown:0, addF=unknown^addH;
          if(record)steps.push({type:'quota',h,f,addH,addF});
          h|=addH;f|=addF;continue;
        }
        let changed=false;
        for(const {i,scope,rows} of rules){
          const possible=rows.filter(r=>!(r&h) && !(~r&scope&f));
          if(!possible.length){
            if(record)steps.push({type:'clue',i,h,f,scope,contradiction:true});
            return result('contradiction');
          }
          let addH=unknown&scope,addF=addH;
          for(const r of possible){addH&=~r;addF&=r}
          if(addH||addF){
            if(record)steps.push({type:'clue',i,h,f,scope,possible,addH,addF});
            h|=addH;f|=addF;changed=true;break;
          }
        }
        if(changed)continue;
        // Even a complete branch must have passed EVERY testimony.
        if(!unknown)return result('solved');
        let proof=null;
        for(let d=1;d<=budget && !proof;d++){
          for(const i of seats){
            if(!(bit(i)&unknown))continue;
            for(const fake of [false,true]){
              const addH=fake?bit(i):0,addF=fake?0:bit(i);
              const trial=run(h|addF,f|addH,d-1);
              if(trial.status!=='contradiction')continue;
              // A contradiction inside a trial only proves the opposite identity.
              if(!proof || trial.steps.length<proof.trial.steps.length){
                proof={type:'assume',i,h,f,fake,trial,addH,addF};
              }
              if(!record)break;
            }
            if(proof&&!record)break;
          }
        }
        if(!proof)return result('stuck');
        depth=Math.max(depth,1+proof.trial.depth);
        if(record)steps.push(proof);
        h|=proof.addH;f|=proof.addF;
      }
    }
    return run(0,0,limit);
  }

  // The independent, exhaustive five-bit check remains the authority on uniqueness.
  function unique(clues,answer,pool){
    const errors=pool.map(m=>conflicts(clues,m));
    if(errors.filter(e=>!e.length).length!==1 || errors[pool.indexOf(answer)].length)return false;
    return !seats.some(i=>errors.filter(e=>!e.includes(i)).length<2);
  }
  function draw(level,answer,rng,conditionalSeat){
    const fake=i=>Boolean(answer&bit(i));
    const order=mix(seats,rng),honest=order.filter(i=>!fake(i));
    const clues=[];
    if(level===0){
      clues[honest[0]]={kind:'count',over:false};
    }else if(level===1){
      const other=order.find(fake);
      if(rng()<.35){
        const speaker=order.find(i=>i!==other && i!==honest[0]);
        clues[speaker]={kind:'self',speaker,other,exact:true};
        clues[honest[0]]={kind:'count',over:true};
      }else{
        const speaker=honest[0];
        clues[speaker]={kind:'self',speaker,other};
      }
    }else{
      const i=conditionalSeat??order[0];
      const pairs=choices[2].filter(m=>!(m&bit(i)) && Boolean(answer&m)!==fake(i));
      const choosePair=choose(pairs,rng);
      const [from,to]=mix(seats.filter(j=>choosePair&bit(j)),rng);
      clues[i]={kind:'if',from,to};
    }
    const used=new Set();
    for(const i of order){
      if(clues[i])continue;
      const size=level===0?choose([1,1,1,2],rng):level===1?choose([1,2,2,2,3],rng):choose([2,2,2,3],rng);
      const options=choices[size].filter(m=>!(m&bit(i))&&!used.has(m));
      if(!options.length)return null;
      const targets=choose(options,rng),n=size===3?choose([1,2],rng):1;
      used.add(targets);
      clues[i]={targets,n,yes:(count(answer&targets)===n)!==fake(i)};
    }
    return clues;
  }
  // A bounded retry must not silently return an easier puzzle. These seeds are
  // successful draws with mimics at seats 0 (or 0,1). Permute each seat, then
  // re-run the same uniqueness and depth gates used for all other draws.
  const reserves=[
    [0,1,2],[4,6,9],[4,5,21],
    [82,92,114,123,268,361,500,517,1064,1089,1453,1472,1500,1538,1582,1810,
      2187,2279,2514,2753,2948,3293,3753,3866,4089,4330,4609,4681,4978,5269,5634,6230]
  ];
  function reserve(level,answer,conditionalSeat,rng){
    const humanCondition=level===2 && !(answer&bit(conditionalSeat));
    const origin=humanCondition?2:0;
    const seed=choose(reserves[humanCondition?3:level],rng);
    const base=draw(level,level?3:1,random(seed),origin);
    const order=mix(seats.filter(i=>answer&bit(i)),rng).concat(mix(seats.filter(i=>!(answer&bit(i))),rng));
    if(level===2){
      const j=order.indexOf(conditionalSeat);
      [order[origin],order[j]]=[order[j],order[origin]];
    }
    const clues=[];
    base.forEach((c,i)=>{
      for(const key of ['speaker','other','from','to'])if(key in c)c[key]=order[c[key]];
      if(c.targets)c.targets=seats.reduce((m,k)=>c.targets&bit(k)?m|bit(order[k]):m,0);
      clues[order[i]]=c;
    });
    return clues;
  }
  function generate(level,rng){
    if(![0,1,2].includes(level))throw RangeError('车厢编号应为 0、1 或 2');
    const total=level===0?1:2,pool=choices[total];
    const answer=choose(pool,rng);
    // Holding this seat fixed prevents the rejection loop from biasing the
    // conditional statement towards a lying speaker.
    const conditionalSeat=choose(seats,rng);
    const max=96;
    for(let attempt=0;attempt<=max;attempt++){
      const clues=attempt===max?reserve(level,answer,conditionalSeat,rng):draw(level,answer,rng,conditionalSeat);
      if(!clues || !unique(clues,answer,pool))continue;
      const proof=analyze(clues,total,level,false);
      if(proof.status==='solved' && proof.f===answer && proof.depth===level){
        return {answer,clues,depth:proof.depth};
      }
    }
    throw Error('候补题未通过校验');
  }
  return {analyze,generate,random,relation};
})();

function puzzle(level,rng=Math.random){
  return RailLogic.generate(level,typeof rng==='function'?rng:Math.random);
}
function analyzePuzzle(clues,total,limit=2){
  return RailLogic.analyze(clues,total,limit);
}
// Browser console: auditPuzzles(1000) tests 1,000 per carriage, on a private RNG.
function auditPuzzles(samples=1000,seed=731){
  if(!Number.isSafeInteger(samples)||samples<1)throw RangeError('请输入正整数');
  const rng=RailLogic.random(seed);
  const rows=[0,1,2].map(level=>{
    const quota=level?2:1,pool=masks(quota);
    const histogram=[0,0,0];
    let invalid=0,stuck=0,minimal=0,distinct=new Set();
    for(let n=0;n<samples;n++){
      const {clues,answer}=puzzle(level,rng);
      const valid=pool.filter(m=>!conflicts(clues,m).length);
      const proof=RailLogic.analyze(clues,quota,2,false);
      if(valid.length!==1 || valid[0]!==answer || proof.f!==answer)invalid++;
      if(proof.status!=='solved')stuck++;
      else histogram[proof.depth]++;
      if(proof.depth!==level || (level>0 && RailLogic.analyze(clues,quota,level-1,false).status==='solved'))minimal++;
      distinct.add(clues.map(describe).join('|'));
    }
    return {车厢:level+1,样本:samples,直接:histogram[0],一层反证:histogram[1],两层反证:histogram[2],
      无法完成:stuck,解异常:invalid,深度异常:minimal,不同题面:distinct.size};
  });
  console.table(rows);
  return rows;
}
