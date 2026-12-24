// Keep the worker URL stable. All imported resources carry the same build
// number, so an old tab cannot mix the new renderer with stale modules.
const CACHE='sunline-city-v0.15.1';
const FILES=[
  './','./index.html',
  // start generated list
  './actors.js?v=0.15.1',
  './airplane.js?v=0.15.1',
  './ambience.js?v=0.15.1',
  './atmosphere.js?v=0.15.1',
  './bayfront.js?v=0.15.1',
  './chapter4.js?v=0.15.1',
  './city-materials.js?v=0.15.1',
  './coast.js?v=0.15.1',
  './cutscenes.js?v=0.15.1',
  './frontages.js?v=0.15.1',
  './game.js?v=0.15.1',
  './graphics.css?v=0.15.1',
  './graphics.js?v=0.15.1',
  './icon.svg?v=0.15.1',
  './interiors.js?v=0.15.1',
  './island.js?v=0.15.1',
  './manifest.webmanifest?v=0.15.1',
  './motorcycles.js?v=0.15.1',
  './night-shift.js?v=0.15.1',
  './paint-kit.js?v=0.15.1',
  './plants.js?v=0.15.1',
  './render-batches.js?v=0.15.1',
  './story-guide.js?v=0.15.1',
  './story-ui.js?v=0.15.1',
  './story-world.js?v=0.15.1',
  './story.css?v=0.15.1',
  './story.js?v=0.15.1',
  './street-light.js?v=0.15.1',
  './style.css?v=0.15.1',
  './vehicles.js?v=0.15.1',
  './watercraft.js?v=0.15.1',
  './vendor/three.module.min.js?v=0.15.1',
  // end generated list
];
const root=new URL('./',self.location.href);
const resources=new Set(FILES.slice(2).map(p=>new URL(p,root).href));

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(FILES.map(path=>new Request(path,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('sunline-city-') && key!==CACHE)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
// Only an activated worker holding this exact runtime can confirm offline play.
self.addEventListener('message',event=>{
  const runtime=event.data?.runtime;
  if(event.data?.type!=='sunline-ready'||!event.source||!resources.has(runtime))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    if(event.data.claim && event.source.url.startsWith(root.href))await self.clients.claim();
    const urls=new Set((await cache.keys()).map(r=>r.url));
    const ready=FILES.every(path=>urls.has(new URL(path,root).href));
    event.source.postMessage({type:'sunline-ready',runtime,ready});
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET' || !req.url.startsWith(root.href))return;
  if(resources.has(req.url)) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return await cache.match(req) || fetch(req);
    })());
    return;
  }
  const {pathname}=new URL(req.url);
  if(pathname!==root.pathname && pathname!==root.pathname+'index.html')return;
  event.respondWith((async()=>{
    try {
      const res=await fetch(req,{cache:'no-cache'});
      if(res.ok)return res;
    } catch { /* The previous complete install remains playable offline. */ }
    return await (await caches.open(CACHE)).match('./index.html')||Response.error();
  })());
});
