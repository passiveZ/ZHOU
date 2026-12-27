'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=['logic.js','school-engine.js'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n');
const {S,truth,conflicts}=new Function(source+';return {S:RailSchool,truth,conflicts}')();
const Notes=require('./notepad.js');
const all=Array.from({length:32},(_,i)=>i);
const pop=m=>m.toString(2).replaceAll('0','').length;
const has=(m,i)=>!!(m&(1<<i));
let n=0,back=0,checks=0;
function check(quiz){
 const a=quiz.lessons;
 const path=[];
 for(const [index,q] of a.entries()){
  n++;
  assert.equal(q.h&q.f,0,'overlapping identities');
  assert(Number.isInteger(q.target)&&q.target<5);
  assert(q.label.length&&S.reasoning(q).length);
  assert(!/undefined|NaN/.test(q.label+S.reasoning(q)));
  for(const b of q.branches){
   assert(has(b.fake?q.f:q.h,b.i),'branch lost its assumption');
  }
  if(q.type==='return'){
   if(quiz.total){
    assert.equal(a[index-1].answer,3);
    const b=a[index-1].branches;
    assert.equal(b.length,q.branches.length+1);
    assert.equal(q.i,b.at(-1).i);
    assert.equal(q.fake,b.at(-1).fake);
   }
   assert.equal(q.answer,q.fake?0:1);
   back++;
  }else{
   const candidates=all.filter(m=>{
    if((m&q.h)||(~m&q.f))return false;
    if(q.type==='quota')return pop(m)===q.total;
    const v=q.clue.kind==='count'?q.clue.over?q.total>1:q.total===1:truth(q.clue,m);
    return v!==has(m,q.i);
   });
   const correct=!candidates.length?3:candidates.every(m=>has(m,q.target))?1:candidates.every(m=>!has(m,q.target))?0:2;
   assert.equal(q.answer,correct,q.label);
   assert.deepEqual([...new Set(candidates.map(m=>m&q.scope))].sort(),q.possible.slice().sort());
   checks+=candidates.length;
  }
  if(quiz.total&&!q.branches.length){
   for(const v of all)if(pop(v)===quiz.total&&!conflicts(quiz.clues,v).length){
    assert.equal(q.h&v,0);
    assert.equal(q.f&~v,0);
    assert.equal(q.answer,+has(v,q.target));
   }
  }
  path.push(q.answer);
 }
 return path;
}
[[1,0,1],[1,1,2],[0,0,2],[0,1,1],[1,2,0],[0,3,0]].forEach((expected,i)=>{
 assert.deepEqual(check(S.course(i,0)),expected);
});
const report=[];
for(let id=6;id<=8;id++){
 const sizes=[];
 for(let j=0;j<1000;j++){
  const seed=731+j*9641;
  const quiz=S.course(id,seed);
  check(quiz);
  assert.equal(Math.max(...quiz.lessons.map(q=>q.branches.length)),id-6);
  const answers=all.filter(m=>pop(m)===quiz.total&&!conflicts(quiz.clues,m).length);
  assert.equal(answers.length,1);
  sizes.push(quiz.lessons.length);
 }
 report.push({depth:id-6,n:sizes.length,min:Math.min(...sizes),max:Math.max(...sizes)});
}
// The model is pure. The three editable copies cannot change the source line.
let d=Notes.restore();
for(let i=0;i<5;i++)for(let j=0;j<i%3;j++)d=Notes.change(d,'mark',0,i);
const a=Notes.change(d,'copy');
assert.notEqual(d.lines[0].marks,a.lines[1].marks);
assert.deepEqual(d.lines[0].marks,a.lines[1].marks);
const b=Notes.change(a,'strike');
assert.deepEqual(Notes.change(b,'mark',1,0),b);
assert.equal(Notes.mask(b.lines[0],2),4);
assert.deepEqual(Notes.restore({active:0,lines:[{marks:5}]}),Notes.restore());
console.log(report);
console.log(n,'questions;',back,'branch closures;',checks,'consistent assignments reviewed; manual drafts OK');
