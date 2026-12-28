const C='cs2-app-a34033068a',F=["./","apple-touch-icon.png","assets/cloud-CzbgAb1F.js","assets/index-B3jSpGjr.css","assets/index-BpHa5B4W.js","assets/inter-latin-wght-normal-CYcOjjCb.woff2","config.js","icon-192.png","icon-512.png","index.html","manifest.webmanifest"];
addEventListener('install',(e)=>e.waitUntil(caches.open(C).then((c)=>c.addAll(F.map((f)=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',(e)=>e.waitUntil(caches.keys().then((k)=>Promise.all(k.filter((x)=>x.startsWith('cs2-app-')&&x!==C).map((x)=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',(e)=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
 if(r.mode==='navigate'){e.respondWith(Promise.race([fetch(r).then((x)=>x.ok?x:Promise.reject()),new Promise((_,n)=>setTimeout(n,2500))]).catch(()=>caches.match('./',{cacheName:C}).then((x)=>x||fetch(r))));return;}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then((x)=>x||fetch(r)));});
