// Test Miet-Check: node tests/miete.mjs (vorher im Repo-Ordner: python3 -m http.server 8765). SHOTS=/ordner speichert Bilder. Nur erfundene Daten.
let pw;try{pw=await import('playwright')}catch(e){pw=await import('/opt/node22/lib/node_modules/playwright/index.mjs')}
const URL_=process.env.APP_URL||'http://localhost:8765/',SH=process.env.SHOTS,errs=[],ok=(c,t)=>{if(!c)errs.push(t)};
const b=await pw.chromium.launch();
const ME={vor:'Anna',nach:'Beispiel',str:'Musterstrasse 12',plz:'8000',ort:'Zürich'};
const start=async(st={},{at='2026-12-23T10:00:00+01:00',ui='',nat=0,w=390,wohnen='Miete',zins=null}={})=>{const cx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:SH?2:1,timezoneId:'Europe/Zurich',locale:'de-CH',serviceWorkers:'block'}),p=await cx.newPage();
 p.on('pageerror',e=>errs.push('JS: '+e.message));p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))errs.push('CSP: '+m.text().slice(0,200))});
 await p.clock.install({time:new Date(at)});await p.clock.resume();await p.route('https://*.supabase.co/**',r=>r.abort());
 /* künftige Zinssenkung nachstellen */if(zins)await p.route('**/miete.js',async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace("['2025-09-02',1.25]]","['2025-09-02',1.25],"+JSON.stringify(zins)+"]").replace("STAND='2026-12-01'","STAND='2027-03-01'")})});
 if(nat)await p.addInitScript(()=>{const leer=()=>new Proxy({},{get:(o,k)=>k==='then'?undefined:k==='addListener'?()=>({remove(){}}):async()=>({})});window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:new Proxy({},{get:(o,k)=>o[k]||(o[k]=leer())})}});
 await p.goto(URL_);await p.evaluate(([st,ui,wohnen])=>{localStorage.clear();localStorage.setItem('sl-auth-mode','guest');if(ui)localStorage.setItem('sl-ui',ui);localStorage.setItem('swissliving-proto-v1',JSON.stringify({v:1,onb:{kanton:'Zürich',wohnen,auto:false,familie:'Single'},bills:[],done:{},tab:'home',bf:'offen',ff:'Alle',step:0,draft:{},name:'Anna',vtip:1,sugInit:1,sugOk:{},...st}))},[st,ui,wohnen]);
 await p.reload();await p.waitForTimeout(700);return p};
