'use strict';
// The build prepends the exact public asset manifest. Project files never enter this cache.
const prefix='revanoid-scholar-shell-'+self.registration.scope;
const cacheName=prefix+version;
const resource=name=>new URL(name,self.registration.scope).href;
const publicURLs=new Set(Object.keys(assets).map(resource));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const queue=Object.entries(assets);
  // Bound concurrency on phones. A failed install never replaces the active worker.
  async function fill(){
    while(queue.length){
      const [name,digest]=queue.pop();
      const url=resource(name);
      const response=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
      if(!response.ok)throw Error('Offline asset unavailable');
      const raw=await response.arrayBuffer();
      const hash=await crypto.subtle.digest('SHA-256',raw);
      if(btoa(String.fromCharCode(...new Uint8Array(hash)))!==digest)throw Error('Offline asset changed');
      const headers=new Headers(response.headers);
      for(const key of ['content-encoding','content-length','vary'])headers.delete(key);
      if(/\.m?js$/.test(name))headers.set('Content-Type','text/javascript');
      if(name.endsWith('.wasm'))headers.set('Content-Type','application/wasm');
      await cache.put(url,new Response(raw,{headers}));
    }
  }
  await Promise.all(Array.from({length:6},fill));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const source=new URL(event.request.url);
  if(source.search)return;
  const url=source.href===self.registration.scope?resource('index.html'):source.href;
  if(publicURLs.has(url))event.respondWith(caches.open(cacheName).then(async c=>(await c.match(url))||fetch(event.request)));
});
