const assert=require('node:assert/strict');
const D=new Function(require('node:fs').readFileSync(__dirname+'/deduction.js','utf8')+';return Deduction')();
for(let index=0;index<12;index++){
 let fallback=0;
 for(let s=0;s<150;s++){
  const b=D.make(index,10000+s);
  assert.deepEqual(D.possible(b),[b.answer]);
  const labels=D.labels[index];
  assert.equal(b.items.filter(q=>q.reverse).length,labels[3]);
  assert.equal(b.items.filter(q=>q.lost).length,labels[4]);
  if(b.items.length>(index>=9?6:5))fallback++;
  const valid=[];
  for(let m=0;m<32;m++){
   if(!b.counts.includes(D.pop(m)))continue;
   const ok=b.items.every(q=>{
     if(q.lost)return true;
     const msg=D.sentence(q);
     const subjects=Array.from(msg.matchAll(/0(\d)号/g),match=>Number(match[1])-1);
     const number=subjects.filter(j=>m&(1<<j)).length;
     const expected=subjects.length===1?(number===1)===msg.includes('伪人'):
       msg.includes('身份')?(number===1)===msg.includes('不同'):
       (number===Number(msg.at(-2)))!==msg.includes('不等于');
     if(q.id===-1)return expected;
     return (expected!==q.reverse)!==Boolean(m&(1<<q.id));
   });
   if(ok)valid.push(m);
  }
  assert.deepEqual(valid,[b.answer]);
  const hint=D.deduction(b,0);
  assert(hint.cases.length&&hint.cases.every(m=>!((m^b.answer)&1<<hint.id)));
 }
 console.log('case',index+1,'passed',fallback,'supplemental records');
}
