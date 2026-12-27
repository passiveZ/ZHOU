// node test.cjs — independent Chinese reader and proof replay, no dependencies.
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(__dirname+'/logic.js','utf8');
const {puzzle,describe,truth,conflicts,analyzePuzzle,masks,count,RailLogic}=
  new Function(source+';return {puzzle,describe,truth,conflicts,analyzePuzzle,masks,count,RailLogic}')();

function read(words,i){
  const people=Array.from(words.matchAll(/0(\d)\s*号/g),m=>Number(m[1])-1);
  const [a,b]=people;
  assert(!people.includes(i));
  assert.equal(people.length,new Set(people).size);
  return mask=>{
    const fake=j=>Boolean(mask&(1<<j));
    if(words.startsWith('这节'))return words.includes('不止')?count(mask)>1:count(mask)===1;
    if(words.startsWith('我和'))return words.includes('至少')?fake(i)||fake(a):fake(i)!==fake(a);
    if(words.startsWith('如果'))return !(!fake(a) && !fake(b));
    const n=people.filter(fake).length;
    if(words.includes('身份'))return (n===1)===words.includes('不同');
    if(people.length===1)return fake(a)===words.includes('伪人');
    return (n===Number(words.match(/有(\d)名/)[1]))!==words.includes('并非');
  };
}

// Check each deduction against its own premise. An invalid branch must end
// in a visible contradiction, even if the remaining slots were already filled.
function replay(proof,readers,quota,h=0,f=0){
  let depth=0;
  for(const step of proof.steps){
    assert.equal(step.h,h);assert.equal(step.f,f);
    const {i,addH,addF,scope}=step;
    if(step.type==='assume'){
      const bit=1<<i;
      assert.equal((h|f)&bit,0);
      assert.equal(step.trial.status,'contradiction');
      replay(step.trial,readers,quota,h|(step.fake?0:bit),f|(step.fake?bit:0));
      assert.equal(addH,step.fake?bit:0);assert.equal(addF,step.fake?0:bit);
      depth=Math.max(depth,1+step.trial.depth);
    }else if(step.type==='quota'){
      if(step.contradiction)assert(count(h)>5-quota||count(f)>quota);
      else{
        assert.equal(addH|addF,31^(h|f));
        assert(addH?count(f)===quota:count(h)===5-quota);
      }
    }else{
      const rows=[];
      for(let r=0;r<32;r++){
        if((r&~scope)||(r&h)||(~r&scope&f))continue;
        const value=readers[i](count(scope)===1?masks(quota)[0]:r);
        if(value!==Boolean(r&(1<<i)))rows.push(r);
      }
      if(step.contradiction)assert.equal(rows.length,0);
      else{
        assert(rows.length>0);
        assert.deepEqual([...step.possible].reverse(),rows);
        for(const r of rows){assert.equal(addH&r,0);assert.equal(addF&r,addF)}
      }
    }
    if(step.contradiction){
      assert.equal(step,proof.steps.at(-1));assert.equal(proof.status,'contradiction');
    }else{
      assert(addH|addF);assert.equal((addH|addF)&(h|f),0);
      h|=addH;f|=addF;assert.equal(h&f,0);
    }
  }
  assert.equal(proof.h,h);assert.equal(proof.f,f);assert.equal(proof.depth,depth);
  if(proof.status==='contradiction')assert(proof.steps.at(-1).contradiction);
  else {assert.equal(h|f,31);assert.equal(count(f),quota)}
}

const rng=RailLogic.random(31027);
const forms=new Set();
for(let level=0;level<3;level++){
  const quota=level?2:1,seen=new Set();
  let conditionalLiars=0;
  for(let trial=0;trial<2000;trial++){
    const {answer,clues,depth}=puzzle(level,rng);
    seen.add(answer);
    assert.equal(depth,level);
    assert(clues.some(c=>c.kind===['count','self','if'][level]));
    assert(!clues.some(c=>(!level&&c.kind==='self')||(level<2&&c.kind==='if')));
    const readers=clues.map((c,i)=>{
      if(c.kind)forms.add(c.kind+(c.exact?'Exact':c.over?'Over':''));
      if(c.kind==='if' && (answer&(1<<i)))conditionalLiars++;
      return read(describe(c),i);
    });
    const valid=[],support=Array(5).fill(0);
    for(let m=0;m<32;m++){
      const wrong=[];
      for(let i=0;i<5;i++){
        const value=readers[i](m);
        assert.equal(value,truth(clues[i],m));
        if(value===Boolean(m&(1<<i)))wrong.push(i);
        else if(count(m)===quota)support[i]++;
      }
      assert.deepEqual(conflicts(clues,m),wrong);
      if(count(m)===quota&&!wrong.length)valid.push(m);
    }
    assert.deepEqual(valid,[answer]);assert(support.every(n=>n>=2));
    const proof=analyzePuzzle(clues,quota);
    replay(proof,readers,quota);
    assert.equal(proof.f,answer);assert.equal(proof.depth,level);
    if(level)assert.equal(analyzePuzzle(clues,quota,level-1).status,'stuck');
  }
  assert.equal(seen.size,level?10:5);
  if(level===2)assert(conditionalLiars>650&&conditionalLiars<950);
  for(const x of [0,.14,.33,.6,.99]){
    const q=puzzle(level,()=>x);
    assert.equal(analyzePuzzle(q.clues,quota).depth,level);
  }
  console.log('Car',level+1,'passed 2000 proofs,',seen.size,'identity combinations, depth',level);
}
assert.deepEqual([...forms].sort(),['count','countOver','if','self','selfExact']);
assert.equal(JSON.stringify(puzzle(2,RailLogic.random(20260203))),JSON.stringify(puzzle(2,RailLogic.random(20260203))));
console.log('All five new phrasings, 32 masks per puzzle, deterministic seeding and bounded retries OK');
