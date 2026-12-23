// Test «Dein Tag»: node tests/tag.mjs (vorher im Repo-Ordner: python3 -m http.server 8765). SHOTS=/ordner speichert Bilder
let pw;try{pw=await import('playwright')}catch(e){pw=await import('/opt/node22/lib/node_modules/playwright/index.mjs')}
const URL_=process.env.APP_URL||'http://localhost:8765/',SH=process.env.SHOTS,errs=[],ok=(c,t)=>{if(!c)errs.push(t)};
const b=await pw.chromium.launch();
const BILLS=[{id:'r1',who:'Muster Energie',what:'Strom',cat:'Energie',amt:120,due:'2026-12-29',real:true},{id:'r2',who:'Beispiel AG',what:'X',cat:'Sonstiges',amt:55,due:'2027-02-10',real:true}];
const CUST=[{id:'c1',t:'Zahnarzt',d:'2026-12-28',zt:'14:00',ort:'Bahnhofstrasse 5, Aarau',cat:'Eigene',rem:0,rep:''},{id:'c2',t:'Training',d:'2026-12-29',zt:'18:00',cat:'Eigene',rem:0,rep:'w'},{id:'c3',t:'Geheim',d:'2026-12-30',cat:'Eigene',rem:-1,rep:''}];
const start=async(st={},{at='2026-12-28T07:00:00+01:00',ui='',nat=0,w=390,csp=0}={})=>{const cx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:2,timezoneId:'Europe/Zurich',locale:'de-CH',serviceWorkers:'block',bypassCSP:!!csp});const p=await cx.newPage();
 p.on('pageerror',e=>errs.push('JS: '+e.message));p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))errs.push('CSP: '+m.text().slice(0,200))});
 await p.clock.setFixedTime(new Date(at));await p.route('https://*.supabase.co/**',r=>r.abort());
 if(nat)await p.addInitScript(()=>{window.__ln=[];const leer=()=>new Proxy({},{get:(o,k)=>k==='then'?undefined:k==='addListener'?()=>({remove(){}}):async()=>({})});
  const P={LocalNotifications:{addListener:()=>({remove(){}}),checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),getPending:async()=>({notifications:[]}),cancel:async()=>{},checkExactNotificationSetting:async()=>({exact_alarm:'granted'}),schedule:async o=>{window.__ln=o.notifications}}};
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:new Proxy(P,{get:(o,k)=>o[k]||(o[k]=leer())})}});
 await p.goto(URL_);await p.evaluate(([st,ui])=>{localStorage.clear();localStorage.setItem('sl-auth-mode','guest');if(ui)localStorage.setItem('sl-ui',ui);localStorage.setItem('swissliving-proto-v1',JSON.stringify({v:1,onb:{kanton:'Aargau',wohnen:'Miete',auto:false,familie:'Paar'},bills:[],done:{},tab:'home',bf:'offen',ff:'Alle',step:0,draft:{},name:'Test',vtip:1,sugInit:1,sugOk:{f3a:1},iosHint:1,...st}))},[st,ui]);
 await p.reload();await p.waitForTimeout(700);return p};
