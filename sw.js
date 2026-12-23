const C='sl-v156';
// Grosse Bibliotheken liegen in einem eigenen Speicher, der bei Updates bleibt.
// Nur erhöhen, wenn sich eine Datei in lib/ oder fonts/ ändert.
const LIB='sl-lib-1';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon-32.png','logo-96.png','rechtliches.html','schweiz.js','miete.js','briefe-vorlagen.js','briefe-pdf.js','briefe.js'];
const LIBFILES=['fonts/fonts.css','fonts/pjs-latin.woff2','fonts/pjs-latin-ext.woff2','lib/jsQR.js','lib/qrcode.js','lib/supabase.js','lib/pdf.min.js','lib/pdf.worker.min.js','lib/plz.json'];
// Texterkennung (lib/ocr/, rund 14 MB) lädt die App nach dem Start im Hintergrund (ocrPre) oder beim ersten Scannen und behält sie dann hier.
const isLib=u=>u.origin===location.origin&&/\/(lib|fonts)\//.test(u.pathname);
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 await caches.open(C).then(c=>c.addAll(FILES));
 const lc=await caches.open(LIB);
 await Promise.all(LIBFILES.map(async f=>{if(await lc.match(f))return;
  const old=await caches.match(f,{ignoreSearch:true});if(old){await lc.put(f,old);return}
  await lc.add(f)}));
 await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const lc=await caches.open(LIB);
 for(const k of await caches.keys()){if(k===C||k===LIB)continue;
  if(k.startsWith('sl-v')){const oc=await caches.open(k);for(const r of await oc.keys()){if(isLib(new URL(r.url))&&!(await lc.match(r))){const x=await oc.match(r);if(x)await lc.put(r,x)}}}
  await caches.delete(k)}
 /* altes Sprachmodell (rund 100 MB) vom Gerät entfernen */
 for(const r of await lc.keys())if(/\/lib\/whisper\//.test(r.url))await lc.delete(r);
 await self.clients.claim()})())});
/* Seiten mit COOP/COEP ausliefern: damit darf die Spracherkennung mehrere Prozessorkerne nutzen (schneller) */
const coi=r=>{if(!r||r.status===0||r.type==='opaque')return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 if(e.request.mode==='navigate'&&u.origin===location.origin){e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return coi(r)}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>coi(r||null)||caches.match('index.html').then(coi))));return}
 if(isLib(u)){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok){const cp=n.clone();caches.open(LIB).then(c=>c.put(e.request,cp))}return n})).then(r=>/\.m?js$/.test(u.pathname)?coi(r):r));return}
 /* eigene Seiten am Browser-Zwischenspeicher vorbei holen, damit neue Versionen sofort ankommen */
 e.respondWith((u.origin===location.origin?fetch(u.href,{cache:'no-cache'}):fetch(e.request)).then(r=>{if(r.ok&&u.origin===location.origin){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();const go=(e.notification.data&&e.notification.data.go)||'';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{if(l.length){if(go)l[0].postMessage({go});return l[0].focus()}return self.clients.openWindow('./'+(go?'#go='+encodeURIComponent(go):''))}))});
self.addEventListener('push',e=>{e.waitUntil((async()=>{let due=[];const now=Date.now();
 try{const db=await new Promise((ok,no)=>{const r=indexedDB.open('swissliving',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 /* Gezeigte Erinnerungen merken (sh), sonst käme der Bericht von gestern nochmals */
 due=await new Promise(ok=>{const st=db.transaction('files','readwrite').objectStore('files'),g=st.get('__reminders');g.onerror=()=>ok([]);g.onsuccess=()=>{const L=g.result||[],T=new Date(now),
  heute=T.getFullYear()+'-'+String(T.getMonth()+1).padStart(2,'0')+'-'+String(T.getDate()).padStart(2,'0'),
  A=L.filter(r=>r.at<=now+15*60e3&&r.at>now-36*36e5&&(!r.day||r.day===heute));
  let N=A.filter(r=>!r.sh);if(!N.length)N=A.filter(r=>r.sh>now-20*60e3);
  if(N.length){N.forEach(r=>{r.sh=r.sh||now});try{st.put(L,'__reminders')}catch(x){}}ok(N)}})}catch(x){}
 let title='Organisierd',body='Du hast eine Erinnerung. Tippe, um sie anzusehen.';
 const tag=due.find(r=>r.day);
 if(tag){title=tag.title;body=[...due.filter(r=>r!==tag).map(r=>r.title),tag.body].join('\n')}else if(due.length===1){title=due[0].title;body=due[0].body}else if(due.length>1){title=due.length+' Erinnerungen';body=due.map(r=>r.title).slice(0,4).join('\n')}
 const gos=[...new Set(due.map(r=>r.go).filter(Boolean))],go=gos.length===1?gos[0]:'h';
 await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'sl-'+Math.floor(now/6e5),data:{go}})})())});
