// Schnelltest: node tests/smoke.mjs (vorher im Repo-Ordner: python3 -m http.server 8765)
let pw;try{pw=await import('playwright')}catch(e){pw=await import('/opt/node22/lib/node_modules/playwright/index.mjs')}
const URL_=process.env.APP_URL||'http://localhost:8765/';
const b=await pw.chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[];p.on('pageerror',e=>errs.push('JS: '+e.message));
p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))errs.push('CSP: '+m.text().slice(0,200))});
await p.route('https://*.supabase.co/**',r=>r.abort());
await p.goto(URL_);
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('sl-auth-mode','guest');localStorage.setItem('swissliving-proto-v1',JSON.stringify({v:1,onb:{kanton:'Zürich',wohnen:'Miete',auto:true,familie:'Paar'},bills:[],done:{},tab:'home',bf:'offen',ff:'Alle',step:0,draft:{},name:'Test'}))});
await p.reload();await p.waitForTimeout(800);
// Beide Designs durchklicken: neu (Standard) und bisher (Einstellungen)
for(const ui of ['','alt']){
await p.evaluate(u=>{u?localStorage.setItem('sl-ui',u):localStorage.removeItem('sl-ui')},ui);await p.reload();await p.waitForTimeout(800);
const T=await p.$$eval("#tabs [data-tab]",x=>x.map(e=>e.dataset.tab).filter(t=>t!=="scan"&&t!=="plus"));if(T.length<3)errs.push("Tabs fehlen");
if(T.includes('profil')!==!ui)errs.push('Falsches Design bei sl-ui='+(ui||'leer'));
for(const t of T){await p.click(`#tabs [data-tab="${t}"]`);await p.waitForTimeout(400)}
// «Dokumente» zeigt immer zuerst die Ordnerwahl
const imOrdner=()=>p.locator('#fback').count(),auf=async()=>{await p.locator('[data-fold]').first().click();await p.waitForTimeout(150);if(!await imOrdner())errs.push('Ordner geht nicht auf')};
await p.click('#tabs [data-tab="bills"]');
for(const weg of [['[data-bf="docs"]'],['[data-bf="offen"]','[data-bf="docs"]'],['#tabs [data-tab="home"]','#tabs [data-tab="bills"]']]){await p.click('[data-bf="docs"]');await auf();for(const w of weg){await p.click(w);await p.waitForTimeout(150)}if(await imOrdner()||!await p.locator('[data-fold]').count())errs.push('Keine Ordnerwahl nach '+weg.join(' › '))}}
await p.evaluate(()=>{localStorage.removeItem('sl-auth-mode')});await p.reload();await p.waitForTimeout(800);
const auth=await p.$('#af');if(!auth)errs.push('Login-Seite fehlt');
const p2=await b.newPage();p2.on('pageerror',e=>errs.push('JS rechtliches: '+e.message));await p2.goto(URL_+'rechtliches.html');
await b.close();
if(errs.length){console.log('FEHLER:\n'+errs.join('\n'));process.exit(1)}else console.log('OK');
