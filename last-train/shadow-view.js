'use strict';
const ShadowView=(()=>{
 let cloth=null;
 const wrap=a=>((a%360)+360)%360;
 // Keep each plate near the boots, but move it to the side when the next
 // figure's head is directly behind that spot in the current projection.
 function position(points,r,w,h){
  const result=[];
  const offsets=[[0,.64],[1,.18],[-1,.18],[.88,.68],[-.88,.68],[0,.13],[1.05,-.72],[-1.05,-.72]];
  for(const p of points){
   let best=Infinity,spot;
   for(const [dx,dy] of offsets){
    const x=p.foot.x+r*dx,y=p.foot.y+r*dy;
    let cost=dx*dx+(.64-dy)**2;
    if(x<r||x>w-r||y<r||y>h-r)cost+=200;
    for(const a of result)cost+=200*Math.max(0,2.07-Math.hypot(x-a.x,y-a.y)/r);
    for(const a of points){
     if(a===p)continue;
     const d=Math.hypot(x-a.foot.x,y-Math.max(a.head.y,Math.min(a.foot.y,y)))/r;
     cost+=8*Math.max(0,1.5-d)+18*Math.max(0,1.46-Math.hypot(x-a.head.x,y-a.head.y)/r);
    }
    if(cost<best){best=cost;spot={x,y}}
   }
   result.push(spot);
  }
  return result;
 }
 function mount(host,b,options){
  const ac=new AbortController(),signal=ac.signal;
  const listen=(target,name,fn,extra)=>target.addEventListener(name,fn,{signal,...extra});
  let angle=options.angle,flat=options.flat,unsupported=false,renderer=null;
  let beam=null,mask=0,humans=0,points=[],fr=0,target=null,drag=null,ignoreUntil=0;
  const canvas=cloth||(cloth=document.createElement('canvas'));
  canvas.setAttribute('aria-hidden','true');
  const grid=document.createElement('div'),layer=document.createElement('div'),fx=document.createElement('div');
  layer.className='shTokens';grid.className='shGrid';fx.className='shFlare';
  fx.setAttribute('aria-hidden','true');grid.setAttribute('aria-hidden','true');
  grid.style.setProperty('--dim',b.size);
  grid.innerHTML='<i></i>'.repeat(b.size**2);fx.innerHTML='<i></i>'.repeat(4);
  const markers=b.people.map((p,i)=>{
   const v=document.createElement('button');
   v.dataset.do='shMark:'+i;v.className='shPin';
   v.innerHTML='<span>'+(i+1)+'</span><b aria-hidden="true"></b>';layer.append(v);
   return v;
  });
  host.replaceChildren(canvas,fx,grid,layer);
  function appearance(){
   markers.forEach((v,i)=>{
    const bit=1<<i,f=!!(mask&bit),h=!!(humans&bit),lit=!!(beam?.m&bit);
    const p=b.people[i];
    v.classList.toggle('shRed',f);v.classList.toggle('shGreen',h);v.classList.toggle('shLit',lit);
    v.lastElementChild.textContent=f?'×':h?'✓':'';
    v.setAttribute('aria-label',(i+1)+' 号，图纸第 '+(p.z+1)+' 行第 '+(p.x+1)+' 列，'+(f?'标为伪人':h?'记为人类':'未标记')+(lit?'，在灯下':''));
    v.setAttribute('aria-pressed',String(f||h));
   });
  }
  function labels(spots,diameter){
   layer.style.setProperty('--pin',diameter.toFixed(1)+'px');
   spots.forEach(({x,y},i)=>{
    markers[i].style.left=x.toFixed(2)+'px';markers[i].style.top=y.toFixed(2)+'px';
   });
  }
  function draw(moving=false){
   if(!host.isConnected||signal.aborted)return;
   const w=host.clientWidth,h=host.clientHeight;
   if(!w||!h)return;
   if(flat){
    const cells=grid.children,side=Math.min(w,h)*.936,step=side/b.size;
    grid.style.width=side+'px';
    for(let i=0;i<cells.length;i++){
     const x=i%b.size,z=Math.floor(i/b.size);
     const active=beam&&ShadowPlatform.key({x,z},beam.d)===beam.k;
     cells[i].className=((x+z)%2?'dark ':'')+(active?'lit d'+beam.d:'');
    }
    points=[];
    labels(b.people.map(({x,z})=>({x:w/2+step*(x-(b.size-1)*.5),y:h/2+step*(z-(b.size-1)*.5)})),Math.min(51,step*.72));
    return;
   }
   const {at,coord,unit,half}=renderer.draw(w,h,angle,beam,moving);
   points=b.people.map(p=>({foot:at(coord(p.x),.05,coord(p.z)),head:at(coord(p.x),1.78,coord(p.z))}));
   const diameter=Math.min(36,Math.max(24,Math.min(w/13,unit*1.26)));
   labels(position(points,diameter/2,w,h),diameter);
   for(let i=0;i<4;i++){
    const glow=fx.children[i],u=at((i%2?1:-1)*half,i<2?2.36:.47,(i<2?-1:1)*half);
    glow.style.left=u.x+'px';glow.style.top=u.y+'px';glow.style.width=(unit*1.84)+'px';
   }
  }
  function stop(){cancelAnimationFrame(fr);fr=0;target=null}
  function queue(){if(!fr)fr=requestAnimationFrame(()=>{fr=0;draw(true)})}
  function putMode(value){
   stop();drag=null;
   if(!value&&!renderer&&!unsupported){
    try{renderer=ShadowRender.init(canvas,b)}
    catch{unsupported=true}
   }
   flat=unsupported||value;
   host.classList.toggle('shOverhead',flat);
   canvas.hidden=fx.hidden=flat;grid.hidden=!flat;
   draw();options.mode(flat,unsupported);
  }
  function rotate(amount){
   if(flat)return;
   const start=angle,end=(target??angle)+amount;stop();
   const since=performance.now();
   function finish(){
    angle=wrap(end);stop();draw();options.turned(angle);
   }
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return finish();
   target=end;
   function tick(t){
    const k=Math.min(1,Math.max(0,(t-since)/290));
    if(k>=1)return finish();
    angle=start+(end-start)*(1-(1-k)**3);draw(true);
    fr=requestAnimationFrame(tick);
   }
   fr=requestAnimationFrame(tick);
  }
  // Native button clicks remain available to touch and keyboard users.
  // A horizontal drag can also start on a number. Never toggle on release.
  listen(host,'pointerdown',e=>{
   if(flat||!e.isPrimary||e.button!==0)return;
   if(target!==null){stop();draw();options.turned(wrap(Math.round(angle)))}
   ignoreUntil=0;drag={x:e.clientX,y:e.clientY,start:angle,id:e.pointerId,active:false,button:e.target.closest('button')};
  });
  listen(host,'pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active){
    if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return;
    drag.active=true;host.setPointerCapture(e.pointerId);host.classList.add('shDragging');
   }
   angle=drag.start-dx*210/host.clientWidth;queue();
  });
  function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const {active,button}=drag;drag=null;host.classList.remove('shDragging');
   if(active){
    stop();angle=wrap(Math.round(angle));draw();options.turned(angle);ignoreUntil=performance.now()+500;
   }else if(e.type==='pointerup'&&!button&&e.target===canvas){
    const rect=host.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    let nearest=-1,limit=Infinity;
    points.forEach(({foot,head},i)=>{
     const d=Math.hypot(x-foot.x,y-Math.max(head.y,Math.min(foot.y,y)));
     if(d<limit&&d<Math.max(11,(foot.y-head.y)*.25)){nearest=i;limit=d}
    });
    if(nearest>=0)markers[nearest].click();
   }
  }
  for(const e of ['pointerup','pointercancel','lostpointercapture'])listen(host,e,release);
  listen(host,'click',e=>{if(e.detail>0&&performance.now()<ignoreUntil){e.preventDefault();e.stopPropagation()}},{capture:true});
  listen(canvas,'webglcontextlost',e=>{
   e.preventDefault();unsupported=true;renderer=null;cloth=null;putMode(true);
  });
  const resize=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>draw()):null;
  if(resize)resize.observe(host);else listen(window,'resize',()=>draw());
  function dispose(){
   ac.abort();resize?.disconnect();stop();renderer?.dispose();renderer=null;
  }
  function paint(ray,red,green){
   const changed=ray!==beam;
   beam=ray;mask=red;humans=green;appearance();
   if(changed)draw();
  }
  beam=options.beam;putMode(flat);
  return {paint,rotate,toggle:()=>putMode(!flat),dispose};
 }
 return {mount};
})();
