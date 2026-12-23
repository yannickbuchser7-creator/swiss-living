// Test der Briefe: node tests/briefe.mjs (vorher im Repo-Ordner: python3 -m http.server 8765)
// Nur erfundene Daten. mailto wird abgefangen, es öffnet sich nie eine Mail-App und es wird nie etwas gesendet.
let pw;try{pw=await import('playwright')}catch(e){pw=await import('/opt/node22/lib/node_modules/playwright/index.mjs')}
const URL_=process.env.APP_URL||'http://localhost:8765/',SHOT=process.env.SHOTS||'',UI=process.env.UI||'',DARK=!!process.env.DARK;
const errs=[],ok=(c,m)=>{if(!c)errs.push(m)};
const b=await pw.chromium.launch(),cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:SHOT?2:1,acceptDownloads:true,colorScheme:DARK?'dark':'light',locale:'de-CH'}),p=await cx.newPage();
p.on('pageerror',e=>errs.push('JS: '+e.message));p.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))errs.push('CSP: '+m.text().slice(0,200))});
await cx.route('https://*.supabase.co/**',r=>r.abort());
/* fester Tag, damit die Termine immer gleich sind */
await p.clock.install({time:new Date('2026-12-23T10:00:00+01:00')});await p.clock.resume();
await p.addInitScript(()=>{window.__mail=[];document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="mailto:"]');if(a){e.preventDefault();window.__mail.push(a.href)}},true);window.__print=0;window.print=()=>{window.__print++;window.dispatchEvent(new Event('afterprint'))};
 /* Zugriff auf die inneren Funktionen nur im Test */let f0;Object.defineProperty(window,'Briefe',{configurable:true,set(f){f0=A=>{const r=f(A);window.__brf=r._test;return r}},get(){return f0}})});
