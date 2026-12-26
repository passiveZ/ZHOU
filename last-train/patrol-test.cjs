'use strict';
const assert=require('node:assert/strict');
const P=require('./patrol-engine.js');
let grid=0;
for(let level=0;level<3;level++){
 const b=P.scene(level,731);
 for(let y=0;y<b.map.length;y++){
  const row=b.map[y],w=b.map[0].length;
  assert.equal(row.length,w);
  for(let x=0;x<w;x++){
   if(!x||x===w-1||!y||y===b.map.length-1)assert.equal(row[x],'#');
   const p={x:x+.5,y:y+.5};
   if(!P.safe(b.map,p.x,p.y,true))continue;
   assert(P.path(b,b.start,p,true,true));
   const ghost={...b.spawn};
   let chase=0;
   while(P.dist(ghost,p)>.45&&chase<2400){
    P.stalk(b,ghost,p,1/24);chase++;
    assert(P.safe(b.map,ghost.x,ghost.y,true),JSON.stringify({level,p,ghost}));
   }
   assert(chase<2400,JSON.stringify({level,p,ghost}));
   for(const t of b.objects)for(const film of [true,false]){
    if(!film&&!P.safe(b.map,p.x,p.y,film))continue;
    const way=P.path(b,p,t,film);
    if(!way){assert(!film);continue}
    const end=way.at(-1);
    end.a=P.angle(end,t);
    assert.equal(P.focus(b,end,film),t);
   }
   grid++;
  }
 }
 for(let seed=1;seed<=3000;seed++){
  const scene=P.scene(level,seed);
  const suspects=[];
  assert.equal(new Set(scene.targets.map(t=>t.id)).size,3+level);
  for(const t of scene.targets){
   const a=t.a.toString(2).padStart(9,'0').split('').reverse();
   const expected=[a.join(''),[2,1,0,5,4,3,8,7,6].map(i=>a[i]).join(''),[6,3,0,7,4,1,8,5,2].map(i=>a[i]).join('')][level];
   const actual=t.b.toString(2).padStart(9,'0').split('').reverse().join('');
   const anomaly=actual!==expected;
   assert.equal(anomaly,P.rotate(t.b,level,true)!==t.a);
   if(anomaly)suspects.push(t.index);
  }
  assert.deepEqual(suspects,scene.odd.slice().sort());
  assert.equal(suspects.length,1+(level===2));
 }
}
console.log('9000 station investigations solved. Checked chase and navigation on',grid,'tiles.');
