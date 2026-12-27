'use strict';
const assert=require('node:assert/strict');
const D=require('./calendar.js');
const base='2028-02-29';
for(const s of ['2027-02-29','2028-00-21','2001-09-31','2028-07-32','2028-01-1','01-01-01','','-',null])assert(!D.valid(s));
assert.equal(D.today(Date.parse('2028-02-28T15:59:59Z')),'2028-02-28');
assert.equal(D.today(Date.parse('2028-02-28T16:00:00Z')),base);
for(let d=0;d<36525;d++){
 const iso=D.offset('2000-01-01',d);
 assert(D.valid(iso));
 const route=D.parse('?daily=1&date='+iso,'','2099-12-31');
 assert.equal(route.day,iso);
 assert.equal(route.seed,+iso.replaceAll('-',''));
 assert.equal(D.parse('?daily=1&date='+iso,'','2000-01-01').day,'2000-01-01');
 assert.equal(D.offset(iso,-d),'2000-01-01');
}
const slots=new Set();
for(let k=100000;k<1000000;k+=7){
 const info=D.parse('?match='+k,'',base);
 assert.equal(info.seed,D.matchSeed(k));
 assert(!slots.has(info.key));
 assert(!info.daily);
 slots.add(info.key);
}
for(const s of ['12345','012345','1000000','123456A','-10000',' 100000'])assert(!D.parse('?match='+s).match);
for(const s of ['2.3.0.-1','0.0.0.0','1.0.0.1','3.0.1.675','1.4.0.100','1.1.0.720.0','0.1.2.855','0.1.1.840','<a>'])assert(!D.unpack(s));
const route=D.parse('?daily=1&date='+base+'&match=123456','#vs=3.0.0.675',base);
assert(!route.match&&!route.peer&&route.daily);
for(let i=0;i<8;i++){
 const r=['123456',i,1,0,675,0];
 assert.deepEqual(D.unpack(D.pack(r)),D.summary(r));
 assert.equal(D.good(r),D.parts(i).filter(Boolean).length);
 assert.equal(D.elapsed(r),'23:58:15');
 assert(D.isRow(r,true)&&!D.isRow(r));
}
const reached=[3,1,1,765];
assert.equal(D.compare(reached,[2,0,0,675]),1);
assert.equal(D.compare(reached,[3,0,0,850]),-1);
assert.equal(D.compare(reached,[3,2,0,765]),0);
assert.equal(D.compare(reached,[3,2,0,810]),1);
const days=[0,-1,-2,-3,-4,-5,-6].map(i=>[D.offset(base,i),i===-3?2:7,0,0,675,+(i!==-2)]);
assert.deepEqual(D.stats(days,base),{total:7,perfect:6,ontime:6,longest:4,current:2});
assert.equal(D.stats(days,'2028-03-01').current,2);
assert.equal(D.stats(days,'2028-03-02').current,0);
assert.equal(D.stats([...days,...days,null],base).total,7);
console.log('36,525 dates,',slots.size,'challenge slots, leap years, coverage, streaks and tiebreaks OK');
