/* Der Classroom ist nach ../classroom/ umgezogen: dieser Service Worker entfernt sich selbst. */
addEventListener('install',()=>skipWaiting());
addEventListener('activate',(e)=>e.waitUntil(registration.unregister().then(()=>clients.matchAll({type:'window'})).then((l)=>Promise.all(l.map((c)=>c.navigate(c.url).catch(()=>{}))))));