const SPC=['SPC','0200','1','CH4431999123000889012','S','Muster Energie AG','Werkstrasse','5','8004','Zürich','CH','','','','','','','','240.00','CHF','S','Anna Beispiel','Musterstrasse','12','8000','Zürich','CH','QRR','210000000003139471430009017','Strom','EPD','//S1/10/R-7788/11/261201'].join('\n');
const seed=x=>p.evaluate(([x,ui])=>{localStorage.clear();localStorage.setItem('sl-auth-mode','guest');if(ui)localStorage.setItem('sl-ui',ui);localStorage.setItem('swissliving-proto-v1',JSON.stringify({v:1,onb:{kanton:'Zürich',wohnen:'Miete',auto:true,familie:'Paar'},bills:[],done:{},tab:'home',bf:'offen',ff:'Alle',step:0,draft:{},name:'Anna',vtip:1,iosHint:1,...x}))},[x,UI]);
const ME={vor:'Anna',nach:'Beispiel',str:'Musterstrasse 12',plz:'8000',ort:'Zürich',mail:'anna@example.com',tel:'079 000 00 00',mit:[{id:'p1',n:'Ben Beispiel',kind:0},{id:'p2',n:'Lea Beispiel',kind:1}]};
const BILL={id:'b1',who:'Muster Energie AG',what:'Strom',cat:'Energie',amt:240,due:'2027-01-15',iban:'CH44 3199 9123 0008 8901 2',qrRaw:SPC};
const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('swissliving-proto-v1')));
const set=(k,v)=>p.evaluate(([k,v])=>{const e=document.getElementById(k);if(!e)throw new Error('Feld fehlt: '+k);if(e.type==='checkbox'){e.checked=v}else e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[k,v]).then(()=>p.waitForTimeout(30));
const tap=async s=>{await p.locator(s).first().click();await p.waitForTimeout(120)};
const txt=()=>p.locator('#app').innerText(),shot=async n=>{if(SHOT){await p.evaluate(()=>document.querySelectorAll('.toast').forEach(t=>t.remove()));await p.waitForTimeout(450);await p.screenshot({path:`${SHOT}/${n}.png`})}};
const over=async n=>{const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(w<=0,n+': Seite '+w+' px zu breit')};
const to=async o=>{for(const k in o)await set('bf_t'+k,o[k])};
const FIRMA={name:'Muster Firma AG',str:'Teststrasse 1',plz:'3000',ort:'Bern',mail:'info@example.org'};
async function open(id){await p.evaluate(()=>window.scrollTo(0,0));await tap('#tabs [data-tab="bills"]');await tap('[data-bf="briefe"]');await tap('#bf_new');await tap(`[data-bt="${id}"]`);await over(id+' Angaben')}

await p.goto(URL_);
/* ---------- 1. Ganzer Weg ab Rechnung, ohne Profil ---------- */
await seed({bills:[BILL]});await p.reload();await p.waitForTimeout(700);
await tap('#tabs [data-tab="bills"]');await tap('[data-bill="b1"]');await tap('#b_brf');await tap('[data-pk="rechnung"]');
ok(/Muster Energie AG/.test(await txt())&&/CHF 240\.00/.test(await txt())&&/1\. Dezember 2026/.test(await txt()),'Rechnung: Angaben nicht übernommen');
await tap('#bf_me');ok(await p.locator('#me_g').count(),'Adresse aus QR-Rechnung nicht vorgeschlagen');await tap('#me_g');ok(await p.inputValue('#me_nach')==='Beispiel','Name nicht eingesetzt');await set('me_mail','anna@example.com');
await tap('#me_sig');const sb=await p.locator('#sg_c').boundingBox();await p.mouse.move(sb.x+40,sb.y+120);await p.mouse.down();for(let i=0;i<30;i++)await p.mouse.move(sb.x+40+i*8,sb.y+110+Math.sin(i/2)*40);await p.mouse.up();await tap('#sg_ok');
ok((await st()).me.sig.startsWith('data:image/jpeg'),'Unterschrift nicht gespeichert');await tap('#me_ok');
await set('bf_grund','Der Betrag ist höher als vereinbart.');await set('bf_gtext','Vereinbart waren CHF 180.');await tap('#bf_next');
let T=await txt();ok(/Der Betrag ist höher als vereinbart\. Vereinbart waren CHF 180\./.test(T),'Rechnung: Text falsch');await tap('[data-ton="b"]');ok(/nicht einverstanden/.test(await txt()),'Ton wechselt nicht');await tap('[data-ton="n"]');
await tap('#bf_go');ok(await p.locator('#bf_lock').count()&&!await p.locator('#bf_send').count(),'Ohne E-Mail-Adresse nicht gesperrt');
await tap('#bf_fix');await set('bf_tmail','rechnung@example.org');await tap('#bf_next');await tap('#bf_go');await p.waitForTimeout(500);ok(await p.locator('#bf_pv canvas').count()===1,'Vorschau fehlt');await over('Kontrolle');
await tap('#bf_send');ok((await p.evaluate(()=>__mail.length))===0,'Ohne Haken geöffnet');
await p.locator('#bf_ok').check();await tap('#bf_send');
let M=await p.evaluate(()=>__mail);ok(M.length===1,'Mail-App nicht geöffnet');let u=new URL(M[0]);ok(u.pathname==='rechnung@example.org'&&/R-7788/.test(u.searchParams.get('subject'))&&/Freundliche Grüsse\r\n\r\nAnna Beispiel/.test(u.searchParams.get('body')),'mailto falsch: '+M[0].slice(0,200));
ok(/Hast du gesendet/.test(await txt()),'Frage nach dem Senden fehlt');ok((await st()).letters[0].st==='offen','Darf nicht als gesendet gelten');await shot('ask');
await tap('#bf_y');await tap('#sr_ok');await p.waitForTimeout(600);let s=await st();ok(s.letters[0].st==='gesendet'&&s.letters[0].rem&&s.files.length===1,'Kopie oder Erinnerung fehlt');
ok(/Kopie abgelegt/.test(await txt()),'Verlauf fehlt');await over('Verlauf');
/* doppelt senden */
await p.waitForTimeout(1600);/* Sperre gegen Doppeltipp ablaufen lassen */await tap('#bf_ag');await p.locator('#bf_ok').check();await tap('#bf_send');ok(/Nochmals senden/.test(await p.locator('#layer').innerText()),'Keine Warnung bei doppeltem Senden');await tap('#layer #no');ok((await p.evaluate(()=>__mail.length))===1,'Doppelt geöffnet');
/* Erinnerung erscheint und führt zum Brief, Nachfrage */
await p.evaluate(()=>{const k='swissliving-proto-v1',s=JSON.parse(localStorage.getItem(k));s.letters[0].rem='2026-12-23';s.tab=localStorage.getItem('sl-ui')==='alt'?'frist':'home';localStorage.setItem(k,JSON.stringify(s))});await p.reload();await p.waitForTimeout(700);
await tap('[data-fe^="br_"]');ok(/Nachfragen/.test(await txt()),'Erinnerung öffnet Brief nicht');await tap('#bf_nf');ok(/keine Antwort erhalten/.test(await txt())&&/per E-Mail geschrieben/.test(await txt()),'Nachfrage falsch');
await p.goBack();await p.waitForTimeout(150);ok(/Rechnung melden/.test(await txt()),'Zurück ab Nachfrage falsch');await tap('#bf_an');await tap('#an_ok');ok((await st()).letters[0].st==='antwort','Antwort nicht gespeichert');

/* ---------- 2. Alle Vorlagen ---------- */
await seed({me:ME,bills:[BILL]});await p.reload();await p.waitForTimeout(700);
await tap(UI?'#tabs [data-tab="bills"]':'#tabs [data-tab="plus"]');if(!UI){await p.getByText('Brief schreiben').click();await p.waitForTimeout(150);await shot('start')}
const pdfs=[],pdfText=mode=>p.evaluate(async mode=>{const B=window.__brf,L=B.BR.L,r=await B.mkPdf(L,B.TPL.find(t=>t.id===L.tpl).viele?L.rec[0]:null,mode);for(const f of ['lib/pdf.min.js','lib/pdf.worker.min.js'])if(!document.querySelector(`script[src="${f}"]`))await new Promise(o=>{const s=document.createElement('script');s.src=f;s.onload=o;document.head.append(s)});pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';const d=await pdfjsLib.getDocument({data:new Uint8Array(await r.blob.arrayBuffer()),isEvalSupported:false}).promise;let t='';for(let i=1;i<=d.numPages;i++)t+=(await (await d.getPage(i)).getTextContent()).items.map(x=>x.str).join('\n')+'\n';const a=new Uint8Array(await r.blob.arrayBuffer());let s='';for(const c of a)s+=String.fromCharCode(c);return {t,n:d.numPages,b:btoa(s)}},mode);
const CASES={
 handy:{to:{...FIRMA,name:'Swisscom (Schweiz) AG'},f:{bf_dienst:'Handy-Abo',bf_tel:'079 000 00 00',bf_nr:'K-55',bf_kf:'m2',bf_ende:'2027-06-30'},lab:'BRIEF NÖTIG',mail:0,has:['Hiermit kündige ich mein Handy-Abo auf den 30. Juni 2027.','30. Juni 2027 minus 2 Monate ergibt den 30. April 2027']},
 kk:{to:{...FIRMA,name:'Muster Kasse'},f:{bf_nr:'V-1'},mit:1,lab:'UNKLAR',mail:1,has:['per 31. Dezember 2027','Hiermit kündigen wir unsere','Anna Beispiel, Versichertennummer V-1','Ben Beispiel','30. November 2027']},
 wohnung:{to:{...FIRMA,name:'Muster Verwaltung AG'},f:{bf_tm:'q3',bf_ehe:'nein'},lab:'BRIEF NÖTIG',mail:0,has:['auf den 31. März 2027','Wohnung Musterstrasse 12, 8000 Zürich','ergibt den 31. Dezember 2026','Es ist knapp']},
 rechnung:{to:FIRMA,f:{bf_betrag:'120.50',bf_gtext:'Der Rabatt fehlt.'},lab:'E-MAIL GENÜGT',mail:1,has:['über CHF 120.50','Der Rabatt fehlt.']},
 raten:{to:FIRMA,f:{bf_betrag:'100',bf_anz:'3',bf_start:'2027-01-31'},lab:'E-MAIL GENÜGT',mail:1,has:['2 Raten zu CHF 33.30 und eine letzte Rate von CHF 33.40','31. Januar 2027']},
 vers:{to:FIRMA,f:{bf_vart:'Hausratversicherung',bf_nr:'H-12345',bf_ende:'2026-12-31'},lab:'E-MAIL GENÜGT',mail:1,has:['auf den 31. Dezember 2027','Die Frist für den 31. Dezember 2026 ist vorbei']},
 abo:{to:FIRMA,f:{bf_bez:'Fitnessabo'},lab:'UNKLAR',mail:1,has:['auf den nächstmöglichen Termin den folgenden Vertrag: Fitnessabo']},
 mangel:{to:FIRMA,f:{bf_mangel:'Die Heizung ist kalt.',bf_seit:'2026-12-20'},lab:'E-MAIL GENÜGT',mail:1,has:['Die Heizung ist kalt.','seit dem 20. Dezember 2026']},
 zeugnis:{to:{...FIRMA,anr:'Frau',kon:'Petra Muster'},f:{bf_zart:'Zwischenzeugnis'},lab:'E-MAIL GENÜGT',mail:1,has:['Sehr geehrte Frau Muster','ein Zwischenzeugnis aus']}};
for(const [id,c] of Object.entries(CASES)){await open(id);if(await p.locator('[data-kn="to"]').count())await tap('[data-kn="to"]');
 /* leer weiter: muss gesperrt sein */await tap('#bf_next');if(!/An wen|Fehlt noch|Deine Angaben/.test(await txt()))errs.push(id+': leer weiter möglich');
 await to(c.to);for(const k in c.f)await set(k,c.f[k]);if(c.mit){await p.locator('[data-mi="0"]').check();await p.waitForTimeout(100)}if(id==='handy')await shot('angaben');await tap('#bf_next');T=await txt();
 for(const h of c.has)ok(T.replace(/\s+/g,' ').includes(h),id+': fehlt «'+h+'»\n   '+T.replace(/\s+/g,' ').slice(0,700));ok(!/undefined|NaN|\{\w+\}|fehlt\]/.test(T),id+': Platzhalter offen');await over(id+' Brief');if(['wohnung','vers'].includes(id))await shot('brief-'+id);
 for(const ton of ['f','b','n']){await tap(`[data-ton="${ton}"]`);ok(!/undefined|NaN|\{\w+\}|fehlt\]|\|/.test(await txt()),id+' Ton '+ton+': Platzhalter offen')}
 await tap('#bf_go');T=await txt();ok(T.includes(c.lab),id+': Kennzeichnung nicht '+c.lab);if(!c.mail)ok(!await p.locator('[data-mo]').count()&&!await p.locator('#bf_send').count(),id+': E-Mail darf hier nicht gehen');await over(id+' Kontrolle');if(['vers','wohnung'].includes(id))await shot('check-'+id);
 pdfs.push([id,await pdfText(c.mail&&c.lab!=='UNKLAR'?'mail':'post')]);
 if(id==='wohnung'){await p.locator('#bf_ok').check();await tap('#bf_pa');ok(/Von Hand unterschreiben/.test(await txt()),'Anleitung fehlt');await over('Anleitung');await shot('papier');await tap('#bf_pr');await p.waitForTimeout(900);ok(await p.evaluate(()=>__print)===1,'Drucken nicht ausgelöst');await tap('#bf_later');ok(/Noch nicht gesendet/.test(await txt()),'Übersicht falsch')}}
for(const [id,r] of pdfs){ok(r.n===1&&/Freundliche Grüsse/.test(r.t)&&/Anna Beispiel/.test(r.t)&&/Zürich, 23\. Dezember 2026/.test(r.t),id+': PDF unvollständig');ok(/EINSCHREIBEN/.test(r.t)===['handy','kk','wohnung','abo'].includes(id),id+': EINSCHREIBEN falsch')}
if(SHOT){const fs=await import('node:fs');for(const [id,r] of pdfs)fs.writeFileSync(`${SHOT}/${id}.pdf`,Buffer.from(r.b,'base64'))}

/* ---------- 3. Adressänderung an mehrere ---------- */
await open('adresse');await tap('#bf_ra');await p.locator('#layer [data-rk]').first().check();await tap('#rs_k');await tap('#bf_ra');await set('rs_n','Muster Bank');await set('rs_m','bank@example.org');await set('rs_r','77');await tap('#rs_ok');
await set('bf_nstr','Seeweg 4');await set('bf_nplz','6003');await p.waitForTimeout(200);await set('bf_nort','Luzern');await set('bf_ab','2027-02-01');await tap('#bf_next');ok(/Seeweg 4\s+6003 Luzern/.test(await txt()),'Neue Adresse fehlt');await tap('#bf_go');await over('Mehrere');
let n0=await p.evaluate(()=>__mail.length);const nR=(await st()).letters.at(-1).rec.length;
for(let i=0;i<nR;i++){if(await p.locator(`[data-re="${i}"]`).count()){await tap(`[data-re="${i}"]`);await set('rs_m',`firma${i}@example.org`);await tap('#rs_ok')}await tap(`[data-ro="${i}"]`);await p.waitForTimeout(1600);if(i===0)await shot('mehrere');await tap(`[data-ry="${i}"]`)}
await p.waitForTimeout(700);M=await p.evaluate(()=>__mail);ok(M.length===n0+nR,'Nicht jede Firma einzeln');ok(/Kundennummer: 77/.test(new URL(M.at(-1)).searchParams.get('body')),'Kundennummer pro Firma fehlt');ok(/Alle informiert/.test(await txt()),'Abschluss fehlt');await tap('#bf_na');ok((await st()).me.str==='Seeweg 4','Adresse nicht übernommen');

/* ---------- 4. Leere Platzhalter im eigenen Text sperren ---------- */
await open('abo');if(await p.locator('[data-kn="to"]').count())await tap('[data-kn="to"]');await to(FIRMA);for(const k of ['bf_bez'])if(await p.locator('#'+k).count())await set(k,'Zeitung');await tap('#bf_next');await tap('#bf_ed');await set('bf_et','Guten Tag\n\nIch kündige den Vertrag mit der Nummer [Kundennummer fehlt].\n\nFreundliche Grüsse');await tap('#bf_eo');await tap('#bf_go');ok(await p.locator('#bf_lock').count()===1,'Leerer Platzhalter nicht gesperrt');
ok(await p.evaluate(async()=>{const B=window.__brf,n=__mail.length;B.BR.busy=0;await B.sendMail(B.BR.L);return __mail.length===n}),'Senden trotz leerem Platzhalter');

/* ---------- 5. Rechnen, Sprache, Dokument, Einstellungen ---------- */
const U=await p.evaluate(()=>{const B=window.__brf;return {a:B.sub('2027-06-30','m3'),b:B.sub('2027-03-31','m1'),c:B.sub('2027-06-15','m3'),d:B.sub('2027-06-30','d30'),r:B.ratenText(100,4),
 m:['Ich will mein Handy-Abo bei Swisscom kündigen','Wohnung kündigen','Fitnessabo kündigen','Die Heizung in der Wohnung ist kaputt','Ich brauche ein Zwischenzeugnis','Krankenkasse kündigen','Ich kann die Rechnung nicht auf einmal zahlen, Ratenzahlung','Hausratversicherung kündigen','falsche Rechnung reklamieren','Ich ziehe um, neue Adresse melden'].map(t=>(B.match(t,1)[0]||{t:{}}).t.id),
 f:B.facts('Muster Versicherung AG\nTeststrasse 5\n3000 Bern\nPolicen-Nr. H-12 345 678\nservice@example.org\nAHV 756.1234.5678.97',B.newL('vers')).map(x=>x.k+'='+x.v),k:B.spcAdr('SPC\n0200\n1\nCH44\nK\nAlt AG\nWeg 1\n3000 Bern\n\n\nCH',4)}});
ok(U.a==='2027-03-31'&&U.b==='2027-02-28'&&U.c==='2027-03-15'&&U.d==='2027-05-31','Fristen falsch: '+JSON.stringify(U));ok(U.r==='4 Raten zu CHF 25.00','Raten falsch '+U.r);
ok(U.m.join()==='handy,wohnung,abo,mangel,zeugnis,kk,raten,vers,rechnung,adresse','Sprache: '+U.m.join());ok(U.f.includes('nr=H-12 345 678')&&U.f.includes('mail=service@example.org')&&U.f.some(x=>x.startsWith('adr=Teststrasse 5')),'Dokument lesen: '+U.f.join('|'));ok(U.k.plz==='3000'&&U.k.ort==='Bern','QR-Adresse Typ K');
/* Sonderzeichen, die das PDF als Bild braucht, und lange Texte über zwei Seiten */
const X=await p.evaluate(async()=>{const B=window.__brf,L=B.newL('mangel');Object.assign(L.to,{name:'Petrović & Söhne (Čačak)',str:'Weg 1',plz:'3000',ort:'Bern'});L.f.mangel='Ein langer Text. '.repeat(400);const a=await B.mkPdf(L,null,'mail');L.to.name='A';const b=await B.mkPdf(L,null,'mail');return [a.pages,a.lay.vec,a.blob.size,b.pages,b.lay.vec]});ok(X[0]>=2&&X[1]===false&&X[2]>50000&&X[3]>=2&&X[4]===true,'Sonderzeichen/Seiten: '+X);
/* Erinnerung sprechen/schreiben: Brief wird angeboten, Erinnerung bleibt möglich */
if(!UI){await p.reload();await p.waitForTimeout(700);await tap('#tabs [data-tab="plus"]');await p.getByText('Nicht vergessen').click();await p.waitForTimeout(200);await set('vo_t','In 3 Wochen Fitnessabo kündigen');await tap('#vo_ok');await p.waitForTimeout(200);ok(await p.locator('#a_ok').count()===1&&await p.locator('#a_brf').count()===1,'Brief-Angebot bei Erinnerung fehlt');await tap('#a_brf');ok(/Fitness- oder anderes Abo/.test(await txt()),'Brief aus Erinnerung öffnet nicht')}
await tap('#tabs [data-tab="bills"]');await tap('[data-bf="briefe"]');await over('Übersicht');await shot('uebersicht');s=await st();ok(s.vtr.length>=5,'Verträge nicht gemerkt');
/* Eingeschleuster Code in Namen und Texten bleibt Text */
await open('mangel');if(await p.locator('[data-kn="to"]').count())await tap('[data-kn="to"]');const BOES='<img src=x onerror="window.__xss=1">';await to({...FIRMA,name:BOES});await set('bf_mangel',BOES);await set('bf_seit','2026-12-20');await tap('#bf_next');ok((await txt()).includes('<img src=x'),'Text fehlt');await tap('#bf_go');await p.waitForTimeout(300);await tap('#tabs [data-tab="bills"]');await p.waitForTimeout(200);ok(!await p.evaluate(()=>window.__xss||document.querySelector('img[src="x"]')),'Code in Namen wird ausgeführt');
/* Sicherung: beschädigte Briefe werden entfernt, gute bleiben */
s=await st();const nL=s.letters.length;await p.evaluate(()=>{const k='swissliving-proto-v1',s=JSON.parse(localStorage.getItem(k));s.letters.push({id:'x"><img>',tpl:'abo'},5,{id:'ok1',tpl:'abo',st:'gesendet'});s.vtr.push({who:'ohne id'});s.me.sig='javascript:alert(1)';localStorage.setItem(k,JSON.stringify(s))});await p.reload();await p.waitForTimeout(700);await tap('#tabs [data-tab="home"]');s=await st();ok(s.letters.length===nL&&!s.me,'Prüfung der Daten: '+s.letters.length+' statt '+nL);
/* ---------- 6. Android-App (Plugins nachgestellt): PDF hängt an, Drucken, keine Mail-App ---------- */
const q=await cx.newPage();q.on('pageerror',e=>errs.push('Android JS: '+e.message));await q.clock.install({time:new Date('2026-12-23T10:00:00+01:00')});await q.clock.resume();
await q.addInitScript(()=>{window.__nat=[];window.__fs={};const leer=n=>new Proxy({},{get:(o,k)=>k==='then'?undefined:k==='addListener'?()=>({remove(){}}):async()=>({})});
 const P={Filesystem:{writeFile:async o=>{__fs[o.path]=o.data;return {uri:'file:///cache/'+o.path}}},OrgShare:{addListener:()=>({remove(){}}),take:async()=>({}),mail:async o=>{if(window.__nomail)throw new Error('NOMAIL');__nat.push(['mail',o]);return {attached:!!o.paths.length}},print:async o=>{__nat.push(['print',o])}}};
 window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:new Proxy(P,{get:(o,k)=>o[k]||(o[k]=leer(k))})};
 let f0;Object.defineProperty(window,'Briefe',{configurable:true,set(f){f0=A=>{const r=f(A);window.__brf=r._test;return r}},get(){return f0}})});
