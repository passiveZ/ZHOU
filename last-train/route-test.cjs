const fs=require('node:fs');
const R=new Function(fs.readFileSync(__dirname+'/route-engine.js','utf8')+';return Route')();
const assert=require('node:assert/strict');
for(let seed=1;seed<=6000;seed++){
 const line=R.line(seed);
 assert.deepEqual(line,R.line(seed));
 assert.equal(line.length,7);
 for(let stage=0;stage<6;stage++)assert.notEqual(line[stage][0].type,line[stage][1].type);
 const make=type=>R.make({seed,stage:seed%6,type});
 const t=make(0);
 const faults=t.rows.map((row,i)=>R.ticketFault(row,i,t));
 assert.equal(faults.filter(Boolean).length,1);assert(faults[t.fake]);
 const c=make(1);
 assert(!R.power(c.board,c.n).won);
 assert(R.power(c.template,c.n).won);
 for(const [i,v] of c.board.entries()){
   let b=v;
   for(let k=0;k<4&&b!==c.template[i];k++)b=R.turn(b);
   assert.equal(b,c.template[i]);
 }
 const e=make(2);assert(e.code.length>=4&&e.code.length<=6&&e.code.every(i=>i>=0&&i<5));
 const scan=make(3);assert.equal(R.pop(scan.mask),2);
 const swap=make(4);
 assert.equal(swap.before.reduce((m,s,i)=>m+(swap.after[i]!==s?1<<i:0),0),swap.mask);
 const b=make(5);
 const possible=R.pairs.filter(m=>b.clues.every(q=>R.valid(q,m)));
 assert.equal(possible.length,2);
 assert.deepEqual(possible.filter(m=>R.pop(b.gate&m)===1),[b.mask]);
}
console.log('6000 deterministic routes and 36000 encounters verified.');
