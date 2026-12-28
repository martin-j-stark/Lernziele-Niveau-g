/** Schreibt nach dem Bauen den Service Worker mit der genauen Dateiliste (Start ohne Internet). */
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const out = new URL('../../classroom-neu/', import.meta.url).pathname, files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => join(f.parentPath, f.name).slice(out.length)).sort();
const h = createHash('sha1'); for (const f of files) h.update(f).update(readFileSync(out + f)); const v = h.digest('hex').slice(0, 10);
writeFileSync(out + 'sw.js', `const C='cs2-app-${v}',F=${JSON.stringify(['./', ...files])};
addEventListener('install',(e)=>e.waitUntil(caches.open(C).then((c)=>c.addAll(F.map((f)=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',(e)=>e.waitUntil(caches.keys().then((k)=>Promise.all(k.filter((x)=>x.startsWith('cs2-app-')&&x!==C).map((x)=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',(e)=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
 if(r.mode==='navigate'){e.respondWith(Promise.race([fetch(r).then((x)=>x.ok?x:Promise.reject()),new Promise((_,n)=>setTimeout(n,2500))]).catch(()=>caches.match('./',{cacheName:C}).then((x)=>x||fetch(r))));return;}
 e.respondWith(caches.match(r,{ignoreSearch:true}).then((x)=>x||fetch(r)));});
`); console.log('sw.js', v, files.length, 'Dateien');