const txt=p=>p.evaluate(()=>document.getElementById('app').innerText),lay=p=>p.locator('#layer').innerText(),get=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('swissliving-proto-v1')));
const tap=async(p,s)=>{await p.locator(s).first().click();await p.waitForTimeout(200)},shot=async(p,n)=>{if(SH){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(t=>t.remove()));await p.waitForTimeout(500);await p.screenshot({path:SH+'/'+n+'.png'})}};
const over=async(p,n)=>ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n+': zu breit');
const setz=async(p,x)=>{await p.evaluate(x=>{const k='swissliving-proto-v1',s=JSON.parse(localStorage.getItem(k)),{rem,...y}=x;Object.assign(s,y);if(rem)s.letters[0].rem=rem;localStorage.setItem(k,JSON.stringify(s))},x);await p.reload();await p.waitForTimeout(600)};
const ONB='JSON.parse(localStorage.getItem("swissliving-proto-v1")).onb';
const row=p=>p.locator('[data-gz]',{hasText:'Zahlst du zu viel Miete'});
/* Rechnung, von Hand nachgerechnet */
let p=await start();
const C=await p.evaluate(()=>{const c=MietRechnung.calc,x=(...a)=>{const r=c(...a);return [r.st,r.zins,r.teu,r.p,r.neu]};return {a:x(2000,'2024-01-15',1.75),b:x(2000,'2018-05-01',1.5),c:x(2000,'2026-01-10',1.25),d:x(2000,'2005-01-01',3.5),e:x(2000,'2025-04-10',1.5),s:['2008-09-09','2008-09-10','2017-06-01','2017-06-02','2023-12-01','2023-12-02','2026-12-23'].map(MietRechnung.satzAm),n:MietRechnung._idx().NEUM,w:[1,2,3,4].map(n=>c(2000,'2024-01-15',1.25+n*.25).zins)}});
ok(C.a.join()==='ja,5.66,0.84,4.82,1903.6','2024, 1,75 %: '+C.a);ok(C.b[0]==='null','2018, 1,5 %: Teuerung hebt auf '+C.b);ok(C.c[0]==='ok','aktuell '+C.c);ok(C.d[0]==='alt','vor 2008 '+C.d);ok(C.e[0]==='ja'&&C.e[1]===2.91,'2025 '+C.e);
ok(C.s.join()==='0,3.5,1.75,1.5,1.5,1.75,1.25','Sätze '+C.s);ok(C.n==='2026-11','Index '+C.n);ok(C.w.join()==='2.91,5.66,8.26,10.71','Tabelle '+C.w);
/* Weg ab Heute */
await shot(p,'1-heute');ok(await row(p).count()===1,'Hinweis auf Heute fehlt');await row(p).click();await p.waitForTimeout(250);ok((await txt(p)).includes('Mietvertrag zur Hand'),'Seite öffnet nicht');
await tap(p,'#mc_ok');ok(await p.locator('#mc_n').count()===1,'Leer geprüft');
await p.fill('#mc_n','2000');await p.fill('#mc_d','2024-01-15');await p.waitForTimeout(100);ok(/Steht in deinem Vertrag 1,75 %/.test(await txt(p)),'Frage nach dem Zinssatz fehlt');await over(p,'Formular');await p.evaluate(()=>document.activeElement.blur());await shot(p,'2-angaben');
/* ohne Antwort geht es nicht weiter */
await tap(p,'#mc_ok');ok(/Bitte zuerst beantworten/.test(await txt(p))&&!(await get(p)).miete,'Ohne Vergleich geprüft');await shot(p,'2b-gesperrt');
await tap(p,'[data-mz="nein"]');await p.selectOption('#mc_s','2');await p.waitForTimeout(100);ok(/Zinssatz 2,0 %/.test(await txt(p)),'Anderer Satz');await p.fill('#mc_d','2024-01-16');await p.waitForTimeout(100);ok(/Steht in deinem Vertrag 1,75 %/.test(await txt(p)),'Neues Datum fragt nicht neu');await p.fill('#mc_d','2024-01-15');
await tap(p,'[data-mz="frei"]');await tap(p,'#mc_ok');ok(/Zinssatz noch nicht verglichen/.test(await txt(p)),'Hinweis bei «weiss nicht» fehlt');await over(p,'Nicht verglichen');await shot(p,'3b-nicht-verglichen');await tap(p,'#mc_v');await tap(p,'[data-mz="ja"]');await shot(p,'2c-verglichen');
await tap(p,'#mc_ok');ok(!/noch nicht verglichen/.test(await txt(p)),'Hinweis bleibt nach Vergleich');let T=await txt(p);ok(/bis zu CHF 96/.test(T)&&/CHF 1'160 im Jahr/.test(T),'Ergebnis: '+T.slice(0,300));await over(p,'Ergebnis');await shot(p,'3-ergebnis');
await tap(p,'summary');T=await txt(p);ok(/− CHF 113\.20/.test(T)&&/\+ CHF 16\.80/.test(T)&&/CHF 1'903\.60/.test(T),'Rechnung: '+T);ok(await p.evaluate(()=>[...document.querySelectorAll('details b')].every(b=>b.getBoundingClientRect().right<=b.closest('details').getBoundingClientRect().right-10)),'Betrag ragt aus der Karte');await shot(p,'4-rechnung');
await tap(p,'#mc_e');ok(await p.inputValue('#mc_n')==='2000','Angaben weg');await p.goBack();await p.waitForTimeout(200);ok(await p.locator('#mc_b').count()===1,'Zurück falsch');
/* Brief */
await p.evaluate(me=>{const k='swissliving-proto-v1',s=JSON.parse(localStorage.getItem(k));s.me=me;localStorage.setItem(k,JSON.stringify(s))},ME);await p.reload();await p.waitForTimeout(600);await tap(p,'#mc_b');T=await txt(p);ok(/aus dem Miet-Check/.test(T)&&/CHF 2'000\.00/.test(T)&&/1,75 %/.test(T),'Brief: Angaben fehlen '+T);
for(const [k,v] of Object.entries({name:'Muster Verwaltung AG',str:'Teststrasse 1',plz:'3000',ort:'Bern'}))await p.fill('#bf_t'+k,v);await tap(p,'#bf_next');T=await txt(p);
for(const x of ['Art. 270a OR','CHF 2\'000.00 beruht auf einem Referenzzinssatz von 1,75 %','Senkung total: 4,82 %','Neuer Nettomietzins: CHF 1\'903.60'])ok(T.includes(x),'Brieftext fehlt: '+x);await shot(p,'5-brief');
for(const t of 'fbn'){await tap(p,`[data-ton="${t}"]`);ok(!/undefined|NaN|\{\w+\}|fehlt\]|\|/.test(await txt(p)),'Platzhalter offen '+t)}
await tap(p,'#bf_go');T=await txt(p);ok(T.includes('BRIEF NÖTIG')&&!await p.locator('[data-mo]').count(),'E-Mail darf nicht gehen');await p.locator('#bf_ok').check();await tap(p,'#bf_pa');T=await txt(p);ok(/Eingeschrieben senden/.test(T)&&/Quittung/.test(T)&&/So sendest du den Brief/.test(T),'Anleitung');
await tap(p,'#bf_done');ok(await p.locator('[name=sr][value="30"]').isChecked(),'Nicht 30 Tage');await tap(p,'#sr_ok');await p.waitForTimeout(900);let s=await get(p),L=s.letters[0];ok(L.rem==='2027-01-22'&&L.sfr==='2027-02-21','Fristen '+L.rem+' '+L.sfr);ok(/Letzter Tag für die Schlichtungsbehörde/.test(await txt(p)),'Verlauf');await over(p,'Verlauf');
ok(await p.evaluate(`fristen(${ONB}).some(f=>f.id.startsWith('bz_')&&f.d==='2027-02-21')`),'Frist fehlt');
/* Prüfseite zeigt danach den Brief, Übersicht zeigt den Miet-Check */
await setz(p,{tab:'bills',bf:'briefe'});ok(/Bis zu CHF 96 weniger/.test(await txt(p)),'Zeile bei Briefe');await shot(p,'6-briefe');await tap(p,'[data-mc]');ok(/Zu deinem Brief/.test(await txt(p)),'Brief nicht verknüpft');
/* nach 30 Tagen: keine Antwort, dann abgelehnt */
p=await start({...s,tab:'home'},{at:'2027-01-22T09:00:00+01:00'});await tap(p,'[data-fk]');T=await lay(p);ok(/21\. Februar 2027/.test(T)&&/Schlichtungsbehörde finden/.test(T),'Keine Antwort: '+T);await shot(p,'7-keine-antwort');await tap(p,'#nf_w');ok((await get(p)).letters[0].rem==='2027-01-29','7 Tage');
await setz(p,{rem:'2027-01-22'});await tap(p,'[data-fj]');await p.locator('[name=an][value="Abgelehnt"]').check();await tap(p,'#an_ok');ok(/Nicht einverstanden/.test(await lay(p)),'Ablehnung');await p.fill('#ns_d','2027-01-20');await tap(p,'#ns_ok');L=(await get(p)).letters[0];ok(L.sfr==='2027-02-19'&&L.st==='antwort','Frist nach Ablehnung '+L.sfr);
await p.evaluate(`fristView(fristen(${ONB}).find(f=>f.id.startsWith('bz_')).id)`);await p.waitForTimeout(200);ok(/Schlichtungsbehörde finden/.test(await txt(p)),'Frist öffnet Brief nicht');
await p.reload();await p.waitForTimeout(500);ok((await get(p)).letters.length===1,'Brief nach Neustart weg');
/* übrige Ergebnisse */
for(const [d,z,x] of [['2018-05-01',1.5,'lohnt es sich nicht'],['2026-01-10',1.25,'auf dem neusten Stand'],['2005-01-01',0,'nicht rechnen']]){p=await start({miete:{netto:1500,dat:d,satz:z,z:1.25},tab:'miete'},{w:320});T=await txt(p);ok(T.includes(x)&&!await p.locator('#mc_b').count(),x+': '+T);await over(p,x)}
/* Zinssatz sinkt später: die App meldet es von selbst */
const M={miete:{netto:2000,dat:'2026-01-10',satz:1.25,z:1.25}};
p=await start(M,{at:'2027-03-03T09:00:00+01:00',zins:['2027-03-02',1]});T=await txt(p);ok(/Zinssatz für Mieten ist gesunken/.test(T),'Senkung nicht gemeldet '+T);await shot(p,'8-gesunken');await tap(p,'[data-gz="0"]');ok(/Du könntest pro Monat/.test(await txt(p)),'Senkung öffnet nicht');
p=await start({...M,push:{on:true}});ok(await p.evaluate(()=>pushPlan().some(x=>x.day==='2027-03-02'&&/ob deine Miete sinken kann/.test(x.body))),'Mitteilung fehlt');ok(!/gesunken/.test(await txt(p)),'Falscher Alarm');
p=await start({...M,tab:'miete'},{at:'2027-03-03T09:00:00+01:00'});ok(/vielleicht noch nicht drin/.test(await txt(p)),'Hinweis auf alten Stand fehlt');
/* wer nicht mietet, wer nicht will, bisheriges Design, Android */
p=await start({},{wohnen:'Eigentum'});ok(!await row(p).count(),'Hinweis bei Eigentum');
p=await start();await row(p).click();await tap(p,'#mc_x');ok(!await row(p).count(),'Hinweis bleibt nach «Brauche ich nicht»');
p=await start({},{ui:'alt'});ok(await row(p).count()===1,'Bisheriges Design');await row(p).click();ok(await p.locator('#mc_n').count()===1,'Bisheriges Design öffnet nicht');
p=await start({...M,tab:'miete'},{nat:1});ok(/neusten Stand/.test(await txt(p)),'Android');
await b.close();if(errs.length){console.log('FEHLER:\n'+errs.join('\n'));process.exit(1)}else console.log('OK');
