'use strict';
importScripts('./cache-list.js');
const prefix='last-train-shell-'+self.registration.scope+'-';
const bucket=prefix+version;
const base=new URL('./',self.location.href);
const names=new Set(assets);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(bucket);
   await cache.addAll(assets.map(name=>new Request(new URL(name,base),{cache:'reload'})));
   await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const name of await caches.keys()){
     if(name.startsWith(prefix)&&name!==bucket)await caches.delete(name);
   }
   await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
 const file=url.pathname.slice(base.pathname.length)||'index.html';
 if(!names.has(file))return;
 event.respondWith((async()=>{
   const cache=await caches.open(bucket);
   const cached=await cache.match(new URL(file,base));
   if(!cached)return fetch(req);
   // Some mobile media players request short, indexed byte ranges.
   const range=req.headers.get('Range');
   if(!range||!file.endsWith('.mp3'))return cached;
   const match=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!match||!(match[1]||match[2]))return cached;
   const bytes=await cached.arrayBuffer(),size=bytes.byteLength;
   const from=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
   const to=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
   if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
   return new Response(bytes.slice(from,to+1),{status:206,headers:{
     'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
     'Content-Range':'bytes '+from+'-'+to+'/'+size,'Content-Length':String(to-from+1)
   }});
 })());
});
