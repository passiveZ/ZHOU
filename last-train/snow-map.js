'use strict';
const SnowMap=(()=>{
 const S=SnowLine;
 const pictograms={
  train:'M5 16V6Q5 3 12 3T19 6V16Q19 18 17 18H7Q5 18 5 16ZM5 11H19M9 7H15M8 14H9M15 14H16M8 18L5 21M16 18L19 21',
  brake:'M3 14H21V19H3ZM6 14L9 19M12 14L15 19M18 14L21 19M6 14V8L16 3M14 4L16 8L19 6L17 2Z',
  boost:'M3 6L9 12L3 18M10 6L16 12L10 18M17 6L23 12L17 18',
  book:'M4 4H20V20H4ZM8 4V20M11 9H17M11 14H15',
  signal:'M4 18V14M8 18V10M12 18V5M16 18V9M20 18V14',
  snow:'M12 2V22M4 7L20 17M4 17L20 7M9 4L12 7L15 4M9 20L12 17L15 20M4 11L8 9L7 5M17 19L16 15L20 13M20 11L16 9L17 5M7 19L8 15L4 13',
  swap:'M3 8H21L16 3M21 16H3L8 21',
  back:'M9 5L3 10L9 15M3 10H14A5 5 0 0 1 14 20H10',
  eye:'M2 12Q12-2 22 12Q12 26 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12Z',
  lamp:'M6 15L4 18H20L18 15V10A6 6 0 0 0 6 10ZM9 21H15M12 4V2M3 6L1 8M21 6L23 8',
  umbrella:'M3 12Q4 4 12 4Q20 4 21 12Q18 10 16 12Q12 10 8 12Q6 10 3 12ZM12 12V19Q12 23 8 20M12 4V2'
 };
 const icon=k=>'<svg class="snIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+pictograms[k]+'"/></svg>';
 function backdrop(w,h){
  const r=x=>Math.sin(x*4.7)*.52+Math.sin(x*1.44)*.3+Math.sin(x*9.3)*.18;
  let lines='',trees='',snow='';
  for(let i=0;i<26;i++){
   let d='';
   for(let j=0;j<=40;j++){
    const x=j*w/40,y=i*(h+50)/24-27+21*r(i/11+j/18)+7*r(j/8);
    d+=(j?'L':'M')+x+','+y.toFixed(1);
   }
   lines+='<path d="'+d+'"/>';
  }
  for(let j=97;j<w;j+=100)for(let i=82;i<h;i+=84){
   const t=Math.floor(100*r(j*2+i)),x=j+t%12,y=i+t%7;
   for(const [dx,dy,height] of [[-12,2,12],[0,0,19],[9,5,14]]){
    const k=(height+t%4)/18;
    trees+='<path transform="translate('+(x+dx)+' '+(y+dy)+') scale('+k+')" d="M0 -14L-6 -4H-3L-8 3H-4L-10 10H10L4 3H8L3 -4H6Z"/>';
   }
  }
  for(let j=0;j<100;j++){
   snow+='<circle cx="'+((j*271+7*j*j)%w)+'" cy="'+((185*j+3*j*j)%h)+'" r="'+(j%4+1)*.28+'"/>';
  }
  return '<g fill="none" stroke="#b4ede9" stroke-width=".6" opacity=".075">'+lines+'</g><g fill="#477475" opacity=".3">'+trees+'</g><g class="snFlakes" fill="#c8e3e1">'+snow+'</g>';
 }
 const ground=new Map();
 const pos=(b,i)=>[i%b.width*100+50,Math.floor(i/b.width)*84+42];
 const path=(b,arr)=>'M'+arr.map(i=>pos(b,i).join(' ')).join('L');
 function segment(b,a,c,on){
  const [x,y]=pos(b,a),[u,v]=pos(b,c);
  const d='M'+x+' '+y+'L'+u+' '+v;
  return '<path class="snRail" d="'+d+'"/><path class="snTies" d="'+d+'"/>'+
   (on?'<path class="snGold" d="'+d+'"/><path class="snSwitch" transform="translate('+((x+u)/2)+' '+((y+v)/2)+') rotate('+(x===u?90:0)+')" d="M-9 0H9M-5 -4L-10 0L-5 4M5 -4L10 0L5 4"/>':'');
 }
 const stateLine=(b,history,cls)=>history.length<2?'':'<path d="'+path(b,history)+'" class="snHistory '+cls+'"/>';
 function board(b,opts){
  const {state:s,preview=false,to=-1,tool=0,pick=false,prior=null,review=null,mask=s.mask,here=s.here,signal=s.turn}=opts;
  const width=b.width*100,height=b.height*84;
  const move=b.moves[signal];
  const stops=S.maps[b.level];
  if(!ground.has(b.n))ground.set(b.n,backdrop(width,height));
  const end=review?.target;
  let tracks='',nodes='',motion='';
  const animated=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(const [a,c] of b.edges)tracks+=segment(b,a,c,move&&tool!==1&&move.dest[a]===c);
  if(review){
   tracks+=stateLine(b,review.patrol,'snReal')+stateLine(b,review.trail,'snShade');
  }else if(to!==-1){
   tracks+=stateLine(b,S.trace(b,s.here,S.action(to,tool)),'snReal');
  }
  if(animated&&prior){
   const roll=(coords,color,r,delay=0)=>'<circle r="'+r+'" fill="'+color+'" stroke="#102726" stroke-width="1.5" opacity="0">'+
    '<animateMotion path="'+path(b,coords)+'" dur=".55s" begin="'+delay+'s" fill="freeze" calcMode="paced"/>'+
    '<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.08;.8;1" dur=".56s" begin="'+delay+'s" fill="freeze"/></circle>';
   motion+=roll(prior.car,'#a8ffe7',6);
   for(const pair of prior.rings)motion+=roll(pair,'#ff756d',4,.025);
  }
  for(const i of b.ids){
   const [x,y]=pos(b,i);
   const actual=here===i,maybe=!!(mask&S.bit(i)),cursor=to===i,loc=review&&i===end;
   const can=pick&&(tool===2?b.d[s.here][i]===2:b.d[s.here][i]<=1);
   const state=(actual?' 巡逻车在此':'')+(i===b.start?' 起点车库':'');
   const marker=loc?' 红伞在此':maybe?' 可能有伪人':'';
   const part=can?(cursor?' 已选择':' 可调车'):'';
   const show=move&&tool!==1&&move.dest[i]!==i?' 配对'+stops[move.dest[i]]:'';
   const cls='snNode'+(actual?' snCar':'')+(can?' snCan':'')+(maybe?' snMaybe':'')+(cursor?' snChosen':'')+(loc?' snLocated':'');
   const tag=pick?'button':'div';
   const op=pick?' data-do="snPick:'+i+'" aria-pressed="'+cursor+'"':'';
   const label=pad(i+1)+' '+stops[i]+state+marker+part+show;
   nodes+='<'+tag+' class="'+cls+'"'+op+' style="left:'+100*x/width+'%;top:'+100*y/height+'%" aria-label="'+label+'" data-id="'+i+'">'+
    '<span>'+(actual?icon('train'):i===b.start?'车库':pad(i+1))+'</span><b>'+stops[i]+'</b>'+
    (loc?'<i>'+icon('umbrella')+'</i>':maybe?'<i>?</i>':'')+'</'+tag+'>';
  }
  const svg=' viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" aria-hidden="true"';
  return '<div class="snMap snRows'+b.height+' snCols'+b.width+(preview?' snPreview':'')+(b.fog[signal]?' snFog':'')+'" style="--field:'+width+' / '+height+'">'+
   '<svg class="snGround"'+svg+'>'+ground.get(b.n)+tracks+'</svg>'+nodes+
   (motion?'<svg class="snMotion"'+svg+'>'+motion+'</svg>':'')+'</div>';
 }
 return {board,icon};
})();
