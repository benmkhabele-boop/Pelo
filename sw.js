const CACHE="pelo-static-v4";
const ASSETS=["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./icon.svg"];

self.addEventListener("install",event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll(ASSETS))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key.startsWith("pelo-static-")&&key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;

  const requestUrl=new URL(event.request.url);
  // API responses must always reach the Worker and must never enter the
  // static application cache (especially health checks and future GET APIs).
  if(requestUrl.origin!==self.location.origin||requestUrl.pathname.startsWith("/api/"))return;

  event.respondWith(
    caches.open(CACHE).then(async cache=>{
      const cached=await cache.match(event.request);
      if(cached)return cached;
      try{
        const response=await fetch(event.request);
        if(response.ok)cache.put(event.request,response.clone());
        return response;
      }catch{
        return cache.match("./index.html");
      }
    })
  );
});
