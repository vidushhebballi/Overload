/* Overload service worker.
   The page itself is always fetched fresh when there is a connection, and the saved copy is used only when offline or the network is slow.
   So publishing a new index.html is enough to update everyone; this file rarely needs to change. */
const CACHE='overload-shell-v2';
const ASSETS=["./index.html", "./manifest.webmanifest", "./capacitor.js", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-192.png", "./icons/icon-maskable-512.png", "./fonts/barlow-condensed-latin-500-normal.woff2", "./fonts/barlow-condensed-latin-600-normal.woff2", "./fonts/barlow-condensed-latin-700-normal.woff2", "./fonts/figtree-latin-400-normal.woff2", "./fonts/figtree-latin-500-normal.woff2", "./fonts/figtree-latin-600-normal.woff2", "./fonts/figtree-latin-700-normal.woff2"];
const PAGE='./index.html';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ASSETS.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('overload-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function freshPage(){
  const net=fetch(new Request(PAGE,{cache:'no-store'})).then(r=>{if(!r.ok)throw new Error('http '+r.status);const copy=r.clone();return caches.open(CACHE).then(c=>c.put(PAGE,copy)).then(()=>r)});
  const saved=()=>caches.open(CACHE).then(c=>c.match(PAGE));
  const slow=new Promise(res=>setTimeout(()=>saved().then(r=>r&&res(r)),3500));
  return Promise.race([net.catch(()=>saved().then(r=>r||Response.error())),slow]);
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);if(url.origin!==self.location.origin)return;
  const scope=new URL('./',self.location).pathname;if(!url.pathname.startsWith(scope))return;
  const rest=url.pathname.slice(scope.length);
  if(req.mode==='navigate'||rest===''||rest==='index.html'){e.respondWith(freshPage());return}
  if(rest==='sw.js')return;
  e.respondWith(caches.open(CACHE).then(c=>c.match(req,{ignoreSearch:true}).then(hit=>{
    const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r});
    if(hit){net.catch(()=>{});return hit}
    return net;
  })));
});
