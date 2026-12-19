/* Cache des fichiers publics uniquement. Aucun CV, PDF, formulaire ou ressource publicitaire n'est mis en cache. */
'use strict';
const CACHE='cv-facile-pwa-v6';
const PUBLIC=['/','/index.html','/lettre-motivation.html','/cv-industrie.html','/cv-commerce.html','/cv-etudiant.html','/cv-logistique.html','/cv-interim.html','/cv-reconversion.html','/confidentialite.html','/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-maskable-512.png','/audience.js','/pwa.js','/offline.html'];
const PUBLIC_SET=new Set(PUBLIC);
const keyFor=pathname=>pathname==='/index.html'?'/':pathname;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(PUBLIC.map(path=>new Request(path,{cache:'reload'})));await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('cv-facile-pwa-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!PUBLIC_SET.has(u.pathname))return;
 if(req.mode!=='navigate'&&u.search)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=keyFor(u.pathname);
  try{
   const fresh=await fetch(req);
   if(fresh.ok&&fresh.type!=='opaque'&&!fresh.redirected){await cache.put(key,fresh.clone());return fresh}
   if(fresh.status<500)return fresh;
   const old=await cache.match(key);
   return old||fresh;
  }catch{
   const old=await cache.match(key);
   if(old)return old;
   if(req.mode==='navigate'){const offline=await cache.match('/offline.html');if(offline)return offline}
   return new Response('Connexion indisponible.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 })());
});