await q.goto(URL_);await q.evaluate(([me,ui])=>{localStorage.clear();localStorage.setItem('sl-auth-mode','guest');if(ui)localStorage.setItem('sl-ui',ui);localStorage.setItem('swissliving-proto-v1',JSON.stringify({v:1,onb:{kanton:'Zürich',wohnen:'Miete',auto:true,familie:'Paar'},bills:[],done:{},tab:'home',bf:'offen',ff:'Alle',step:0,draft:{},name:'Anna',vtip:1,iosHint:1,me}))},[ME,UI]);await q.reload();await q.waitForTimeout(900);
const N=await q.evaluate(async()=>{const B=window.__brf,out={},w=ms=>new Promise(r=>setTimeout(r,ms));const mk=id=>{const L=B.newL(id);Object.assign(L.to,{name:'Muster Firma AG',str:'Teststrasse 1',plz:'3000',ort:'Bern',mail:'info@example.org'});return L};
 const L=mk('mangel');Object.assign(L.f,{mangel:'Die Heizung ist kalt.',seit:'2026-12-20'});out.fehlt=B.missing(L,'mail').map(x=>x[1]);await B.sendMail(L);await w(300);out.a=__nat.map(x=>[x[0],x[1].to,x[1].subject,x[1].paths,x[1].body]);const n=out.a[0]&&out.a[0][3][0];out.pdf=n?atob(Object.values(__fs)[0].split(',').pop()).slice(0,5):'';
 const n1=__nat.length;await B.sendMail(L);out.doppelt=__nat.length-n1;await w(1700);await B.sendMail(L);out.frage=/Nochmals senden/.test(document.getElementById('layer').innerText)&&__nat.length===n1;
 window.__nomail=1;const K=mk('mangel');Object.assign(K.f,{mangel:'Die Heizung ist kalt.',seit:'2026-12-20'});B.BR.busy=0;await B.sendMail(K);await w(200);out.nomail=document.getElementById('layer').innerText;out.st=K.st;return out});
