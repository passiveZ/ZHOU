// Run with node test.cjs. No dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname+'/logic.js','utf8'),context);
const {puzzle,conflicts,describe}=context;
for(let level=0;level<3;level++){
  const seen=new Set();
  for(let trial=0;trial<2000;trial++){
    const {answer,clues}=puzzle(level);
    seen.add(answer);
    const valid=[];
    for(let m=0;m<32;m++){
      const fake=i=>Boolean(m & (1<<i));
      const indices=[0,1,2,3,4];
      if(indices.filter(fake).length!==(level?2:1))continue;
      // Read the displayed Chinese statements independently of the puzzle engine.
      const consistent=clues.every((c,i)=>{
        const words=describe(c);
        const subjects=Array.from(words.matchAll(/0(\d)号/g),match=>Number(match[1])-1);
        assert(!subjects.includes(i));
        const n=subjects.filter(fake).length;
        const expected=words.includes('不同')?n===1:words.includes('相同')?n!==1:
          subjects.length===1?fake(subjects[0])===words.includes('伪人'):
          (n===Number(words.match(/有(\d)名/)[1]))!==words.includes('并非');
        return expected!==fake(i);
      });
      assert.equal(consistent,conflicts(clues,m).length===0);
      if(consistent)valid.push(m);
    }
    assert.deepEqual(valid,[answer]);
  }
  assert.equal(seen.size,level?10:5);
  console.log('Car',level+1,'passed 2000 cases across',seen.size,'identity combinations');
}
