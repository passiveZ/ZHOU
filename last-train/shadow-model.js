'use strict';
// Original miniature set. Units are metres. No role, reading or solution
// enters this mesh: the same pieces are used for every possible assignment.
const ShadowModel=(()=>{
 const pitch=2.16,pi=Math.PI;
 const colors=new Map();
 function rgb(code){
  if(Array.isArray(code))return code;
  if(!colors.has(code))colors.set(code,[0,2,4].map(i=>parseInt(code.slice(i,i+2),16)/255));
  return colors.get(code);
 }
 function tint(c,k){return rgb(c).map(v=>v*k)}
 const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const k=1/(Math.hypot(...a)||1);return [a[0]*k,a[1]*k,a[2]*k]};
 const step=(v,u,k)=>[v[0]+u[0]*k,v[1]+u[1]*k,v[2]+u[2]*k];
 const circles={};
 function ring(n){
  if(!circles[n])circles[n]=Array.from({length:n},(_,i)=>[Math.cos(2*pi*i/n),Math.sin(2*pi*i/n)]);
  return circles[n];
 }
 const copper='bb7638',gold='edb75b',iron='193137',ebony='201817',black='12171d',white='ece0bf',cherry='703022';
 function build({size,people}){
  let a=new Float32Array(1572864),length=0,kind=0,metal=0,glow=0;
  let X=0,Y=0,Z=0,C=1,S=0;
  // Interleaved position, normal, colour and material. Each triangle is
  // shaded flat for the hand-cut facets of the little enamel figures.
  function put(p,n,c){
   a[length++]=p[0];a[length++]=p[1];a[length++]=p[2];
   a[length++]=n[0];a[length++]=n[1];a[length++]=n[2];
   a[length++]=c[0];a[length++]=c[1];a[length++]=c[2];
   a[length++]=kind;a[length++]=metal;a[length++]=glow;
  }
  function face(p,q,r,c,s){
   if(length+72>a.length){const b=new Float32Array(a.length*2);b.set(a);a=b}
   const n=unit(cross(minus(q,p),minus(r,p))),col=rgb(c);
   put(p,n,col);put(q,n,col);put(r,n,col);
   if(s){put(p,n,col);put(r,n,col);put(s,n,col)}
  }
  function mat(k=0,m=0,g=0){kind=k;metal=m;glow=g}
  function place(x=0,y=0,z=0,yaw=0){
   X=x;Y=y;Z=z;C=Math.cos(yaw);S=Math.sin(yaw);
  }
  const xyz=(x,y,z)=>[X+C*x+S*z,Y+y,Z+C*z-S*x];
  function box(x,y,z,w,h,d,col){
   w*=.5;h*=.5;d*=.5;
   const p=xyz(x-w,y-h,z-d),q=xyz(x+w,y-h,z-d),r=xyz(x+w,y+h,z-d),s=xyz(x-w,y+h,z-d);
   const e=xyz(x-w,y-h,z+d),f=xyz(x+w,y-h,z+d),g=xyz(x+w,y+h,z+d),j=xyz(x-w,y+h,z+d);
   face(e,f,g,col,j);face(q,p,s,col,r);face(j,g,r,col,s);
   face(p,q,f,col,e);face(f,q,r,col,g);face(p,e,j,col,s);
  }
  function sides(l,u,col){
   for(let j=0,n=l.length;j<n;j++){const k=(j+1)%n;face(l[j],u[j],u[k],col,l[k])}
  }
  function cap(v,col,top){
   for(let i=1;i<v.length-1;i++)face(v[0],v[top?i+1:i],v[top?i:i+1],col);
  }
  function slab(x,y,z,w,h,d,bevel,col){
   const l=w*.5,b=d*.5,t=bevel;
   const pts=[[l-t,b],[-l+t,b],[-l,b-t],[-l,-b+t],[-l+t,-b],[l-t,-b],[l,-b+t],[l,b-t]];
   const lo=pts.map(([i,j])=>xyz(x+i,y-h,z+j)),hi=pts.map(([i,j])=>xyz(x+i,y,z+j));
   sides(lo,hi,col);cap(hi,col,true);cap(lo,col,false);
  }
  // Profile steps are [height, radius across, radius front, dx, dz].
  function lathe(x,y,z,profile,col,n=12,closed=true){
   let last;
   for(const [h,w,d=w,dx=0,dz=0] of profile){
    const v=ring(n).map(([i,j])=>xyz(x+i*w+dx,y+h,z+j*d+dz));
    if(last)sides(last,v,col);else if(closed)cap(v,col,false);
    last=v;
   }
   if(closed)cap(last,col,true);
  }
  const drum=(x,y,z,r,h,c,n=12,w=r)=>lathe(x,y,z,[[0,r],[h,w]],c,n);
  function oval(x,y,z,w,h,d,col,n=10,m=6){
   const profile=[];
   for(let i=0;i<=m;i++){
    const t=pi*(i/m-.5),v=Math.max(.025,Math.cos(t));
    profile.push([Math.sin(t)*h,w*v,d*v]);
   }
   lathe(x,y,z,profile,col,n,false);
  }
  function rod(v,w,r,c,end=r,n=8){
   const u=unit(minus(w,v)),b=unit(cross(u,Math.abs(u[1])>.95?[1,0,0]:[0,1,0])),d=cross(b,u);
   const points=(center,rad)=>ring(n).map(([i,j])=>xyz(...step(step(center,b,rad*i),d,rad*j)));
   const low=points(v,r),high=points(w,end);
   sides(low,high,c);cap(low,c,false);cap(high,c,true);
  }
  function line(x1,y1,z1,x2,y2,z2,r,c,n=6){rod([x1,y1,z1],[x2,y2,z2],r,c,r,n)}
  const width=size*pitch,half=width/2,border=half+.18,W=2*border;
  // Ebonised walnut case with brass rails, guilloche and glazed tiles.
  mat(0,.12);slab(0,-.055,0,W,.53,W,.18,'1a2928');
  mat(0,.8);slab(0,-.51,0,W+.08,.09,W+.08,.22,copper);
  slab(0,-.59,0,W+.16,.075,W+.16,.23,'684029');
  slab(0,-.108,0,W+.08,.055,W+.08,.21,'a46532');
  slab(0,-.035,0,W+.035,.055,W+.035,.16,'d39745');
  mat(0,.35);slab(0,-.017,0,W-.12,.035,W-.12,.145,'384442');
  mat(0,.7);slab(0,-.008,0,W-.26,.02,W-.26,.1,'af7c46');
  for(let s=0;s<4;s++){
   const ang=s*pi/2;
   place(border*Math.sin(ang),0,border*Math.cos(ang),ang);
   for(let i=0;i<size;i++){
    const x=(i-(size-1)/2)*pitch;
    mat(0,.55);box(x,-.327,0,pitch-.04,.304,.045,'69442d');
    mat(0,.08);box(x,-.327,.023,pitch-.088,.27,.024,'122427');
    mat(0,.79);
    for(const k of [-1,1]){
     line(x+k*.215,-.327,.044,x+k*.876,-.327,.044,.012,copper);
     line(x+k*.174,-.327,.049,x,-.232,.049,.016,gold);
     line(x+k*.174,-.327,.049,x,-.421,.049,.016,copper);
     oval(x+k*.905,-.327,.043,.033,.036,.03,gold,6,3);
     drum(x+k*.89,-.016,-.087,.028,.015,copper,6);
    }
    oval(x,-.327,.046,.054,.054,.025,'e2a440',6,4);
   }
  }
  place();
  const coord=v=>(v-(size-1)*.5)*pitch;
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
   const x=coord(i),z=coord(j),occ=people.some(p=>p.x===i&&p.z===j);
   const col=(i+j)%2?'214a4d':'57827c';
   mat(0,.32);slab(x,.01,z,pitch-.027,.02,pitch-.027,.051,'203736');
   mat(occ?4:1,.35);slab(x,.022,z,pitch-.059,.016,pitch-.059,.06,col);
   mat(0,.65);
   for(let side=0;side<4;side++){
    place(x,0,z,side*pi/2);
    line(-.93,.023,.956,.93,.023,.956,.0065,'bca167',4);
    box(.9,.024,.9,.053,.005,.053,'dbb371');
   }
   place();
  }
  function lamp(x,z,high){
   place(x,0,z);
   mat(0,.6);drum(0,-.024,0,.198,.119,iron,12,.184);
   drum(0,.095,0,.185,.04,gold);drum(0,.135,0,.175,.055,iron,12,.12);
   const y=high?2.145:.25;
   if(high){
    mat(6,.6);
    lathe(0,0,0,[[.17,.119],[.54,.089],[.59,.12],[.64,.069],[1.85,.049],[2,.097],[2.14,.073]],'152b30');
    for(const h of [.23,.49,.56,.64,1.82,1.99,2.1])drum(0,h,0,h<.64?.121:h<1.9?.078:.11,.032,copper,12);
   }
   const k=high?6:0;
   mat(k,.75);drum(0,y-.075,0,.108,.109,iron,8,.211);
   drum(0,y+.018,0,.21,.036,gold,8);
   mat(k,.05,1.4);drum(0,y+.051,0,.144,.328,'ffcb74',8,.183);
   mat(k,.57);
   for(const [i,j] of ring(4))line(.151*i,y+.036,.151*j,.192*i,y+.38,.192*j,.018,iron);
   drum(0,y+.366,0,.233,.06,iron,8);drum(0,y+.406,0,.227,.022,copper,8);
   drum(0,y+.428,0,.23,.137,iron,8,.052);
   oval(0,y+.579,0,.058,.074,.058,gold,8,4);
  }
  for(const i of [-1,1])for(const j of [-1,1])lamp((border-.18)*i,(border-.18)*j,j<0);
  const baseCount=length/12;
  // Dress, lapel, scarf, hair, hat, luggage. Each coat has a separate
  // silhouette, with real sleeves and hand positions for its prop.
  const wardrobe=[
   ['254665','172e49','dca13d','241c1c','guard','case'],
   ['ab2c23','661b18','f3bf67','2c1814','bob','umbrella'],
   ['27715d','1a4a41','d2a461','392723','cloche','purse'],
   ['b06f29','79411b','cce1d9','3b271b','fedora','paper'],
   ['544675','2d2845','df8e86','170f15','bun','purse'],
   ['3e5759','222e32','cb4b36','827563','news','case'],
   ['d69636','a55625','327579','331b12','beret','case'],
   ['485472','2d344e','ecdcc8','201418','round','paper'],
   ['7a3335','4f202c','ebccb0','2c1b17','cloche','purse'],
   ['2e7379','113942','e2a84d','201616','fedora','cane'],
   ['c8b898','756044','952b20','392320','news','satchel'],
   ['6e7541','424828','df984a','171413','guard','cane']
  ];
  function person({x,z,look:v}){
   const [coat,seam,scarf,hair,style,prop]=wardrobe[v];
   const long=[1,2,4,6,8].includes(v);
   const height=[1.05,1,1.02,1.04,.98,1,1,1.06,1,1.02,1,1.04][v];
   const yaw=[.22,.83,-.45,.54,.08,.89,-.5,.42,1.16,.25,-.37,.23][v];
   const skin=['dea175','efb689','cd8861','b87853'][v%4],leather='4d2b20',pants=long?'322a2b':'26303c';
   place(coord(x),.029,coord(z),yaw);
   mat(2,.12);
   const K=height,front=(v%3-1)*.043;
   for(const i of [-1,1]){
    const ax=i*(long?.094:.116),az=front*i;
    oval(ax,.064,az+.045,.087,.066,.158,ebony,8,4);
    rod([ax,.095,az],[ax,.481*K,az+.035],long?.062:.074,pants,.092,8);
    rod([ax,.456*K,az+.035],[i*.102,.878*K,0],.092,pants,.109,8);
    if(long)drum(ax,.065,az,.071,.191,leather,8,.08);
   }
   const hem=long?.298+.029*(v%4):.538+.057*(v%5);
   lathe(0,0,0,[[hem*K,.312,.234,0,-.045],[.819*K,.222,.165],[.945*K,.187,.149],[1.165*K,.235,.181],[1.267*K,.256,.15],[1.335*K,.126,.111]],coat,12);
   lathe(0,0,0,[[hem*K,.315,.235,0,-.045],[hem*K+.03,.311,.233,0,-.044]],seam,12);
   line(.022,hem*K,.192,.012,.952*K,.157,.011,seam,5);
   for(const i of [-1,1]){
    rod([i*.157,1.301*K,.091],[i*.024,1.06*K,.184],.072,seam,.013,5);
    line(i*.155,1.305*K,.16,i*.048,1.133*K,.217,.009,tint(coat,1.34),4);
   }
   if(v!==7&&v!==5){
    lathe(0,0,0,[[.881*K,.212,.169],[.935*K,.203,.163]],leather,12);
    mat(2,.65);box(0,.91*K,.17,.076,.058,.022,copper);
   }
   mat(2,.48);
   for(const y of [.74,.81,.986,1.058])oval(.033,y*K,.181,.017,.017,.012,gold,6,3);
   mat(2,.12);
   function arm(i,elbow,hand){
    const upper=[i*.211,1.218*K,0];
    const cuff=step(hand,minus(elbow,hand),.21);
    oval(...upper,.088,.087,.089,coat,8,4);
    rod(upper,elbow,.093,coat,.081);
    oval(...elbow,.082,.083,.082,coat,8,4);
    rod(elbow,cuff,.084,coat,.075);
    rod(cuff,step(hand,minus(elbow,hand),.088),.078,seam,.077);
    oval(...hand,.063,.081,.068,v%2?leather:skin,8,4);
   }
   const propHand=prop==='paper'?[-.12,1.065*K,.312]:prop==='cane'?[-.347,.926*K,.253]:[-.328,.758*K,.022];
   arm(-1,[-.318,.971*K,.019],propHand);
   const other=prop==='umbrella'?[.243,1.06*K,.258]:prop==='paper'?[.156,1.038*K,.314]:v%3?[.181,.86*K,.129]:[.332,.774*K,.01];
   arm(1,[.327,.985*K,.012],other);
   if(prop==='case'||prop==='purse'){
    const h=prop==='case'?.295:.214,w=prop==='case'?.426:.284,y=propHand[1]-.118;
    for(const i of [-1,1])line(-.344,y,i*.071,-.33,y+.115,i*.071,.019,leather);
    box(-.355,y-h*.5,0,.156,h,w,v===8?seam:leather);
    box(-.355,y-.038,0,.166,.064,w+.014,'74422b');
    mat(2,.67);
    for(const i of [-1,1])box(-.355,y-h*.5,i*w*.324,.172,h+.018,.025,copper);
   }else if(prop==='paper'){
    box(.013,1.134*K,.296,.302,.252,.018,white);
    box(-.096,1.114*K,.311,.036,.285,.03,'b09a73');
    for(let i=0;i<4;i++)box(.029,(1.209-i*.033)*K,.312,.177,.011,.007,'7d6751');
   }else if(prop==='satchel'){
    line(.141,1.32*K,.097,-.209,.864*K,.166,.031,leather);
    box(-.187,.781*K,.19,.225,.211,.09,'964829');
    box(-.187,.816*K,.239,.231,.107,.029,leather);
    box(-.187,.778*K,.263,.035,.044,.021,gold);
   }else if(prop==='cane'){
    line(-.346,.935*K,.272,-.368,.012,.322,.024,leather);
    mat(2,.77);oval(-.35,.959*K,.277,.054,.045,.082,gold);
   }else if(prop==='umbrella'){
    // A folded red parasol. Its shaft is grasped by the right glove.
    line(.243,1.165*K,.257,.477,.051,.355,.019,copper);
    rod([.438,.174,.349],[.298,.846,.289],.026,'b42119',.128,10);
    rod([.38,.459,.32],[.367,.519,.318],.069,'e6ad56',.08,10);
    for(let i=-1;i<=1;i++)line(.442,.168,.356,.301+i*.106,.86,.409-Math.abs(i)*.069,.009,'fa5b32');
    oval(.226,1.176*K,.257,.049,.05,.047,gold,8,4);
   }
   mat(2,.08);
   const y=1.342*K;
   drum(0,y-.075,0,.091,.174,skin);
   oval(0,y+.174,.011,.169,.208,.171,skin,12,7);
   for(const k of [-1,1]){
    oval(k*.165,y+.163,0,.028,.047,.034,skin,6,4);
    oval(k*.067,y+.182,.171,.018,.024,.012,black,6,4);
    line(k*.041,y+.217,.169,k*.091,y+.218,.153,.009,hair,5);
    if(long)oval(k*.17,y+.12,.017,.019,.031,.014,gold,6,4);
    if(v===3||v===7||v===9){
     oval(k*.066,y+.183,.18,.061,.053,.012,'412d1f',8,4);
     oval(k*.066,y+.183,.184,.049,.04,.015,v===9?'17252e':'867364',8,4);
     line(k*.05,y+.205,.2,k*.077,y+.181,.2,.006,white,5);
     line(-.029,y+.19,.194,.029,y+.19,.194,.008,copper,4);
    }
   }
   oval(0,y+.14,.184,.022,.023,.017,tint(skin,.88),6,4);
   line(-.029,y+.092,.165,.029,y+.092,.165,.008,'873e33',5);
   if(v===5||v===9)oval(0,y+.114,.171,.064,.024,.017,hair,8,4);
   oval(0,y+.237,-.048,.19,.186,.173,hair,12,6);
   oval(-.046,y+.309,.04,.145,.093,.128,hair,10,5);
   if(long){
    oval(0,y+.115,-.116,.192,.207,.132,hair,10,5);
    for(const k of [-1,1])oval(k*.152,y+.193,.011,.039,.116,.086,hair,8,5);
   }
   lathe(0,y,0,[[-.073,.182,.164],[-.023,.19,.18],[.046,.157,.15]],scarf,12);
   if(v%3===1||long)rod([-.074,y-.023,.172],[-.128,y-.286,.181],.057,scarf,.046,5);
   switch(style){
    case 'guard':
     lathe(0,y,0,[[.286,.192,.192],[.365,.213,.203],[.438,.248,.24],[.463,.143,.145]],seam,12);
     oval(0,y+.295,.151,.191,.023,.146,black,10,4);
     drum(0,y+.328,0,.209,.024,gold);oval(0,y+.385,.217,.043,.052,.018,gold,8,4);break;
    case 'cloche':case 'fedora':
     drum(0,y+.286,0,style==='cloche'?.246:.303,.032,coat,16,.238);
     lathe(0,y,0,[[.303,.211],[.4,.193],[.466,style==='cloche'?.144:.18],[.487,.112]],coat);
     drum(0,y+.323,0,.21,.048,seam,12,.202);
     oval(-.15,y+.345,.145,.043,.049,.029,scarf,8,4);break;
    case 'news':
     oval(0,y+.347,.006,.208,.119,.222,seam,12,6);
     oval(0,y+.293,.175,.163,.019,.126,coat,10,4);break;
    case 'beret':
     oval(-.022,y+.371,.004,.224,.118,.214,scarf,12,6);
     drum(-.027,y+.465,0,.027,.062,scarf,6);break;
    case 'bun':case 'bob':
     oval(0,y+.316,-.181,.118,.113,.121,hair,10,6);
     line(-.157,y+.289,-.161,.158,y+.394,-.201,.012,gold);
     oval(.159,y+.394,-.201,.04,.04,.04,scarf,6,4);break;
    case 'round':
     drum(0,y+.289,0,.263,.028,seam,16);
     oval(0,y+.349,0,.192,.131,.192,seam,12,6);break;
   }
  }
  for(const p of people)person(p);
  return {vertices:a.subarray(0,length),count:length/12,baseCount};
 }
 return {build,pitch};
})();
if(typeof module!=='undefined')module.exports=ShadowModel;