ok(!N.fehlt.length,'Android fehlt: '+N.fehlt);ok(N.a.length===1&&N.a[0][0]==='mail'&&N.a[0][1]==='info@example.org'&&/Mangel/.test(N.a[0][2])&&/^file:\/\/\/cache\/.*\.pdf$/.test(N.a[0][3][0])&&/Die Heizung ist kalt/.test(N.a[0][4]),'Android Mail falsch: '+JSON.stringify(N.a).slice(0,400));ok(N.pdf==='%PDF-','Android: Anhang ist kein PDF');ok(N.doppelt===0&&N.frage,'Android: doppelt geöffnet');ok(/keine Mail-App eingerichtet/.test(N.nomail)&&N.st==='entwurf','Android ohne Mail-App: '+N.nomail+N.st);
const D=await q.evaluate(async()=>{const B=window.__brf,L=B.newL('wohnung');Object.assign(L.to,{name:'Muster Verwaltung AG',str:'Teststrasse 1',plz:'3000',ort:'Bern',mail:'info@example.org'});const n=__nat.length;await B.sendMail(L);return __nat.length-n});ok(D===0,'Android: Wohnung darf nicht per E-Mail gehen');
await q.close();
await b.close();
if(errs.length){console.log('FEHLER:\n'+errs.join('\n'));process.exit(1)}else console.log('OK');
