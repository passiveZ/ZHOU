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
   return (await cache.match(new URL(file,base)))||fetch(req);
 })());
});
