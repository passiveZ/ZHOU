'use strict';
const assert=require('node:assert/strict');
const Y=require('./yard-engine.js'),P=require('./patrol-engine.js');
assert(Y.check(Y.theatre).ok);
assert.deepEqual(Y.decode(Y.encode(Y.theatre)),Y.theatre);
const special=P.scene(2,Y.theatre.seed,Y.theatre);
assert(!P.path(special,special.start,special.memo,false));
assert(P.path(special,special.start,special.memo,true));
let count=0;
for(let level=0;level<3;level++){
 const original=Y.draft(level);
 assert(Y.check(original).ok);
 const w=original.map[0].length;
 const src=original.map.join('').indexOf('@');
 for(const v of ['#','+','.','@'])assert.equal(Y.paint(original,0,v),original);
 let blocked=original;
 for(const i of [src-1,src+1,src-w])blocked=Y.paint(blocked,i,'#');
 assert(Y.shape(blocked));assert(!Y.check(blocked).ok);
 assert.throws(()=>Y.encode(blocked));
 for(let n=1;n<=500;n++){
  const draft=Y.draft(level,(n*2796203)%16777215||1);
  Object.assign(draft,{hunt:!!(n%2),name:n%12,quota:1+Math.floor(n/2)%2,face:n%4});
  const p=Y.remix(draft);
  assert(Y.check(p).ok);
  const code=Y.encode(p);
  assert(code.length<=101);
  const received=Y.decode(code);
  assert.deepEqual(received,p);
  assert.equal(Y.decode(code.slice(1)),null);
  assert.equal(Y.decode(code+'-'),null);
  assert.equal(Y.decode(code.slice(0,-1)+'!'),null);
  const b=P.scene(p.level,p.seed,p);
  assert.equal(b.odd.length,p.quota);
  assert.equal(b.start.a,(p.face-1)*Math.PI/2);
  for(const t of b.objects){
   for(const film of t.id===5?[true]:[true,false]){
    const way=P.path(b,b.start,t,film);
    assert(way);
    const end=way.at(-1);
    if(t.id!==5)assert(P.safe(b.map,end.x,end.y,false));
    end.a=P.angle(end,t);
    assert.equal(P.focus(b,end,film),t,code);
    assert(P.path(b,b.spawn,end,true,true));
   }
  }
  count++;
 }
}
for(const code of [null,'Y1','Y1a','#yard=[]',7,{},'Y1'+'A'.repeat(40000),[],Infinity]){
 assert.equal(Y.decode(code),null);
}
console.log(count,'share codes restored exactly with reachable photos and notes. Invalid maps rejected.');
