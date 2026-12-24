const CACHE='lifelong-learning-v2';
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  const base=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
  await c.addAll(base);
  try{ const html=await (await fetch('./index.html')).text();
    const assets=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m=>m[1]);
    await c.addAll(assets);
    try{ const man=await (await fetch('./.vite/manifest.json')).json();
      const files=new Set(); for(const v of Object.values(man)){ if(v.file)files.add('./'+v.file); (v.css||[]).forEach(f=>files.add('./'+f)); }
      await c.addAll([...files]); }catch{}
  }catch{}
  await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true,ignoreVary:true}).then(hit=>hit||fetch(e.request).then(r=>{ const copy=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,copy)); return r; }).catch(()=>caches.match('./index.html')))); });
