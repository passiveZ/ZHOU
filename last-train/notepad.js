'use strict';
// The notebook accepts the public record only. No answer, mask solver or check callback.
const RailNotes=(()=>{
 const rows=[0,1,2],seats=[0,1,2,3,4],tag='甲乙丙';
 const blank=()=>({marks:[0,0,0,0,0],crossed:false});
 const valid=p=>p&&Array.isArray(p.marks)&&p.marks.length===5&&p.marks.every(n=>[0,1,2].includes(n))&&typeof p.crossed==='boolean';
 const clean=p=>({marks:p.marks.slice(),crossed:p.crossed});
 const newPage=()=>({active:0,lines:rows.map(blank)});
 function restore(d){
  if(!d||!rows.includes(d.active)||!Array.isArray(d.lines)||d.lines.length!==3||!d.lines.every(valid))return newPage();
  return {active:d.active,lines:d.lines.map(clean)};
 }
 const mask=(line,m)=>line.marks.reduce((s,v,i)=>v===m?s|(1<<i):s,0);
 const filled=d=>restore(d).lines.some(line=>line.marks.some(Boolean));
 function change(before,task,a,b){
  const d=restore(before);
  if(task==='mark'&&rows.includes(a)&&seats.includes(b)){
   if(!d.lines[a].crossed){
    d.active=a;
    d.lines[a].marks[b]=(d.lines[a].marks[b]+1)%3;
   }
  }else if(task==='select'&&rows.includes(a))d.active=a;
  else if(task==='copy'){
   const next=(d.active+1)%3;
   d.lines[next]={marks:d.lines[d.active].marks.slice(),crossed:false};
   d.active=next;
  }else if(task==='strike')d.lines[d.active].crossed=!d.lines[d.active].crossed;
  else if(task==='clear')d.lines[d.active]=blank();
  return d;
 }
 const symbols=['·','人','伪'],words=['未定','人类','伪人'];
 function grid(d,names,scope,interactive=true){
  const cell=(key,body,attrs)=>interactive?'<button data-pencil="'+key+'" '+attrs+'>'+body+'</button>':'<span '+attrs+'>'+body+'</span>';
  const head=seats.map(i=>'<div class="'+(scope&(1<<i)?'linked':'')+'"><b>0'+(i+1)+'</b>'+names[i]+'</div>').join('');
  return '<div class="padGrid"><div class="padHead"><div>假设</div>'+head+'</div>'+d.lines.map((line,j)=>
    '<div class="padLane'+(j===d.active?' active':'')+(line.crossed?' struck':'')+'">'+
    cell('select '+j,tag[j],'class="padTag" aria-label="假设'+tag[j]+(line.crossed?' 已划掉':'')+'" aria-pressed="'+(d.active===j)+'"')+
    line.marks.map((v,i)=>cell('mark '+j+' '+i,symbols[v],'class="padMark m'+v+(scope&(1<<i)?' linked':'')+'" aria-label="'+tag[j]+' · '+names[i]+' '+words[v]+'" '+(line.crossed?'disabled':''))).join('')+'</div>'
  ).join('')+'</div>';
 }
 function archived(d,names){
  if(!filled(d))return '';
  return '<details class="guide"><summary>查看当时的推理草稿</summary><p>人表示人类，伪表示伪人，点表示当时未定。划掉的行是你排除的假设。</p>'+
    grid(restore(d),names,0,false)+'</details>';
 }
 function open({root,modal,names,statements,limit,scan,initial,save,back,apply,canEdit}){
  let draft=restore(initial),highlight=-1;
  const undo=[];
  function repaint(){
   const line=draft.lines[draft.active],fake=line.marks.filter(n=>n===2).length;
   const scope=statements[highlight]?.scope||0;
   const key=tag[draft.active],next=tag[(draft.active+1)%3];
   const body='<div class="padBox"><div class="padHow"><b>本节 '+limit+' 名伪人</b><span>点格子切换　· → 人 → 伪</span></div>'+
    grid(draft,names,scope)+
    '<div class="padToolbar">'+
    '<button data-pencil="copy" title="覆盖下一行，可以撤回" '+(line.crossed?'disabled':'')+'>抄到'+next+'</button>'+
    '<button data-pencil="strike">'+(line.crossed?'恢复':'划掉')+key+'</button>'+
    '<button data-pencil="clear">清空'+key+'</button>'+
    '<button data-pencil="undo" '+(undo.length?'':'disabled')+'>撤回</button></div>'+
    '<div class="padCount" role="status">'+key+' · '+(line.crossed?'已划掉':'标了 '+fake+' 名伪人')+'　/　不判对错，不扣时间</div></div>'+
    '<div class="padRefs"><p>点证词高亮相关座位，再点一次取消。</p>'+
    statements.map((s,i)=>'<button data-pencil="ref '+i+'" aria-pressed="'+(i===highlight)+'" '+(s?'':'disabled')+'><b>0'+(i+1)+'</b><span>'+(s?s.words:'尚未询问')+'</span></button>').join('')
    +'</div>'+(scan?'<p class="scanNote">'+scan+'</p>':'');
   const keep=root.scrollTop,focus=root.querySelector(':focus')?.dataset.pencil;
   modal('推理草稿',body,[['返回笔录',back],['采用'+key+'的标记',()=>{
    const selected=mask(line,2);
    const namesake=names.filter((_,j)=>selected&(1<<j)).join('、');
    modal('用草稿替换标记？','<p>把假设'+key+'中圈出的 <strong>'+namesake+'</strong> 标为伪人。原标记将被替换，草稿保留。你还可以在笔录中改动名单。</p>'+
     '<p>这一步不校验答案，也不会提交隔离。</p>',[['返回草稿',repaint],['替换标记',()=>apply(selected),true,'adoptDraft']]);
   },true,'useDraft',line.crossed||fake!==limit]]);
   root.querySelectorAll('[data-pencil]').forEach(btn=>btn.onclick=()=>{
    if(!canEdit())return;
    const [op,a,b]=btn.dataset.pencil.split(' ');
    if(op==='ref'){
     highlight=+a===highlight?-1:+a;
    }else{
     if(op==='undo'){if(!undo.length)return;draft=undo.pop()}
     else{
      if(op!=='select'){
       undo.push(restore(draft));
       if(undo.length>80)undo.shift();
      }
      draft=change(draft,op,+a,+b);
     }
     save(draft);
    }
    repaint();
   });
   if(focus){
    root.querySelector('[data-pencil="'+focus+'"]')?.focus({preventScroll:true});
    root.scrollTop=keep;
   }
  }
  repaint();
 }
 return {restore,mask,change,filled,open,archived};
})();
if(typeof module!=='undefined')module.exports=RailNotes;
