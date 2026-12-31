'use strict';
// Explanations are reconstructed from the intermediate facts in the proof.
// A hint is always its first step. It cannot interrogate a proposed answer.
const ShadowProof=(()=>{
 const S=ShadowPlatform,letters='ABCDEFGHI',n=m=>S.bits[m];
 const list=m=>S.ids(m).map(i=>i+1).join('、'),who=m=>m?list(m)+' 号':'无人';
 const lamp=(r,index)=>letters[index]+' '+S.dirs[r.d].label;
 function values(r){
  if(!r.fog)return [r.value];
  return Array.from({length:n(r.m)+1},(_,i)=>i).filter(i=>(i&1)===r.value);
 }
 function summary(b,t){
  if(t.type==='assume')return '假设 '+(t.i+1)+' 号是'+(t.fake?'伪人':'人类');
  if(t.type==='quota')return '核对全站的 '+b.quota+' 名伪人';
  const r=b.rays[t.index];
  return lamp(r,t.index)+' · '+S.amount(r)+'影';
 }
 function conclusion(t){
  return [t.addH?'<span class="good">'+who(t.addH)+'是人类</span>':'',t.addF?'<span class="bad">'+who(t.addF)+'是伪人</span>':''].filter(Boolean).join('，')+'。';
 }
 function beamReason(b,t){
  const r=b.rays[t.index],count=n(r.m),unknown=S.all(b.people.length)&~(t.f|t.h);
  const inside=r.m&unknown,outside=unknown^inside,remaining=b.quota-n(t.f);
  const shadow=values(r),fakes=shadow.map(a=>count-a).reverse();
  let s=who(r.m)+'在灯下。'+(r.fog?'雾牌只显示'+(r.value?'奇':'偶')+'数，可能有 '+shadow.join(' 或 ')+' 道影，':'玻璃上有 '+r.value+' 道影，')+
   '因此这 '+count+' 人中有 '+fakes.join(' 或 ')+' 名伪人。';
  const known=r.m&~unknown;
  const parts=[];
  if(t.h&r.m)parts.push(who(t.h&r.m)+'是人类');
  if(t.f&r.m)parts.push(who(t.f&r.m)+'是伪人');
  if(known)s+='其中已知'+parts.join('，')+'。';
  if(t.fail){
   const min=Math.max(0,remaining-n(outside)),max=Math.min(remaining,n(inside)),a=n(t.f&r.m);
   s+='全站还缺 '+remaining+' 名，灯下待定 '+n(inside)+' 人，灯外待定 '+n(outside)+' 人。';
   s+='灯下的伪人总数'+(min===max?'只能是 '+(a+min):'只能在 '+(a+min)+' 到 '+(a+max)+' 之间')+'，与灯牌冲突。';
   return s;
  }
  if(t.lo===t.hi){
   if((r.fog||known)&&inside)s+='全站还缺 '+remaining+' 名，灯外最多容纳 '+n(outside)+' 名，灯下待定的 '+n(inside)+' 人中只能有 '+t.lo+' 名伪人。';
   if((t.addF|t.addH)&outside){
    const left=remaining-t.lo;
    s+=left===0?'全站剩余的 '+remaining+' 名伪人都在这束灯下，灯外不再有名额。':
     '灯外还要找 '+left+' 名伪人，正好是灯外所有待定的人。';
   }
  }
  return s;
 }
 function explain(b,t,level=0){
  let text='';
  if(t.type==='assume'){
   text='<p>先按这个身份往下推，直到某条读数或全站人数无法满足。</p>'+chain(b,t.trial,level+1)+
    '<p>这条分支有矛盾。撤回分支里的临时标记，取相反的身份。</p>';
  }else if(t.type==='beam')text='<p>'+beamReason(b,t)+'</p>';
  else{
   const u=b.people.length-n(t.h|t.f);
   const s='全站限定 '+b.quota+' 名伪人，已找出 '+n(t.f)+' 名，还有 '+u+' 人待定。';
   text='<p>'+s+(t.fail?(n(t.f)>b.quota?'已经超额。':'即使全部算作伪人，人数也不足。'):n(t.f)===b.quota?'名额已满。':'剩余人数刚好补齐名额。')+'</p>';
  }
  return text+(t.fail?'<b class="bad">出现矛盾，假设不成立。</b>':'<b>'+conclusion(t)+'</b>');
 }
 function chain(b,p,level=0){
  return '<div class="shSteps">'+p.steps.map((t,i)=>'<details><summary><span>'+(level?'分支 ':'')+(i+1)+'</span> '+summary(b,t)+(t.fail?'　×':'')+'</summary><div>'+explain(b,t,level)+'</div></details>').join('')+'</div>';
 }
 function hint(b){
  const t=S.analyze(b).steps[0];
  return '<strong>'+summary(b,t)+'</strong>'+explain(b,t);
 }
 function wrong(b,m){
  return S.badLines(b,m).map(i=>{
   const r=b.rays[i],a=n(r.m&~m);
   return '<li><strong>'+lamp(r,i)+'</strong>　'+who(r.m)+'中，按你的标记会有 '+a+' 道影'+
    (r.fog?'（'+(a%2?'奇':'偶')+'数）':'')+'，实测为'+S.amount(r)+'。</li>';
  }).join('');
 }
 return {list,who,lamp,values,summary,explain,chain,hint,wrong};
})();
