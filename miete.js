/* Miet-Check: «Zahlst du zu viel Miete?» Rechnet auf dem Gerät, ob man eine tiefere Miete verlangen kann. Kein Netz.
   Pflege, 4-mal im Jahr nach der Bekanntgabe (Termine: Schweiz.REF): neuen Satz in ZINS eintragen, falls er ändert, STAND und den neusten Index in LIK nachführen.
   Vergisst man es, zeigt die Seite nach dem nächsten Termin von selbst einen Hinweis. Nie raten.

   Regeln (geprüft am 23.12.2026):
   - Pro 0,25 Prozentpunkte tieferer Satz 2,91 % weniger Nettomiete, 2 Schritte 5,66 %, 3 Schritte 8,26 % (VMWG Art. 13, gilt für Sätze unter 5 %).
   - Der Vermieter darf 40 % der Teuerung abziehen. Alter Index = Monat vor der letzten Festsetzung (Schlichtungsbehörden Zürich).
   - Er darf auch gestiegene Unterhalts- und Betriebskosten abziehen, muss sie im Streit aber beweisen. Zürich rechnet meist mit 0,25 % pro Jahr. */
(function(){
'use strict';
const SRC={
bwo:{l:'Bundesamt für Wohnungswesen, Referenzzinssatz',u:'https://www.bwo.admin.ch/de/referenzzinssatz'},
teu:{l:'Gerichte Zürich, Teuerung',u:'https://www.gerichte-zh.ch/de/themen/miete/mietzinsgestaltung/missbrauchskriterien/teuerung'},
kost:{l:'Gerichte Zürich, Kostensteigerungen',u:'https://www.gerichte-zh.ch/de/themen/miete/mietzinsgestaltung/missbrauchskriterien/kostensteigerungen'},
weg:{l:'Gerichte Zürich, Mietzinssenkung',u:'https://www.gerichte-zh.ch/de/themen/miete/mietzinsgestaltung/mietzinssenkung'},
aus:{l:'Mobiliar, Mietzinsreduktion',u:'https://www.mobiliar.ch/ratgeber/mietzinsreduktion-referenzzinssatz'},
amt:{l:'Bundesamt für Wohnungswesen, Schlichtungsbehörden',u:'https://www.bwo.admin.ch/dam/de/sd-web/tzHM7tFgxwhW/20260213_Schlichtungsbeh%C3%B6rden.pdf'}};
/* Referenzzinssatz, gültig ab. Quellen: BWO (heutiger Satz), law.ch (Entwicklung seit 2008) */
const ZINS=[['2008-09-10',3.5],['2009-06-03',3.25],['2009-09-02',3],['2010-12-02',2.75],['2011-12-02',2.5],['2012-06-02',2.25],['2013-09-03',2],['2015-06-02',1.75],['2017-06-02',1.5],['2020-03-03',1.25],['2023-06-02',1.5],['2023-12-02',1.75],['2025-03-04',1.5],['2025-09-02',1.25]];
const STAND='2026-12-01';/* letzte Bekanntgabe, die hier eingearbeitet ist */
/* Landesindex der Konsumentenpreise, Januar bis Dezember. Quelle: BFS (Tabelle Statistik Stadt Bern, 2026: BFS-Mitteilungen).
   [Umrechnung auf Dezember 2005 = 100, erstes Jahr, Werte] */
const F10=1.042,F15=F10*.973,F20=F15*1.009,F25=F20*1.069383;
const LIK=[
[1,2008,'102.3 102.5 102.8 103.6 104.5 104.6 104.2 103.9 104.0 104.6 103.9 103.4 102.5 102.7 102.4 103.3 103.5 103.6 103.0 103.1 103.1 103.7 103.9 103.6 103.5 103.7 103.8 104.7 104.6 104.2 103.4 103.4 103.4 103.9 104.2 104.2'],
[F10,2011,'99.6 100.0 100.7 100.8 100.8 100.5 99.7 99.4 99.7 99.6 99.4 99.3 98.9 99.1 99.7 99.8 99.8 99.5 99.0 99.0 99.3 99.4 99.1 98.9 98.6 98.9 99.1 99.1 99.2 99.3 99.0 98.9 99.2 99.1 99.1 98.9 98.6 98.7 99.1 99.2 99.5 99.4 99.0 99.0 99.1 99.1 99.1 98.6 98.2 97.9 98.2 98.1 98.3 98.4 97.8 97.6 97.7 97.8 97.7 97.3'],
[F15,2016,'99.6 99.8 100.1 100.4 100.6 100.7 100.3 100.2 100.2 100.3 100.1 100.0 100.0 100.4 100.7 100.9 101.0 100.9 100.6 100.6 100.9 100.9 100.9 100.8 100.7 101.1 101.5 101.7 102.1 102.1 101.8 101.8 101.9 102.1 101.8 101.5 101.3 101.7 102.2 102.4 102.7 102.7 102.1 102.1 102.0 101.8 101.7 101.7 101.5 101.6 101.7 101.3 101.3 101.4 101.2 101.2 101.2 101.2 101.0 100.9'],
[F20,2021,'100.1 100.2 100.6 100.8 101.0 101.1 101.0 101.3 101.3 101.6 101.6 101.5 101.7 102.4 103.0 103.3 104.0 104.5 104.5 104.8 104.6 104.6 104.6 104.4 105.0 105.8 106.0 106.0 106.3 106.3 106.2 106.4 106.3 106.4 106.2 106.2 106.4 107.1 107.1 107.4 107.7 107.7 107.5 107.5 107.2 107.1 106.9 106.9 106.8 107.4 107.5 107.5 107.6 107.8 107.8 107.7 107.5 107.2 107.0 106.9'],
[F25,2026,'99.9 100.6 100.8 101.1 101.3 101.3 101.1 101.5 101.5 101.7 101.4']];
const IDX={};let NEU=0,NEUM='';
for(const [f,y,w] of LIK)w.split(' ').forEach((v,i)=>{NEUM=(y+Math.floor(i/12))+'-'+String(i%12+1).padStart(2,'0');NEU=IDX[NEUM]=+v*f});
const vormonat=d=>{const y=+d.slice(0,4),m=+d.slice(5,7);return m===1?(y-1)+'-12':y+'-'+String(m-1).padStart(2,'0')};
const heutIso=()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
/* Satz, der an einem Tag galt. Vor September 2008 gab es keinen: 0 */
const satzAm=d=>{let r=0;for(const [a,s] of ZINS)if(a<=d)r=s;return r};
const jetzt=()=>satzAm(heutIso()),r2=x=>Math.round(x*100)/100,rp5=x=>Math.round(x*20)/20;
const proz=x=>x.toFixed(2).replace(/0$/,'').replace(/\.$/,'').replace('.',',')+' %';
/* st: 'alt' (vor September 2008), 'ok' (Satz ist aktuell), 'null' (Teuerung frisst alles weg), 'ja' */
function calc(netto,dat,satz){const c=jetzt(),R={st:'alt',jetzt:c};if(!(netto>0)||!/^\d{4}-\d\d-\d\d$/.test(dat||'')||!(satz>0)||dat<ZINS[0][0])return R;
 const n=Math.round((satz-c)/.25);if(n<=0)return {...R,st:'ok'};
 const alt=IDX[vormonat(dat)]||NEU;R.zins=r2(100-100/(1+.03*n));R.teu=r2(Math.max(0,(NEU-alt)/alt*40));R.p=r2(R.zins-R.teu);
 R.jahre=Math.max(0,(new Date(heutIso())-new Date(dat))/31557600000);R.kost=r2(.25*R.jahre);
 R.neu=rp5(netto*(1-R.p/100));R.weniger=r2(netto-R.neu);R.fz=rp5(netto*R.zins/100);R.ft=rp5(R.fz-R.weniger);R.fk=rp5(netto*R.kost/100);
 R.st=R.p<.25?'null':'ja';return R}
/* Ist seit dem letzten Stand schon wieder ein Satz bekannt gegeben worden? */
const veraltet=()=>{const n=((window.Schweiz||{}).REF||[]).find(d=>d>STAND);return n&&heutIso()>=n?n:''};
const SAETZE=[...new Set(ZINS.map(z=>z[1]))].sort((a,b)=>b-a);
window.MietRechnung={SRC,ZINS,SAETZE,calc,satzAm,jetzt,proz,veraltet,_idx:()=>({IDX,NEUM})};

/* ---------- Seite ---------- */
window.Miete=function(A){
const {esc,chf,fmtD,save,render,app,toast,TBACK}=A,S=()=>A.S(),q=x=>app.querySelector(x);
let edit=0;
const m=()=>S().miete||null,res=()=>{const x=m();return x?calc(x.netto,x.dat,x.satz):null};
const quelle=s=>`<a href="${esc(s.u)}" target="_blank" rel="noopener" style="color:var(--headt)">${esc(s.l)}</a>`;
const open=()=>{A.close();edit=0;S().tab='miete';save();render();window.scrollTo(0,0)};
const kopf=(h,s)=>`<div class="top" style="padding-bottom:22px"><div class="brand">${TBACK}</div><h1 style="font-size:28px">${h}</h1>${s?`<p style="margin-top:8px">${s}</p>`:''}</div>`;
function form(){const x=m()||{},opt=v=>SAETZE.map(s=>`<option value="${s}" ${s===v?'selected':''}>${proz(s)}</option>`).join('');
 app.innerHTML=kopf('Zahlst du zu viel Miete?','Nimm deinen Mietvertrag zur Hand. Es dauert eine Minute.')+`
<div class="sec"><div class="card"><div class="field"><label for="mc_n">Miete pro Monat, ohne Nebenkosten</label><input id="mc_n" inputmode="decimal" placeholder="z. B. 1650" autocomplete="off" value="${x.netto?x.netto.toFixed(2).replace(/\.00$/,''):''}"></div>
<div class="field"><label for="mc_d">Wann hast du den Vertrag unterschrieben?</label><input id="mc_d" type="date" max="${heutIso()}" value="${esc(x.dat||'')}"><p class="s" style="margin:4px 0 2px">Hat die Miete seither geändert? Dann nimm das Datum dieses Briefs.</p></div></div>
<div id="mc_z" aria-live="polite"></div>
<button class="btn w" style="margin-top:16px;min-height:54px;font-size:17px" id="mc_ok">Prüfen</button>${m()||S().mcx?'':'<button type="button" id="mc_x" style="display:block;margin:10px auto 0;border:0;background:none;font:inherit;font-weight:600;color:var(--mute);min-height:44px;cursor:pointer">Brauche ich nicht</button>'}</div>
<p class="note">Alles bleibt auf deinem Gerät.</p>`;
 /* Zinssatz: Die App kennt den Satz vom Tag der Unterschrift, aber die Person muss ihn mit dem Vertrag vergleichen.
    ok: '' = noch nicht beantwortet, 'ja' = verglichen, 'nein' = anderen Satz wählen, 'frei' = weiss es nicht */
 const d=q('#mc_d');let satz=x.satz||0,ok=x.vgl?'ja':'',rot=0;
 const btn=(k,l,c)=>`<button type="button" class="btn ${c} w" style="margin-top:10px" data-mz="${k}">${l}</button>`;
 const box=()=>{const z=q('#mc_z'),t=d.value;/* «Prüfen» erst blau, wenn die Frage beantwortet ist */q('#mc_ok').classList.toggle('alt',!!t&&t>=ZINS[0][0]&&t<=heutIso()&&ok!=='ja'&&ok!=='frei');if(!t||t<ZINS[0][0]||t>heutIso()){z.innerHTML='';return}
  if(ok==='ja'||ok==='frei'){z.innerHTML=`<div class="card" style="margin-top:12px;padding:14px 16px;display:flex;gap:12px;align-items:center"><span style="flex:1;min-width:0"><b>Zinssatz ${proz(satz)}</b><br><span class="s">${ok==='ja'?'Mit dem Vertrag verglichen ✓':'Nicht verglichen'}</span></span><button type="button" class="btn ghost" style="min-height:44px;padding:0 14px;font-size:14px" data-mz="neu">Ändern</button></div>`}
  else z.innerHTML=`<div class="card" id="mc_q" role="group" aria-label="Zinssatz vergleichen" style="margin-top:12px;padding:16px;border:2px solid ${rot?'light-dark(#c62828,#ff8a80)':'var(--headt)'}">${rot?'<b style="color:light-dark(#c62828,#ff8a80)">Bitte zuerst beantworten</b><br>':''}${ok==='nein'?`<label for="mc_s" style="font-weight:700;font-size:18px">Welcher Zinssatz steht im Vertrag?</label><select id="mc_s" style="display:block;width:100%;min-height:50px;margin-top:10px;padding:0 12px;border:1.5px solid var(--line);border-radius:12px;background:none;font:inherit;font-weight:700;color:inherit"><option value="">Bitte wählen</option>${opt(0)}</select>${btn('neu','Zurück zur Frage','ghost')}`
   :`<span style="font-size:18px;font-weight:700">Steht in deinem Vertrag ${proz(satz)}?</span><p class="s" style="margin:6px 0 4px">Schau im Mietvertrag nach. Such das Wort «Referenzzinssatz» oder «Hypothekarzinssatz».</p>${btn('ja','Ja, '+proz(satz),'')}${btn('nein','Nein, ein anderer','alt')}${btn('frei','Steht nicht drin oder weiss ich nicht','ghost')}`}</div>`;
  z.querySelectorAll('[data-mz]').forEach(b=>b.onclick=()=>{const k=b.dataset.mz;rot=0;if(k==='neu'){ok='';satz=satzAm(d.value)}else ok=k;box()});
  const s=q('#mc_s');if(s)s.onchange=()=>{if(s.value){satz=+s.value;ok='ja';rot=0;box()}}};
 let alt=d.value;d.oninput=d.onchange=()=>{if(d.value===alt)return;alt=d.value;satz=satzAm(alt);ok='';rot=0;box()};box();
 const nx=q('#mc_x');if(nx)nx.onclick=()=>{S().mcx=1;A.backTo();toast('Du findest den Miet-Check unter Ordner › Briefe')};
 q('#mc_ok').onclick=()=>{const n=A.money(q('#mc_n').value),t=d.value;if(!(n>0)){toast(A.moneyErr(q('#mc_n').value));q('#mc_n').focus();return}if(!t||t>heutIso()||t<'1950'){toast('Bitte das Datum prüfen');d.focus();return}
  if(t>=ZINS[0][0]&&ok!=='ja'&&ok!=='frei'){rot=1;box();q('#mc_q').scrollIntoView({block:'center'});return}
  S().miete={netto:n,dat:t,satz:t<ZINS[0][0]?0:satz,z:jetzt(),vgl:ok==='ja'?1:0};edit=0;save();render();window.scrollTo(0,0)}}
const zeile=(l,v,s)=>`<div style="display:flex;gap:12px;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--line)"><span style="min-width:0">${l}${s?`<br><span class="s">${s.replace(/ %/g,'\u00a0%')}</span>`:''}</span><b style="flex:none;white-space:nowrap">${v}</b></div>`;
function ergebnis(){const x=m(),R=res(),alt=veraltet(),B=A.brief&&R.st==='ja'?A.brief():null,ns=((window.Schweiz||{}).REF||[]).find(d=>d>heutIso());
 const box=(gross,t,txt)=>`<div class="card" style="padding:22px 18px;"><span style="font-size:15px">${t}</span>${gross?`<br><b style="font-size:38px;color:var(--ok);letter-spacing:-.02em;line-height:1.2">${gross}</b>`:''}<p style="margin:6px 0 0;font-size:15.5px">${txt}</p></div>`;
 const wacht=`Der Bund prüft den Zinssatz viermal im Jahr${ns?', das nächste Mal am '+fmtD(ns):''}. Sinkt er, siehst du es hier in der App.`;
 let h;if(R.st==='ja')h=box('bis zu '+chf(R.weniger).replace(/\.\d\d$/,''),'Du könntest pro Monat weniger zahlen:',`Das sind rund ${chf(Math.round(R.weniger*12/10)*10).replace(/\.\d\d$/,'')} im Jahr.`);
 else h=box('',`<b style="font-size:21px">${{ok:'Deine Miete ist auf dem neusten Stand',null:'Im Moment lohnt es sich nicht',alt:'Das kann die App nicht rechnen'}[R.st]}</b>`,{ok:'Tiefer als '+proz(R.jetzt)+' ist der Referenzzinssatz heute nicht. '+wacht,null:'Der Zinssatz ist zwar gesunken, aber die Teuerung hebt das auf. Verlangst du jetzt eine Senkung, könnte der Vermieter sogar mehr verlangen. '+wacht,alt:'Vor September 2008 gab es noch keinen Referenzzinssatz. Frag den Mieterverband oder die Schlichtungsbehörde. Hat die Miete seither geändert, nimm das Datum dieses Briefs.'}[R.st]);
 app.innerHTML=kopf('Dein Miet-Check',`${chf(x.netto)} ohne Nebenkosten${x.satz?', Zinssatz '+proz(x.satz):''}, Stand ${fmtD(x.dat)}`)+`<div class="sec">${h}
${alt?`<div class="warnbox">Am ${fmtD(alt)} gab der Bund einen neuen Zinssatz bekannt. Er ist hier vielleicht noch nicht drin. Schau zuerst nach: ${quelle(SRC.bwo)}</div>`:''}
${x.satz&&!x.vgl?`<div class="warnbox"><b>Zinssatz noch nicht verglichen.</b> Die App rechnet mit ${proz(x.satz)}, dem Satz vom Tag der Unterschrift. Steht in deinem Vertrag ein anderer, stimmt das Ergebnis nicht.<button type="button" class="btn alt w" style="margin-top:10px" id="mc_v">Jetzt vergleichen</button></div>`:''}
${R.st==='ja'?`<button class="btn w" style="margin-top:14px;min-height:56px;font-size:17px" id="mc_b">${B?'Zu deinem Brief':'Brief an die Verwaltung schreiben'}</button>
<details class="card" style="margin-top:14px"><summary style="padding:15px 16px;cursor:pointer;font-weight:700">So ist es gerechnet</summary>${zeile('Zinssatz gesunken',`− ${chf(R.fz)}`,`von ${proz(x.satz)} auf ${proz(R.jetzt)}, das sind ${proz(R.zins)}`)}${zeile('Teuerung',`+ ${chf(R.ft)}`,`40 % darf der Vermieter anrechnen, das sind ${proz(R.teu)}`)}${zeile('Neue Miete',chf(R.neu),'ohne Nebenkosten')}
<p class="s" style="margin:12px 16px 14px">Der Vermieter darf auch höhere Unterhaltskosten abziehen. Im Kanton Zürich rechnen die Behörden meist mit 0,25 % pro Jahr, bei dir etwa ${chf(R.fk)}. ${R.fk>=R.weniger?'Dann bliebe nichts übrig. ':''}Bei Streit muss er die Kosten beweisen.<br><br>Quellen: ${[SRC.bwo,SRC.teu,SRC.kost].map(quelle).join(' · ')}</p></details>
<p class="s" style="margin:14px 4px 0">Gilt nicht bei Indexmiete, Staffelmiete, befristeten Verträgen und vergünstigten Wohnungen, zum Beispiel in einer Genossenschaft. Quelle: ${quelle(SRC.aus)}</p>`:''}
<button class="btn ghost w" style="margin-top:14px" id="mc_e">Angaben ändern</button></div><p class="note">Richtwert, keine Rechtsberatung.</p>`;
 const vg=q('#mc_v');if(vg)vg.onclick=()=>{edit=1;render();const e=q('#mc_q');if(e)e.scrollIntoView({block:'center'})};
 q('#mc_e').onclick=()=>{edit=1;render();window.scrollTo(0,0)};const b=q('#mc_b');if(b)b.onclick=()=>B?A.briefOpen(B):A.briefNeu({netto:x.netto,satz:x.satz,dat:x.dat});
 if(x.z!==jetzt()){x.z=jetzt();save()}}
const view=()=>{m()&&!edit?ergebnis():form()};
const back=()=>edit&&m()?()=>{edit=0;render();window.scrollTo(0,0)}:()=>A.backTo();
/* Hinweis unter «Gut zu wissen»: einmal zum Ausprobieren, danach nur, wenn der Zinssatz gesunken ist */
function hinweis(){const o=S().onb,x=m();if(!o||o.wohnen!=='Miete'&&!x)return null;
 if(!x)return S().mcx?null:{t:'Zahlst du zu viel Miete?',s:'Finde es in einer Minute heraus.'};
 const R=res();return x.z>jetzt()&&R.st==='ja'?{oben:1,t:'Der Zinssatz für Mieten ist gesunken',s:`Du könntest bis zu ${chf(R.weniger).replace(/\.\d\d$/,'')} pro Monat weniger zahlen.`}:null}
const zeileBriefe=()=>{const o=S().onb,R=res();if(!R&&(!o||o.wohnen!=='Miete'))return '';
 return `<div class="card list" style="margin-top:12px"><button class="row" type="button" data-mc><span class="ic">${A.IC.Wohnen}</span><span class="grow"><span class="t">Miet-Check</span><br><span class="s">${R&&R.st==='ja'?`Bis zu ${chf(R.weniger).replace(/\.\d\d$/,'')} weniger pro Monat`:R?'Geprüft, im Moment keine Senkung':'Zahlst du zu viel Miete?'}</span></span><span class="chev">›</span></button></div>`};
return {open,view,back,hinweis,zeileBriefe}};
})();
