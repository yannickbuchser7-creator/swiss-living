const C='sl-v12';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','lib/jsQR.js','lib/qrcode.js','lib/supabase.js','lib/pdf.min.js','lib/pdf.worker.min.js',
'lib/ocr/tesseract.min.js','lib/ocr/worker.min.js','lib/ocr/deu.traineddata.gz','lib/ocr/fra.traineddata.gz',
'lib/ocr/tesseract-core-lstm.wasm.js','lib/ocr/tesseract-core-simd-lstm.wasm.js','lib/ocr/tesseract-core-relaxedsimd-lstm.wasm.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 const big=u.origin===location.origin&&u.pathname.includes('/lib/');
 if(big){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const cp=n.clone();caches.open(C).then(c=>c.put(e.request,cp))}return n})));return}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.origin===location.origin){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():self.clients.openWindow('./')))});
