const fs=require('node:fs'),assert=require('node:assert/strict');
const Z=new Function(fs.readFileSync(__dirname+'/zero-engine.js','utf8')+';return Zero')();
for(let level=0;level<3;level++){
 let steps=0;
 for(let i=0;i<300;i++){
  const b=Z.board(level,i===0?()=>0:Math.random);
  let s={pos:b.start,turn:0,got:0};
  const path=Z.solve(b);
  assert.equal(path.length,b.best);steps+=path.length;
  for(const d of path){
    const m=Z.move(b,s,d);
    assert(m&&!m.collision);
    assert(!Z.patrol(b,s.turn).includes(m.pos));
    assert(!Z.patrol(b,s.turn+1).includes(m.pos));
    assert(Math.abs(m.pos%b.n-s.pos%b.n)+Math.abs(Math.floor(m.pos/b.n)-Math.floor(s.pos/b.n))<=1);
    s=m;
  }
  assert(s.win&&s.turn<=b.limit&&s.got===3&&s.pos===b.exit);
 }
 console.log('Floor',level+1,'solved 300 maps, average shortest path',(steps/300).toFixed(2));
}
