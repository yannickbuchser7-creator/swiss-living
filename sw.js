const C='sl-v24';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','rechtliches.html','fonts/fonts.css','fonts/pjs-latin.woff2','fonts/pjs-latin-ext.woff2','lib/jsQR.js','lib/qrcode.js','lib/supabase.js','lib/pdf.min.js','lib/pdf.worker.min.js',
'lib/ocr/tesseract.min.js','lib/ocr/worker.min.js','lib/ocr/deu.traineddata.gz','lib/ocr/fra.traineddata.gz',
'lib/ocr/tesseract-core-lstm.wasm.js','lib/ocr/tesseract-core-simd-lstm.wasm.js','lib/ocr/tesseract-core-relaxedsimd-lstm.wasm.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 const big=u.origin===location.origin&&u.pathname.includes('/lib/');
 if(big){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp))}return n})));return}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.origin===location.origin){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')))});
self.addEventListener('push',e=>{e.waitUntil((async()=>{let L=[];
 try{const db=await new Promise((ok,no)=>{const r=indexedDB.open('swissliving',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 L=await new Promise(ok=>{const g=db.transaction('files').objectStore('files').get('__reminders');g.onsuccess=()=>ok(g.result||[]);g.onerror=()=>ok([])})}catch(x){}
 const now=Date.now(),due=L.filter(r=>r.at<=now+15*60e3&&r.at>now-36*36e5);
 let title='Swiss Living',body='Du hast eine Erinnerung. Tippe, um sie anzusehen.';
 if(due.length===1){title=due[0].title;body=due[0].body}else if(due.length>1){title=due.length+' Erinnerungen';body=due.map(r=>r.title).slice(0,4).join('\n')}
 await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'sl-'+Math.floor(now/6e5)})})())});
