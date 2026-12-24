const C='djb-v35';
const root=new URL('./',self.location).pathname;
/* only the app page itself is kept for offline use. Other pages (privacy, entry pages) must never replace it */
const isApp=u=>u.pathname===root||u.pathname===root+'index.html';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(x=>fetch('./',{cache:'no-store'}).then(r=>{if(r.ok)return x.put('index',r)})).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  if(await (await caches.open(C)).match('index')) for(const k of await caches.keys()) if(k!==C&&k.startsWith('djb-')) await caches.delete(k); // older copies go only once the new one is ready
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  const shell=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!shell&&!font)return;
  if(shell&&(/\/sw\.js$/.test(u.pathname)||/\.mp4$/.test(u.pathname)||r.headers.has('range')))return; // version checks and video go straight to the network
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{if(res.ok&&isApp(u)){const c=res.clone();caches.open(C).then(x=>x.put('index',c))}return res}).catch(async()=>{
      const hit=await (await caches.open(C)).match('index')||await caches.match('index');return hit||Response.error();
    }));
    return;
  }
  e.respondWith(caches.open(C).then(async x=>{
    const hit=await x.match(r);
    const net=fetch(r).then(res=>{if(res.status===200||res.type==='opaque')x.put(r,res.clone());return res}).catch(()=>hit||Response.error());
    return hit||net;
  }));
});
