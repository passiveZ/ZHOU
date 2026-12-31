'use strict';
// Single static mesh, one cached depth pass, no steady animation loop.
// Rendering is independent of the deduction solver and the user's notes.
const ShadowRender=(()=>{
 const vert=`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 n;
 layout(location=2) in vec3 color;
 layout(location=3) in vec3 material;
 uniform mat4 projection;
 uniform mat4 sun;
 out vec3 P,N,albedo;
 flat out vec3 M;
 out vec4 st;
 void main(){
  P=p;N=n;albedo=color;M=material;
  st=sun*vec4(p+.008*n,1.);
  gl_Position=projection*vec4(p,1.);
 }`;
 const frag=`#version 300 es
 precision highp float;
 precision highp sampler2DShadow;
 in vec3 P,N,albedo;
 flat in vec3 M;
 in vec4 st;
 uniform vec3 eye;
 uniform vec3 light;
 uniform sampler2DShadow shadows;
 uniform vec4 beam;
 uniform vec2 board;
 out vec4 outColor;
 float hash(vec2 q){
  vec3 v=fract(vec3(q.xyx)*.1031);
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float occlusion(){
  vec3 uv=st.xyz*.5+.5;
  float b=max(.00036,.00096*(1.-dot(N,light)));
  float total=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   total+=texture(shadows,vec3(uv.xy+vec2(i,j)/1024.,uv.z-b));
  }
  return total/9.;
 }
 void main(){
  vec3 n=normalize(N);
  vec2 grid=round(P.xz/board.x+.5*(board.y-1.))-.5*(board.y-1.);
  vec2 local=P.xz-grid*board.x;
  bool tile=M.x==1.||M.x==4.;
  bool body=M.x==2.;
  float halfw=board.x*board.y*.5;
  float across=abs(dot(beam.xy,P.xz)-beam.z);
  bool member=abs(dot(beam.xy,grid)*board.x-beam.z)<.01&&beam.w>.5;
  float lit=occlusion();
  float m=M.y;
  float key=max(0.,dot(n,light));
  vec3 warm=vec3(1.,.72,.39);
  vec3 paint=albedo;
  if(tile){
   float noise=(hash(floor(P.xz*130.))-.5)*.06+(hash(floor(P.xz*47.))-.5)*.03;
   float grain=.018*sin(P.x*4.+sin(P.z*7.)+noise);
   paint*=.78+grain+noise;
  }
  vec3 ambience=mix(vec3(.25,.18,.17),vec3(.51,.6,.65),n.y*.5+.5);
  float bounce=max(0.,dot(n,normalize(vec3(.3,.5,.9))));
  vec3 fill=vec3(.72,.8,.94)*(.075+.22*bounce);
  float gleam=pow(max(0.,dot(n,normalize(eye+light))),14.+46.*m);
  float rim=pow(1.-max(0.,dot(n,eye)),3.);
  vec3 c=paint*(ambience+fill+vec3(1.,.872,.602)*key*lit*.84);
  c+=lit*gleam*(.09+.65*m)*warm;
  c+=rim*(.23+.77*key)*mix(vec3(.057,.071,.078),warm*.44,m);
  if(body){
   c+=paint*max(0.,dot(n,eye))*.24;
   c+=vec3(.12,.098,.078)*max(0.,n.y)*(.35+.65*lit);
   c*=.75+.25*smoothstep(.02,.74,P.y);
  }
  if(tile&&M.x==4.)c*=.53+.47*smoothstep(.09,.62,length(local*vec2(.94,1.34)));
  // Warm pools from the four actual lanterns mounted on the case.
  vec2 lamp=sign(P.xz)*halfw;
  vec3 toLamp=vec3(lamp.x-P.x,(P.z<0.?2.32:.46)-P.y,lamp.y-P.z);
  float attenuation=1./(.46+dot(toLamp,toLamp));
  vec3 L=normalize(toLamp);
  c+=warm*attenuation*(max(0.,dot(n,L))*(paint+.125)*1.12+
   (.095+.72*m)*pow(max(0.,dot(n,normalize(eye+L))),24.));
  c*=body?1.:.91;
  c+=M.z*warm;
  if(beam.w>.5){
   if(tile||body){
    if(!member)c*=tile?.64:.82;
    else if(body)c+=paint*vec3(.24,.19,.06)+warm*(.065+.29*rim);
    else c=mix(c,vec3(.95,.7,.26),.50);
   }
   if(abs(P.y)<.04&&all(lessThan(abs(P.xz),vec2(halfw+.15)))){
    float rail=abs(across-.471);
    float glow=exp(-across*across*2.)*.24;
    float tick=1.-smoothstep(.013,.045,rail);
    c+=vec3(1.,.706,.262)*(glow+tick*.75+exp(-rail*10.)*.13);
   }
   if(body&&member)c+=warm*.165*(1.-smoothstep(.02,.7,P.y));
  }
  c=pow(max(c,vec3(0.)),vec3(1.034));
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  outColor=vec4(c,1.);
 }`;
 const depthVert=`#version 300 es
 layout(location=0) in vec3 p;
 uniform mat4 sun;
 void main(){gl_Position=sun*vec4(p,1.);}`;
 const depthFrag=`#version 300 es
 precision highp float;
 void main(){}`;
 const pitch=Math.PI*.25,rad=Math.PI/180;
 function camera(yaw,alt,w,h,center){
  const s=Math.sin(yaw),c=Math.cos(yaw),t=Math.sin(alt),d=Math.cos(alt);
  const right=[c,0,-s],up=[-t*s,d,-t*c],eye=[s*d,t,c*d];
  const mat=new Float32Array([
   right[0]*2/w,up[0]*2/h,-eye[0]/15,0,
   right[1]*2/w,up[1]*2/h,-eye[1]/15,0,
   right[2]*2/w,up[2]*2/h,-eye[2]/15,0,
   0,-center*2*d/h,center*t/15,1
  ]);
  function project(x,y,z){
   return [.5+(c*x-s*z)/w,.5+(t*(s*x+c*z)-d*(y-center))/h];
  }
  return {eye,mat,project};
 }
 function init(canvas,b){
  const g=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false,powerPreference:'low-power'});
  if(!g)throw Error('WebGL 2 unavailable');
  const disposable=[];
  function keep(v,method){disposable.push(()=>g[method](v));return v}
  function dispose(){for(const f of disposable.splice(0))f()}
  function program(v,f){
   const pr=keep(g.createProgram(),'deleteProgram');
   for(const [kind,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
    const shader=g.createShader(kind);
    g.shaderSource(shader,src);g.compileShader(shader);
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
    g.attachShader(pr,shader);g.deleteShader(shader);
   }
   g.linkProgram(pr);
   if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
   return pr;
  }
  try{
   const scene=program(vert,frag),depth=program(depthVert,depthFrag);
   const distance=ShadowModel.pitch,side=distance*b.size;
   const {vertices,count}=ShadowModel.build({size:b.size,people:b.people});
   g.bindBuffer(g.ARRAY_BUFFER,keep(g.createBuffer(),'deleteBuffer'));
   g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW);
   for(let i=0;i<4;i++){
    g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,48,12*i);
   }
   g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);
   const map=keep(g.createTexture(),'deleteTexture'),fb=keep(g.createFramebuffer(),'deleteFramebuffer');
   const tex=g.TEXTURE_2D;
   g.bindTexture(tex,map);g.texStorage2D(tex,1,g.DEPTH_COMPONENT24,1024,1024);
   g.texParameteri(tex,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(tex,g.TEXTURE_MAG_FILTER,g.LINEAR);
   g.texParameteri(tex,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(tex,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   g.texParameteri(tex,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(tex,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
   g.bindFramebuffer(g.FRAMEBUFFER,fb);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,tex,map,0);
   g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('No depth texture');
   const d=side*1.48+2.2,light=camera(-58*rad,47*rad,d,d,.84);
   g.useProgram(depth);
   g.uniformMatrix4fv(g.getUniformLocation(depth,'sun'),false,light.mat);
   g.viewport(0,0,1024,1024);g.clear(g.DEPTH_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,count);
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(scene);
   const loc=name=>g.getUniformLocation(scene,name);
   g.uniform1i(loc('shadows'),0);
   g.uniformMatrix4fv(loc('sun'),false,light.mat);g.uniform3fv(loc('light'),light.eye);
   g.uniform2f(loc('board'),distance,b.size);
   const matrixLoc=loc('projection'),eyeLoc=loc('eye'),beamLoc=loc('beam');
   const coord=i=>(i-(b.size-1)*.5)*distance;
   function draw(width,height,angle,ray,moving=false){
    const factor=Math.min(devicePixelRatio||1,moving?1:2.2,(moving?690:1300)/Math.max(width,height)),aspect=width/height;
    const w=Math.round(width*factor),h=Math.round(height*factor);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const frame=Math.max(Math.SQRT2*(side+.44)+.45,aspect*(side+2.95));
    const view=camera(angle*rad,pitch,frame,frame/aspect,.92);
    g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    g.uniformMatrix4fv(matrixLoc,false,view.mat);g.uniform3fv(eyeLoc,view.eye);
    if(ray){
     const normal=[[0,1],[1,0],[Math.SQRT1_2,-Math.SQRT1_2],[Math.SQRT1_2,Math.SQRT1_2]][ray.d];
     const p=b.people.find((_,i)=>ray.m&(1<<i));
     g.uniform4f(beamLoc,...normal,normal[0]*coord(p.x)+normal[1]*coord(p.z),1);
    }else g.uniform4f(beamLoc,0,0,0,0);
    g.drawArrays(g.TRIANGLES,0,count);
    const at=(x,y,z)=>{const [dx,dy]=view.project(x,y,z);return {x:width*dx,y:height*dy}};
    return {at,coord,unit:width/frame,half:side/2};
   }
   return {draw,dispose};
  }catch(e){dispose();throw e}
 }
 return {init};
})();