const plan=p=>p.evaluate(()=>pushPlan().map(x=>({...x,at:new Date(x.at).toLocaleString('sv-SE').slice(0,16)})));
const shot=async(p,n)=>{if(SH)await p.screenshot({path:SH+'/'+n+'.png',fullPage:false})};
const txt=p=>p.evaluate(()=>document.getElementById('app').innerText);
/* Heute: Reihenfolge und Hinweise */
let p=await start({bills:BILLS,custom:CUST,push:{on:true}}),T=await txt(p);await shot(p,'heute');
{const o=['Guten Morgen Test','Heute steht eine Sache an.','Heute\n','Bald','Gut zu wissen','Am Freitag ist Neujahr','Abstimmung am 28. Februar','\nSpäter\n'].map(x=>x[0]==='\n'?T.lastIndexOf(x):T.indexOf(x));ok(o.every(x=>x>=0)&&o.slice(3).every((x,i,a)=>!i||x>a[i-1]),'Heute: Aufbau '+o)}
ok(T.includes('Zahl einige Tage vorher ein'),'3a-Hinweis fehlt');
await p.click('[data-gz="0"]');await p.waitForTimeout(400);ok((await p.locator('#layer').innerText()).includes('Quelle: Bundesamt für Justiz'),'Quelle fehlt');await shot(p,'hinweis');await p.click('#gz_x');
/* Mitteilung */
let P=await plan(p),d=x=>P.filter(y=>y.at.startsWith(x)),m=d('2026-12-28');
ok(m[0].at.endsWith('07:30')&&m[0].title==='Guten Morgen Test','Zeit oder Titel '+JSON.stringify(m[0]));
for(const x of ['Heute um 14 Uhr: Zahnarzt','Morgen ist eine Rechnung fällig.','In 3 Tagen: Säule 3a einzahlen'])ok(m[0].body.includes(x),'Text fehlt: '+x+' in '+m[0].body);
ok(!/120|Muster/.test(P.filter(x=>x.day).map(x=>x.body).join()),'Betrag oder Name im Bericht');ok(!JSON.stringify(P).includes('Geheim'),'Eintrag ohne Erinnerung gemeldet');
ok(m.some(x=>x.at.endsWith('13:30')&&x.title.startsWith('In 30 Min')),'Termin-Erinnerung fehlt');ok(!P.some(x=>x.at.endsWith('08:00')),'Doppelte 8-Uhr-Erinnerung');
ok(d('2026-12-31')[0].body.includes('Morgen ist Neujahr'),'Neujahr fehlt');ok(!d('2027-01-07').length,'Ruhiger Tag bleibt nicht still');
ok(d('2027-03-27').some(x=>x.body.includes('Am Montag ist Ostermontag')),'Ostermontag: Hinweis am letzten offenen Tag');ok(d('2027-02-18').some(x=>x.body.includes('Abstimmung')),'Abstimmung fehlt');
ok(d('2027-02-11').some(x=>x.body.includes('überfällig')),'Überfällig fehlt');ok(P.some(x=>x.at==='2027-01-05 07:30'&&x.body.includes('um 18 Uhr: Training')),'Serie fehlt');
ok(P.filter(x=>x.day).every((x,i,a)=>!i||x.day!==a[i-1].day),'Zwei Berichte am gleichen Tag');
if(process.env.V)P.slice(0,14).forEach(x=>console.log(x.at,'|',x.title,'|',x.body.replace(/\n/g,' / ')));
/* Einstellungen */
await p.click('#tabs [data-tab="profil"]');await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('s-tag').scrollIntoView());await p.waitForTimeout(150);await shot(p,'einstellen');
await p.fill('#day_t','18:15');await p.dispatchEvent('#day_t','change');P=await plan(p);ok(P.find(x=>x.day).title==='Guten Abend Test'&&P.find(x=>x.day).at.endsWith('18:15'),'Uhrzeit ändern');ok(P.find(x=>x.day==='2026-12-28').body.includes('Morgen um 18 Uhr: Training'),'Abends: morgen fehlt');
await p.click('[data-day="b"]');P=await plan(p);ok(P.some(x=>x.at==='2027-02-07 08:00'&&/Beispiel/.test(x.title))&&!P.some(x=>x.day&&/Rechnung/.test(x.body)),'Rechnungen einzeln');
await p.click('[data-day="m"]');P=await plan(p);ok(d('2027-03-01').some(x=>x.body.includes('Referenzzinssatz')),'Referenzzinssatz');
await p.click('[data-day="on"]');P=await plan(p);ok(!P.some(x=>x.day)&&P.some(x=>x.title==='Morgen: Säule 3a einzahlen'),'Ausschalten: einzelne Erinnerungen');ok(await p.locator('#day_t').count()===0,'Uhrzeit sichtbar trotz aus');
/* Ruhiger Tag, leere App, langer Name auf schmalem Handy, bisheriges Design */
p=await start({custom:[{id:'c9',t:'Coiffeur',d:'2027-02-01',cat:'Eigene',rem:0,rep:''}],push:{on:true}},{at:'2027-01-12T09:00:00+01:00'});T=await txt(p);await shot(p,'ruhig');ok(T.includes('Heute steht nichts an.')&&T.includes('Alles erledigt')&&T.includes('Als Nächstes')&&T.includes('keine Mitteilung'),'Ruhiger Tag');
p=await start({sugOk:{}},{at:'2027-04-20T09:00:00+02:00'});T=await txt(p);ok(T.includes('Schön, dass du da bist')&&T.includes('Noch nichts geplant')&&!T.includes('Alles erledigt'),'Leere App');
p=await start({name:'Maximiliane-Alexandra <img src=x onerror=alert(1)>',bills:BILLS,custom:CUST},{w:320});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=320&&!document.querySelector('.top img')),'320 px oder Code im Namen');
p=await start({bills:BILLS,custom:CUST},{ui:'alt'});T=await txt(p);await shot(p,'alt');ok(T.includes('Gut zu wissen')&&T.includes('Am Freitag ist Neujahr'),'Bisheriges Design');
/* Android-App */
p=await start({bills:BILLS,custom:CUST,push:{on:true}},{nat:1});await p.waitForTimeout(2700);const N=await p.evaluate(()=>__ln);ok(N.length&&N[0].largeBody&&N[0].title==='Guten Morgen Test'&&N[0].extra.go==='h','Android: '+JSON.stringify(N[0]));ok(N.length<=200,'Android: zu viele');
/* Viele Serien: Obergrenze */
p=await start({custom:[...Array(8)].map((_,i)=>({id:'s'+i,t:'Serie '+i,d:'2026-12-28',zt:'1'+i+':00',cat:'Eigene',rem:0,rep:'d'})),push:{on:true}});P=await plan(p);ok(P.length<=280&&P.filter(x=>x.day).length>=20&&P[0].body.includes('weitere'),'Serien: '+P.length+' / '+P.filter(x=>x.day).length);
/* Service Worker: Bericht von heute, nichts doppelt */
p=await start({},{csp:1});const sw=await(await fetch(URL_+'sw.js')).text();
const S=await p.evaluate(async sw=>{const db=await new Promise(r=>{const q=indexedDB.open('swissliving',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>r(q.result)}),st=(m,f)=>new Promise(r=>{const q=f(db.transaction('files',m).objectStore('files'));q.onsuccess=()=>r(q.result)}),idbPut=(k,v)=>st('readwrite',o=>o.put(v,k)),idbGet=k=>st('readonly',o=>o.get(k));const H={},out=[];const self_={addEventListener:(n,f)=>H[n]=f,registration:{showNotification:async(t,o)=>out.push([t,o.body])},clients:{}};new Function('self','caches',sw)(self_,{});
 const now=Date.now(),tag=(n)=>{const x=new Date(now+n*864e5);return x.toLocaleDateString('sv-SE')};
 await idbPut('__reminders',[{at:now-864e5,title:'Alt',body:'gestern',go:'h',day:tag(-1)},{at:now-6e4,title:'Guten Morgen',body:'Heute: A',go:'h',day:tag(0)},{at:now-5e4,title:'In 30 Min.: B',body:'',go:'f:1'}]);
 const push=()=>new Promise(r=>H.push({waitUntil:x=>x.then(r)}));await push();await push();const L=await idbGet('__reminders');L.push({at:now-1e3,title:'Neu',body:'neu',go:'f:2'});await idbPut('__reminders',L);await push();return out},sw);
ok(S[0][0]==='Guten Morgen'&&S[0][1]==='In 30 Min.: B\nHeute: A'&&S[1][1]===S[0][1]&&S[2][0]==='Neu','Service Worker: '+JSON.stringify(S));
await b.close();if(errs.length){console.log('FEHLER:\n'+errs.join('\n'));process.exit(1)}else console.log('OK');
