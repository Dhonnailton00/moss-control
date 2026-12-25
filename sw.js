// Mude a versão sempre que alterar qualquer arquivo do app
const C='moss-v2',F=['./','index.html','app.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('moss-')&&k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;e.respondWith(caches.open(C).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request).catch(async err=>{if(e.request.mode=='navigate')return await c.match('index.html');throw err})))});
