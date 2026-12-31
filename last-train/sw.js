'use strict';
importScripts('./cache-list.js');
const prefix='last-train-shell-'+self.registration.scope+'-';
const bucket=prefix+'files';
const base=new URL('./',self.location.href);
const files=assets.map((file,i)=>{
 const url=new URL(file,base).href;
 const [digest,bytes]=revisions[i];
 return {file,url,digest,bytes,key:url+'?k731='+digest};
});
const byName=new Map(files.map(item=>[item.file,item]));
const size=files.reduce((n,item)=>n+item.bytes,0);
const info=(phase,detail={})=>({type:'k731-offline',version,total:files.length,size,phase,...detail});
const scoped=client=>client?.url?.startsWith(base.href);
// All versions share a cache, but each worker only uses entries matching
// its own manifest. An interrupted install cannot replace a live file.
async function verified(response,item){
 if(!response||response.status!==200)return false;
 const bytes=await response.clone().arrayBuffer();
 if(bytes.byteLength!==item.bytes)return false;
 const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(sum,v=>v.toString(16).padStart(2,'0')).join('')===item.digest;
}
const pending=new Map();
async function update(cache,item){
 if(pending.has(item.key))return pending.get(item.key);
 const job=(async()=>{
  // Reuse the browser HTTP cache on the first install if already fetched.
  // A stale HTTP response gets one fresh request before rejecting a deployment.
  for(const mode of ['force-cache','reload']){
   const res=await fetch(item.url,{cache:mode});
   if(!await verified(res,item))continue;
   await cache.put(item.key,res);
   return;
  }
  throw Error('文件未与当前清单同步 '+item.file);
 })();
 pending.set(item.key,job);
 try{await job}finally{pending.delete(item.key)}
}
let preparation;
async function prepare(){
 if(preparation)return preparation;
 const job=(async()=>{
  const cache=await caches.open(bucket);
  const previous=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==bucket);
  const legacy=await Promise.all(previous.map(k=>caches.open(k)));
  const tabs=(await self.clients.matchAll({includeUncontrolled:true,type:'window'})).filter(scoped);
  let cursor=0,done=0,reused=0,bytes=0,failure=null;
  function send(phase){
   const status=info(phase,{done,reused,bytes});
   for(const client of tabs)client.postMessage(status);
   return status;
  }
  send('loading');
  async function getFile(){
   while(!failure&&cursor<files.length){
    const item=files[cursor++];
    try{
     let match=await verified(await cache.match(item.key,{ignoreVary:true}),item);
     // First upgrade from the original full-release cache.
     if(!match)for(const old of legacy){
      const response=await old.match(item.url,{ignoreVary:true});
      if(!await verified(response,item))continue;
      await cache.put(item.key,response);
      match=true;
      break;
     }
     if(match)reused++;else await update(cache,item);
     done++;bytes+=item.bytes;
     if(done%10===0)send('loading');
    }catch(error){failure=error}
   }
  }
  await Promise.all(Array.from({length:6},getFile));
  if(failure){send('failed');throw failure}
  return send('prepared');
 })();
 preparation=job;
 try{return await job}finally{preparation=null}
}
self.addEventListener('install',event=>{
 event.waitUntil(prepare().then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  // No cleanup is performed until the whole new release has been verified.
  const cache=await caches.open(bucket),keep=new Set(files.map(item=>item.key));
  if(!self.registration.installing){
   for(const key of await cache.keys())if(!keep.has(key.url))await cache.delete(key,{ignoreVary:true});
   for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==bucket)await caches.delete(name);
  }
  await self.clients.claim();
 })());
});
async function inventory(){
 const cache=await caches.open(bucket),items=new Set((await cache.keys()).map(k=>k.url));
 const hits=files.filter(x=>items.has(x.key));
 return info(hits.length===files.length?'ready':'missing',{done:hits.length,bytes:hits.reduce((n,x)=>n+x.bytes,0)});
}
self.addEventListener('message',event=>{
 if(!scoped(event.source)||!event.ports[0])return;
 const command=event.data?.type;
 if(command!=='k731-status'&&command!=='k731-repair')return;
 const reply=data=>event.ports[0].postMessage(data);
 event.waitUntil((async()=>{
  try{
   if(command==='k731-repair'){
    const {reused}=await prepare();
    reply({...await inventory(),reused});
   }else reply(await inventory());
  }catch{reply(info('failed'))}
 })());
});
async function serve(req,item){
 const cache=await caches.open(bucket);
 let cached=await cache.match(item.key,{ignoreVary:true});
 if(!cached){
  // Browsers can evict individual entries. Never mix two releases.
  try{
   await update(cache,item);
   cached=await cache.match(item.key,{ignoreVary:true});
  }catch{
   // Allow the online response if local storage, rather than the file, failed.
   const response=await fetch(item.url,{cache:'reload'});
   if(await verified(response,item))cached=response;
  }
 }
 if(!cached)return new Response('本地资源缺失，请联网后到档案检查更新。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
 const range=req.headers.get('Range');
 if(!range||!item.file.endsWith('.mp3'))return cached;
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!match||!(match[1]||match[2]))return cached;
 const bytes=await cached.arrayBuffer(),length=bytes.byteLength;
 const from=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
 const to=match[1]&&match[2]?Math.min(length-1,Number(match[2])):length-1;
 if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
 return new Response(bytes.slice(from,to+1),{status:206,headers:{
  'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
  'Content-Range':'bytes '+from+'-'+to+'/'+length,'Content-Length':String(to-from+1)
 }});
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
 const item=byName.get(url.pathname.slice(base.pathname.length)||'index.html');
 if(item)event.respondWith(serve(req,item));
});
