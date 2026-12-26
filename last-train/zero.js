'use strict';
let zero=load('zero');
const directions=['上','右','下','左','等待'],signs=['月','雨','灯'];
function newFloor(level,record=[],b=Zero.board(level)){
 zero={level,b,record,history:[{pos:b.start,turn:0,got:0}],hints:0,undo:3,finished:false};
 zeroView(true);
}
function zeroStart(){
 if(badges().filter(x=>x[2]).length<3)return;
 if(zero&&!zero.finished)return zeroView(true);
 popup('零号车厢','<img class="full" src="zero.webp" alt="积水漫过三扇门"><p>每移动一步，伪人也会移动。依次拿到月、雨、灯，再到右上方出口。你不能走上伪人此刻或下一步所在的格子。</p><p>点相邻格移动，点自己等待。每层可撤回三次，随时可免费查看安全路线的下一步。</p>',[['返回'],['进入积水',()=>newFloor(0),'hot']]);
}
function zeroView(scroll=false){
 write('zero',zero);
 const {b,level,history,hints,undo}=zero,s=history.at(-1);
 const patrol=Zero.patrol(b,s.turn),threat=Zero.patrol(b,s.turn+1);
 const fail=s.collision||(!s.win&&s.turn>=b.limit);
 const tiles=Array.from({length:b.n*b.n},(_,i)=>{
   let cls='cell',text='',label='空地';
   if(b.walls.includes(i)){text='▥';cls+=' wall';label='障碍'}
   if(b.exit===i){text='出';cls+=' exit';label='出口'}
   const mark=b.seals.indexOf(i);
   if(mark>=s.got){text=signs[mark];cls+=mark===s.got?' token':' dim';label=text}
   if(threat.includes(i)){text='×';cls+=' threat';label='下一步危险'}
   if(patrol.includes(i)){text='伪';cls+=' enemy';label='伪人'}
   if(s.pos===i){text=s.collision?'！':threat.includes(i)?'我!':'我';cls+=' self';label='你'}
   const d=[0,1,2,3,4].find(d=>Zero.step(s.pos,d,b.n)===i);
   const usable=d!==undefined&&!b.walls.includes(i)&&!fail&&!s.win;
   return '<button class="'+cls+(usable?' nearby':'')+'" aria-label="'+(usable?directions[d]+' ':'')+label+'" '+(usable?'data-do="moveZero:'+d+'"':'disabled')+'>'+text+'</button>';
 }).join('');
 const result=fail||s.win;
 const msg=s.win?'闸门已开，走了 '+s.turn+' 步。最短路径为 '+b.best+' 步。':fail?s.collision?'你撞上了伪人。':'水面已经淹没闸门。':'下一目标　'+(signs[s.got]||'出口')+'　·　剩余 '+(b.limit-s.turn)+' 步';
 page('zero','零号车厢','<div class="bar"><div><span class="tag">积水层 '+(level+1)+' / 3</span><h2>'+signs.map((v,i)=>'<span class="'+(i<s.got?'good':i===s.got?'gold':'dim')+'">'+(i<s.got?'✓':'')+v+'</span>').join('　')+'</h2></div>'+railButton('archive','暂离')+'</div>'+
 '<div class="mazeWrap"><div class="maze" style="--side:'+b.n+'">'+tiles+'</div><section><div class="guide">'+msg+'</div><p>红色「伪」和「×」都不能走。「×」是伪人的下一步。点相邻格移动，点自己原地等待。</p><div class="actions">'+
 (s.win?railButton('floorNext',level===2?'离开零号车厢':'下一层','hot'):
 railButton('moveZero:4','等待','',fail)+railButton('undoZero','撤回 ×'+undo,'',!undo||history.length===1)+railButton('hintZero','可行方向','',fail))+'</div><div class="actions">'+
 railButton('retryZero','重试本层')+railButton('mapZero','换地图')+'</div><p>提示 '+hints+' 次　·　方向键或 WASD 移动，空格等待。</p></section></div>',scroll);
 if(result&&s.win)tone(680,320,.5);
}
function moveZero(d){
 const s=zero.history.at(-1);
 if(s.collision||s.win||s.turn>=zero.b.limit)return;
 const next=Zero.move(zero.b,s,d);
 if(!next)return;
 zero.history.push(next);zeroView();
}
function undoZero(){
 if(zero.undo&&zero.history.length>1){
   zero.history.pop();zero.undo--;zeroView();
 }
}
function hintZero(){
 const path=Zero.solve(zero.b,zero.history.at(-1));
 zero.hints++;zeroView();
 notify(path?.length?'建议'+(path[0]===4?'原地等待':'向'+directions[path[0]]+'走')+'，还需 '+path.length+' 步':'当前已无安全路线，请撤回或重试');
}
function floorNext(){
 const {history,hints,level,b}=zero,s=history.at(-1);
 if(!s.win)return;
 const record=zero.record.concat([{turn:s.turn,best:b.best,hints}]);
 if(level<2)return newFloor(level+1,record);
 zero.finished=true;write('zero',zero);write('zero-win',true);
 page('zeroEnd','零号车厢','<div class="tag">隐藏档案　/　K731 · 00</div><h2>伞下没有雨</h2><img class="panorama" src="zero.webp"><p>闸门升起，你从长椅上拿起面具，里面刻着你第一天值班的日期。那一天，列车上失踪的第一个人，是你。</p>'+
 record.map(({turn,best,hints},i)=>'<div class="row">第 '+(i+1)+' 层<span>'+turn+' 步　最短 '+best+'　提示 '+hints+'</span></div>').join('')+'<div class="actions">'+railButton('archive','回到档案')+railButton('zero','再次潜入','hot')+'</div>');
}
function restartZero(change){
 popup(change?'换一张新地图？':'重试本层？','<p>重置这一层的步数、提示记录和撤回次数。</p>',[['取消'],['确定',()=>newFloor(zero.level,zero.record,change?undefined:zero.b),'hot']]);
}
Object.assign(actions,{zero:zeroStart,moveZero,undoZero,hintZero,floorNext,retryZero:()=>restartZero(false),mapZero:()=>restartZero(true)});
document.addEventListener('keydown',e=>{
 if(screen!=='zero'||sheet.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft',' '].indexOf(e.key);
 const dir=d>=0?d:'wdsa'.indexOf(e.key.toLowerCase());
 if(dir>=0){e.preventDefault();moveZero(dir)}
});
