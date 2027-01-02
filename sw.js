const CACHE="outbound-v23";
const ASSETS=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png"];
/* Pustaka pembaca xlsx dimuat dari CDN; disimpan di sini supaya tetap jalan offline setelah sekali dibuka dengan internet. */
const CDN=["https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"];
self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await c.addAll(ASSETS.map(u=>new Request(u,{cache:"reload"})));
    for(const u of CDN){try{await c.put(u,await fetch(new Request(u,{mode:"no-cors"})));}catch(_){}}
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
/* Buka dari cache dulu (cepat & offline), sambil diam-diam mengambil versi terbaru bila ada internet. */
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET")return;
  const isCdn=CDN.includes(r.url);
  if(new URL(r.url).origin!==location.origin&&!isCdn)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=(await c.match(r,{ignoreSearch:!isCdn}))||(r.mode==="navigate"?await c.match("index.html"):null);
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==="opaque"))c.put(r,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    return (await net)||new Response("Offline",{status:503});
  }));
});
