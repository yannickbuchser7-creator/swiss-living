/* Organisierd: Briefe und E-Mails. Texte: briefe-vorlagen.js, PDF: briefe-pdf.js.
   Die App sendet nie selbst: Sie öffnet nur die Mail-App des Geräts oder druckt. Alle Daten bleiben auf dem Gerät.
   index.html ruft Briefe(A) einmal auf und gibt die gemeinsamen Funktionen der App mit. */
window.Briefe=function(A){
'use strict';
const {Q,KF,TPL,ANB,LANG}=window.BriefVorlagen,{layout,raster,pdf,clean}=window.BriefPdf;
const {esc,fmtD,rel,days,iso,parse,today,plus,lastWorkday,MONL,chf,sheet,close,toast,layer,app,IC,save,render}=A,S=()=>A.S();
IC.Briefe=IC.Briefe||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>';
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const nz=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const tplOf=L=>TPL.find(t=>t.id===L.tpl)||TPL[0],heute=()=>iso(today());
const me=()=>S().me||{};
const mailOk=m=>/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[a-z]{2,}$/i.test(String(m||'').trim());
const long=d=>{const x=parse(d);return `${x.getDate()}. ${MONL[x.getMonth()]} ${x.getFullYear()}`};
const dOk=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')&&!isNaN(parse(d));
const ARTEN=[['handy','Handy, Internet, TV'],['kk','Krankenkasse'],['miete','Miete'],['vers','Versicherung'],['abo','Abo oder Mitgliedschaft'],['arbeit','Arbeit'],['andere','Anderes']];
const LABT={mail:['E-MAIL GENÜGT','g'],brief:['BRIEF NÖTIG','r'],unklar:['UNKLAR','w']},LABS={mail:['E-Mail genügt','g'],brief:['Brief nötig','r'],unklar:['Unklar','w']};
/* Zustand der Ansicht: v = Seite, L = Brief in Arbeit */
const BR={v:'start',L:null,q:'',g:'Alle',busy:0,mode:'',ok:0,edit:0};

/* ---------- Kündigungstermin rechnen ---------- */
const mEnd=(y,m)=>new Date(y,m+1,0),isEnd=x=>x.getDate()===mEnd(x.getFullYear(),x.getMonth()).getDate();
/* Datum minus Kündigungsfrist. Monatsende bleibt Monatsende (30. Juni minus 3 Monate = 31. März) */
function sub(d,kf){if(!kf)return d;const x=parse(d),n=+kf.slice(1);if(kf[0]==='d'){x.setDate(x.getDate()-n);return iso(x)}
 const e=mEnd(x.getFullYear(),x.getMonth()-n);return iso(isEnd(x)?e:new Date(e.getFullYear(),e.getMonth(),Math.min(x.getDate(),e.getDate())))}
const kfT=kf=>(KF.find(x=>x[0]===kf)||['',''])[1].replace(/Monate$/,'Monaten').replace(/Tage$/,'Tagen');
/* termin = Vertragsende, due = muss dann angekommen sein, how = Rechnung in Worten */
function calc(L){const t=tplOf(L),f=L.f,min=plus(3),R={termin:'',due:'',how:'',warn:''};if(t.kind!=='k')return R;
 if(t.id==='kk'){let y=today().getFullYear();if(lastWorkday(y,11)<plus(2)){R.warn=`Für Ende ${y} ist es zu spät. Darum gilt die Kündigung auf Ende ${y+1}.`;y++}
  R.termin=y+'-12-31';R.due=lastWorkday(y,11);R.how=`Die Kasse muss den Brief spätestens am letzten Arbeitstag im November haben, also am ${long(R.due)}. Der Poststempel zählt nicht.`;return R}
 const fin=(T,extra)=>{R.termin=T;R.due=f.kf?sub(T,f.kf):'';
  R.how=f.kf?`${long(T)} minus ${kfT(f.kf).replace(/Monaten$/,'Monate').replace(/Tagen$/,'Tage')} ergibt den ${long(R.due)}. Dann muss die Kündigung angekommen sein. Der Poststempel zählt nicht.`:'Du kennst die Kündigungsfrist noch nicht. Sende die Kündigung darum möglichst bald.';
  R.warn=R.due&&R.due<heute()?'Dieser Termin ist nicht mehr möglich, die Frist ist vorbei. Wähle ein späteres Datum.':R.due&&R.due<plus(10)?`Es ist knapp, es bleiben noch ${days(R.due)} Tage. Sende die Kündigung heute. Kommt sie zu spät an, gilt sie erst auf den nächsten Termin.`.replace('noch 0 Tage','nur noch heute').replace('noch 1 Tage','nur noch 1 Tag'):extra||'';return R};
 if(dOk(f.tman))return fin(f.tman);
 if(t.id==='wohnung'){const ok={alle:[0,1,2,3,4,5,6,7,8,9,10],alle12:[0,1,2,3,4,5,6,7,8,9,10,11],q3:[2,5,8],q2:[2,8]}[f.tm];if(!ok)return R;const n=today();
  for(let i=0;i<120;i++){const e=mEnd(n.getFullYear(),n.getMonth()+i),T=iso(e);if(!ok.includes(e.getMonth())||dOk(f.ende)&&T<f.ende)continue;if(sub(T,f.kf||'m3')>=min)return fin(T)}return R}
 if(dOk(f.ende)){let T=f.ende,n=0;
  if(t.id==='vers'){while(sub(T,f.kf)<min&&n<40){const x=parse(T);T=iso(isEnd(x)?mEnd(x.getFullYear()+1,x.getMonth()):new Date(x.getFullYear()+1,x.getMonth(),x.getDate()));n++}
   return fin(T,n?`Die Frist für den ${long(f.ende)} ist vorbei. Darum ist es ${n===1?'ein Jahr':n+' Jahre'} später.`:'')}
  if(sub(T,f.kf)>=min)return fin(T);R.warn=f.ende<heute()?'Die Mindestdauer ist vorbei.':'Für das Ende der Laufzeit ist es zu spät.'}
 let fr='';if(f.kf){const d=parse(min),n=+f.kf.slice(1);if(f.kf[0]==='d')d.setDate(d.getDate()+n);else d.setMonth(d.getMonth()+n);fr=` Mit ${kfT(f.kf)} Frist ist das frühestens etwa der ${long(iso(d))}.`}
 R.how='Der Brief kündigt auf den nächstmöglichen Termin.'+(fr||' Der Anbieter muss dir das genaue Datum bestätigen.');return R}
/* bis wann man den Brief am besten aufgibt: eine Woche Reserve */
const sendBy=due=>{const d=parse(due);d.setDate(d.getDate()-7);const s=iso(d);return s<plus(3)?heute():s};

/* ---------- Brief zusammensetzen ---------- */
const persons=L=>tplOf(L).multi?(L.mit||[]).filter(p=>p.on&&p.n):[];
const myName=()=>[me().vor,me().nach].filter(Boolean).join(' ').trim();
const adults=L=>[myName(),...persons(L).filter(p=>!p.kind).map(p=>p.n)].filter(Boolean);
const isWir=L=>persons(L).length>0;
const anb=L=>ANB.find(a=>a.art===tplOf(L).art&&a.re.test(L.to.name||''));
/* E-Mail genügt, Brief nötig oder unklar */
function label(L){const t=tplOf(L),a=anb(L);if(t.lab!=='unklar')return {k:t.lab,why:t.why,src:t.src};
 if(L.f.form==='schrift')return {k:'brief',why:'In deinem Vertrag steht «schriftlich». Dann reicht eine gewöhnliche E-Mail nicht. Es braucht einen Brief mit Unterschrift von Hand.',src:Q.srf};
 if(L.f.form==='mail')return {k:'mail',why:'In deinem Vertrag steht, dass E-Mail oder Textform genügt.',src:Q.srf};
 return a?{k:a.k,why:a.t,src:a.src}:{k:'unklar',why:t.why,src:t.src}}

const ratenText=(b,n)=>{const c=Math.round(b*100),r=Math.floor(c/n/5)*5,z=c-r*(n-1),w=x=>chf(x/100);return r===z?`${n} Raten zu ${w(r)}`:`${n-1} ${n===2?'Rate':'Raten'} zu ${w(r)} und eine letzte Rate von ${w(z)}`};
function vars(L,rec){const f=L.f,m=me(),t=tplOf(L),C=calc(L),V={...f},d=k=>dOk(f[k])?long(f[k]):'',b=typeof f.betrag==='number'?f.betrag:0;
 V.termin=C.termin?long(C.termin):'';V.auftermin=C.termin?'auf den '+long(C.termin):'auf den nächstmöglichen Termin';V.kft=kfT(f.kf);
 V.antwort=long(plus(Math.min(14,remOf(t)||14)));V.permail=m.mail?', gerne per E-Mail an '+m.mail:'';V.mtel=m.tel||'';
 V.ab=d('ab');V.start=d('start');V.bis=d('bis');V.seit=d('seit');V.endez=f.zart==='Arbeitszeugnis'?d('ende'):'';
 V.betrag=b>0?chf(b).replace('CHF',f.ccy||'CHF'):'';V.vomdat=dOk(f.rdat)?' vom '+long(f.rdat):'';V.nrsub=f.nr?', Nr. '+f.nr:'';
 V.grundtext=[f.grund!=='x'&&f.grund,f.gtext].filter(Boolean).join(' ');
 V.israten=f.was!=='auf'?'1':'';V.isauf=f.was==='auf'?'1':'';V.wasr=f.was==='auf'?'Zahlungsaufschub':'Ratenzahlung';V.ratentext=b>0?ratenText(b,+(f.anz||3)).replace(/CHF/g,f.ccy||'CHF'):'';
 V.zartein=({Zwischenzeugnis:'ein Zwischenzeugnis',Arbeitszeugnis:'ein Arbeitszeugnis','Arbeitsbestätigung':'eine Arbeitsbestätigung'})[f.zart]||'';V.isvoll=f.zart&&f.zart!=='Arbeitsbestätigung'?'1':'';
 V.altadr=[m.str,[m.plz,m.ort].filter(Boolean).join(' ')].filter(Boolean).join('\n');V.neuadr=f.nstr&&f.nplz&&f.nort?f.nstr+'\n'+f.nplz+' '+f.nort:'';V.rnr=rec&&rec.nr||'';
 V.personen=[{n:myName(),nr:f.nr},...persons(L)].filter(p=>p.n).map(p=>p.n+(p.nr?', Versichertennummer '+p.nr:'')).join('\n');
 if(t.id==='miete'&&window.MietRechnung){const MR=window.MietRechnung,R=MR.calc(f.netto,f.vdat,+f.satz);V.nettot=f.netto>0?chf(f.netto):'';V.satzt=+f.satz?MR.proz(+f.satz):'';V.jetzt=MR.proz(R.jetzt);
  V.mrechn=R.st==='ja'?`Senkung wegen Referenzzinssatz: ${MR.proz(R.zins)}\nabzüglich 40 % der Teuerung: ${MR.proz(R.teu)}\nSenkung total: ${MR.proz(R.p)}\nNeuer Nettomietzins: ${chf(R.neu)} pro Monat`:''}
 V.refdat=d('refdat');V.refvia=f.refvia==='post'?'per Post':'per E-Mail';return V}
const flabel=(L,k)=>{const F=tplOf(L).F.find(x=>x[0]===k);return F?F[1].replace(/\?$/,''):({termin:'Kündigungstermin',altadr:'Deine Adresse',neuadr:'Neue Adresse',personen:'Name',grundtext:'Was stimmt nicht',ratentext:'Betrag',zartein:'Art des Zeugnisses',refsubj:'Betreff',refdat:'Datum',kft:'Kündigungsfrist',mrechn:'Eine mögliche Senkung',nettot:'Miete',satzt:'Zinssatz'}[k]||k)};
/* Fehlende Angaben stehen als «[… fehlt]» im Brief und sperren den Versand */
const miss=l=>'['+l+' fehlt]',MISS=/\[[^\[\]\n]{1,80} fehlt\]|\{[a-zäöü_]{1,20}\}/i,LEER=['permail','vomdat','nrsub'];
const sgpl=(s,wir)=>s.replace(/\[([^\[\]|]*)\|([^\[\]|]*)\]/g,(_,a,b)=>wir?b:a);
const fill=(s,L,V)=>sgpl(s,isWir(L)).replace(/\{(\w+)\}/g,(_,k)=>{const v=V[k];return v==null||v===''?LEER.includes(k)?'':miss(flabel(L,k)):LEER.includes(k)?v:String(v).trim()});
function compose(L,rec){const t=tplOf(L),T=t[L.lang]||t.de,V=vars(L,rec),ton=L.ton||'n',G=LANG[L.lang]||LANG.de;V.grundtext=sgpl(V.grundtext,isWir(L));
 const subj=L.esubj!=null?L.esubj:fill(T.s,L,V);let body=L.txt;
 if(body==null){const P=[];for(let p of T.b.split('\n\n')){let m,ok=true;while((m=p.match(/^(@[nfb]+|\?\w+) /))){const x=m[1];if(x[0]==='@'?!x.includes(ton):!V[x.slice(1)])ok=false;p=p.slice(m[0].length)}if(ok)P.push(fill(p,L,V))}
  const w=L.to.anr,n=rec?'':(L.to.kon||'').trim().split(/\s+/).pop(),hi=n&&w==='Frau'?(ton==='f'?G.ff:G.f)+n:n&&w==='Herr'?(ton==='f'?G.fh:G.h)+n:ton==='f'?G.gt:G.sdh;
  body=hi+'\n\n'+P.join('\n\n').replace(/^(Rufnummer: .+)\n\n(?=Kundennummer: )/m,'$1\n')+'\n\n'+G.gr}
 return {subj:clean(subj).replace(/\s+/g,' ').trim(),body:clean(body).trim()}}
const toLines=t=>[t.name,t.kon?[t.anr,t.kon].filter(Boolean).join(' '):'',t.zus,t.str,[t.plz,t.ort].filter(Boolean).join(' ')].map(x=>String(x||'').trim()).filter(Boolean);
/* Was fehlt noch? mode 'post', 'mail' oder '' (nur Inhalt). Leere Liste = darf raus. */
function missing(L,mode,rec){const t=tplOf(L),f=L.f,m=me(),O=[],to=rec||L.to;
 if(!m.vor||!m.nach)O.push(['me','Dein Vor- und Nachname']);if(!m.str||!m.plz||!m.ort)O.push(['me','Deine Adresse']);
 if(!t.viele||rec){if(!to.name)O.push(['to','Empfänger']);else if(mode==='post'&&!(to.plz&&to.ort&&(to.str||to.zus)))O.push(['to','Postadresse des Empfängers']);if(mode==='mail'&&!mailOk(to.mail))O.push(['mail','E-Mail-Adresse des Empfängers'])}
 for(const [k,l,ty,o] of t.F){if(o.when&&!o.when(f))continue;const v=f[k];if((o.req||o.reqIf&&o.reqIf(f))&&(v==null||v===''||ty==='money'&&!(v>0)||ty==='date'&&!dOk(v)))O.push([k,l.replace(/\?$/,'')])}
 const c=calc(L);if(t.id==='wohnung'&&f.tm&&!c.termin)O.push([f.tm==='tman'?'tman':'tm','Kündigungstermin']);
 if(t.kind==='k'&&(c.due&&c.due<heute()||c.termin&&c.termin<heute()))O.push(['tman','Ein Termin, der noch möglich ist']);
 const C=compose(L,rec);if(!C.subj)O.push(['txt','Betreff']);if(C.body.length<30)O.push(['txt','Brieftext']);const z=(C.subj+'\n'+C.body).match(MISS);if(z&&!O.length)O.push(['txt','Im Text steht noch '+z[0]]);return O}
/* Angaben für das PDF. Bei Post immer Platz für die Unterschrift von Hand, nie ein eingefügtes Bild. */
function doc(L,rec,mode){const t=tplOf(L),m=me(),C=compose(L,rec),G=LANG[L.lang]||LANG.de,to=rec||L.to,post=mode==='post',i=C.body.lastIndexOf(G.gr),cut=i>=0&&i+G.gr.length===C.body.length;
 return {from:[adults(L).join(', '),m.str,[m.plz,m.ort].filter(Boolean).join(' '),m.tel,m.mail].filter(Boolean),to:toLines(to),ein:post&&(t.kind==='k'||t.ein)?G.ein:'',datum:[m.ort,long(heute())].filter(Boolean).join(', '),subj:C.subj,body:(cut?C.body.slice(0,i):C.body).trim(),gr:cut?G.gr:'',sign:adults(L),
  sig:!post&&m.sig&&L.sigon!==0&&!isWir(L)?{url:m.sig,w:m.sigw||600,h:m.sigh||200}:null,linie:post,zu:t.id==='wohnung'&&L.f.ehe==='ja'&&!adults(L).some(n=>nz(n)===nz(L.f.ehename))?L.f.ehename:'',zuT:G.zu}}
const fname=(L,rec)=>(titel(L)+' '+((rec||L.to).name||'')).replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').slice(0,70)+'-'+heute()+'.pdf';
const mkPdf=async(L,rec,mode)=>{const D=doc(L,rec,mode);return {...await pdf(D,D.subj),D,name:fname(L,rec)}};

/* ---------- Speichern ---------- */
const letters=()=>S().letters=S().letters||[],get=id=>letters().find(x=>x.id===id);
/* nach dem Abgleich mit einem anderen Fenster immer das aktuelle Objekt nehmen */
const cur=()=>{if(BR.own!==S())BR.L=null;/* anderes Konto: angefangenen Brief nicht mitnehmen */return BR.L&&(get(BR.L.id)||BR.L)};
const keep=L=>{if(!get(L.id))letters().push(L);return save()};
const hist=(L,t)=>{L.hist=[...(L.hist||[]),{d:heute(),t}].slice(-30)};
const who=L=>{const n=(L.rec||[]).length;return tplOf(L).viele?n+(n===1?' Firma':' Firmen'):L.to.name||'ohne Empfänger'};
const titel=L=>L.tpl==='nachfrage'?'Nachfrage':tplOf(L).de.t;
const VK=['nr','tel','kf','ende','form','dienst','vart','bez','objekt','tm'],TK=['str','zus','plz','ort','mail','msrc','murl','anr','kon'];
/* Vertrag merken, damit man ihn nur einmal eingibt */
function rememberVtr(L){const t=tplOf(L);if(!t.art||!L.to.name)return;const s=S();s.vtr=s.vtr||[];const eq=x=>x.art===t.art&&nz(x.who)===nz(L.to.name);
 let v=s.vtr.find(x=>x.id===L.vid&&eq(x))||s.vtr.find(x=>eq(x)&&(!x.nr||!L.f.nr||x.nr===L.f.nr));if(!v){v={id:uid('v'),art:t.art};s.vtr.push(v)}
 L.vid=v.id;v.who=L.to.name;for(const k of TK)if(L.to[k])v[k]=L.to[k];if(t.id!=='zeugnis')for(const k of VK)if(L.f[k])v[k]=L.f[k]}
function applyVtr(L,v){const s='aus deinem Vertrag';L.vid=v.id;L.to={name:v.who};for(const k of TK)L.to[k]=v[k]||'';L.src.to=s;const has=new Set(tplOf(L).F.map(x=>x[0]));if(L.tpl!=='zeugnis')for(const k of VK)if(v[k]&&has.has(k)){L.f[k]=v[k];L.src[k]=s}}

/* ---------- Adressen aus Rechnungen und bekannten Firmen ---------- */
/* QR-Rechnung: Zeile 4 = Empfänger der Zahlung, Zeile 20 = Rechnungsempfänger (meistens man selbst) */
function spcAdr(raw,o){const L=String(raw||'').split(/\r?\n/);if(L[0]!=='SPC')return null;const g=i=>(L[i]||'').trim(),a={name:g(o+1),str:'',plz:'',ort:''};if(!a.name)return null;
 if(g(o)==='S'){a.str=[g(o+2),g(o+3)].filter(Boolean).join(' ');a.plz=g(o+4);a.ort=g(o+5)}else{const m=(g(o+3)||g(o+5)).match(/^(?:CH-?)?(\d{4})\s+(.+)$/);a.str=g(o+2);if(m){a.plz=m[1];a.ort=m[2]}}return a}
function myAdrGuess(){for(const b of [...(S().bills||[])].reverse()){const a=spcAdr(b.qrRaw,20);if(a&&a.plz&&a.str)return {...a,bill:b}}return null}
function known(L){const t=tplOf(L),out=[],seen=new Set(),add=x=>{const k=nz(x.name);if(k&&!seen.has(k)){seen.add(k);out.push(x)}};
 (S().vtr||[]).filter(v=>v.art===t.art||t.own||t.viele).forEach(v=>add({name:v.who,v,s:'aus deinen Verträgen'}));
 ANB.filter(a=>a.to&&a.art===t.art).forEach(a=>add({name:a.to.name,a,s:'geprüft auf '+a.src.l}));
 const cat={handy:['Telekom'],kk:['Gesundheit','Versicherung'],miete:['Wohnen'],vers:['Versicherung'],arbeit:[]}[t.art];
 [...(S().bills||[])].reverse().filter(b=>!cat||cat.includes(b.cat)).forEach(b=>add({name:b.who,b,s:'aus einer Rechnung'}));
 if(t.own||t.viele)letters().forEach(l=>l!==L&&l.to&&add({name:l.to.name,l,s:'aus einem früheren Brief'}));return out}
function useKnown(L,x){if(x.v){applyVtr(L,x.v);return}const T=L.to={name:x.name};
 if(x.a){Object.assign(T,x.a.to);T.msrc=x.a.src.l;T.murl=x.a.src.u}else if(x.b){const a=spcAdr(x.b.qrRaw,4);if(a)Object.assign(T,{str:a.str,plz:a.plz,ort:a.ort});T.name=x.b.who}else if(x.l)for(const k of TK)T[k]=x.l.to[k]||'';L.src.to=x.s}

/* ---------- Angaben aus einem Dokument lesen (nur auf dem Gerät, immer mit Bestätigung) ---------- */
function facts(txt,L){const out=[],m=me(),has=k=>tplOf(L).F.some(x=>x[0]===k),add=(k,l,v,a)=>out.push({k,l,v,a});
 let a=null;try{a=A.analyze(txt)}catch(e){}if(a&&a.issuer&&!L.to.name)add('name','Firma',a.issuer);
 [...new Set((txt.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)||[]).map(x=>x.replace(/\.$/,'')))].filter(e=>nz(e)!==nz(m.mail)&&mailOk(e)).slice(0,3).forEach(e=>add('mail','E-Mail-Adresse',e));
 if(has('nr')){const x=txt.match(/(?:polic(?:e|en)|vertrags?|kunden|versicherten|mitglied(?:er|s)?|rechnungs)[ -]*(?:nr|nummer|no)\b[.: ]*([A-Z0-9][A-Z0-9 .\/-]{2,22})/i)||txt.match(/\bpolice\b[.: ]+([A-Z0-9][A-Z0-9 .\/-]{2,22})/i);
  if(x){const v=x[1].split(/ {2,}/)[0].replace(/(?: [A-Za-z]{2,})+\s*$/,'').replace(/[ .\/-]+$/,'').trim();if(/\d{3}/.test(v)&&!/^756[. ]?\d{4}/.test(v))add('nr',flabel(L,'nr'),v)}}
 if(has('tel')){const x=txt.match(/\b07[5-9][ ./]?\d{3}[ .]?\d{2}[ .]?\d{2}\b/);if(x)add('tel','Rufnummer',x[0])}
 const ln=txt.split('\n').map(x=>x.trim());for(let i=1;i<ln.length;i++){const x=ln[i].match(/^(?:CH[- ])?([1-9]\d{3}) +([A-ZÄÖÜ][A-Za-zÄÖÜäöüéèàâô. -]{2,28})$/),st=x&&ln[i-1].match(/^(?:.{3,40} \d{1,4} ?[a-z]?|Postfach.*)$/i);if(st&&x[1]!==m.plz&&nz(st[0])!==nz(m.str)){add('adr','Adresse',st[0]+', '+x[1]+' '+x[2].trim(),{str:st[0],plz:x[1],ort:x[2].trim()});break}}
 if(a){if(has('ende')&&dOk(a.frist)&&a.fristLabel==='Läuft ab am')add('ende','Vertragsende',a.frist);if(has('betrag')&&a.amt&&!L.f.betrag)add('betrag','Betrag',a.amt);if(has('rdat')&&dOk(a.docDate)&&!L.f.rdat)add('rdat','Datum',a.docDate)}return out}
async function readDoc(x,L){const n=x.title||x.who||'Dokument';sheet(`<h2>Dokument lesen</h2><p class="s" id="bf_rd" role="status" style="margin:10px 0 16px;font-size:15px">«${esc(n)}» wird auf deinem Gerät gelesen. Nichts wird gesendet.</p><button class="btn ghost w" id="bf_rx">Abbrechen</button>`);layer.querySelector('#bf_rx').onclick=close;const st=layer.querySelector('#bf_rd');
 let txt='';try{const b=x.fileKey&&await A.idbGet(x.fileKey);if(!b)throw 0;const p=x.fileType==='pdf'||/pdf/.test(b.type||''),cs=await A.fileToCanvases(new File([b],p?'x.pdf':'x.jpg',{type:p?'application/pdf':b.type||'image/jpeg'}));txt=(cs.text||'').trim();
  if(txt.length<40)txt=await A.ocrText(A.region(cs[0],0,0,cs[0].width,cs[0].height,2000),v=>{if(layer.contains(st))st.textContent='Text wird erkannt: '+v+' %'})}catch(e){txt=''}
 if(!layer.contains(st))return;const R=txt?facts(txt,L):[];
 if(!R.length){sheet(`<h2>Nichts gefunden</h2><p style="margin:10px 0 16px">In diesem Dokument hat die App keine Nummer, Adresse oder E-Mail erkannt. Bitte trag die Angaben von Hand ein.</p><button class="btn w" id="bf_ok">Verstanden</button>`);layer.querySelector('#bf_ok').onclick=close;return}
 const show=r=>['ende','rdat'].includes(r.k)?long(r.v):r.k==='betrag'?chf(r.v):r.v;
 sheet(`<h2>Stimmt das?</h2><p class="s" style="margin:6px 0 12px;font-size:15px">Das steht in «${esc(n)}». Vergleiche es mit dem Papier. Entferne den Haken, wenn etwas falsch ist.</p><div class="card list">${R.map((r,i)=>`<label class="row" style="cursor:pointer"><input type="checkbox" class="bf-c" data-fk="${i}" ${R.findIndex(z=>z.k===r.k)===i?'checked':''}><span class="grow"><span class="s">${esc(r.l)}</span><br><span class="t" style="overflow-wrap:anywhere">${esc(show(r))}</span></span></label>`).join('')}</div><button class="btn w" style="margin-top:14px" id="bf_ok">Stimmt, übernehmen</button><button class="btn ghost w" style="margin-top:10px" id="bf_no">Nicht übernehmen</button>`);
 const K=[...layer.querySelectorAll('[data-fk]')];K.forEach((c,i)=>c.onchange=()=>{if(c.checked)K.forEach((o,j)=>{if(o!==c&&R[j].k===R[i].k)o.checked=false})});
 layer.querySelector('#bf_no').onclick=close;layer.querySelector('#bf_ok').onclick=()=>{const s='aus «'+n+'», von dir bestätigt';K.forEach((c,i)=>{if(!c.checked)return;const r=R[i];if(r.k==='mail'){L.to.mail=r.v;L.to.msrc=s;L.to.murl=''}else if(r.k==='adr')Object.assign(L.to,r.a);else if(r.k==='name'){L.to.name=r.v;L.src.to=s}else{L.f[r.k]=r.v;L.src[r.k]=s}});close();keep(L);render();toast('Übernommen')}}

/* ---------- Sprache verstehen: welcher Brief ist gemeint? ---------- */
function match(txt,strict){const n=nz(txt),W=n.split(/[^a-z0-9]+/).filter(w=>w.length>2);if(!W.length)return[];const kd=/kundig/.test(n);
 return TPL.filter(t=>!t.hidden).map(t=>{const K=nz(t.kw+' '+t.de.t).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!/^(kundig|oder|anderes|der|alle)/.test(w));let s=0;
  for(const w of W){if(/^(kundig|oder|der|die|das|mein|ich|will|den|und)/.test(w))continue;if(K.includes(w))s+=3;else if(w.length>4&&K.some(k=>k.length>4&&(k.startsWith(w)||w.startsWith(k)||w.includes(k)||k.includes(w))))s+=2;else if(K.some(k=>k.startsWith(w)))s+=1}
  if(kd)s=t.kind==='k'?s+(s||!strict?2:0):s-3;return{t,s}}).filter(x=>x.s>=(strict?3:1)).sort((a,b)=>b.s-a.s)}
/* Spracheingabe für Erinnerungen: nur melden, wenn klar ein Brief gemeint sein kann */
const intent=txt=>{const n=nz(txt);if(!/kundig|brief|schreib|reklam|beschwer|meld|verlang|adressander|adresse ander|raten|aufschub|zeugnis|falsche rechnung/.test(n))return null;const M=match(txt,1);return M.length?M[0].t:null};
const FIRMEN=/swisscom|sunrise|salt\b|wingo|yallo|lebara|quickline|gomo\b|coop mobile|migros mobile|aldi suisse mobile|lidl connect|post mobile|helsana|css\b|swica|concordia|sanitas|visana|kpt\b|assura|groupe mutuel|mobiliar|axa\b|zurich\b|allianz|baloise|generali|helvetia|vaudoise/i;
function provOf(txt){const n=' '+nz(txt)+' ',P=[...(S().vtr||[]).map(v=>v.who),...(S().bills||[]).map(b=>b.who)].find(w=>{const k=nz(w).split(/\s+/)[0];return k.length>3&&n.includes(' '+k)});if(P)return P;const m=String(txt).match(FIRMEN);return m?/^(css|axa|kpt)$/i.test(m[0])?m[0].toUpperCase():m[0].replace(/^./,c=>c.toUpperCase()):''}

/* ---------- Ansichten ---------- */
const pill=(k,big)=>{const [t,c]=(big?LABT:LABS)[k];return `<span class="pill ${c}">${t}</span>`};
const link=s=>s?`<a class="s" href="${esc(s.u)}" target="_blank" rel="noopener" style="color:var(--headt);text-decoration:underline">Quelle: ${esc(s.l)}</a>`:'';
const head=(h,sub)=>`<div class="top" style="padding-bottom:20px"><div class="brand">${A.TBACK}</div><h1 style="font-size:28px">${esc(h)}</h1>${sub?`<p style="margin-top:8px">${sub}</p>`:''}</div>`;
const icon=t=>`<span class="ic">${IC[t.ic]||IC.Briefe}</span>`,CHEV='<span class="chev">›</span>',HINW='<p class="note">Vorlage, keine Rechtsberatung. ';
const lbl=(id,l,frei)=>`<label for="${id}"><span>${esc(l)}</span>${frei?`<span>${frei===1?'freiwillig':frei}</span>`:''}</label>`;
const frage=(h,p,ja,nein,fn)=>{sheet(`<h2>${h}</h2><p style="margin:12px 0 18px">${p}</p><div class="row-btns"><button class="btn alt" id="no">${nein}</button><button class="btn" id="yes">${ja}</button></div>`);layer.querySelector('#no').onclick=close;layer.querySelector('#yes').onclick=()=>{close();fn()}};
const q1=x=>app.querySelector(x),qa=x=>[...app.querySelectorAll(x)];
const go=(v,L)=>{BR.v=v;if(L!==undefined){BR.L=L;BR.own=S()}S().tab='brief';save();render();window.scrollTo(0,0)};
const fresh=()=>{const y=scrollY;render();scrollTo(0,y)};
const GR=[...new Set(TPL.filter(t=>!t.hidden).map(t=>t.g))],TOP=['handy','kk','wohnung','adresse'];

function newL(id,o){const t=TPL.find(x=>x.id===id),m=me(),L={id:uid('l'),tpl:id,lang:'de',st:'entwurf',ton:'n',to:{name:''},f:{},src:{},made:heute()};for(const [k,,,x] of t.F)if(x.def)L.f[k]=x.def;if(t.viele)L.rec=[];
 if(t.multi)L.mit=(m.mit||[]).map(p=>({id:p.id,n:p.n,kind:p.kind||0,nr:p.nr||'',on:0}));
 const V=(S().vtr||[]).filter(v=>t.art&&v.art===t.art);if(o&&o.name){L.to.name=o.name;const k=known(L).find(x=>nz(x.name).split(/\s+/)[0]===nz(o.name).split(/\s+/)[0]);if(k)useKnown(L,k)}else if(V.length===1)applyVtr(L,V[0]);
 objekt(L);return L}
/* Wohnung = eigene Adresse, solange nichts anderes eingetragen ist */
const objekt=L=>{const m=me();if(['wohnung','mangel','miete'].includes(L.tpl)&&!L.f.objekt&&m.str&&m.plz){L.f.objekt=`Wohnung ${m.str}, ${m.plz} ${m.ort}`;L.src.objekt='aus deiner Adresse, ergänze wenn nötig Stock und Zimmer'}};
function start(id,o){const t=TPL.find(x=>x.id===id);if(!t)return;o=o||{};/* zuerst rechnen, dann schreiben */if(id==='miete'&&!o.miete&&A.miete){A.miete();return}close();const L=newL(id,o),has=k=>t.F.some(x=>x[0]===k),b=o.bill,s='aus dieser Rechnung',set=(k,v)=>{if(has(k)&&v){L.f[k]=v;L.src[k]=s}};
 if(b){const k=known(L).find(x=>x.v&&nz(x.name)===nz(b.who));useKnown(L,k||{b,name:b.who,s});L.bid=b.id;set('betrag',b.amt);L.f.ccy=b.ccy||'CHF';const r=String(b.qrRaw||''),d=r.match(/\/11\/(\d\d)(\d\d)(\d\d)/),n=r.match(/\/10\/([^\/\n]{1,30})/);if(d)set('rdat',`20${d[1]}-${d[2]}-${d[3]}`);if(n&&['rechnung','raten'].includes(id))set('nr',n[1].trim())}
 if(o.miete){const x=o.miete,z='aus dem Miet-Check';Object.assign(L.f,{netto:x.netto,satz:String(x.satz),vdat:x.dat});L.src.netto=L.src.satz=L.src.vdat=z}
 BR.edit=0;BR.ok=0;BR.mode='';go('data',L);const D=o.doc||b;if(D&&D.fileKey&&(o.doc||!L.to.mail))readDoc(D,L)}

const V={
start(){const q=BR.q.trim(),M=q?match(q).map(x=>x.t):null,top=!q&&BR.g==='Alle',L=M||TPL.filter(t=>!t.hidden&&(BR.g==='Alle'||t.g===BR.g)),dr=letters().filter(l=>l.st==='entwurf').slice(-2).reverse();
 const row=t=>`<button class="row" data-bt="${t.id}">${icon(t)}<span class="grow"><span class="t">${esc(t.de.t)}</span><br><span style="display:inline-block;margin-top:4px">${pill(t.lab)}</span></span>${CHEV}</button>`;
 app.innerHTML=head('Brief schreiben','Kündigen, melden, reklamieren. Die App füllt aus, du kontrollierst.')+`
<div class="sec"><button class="card" id="bf_mic" style="width:100%;text-align:left;display:flex;gap:14px;align-items:center;padding:16px;border:0;background:var(--head);color:#fff;font:inherit;cursor:pointer"><span class="ic" style="background:#fff3;color:inherit;border-radius:50%;width:48px;height:48px">${A.IC_MIC}</span><span class="grow"><b style="font-size:17px">Sprechen</b><br><span style="font-size:14px">z. B. «Ich will mein Handy-Abo kündigen»</span></span></button></div>
<label class="search" style="margin-top:12px"><input id="bf_q" type="search" placeholder="Suchen, z. B. Miete" value="${esc(BR.q)}" aria-label="Vorlage suchen"></label>
<div class="chips" style="padding-top:14px" role="group" aria-label="Thema">${['Alle',...GR].map(g=>`<button aria-pressed="${!q&&BR.g===g}" data-bg="${esc(g)}">${esc(g)}</button>`).join('')}</div>
${top&&dr.length?`<div class="sec"><h2>Angefangen</h2><div class="card list">${dr.map(lrow).join('')}</div></div>`:''}
${top?`<div class="sec"><h2>Häufig</h2><div class="card list">${TOP.map(i=>row(TPL.find(t=>t.id===i))).join('')}</div></div><div class="sec"><h2>Weitere</h2><div class="card list">${L.filter(t=>!TOP.includes(t.id)).map(row).join('')}</div></div>`:`<div class="sec"><div class="card list">${L.map(row).join('')||'<p class="empty">Dafür gibt es noch keine Vorlage.</p>'}</div></div>`}
<p class="note">Vorlagen, keine Rechtsberatung. Alles bleibt auf deinem Gerät, bis du selbst sendest.</p>`;
 qa('[data-bt]').forEach(b=>b.onclick=()=>start(b.dataset.bt,q?{name:provOf(q)}:null));bindRows();
 qa('[data-bg]').forEach(b=>b.onclick=()=>{BR.g=b.dataset.bg;BR.q='';const x=b.parentNode.scrollLeft;fresh();q1('.chips').scrollLeft=x});
 const i=q1('#bf_q');i.oninput=()=>{BR.q=i.value;const p=i.selectionStart;fresh();const n=q1('#bf_q');n.focus();n.setSelectionRange(p,p)};q1('#bf_mic').onclick=speak},

data(){const L=cur(),t=tplOf(L),f=L.f,m=me(),a=anb(L),T=L.to,okMe=m.vor&&m.nach&&m.str&&m.plz&&m.ort,okTo=!t.viele&&L.src.to&&T.name,K=[],N=[];
 const kr=(k,l,v,s)=>K.push(`<button class="row" data-kn="${k}"><span class="ic" style="background:var(--oksoft);color:var(--ok);font-weight:800">✓</span><span class="grow"><span class="s">${esc(l)}</span><br><span class="t" style="overflow-wrap:anywhere">${v}</span><br><span class="s">${esc(s)}</span></span>${CHEV}</button>`);
 if(okMe)kr('me','Von',esc(myName())+'<br>'+esc(`${m.str}, ${m.plz} ${m.ort}`),'aus deinen Angaben');
 if(okTo)kr('to','An',toLines(T).map(esc).join('<br>')+(T.mail?'<br>'+esc(T.mail):''),L.src.to);
 const inp=(k,l,ty,o)=>{const v=f[k]==null?'':f[k],id='bf_'+k,lab=lbl(id,l,o.req||o.reqIf&&o.reqIf(f)?0:1),h=o.hint?`<p class="s" style="margin:4px 0 2px">${esc(o.hint)}</p>`:'';
  if(ty==='select'){const O=o.def||o.o[0][0]===''?o.o:[['','Bitte wählen'],...o.o];return `<div class="field">${lab}<select id="${id}" data-bk="${k}" ${o.re?'data-re="1"':''}>${O.map(([x,y])=>`<option value="${esc(x)}" ${String(v)===x?'selected':''}>${esc(y)}</option>`).join('')}</select>${h}</div>`}
  if(ty==='area')return `<div class="field">${lab}<textarea id="${id}" data-bk="${k}" rows="3" placeholder="${esc(o.ph||'')}">${esc(v)}</textarea>${h}</div>`;
  return `<div class="field">${lab}<input id="${id}" data-bk="${k}" ${ty==='date'?'type="date"':ty==='money'?'inputmode="decimal" data-money="1"':`type="${o.mode==='tel'?'tel':'text'}"${o.mode==='numeric'?' inputmode="numeric" maxlength="4"':''}`} value="${esc(ty==='money'&&typeof v==='number'?v.toFixed(2):v)}" placeholder="${esc(ty==='money'?'0.00':o.ph||'')}" autocomplete="off">${h}</div>`};
 for(const [k,l,ty,o] of t.F){if(o.when&&!o.when(f))continue;const v=f[k];if(L.src[k]&&v!=null&&v!=='')kr(k,l.replace(/\?$/,''),esc(ty==='date'?long(v):ty==='money'?chf(v).replace('CHF',f.ccy||'CHF'):ty==='select'?(o.o.find(x=>x[0]===v)||[0,v])[1]:v),L.src[k]);
  else{N.push(inp(k,l,ty,o));if(k==='tm'&&v==='tman')N.push(inp('tman','Kündigen auf','date',{req:1}))}}
 const KN=t.viele||okTo?[]:known(L).slice(0,6),BSP={handy:'z. B. Swisscom',kk:'z. B. Helsana',miete:'z. B. Muster Verwaltung AG',vers:'z. B. Muster Versicherung AG',arbeit:'Dein Arbeitgeber'}[t.art]||'z. B. Muster AG';
 const ti=(k,l,frei,x)=>`<div class="field"${x&&x.w?` style="flex:${x.w};border-bottom:1px solid var(--line)"`:''}>${lbl('bf_t'+k,l,frei)}<input id="bf_t${k}" data-to="${k}" value="${esc(T[k]||'')}" autocomplete="off" ${x&&x.a||''}></div>`;
 const toBox=t.viele||okTo?'':`<div class="sec"><h2>An wen?</h2>${KN.length?`<div class="chips" style="padding:0 0 10px" role="group" aria-label="Bekannte Firmen">${KN.map((x,i)=>`<button type="button" data-kf="${i}">${esc(x.name)}</button>`).join('')}</div>`:''}<div class="card">
${ti('name','Firma oder Name',0,{a:`placeholder="${esc(BSP)}"`})}${ti('zus','Zusatz',1,{a:'placeholder="z. B. Postfach oder Abteilung"'})}${ti('str','Strasse und Nummer')}
<div style="display:flex">${ti('plz','PLZ',0,{w:'0 0 34%',a:'inputmode="numeric" maxlength="4"'})}${ti('ort','Ort',0,{w:1})}</div>${ti('mail','E-Mail','für den Versand per E-Mail',{a:'type="email" autocapitalize="off" placeholder="steht auf Rechnung oder Webseite"'})}
<div style="display:flex"><div class="field" style="flex:0 0 34%"><label for="bf_tanr">Anrede</label><select id="bf_tanr" data-to="anr">${['','Frau','Herr'].map(x=>`<option value="${x}" ${x===(T.anr||'')?'selected':''}>${x||'–'}</option>`).join('')}</select></div>${ti('kon','Ansprechperson',1,{w:1})}</div></div>
<p class="s" style="margin:8px 4px 0">Die App rät nie eine Adresse. Nimm sie von der Rechnung, vom Vertrag oder von der offiziellen Webseite.</p></div>`;
 const mit=t.multi?`<div class="sec"><h2>${t.multi==='kk'?'Für wen noch?':'Wer steht noch im Mietvertrag?'}</h2><div class="card list">${(L.mit||[]).map((p,i)=>`<div class="row"><input type="checkbox" class="bf-c" data-mi="${i}" ${p.on?'checked':''} aria-label="${esc(p.n)}"><span class="grow"><span class="t">${esc(p.n)}</span>${p.kind?' <span class="pill">unter 18</span>':''}${p.on&&t.multi==='kk'?`<br><input data-mn="${i}" value="${esc(p.nr||'')}" placeholder="Versichertennummer" aria-label="Versichertennummer ${esc(p.n)}" autocomplete="off" style="width:100%;border:0;border-bottom:1px solid var(--line);background:none;padding:8px 0">`:''}</span></div>`).join('')||'<p class="s" style="margin:12px 14px">Nur du.</p>'}</div><button class="btn alt w" style="margin-top:10px" id="bf_mp">Person hinzufügen</button>${t.id==='wohnung'?'<p class="s" style="margin:8px 4px 0">Alle, die den Vertrag unterschrieben haben, müssen auch die Kündigung unterschreiben.</p>':''}</div>`:'';
 const recs=t.viele?`<div class="sec"><h2>Wer soll es wissen?</h2><div class="card list">${(L.rec||[]).map((r,i)=>`<div class="row"><span class="grow"><span class="t">${esc(r.name)}</span><br><span class="s" style="overflow-wrap:anywhere">${esc(r.mail||'E-Mail-Adresse fehlt noch')}</span></span>${r.st==='ok'?'<span class="pill g">gesendet</span>':`<button class="btn ghost" style="min-height:44px;padding:0 12px;font-size:14px" data-rec="${i}">Ändern</button>`}</div>`).join('')||'<p class="s" style="margin:12px 14px">Zum Beispiel Bank, Krankenkasse, Versicherung, Arbeitgeber, Handy-Anbieter.</p>'}</div><button class="btn alt w" style="margin-top:10px" id="bf_ra">Empfänger hinzufügen</button></div>`:'';
 app.innerHTML=head(titel(L),pill(label(L).k))+`
${okMe?'':'<div class="sec" style="padding-bottom:0"><button class="card" id="bf_me" style="width:100%;text-align:left;border:2px solid var(--red);padding:14px 16px;font:inherit;color:inherit;cursor:pointer"><b>Zuerst: Wer bist du?</b><br><span class="s">Name und Adresse für den Briefkopf. Das gibst du nur einmal ein.</span></button></div>'}
${t.tip?`<div class="sec" style="padding-bottom:0"><div class="warnbox" style="margin:0">${esc(t.tip.t)}${t.tip.src?'<br>'+link(t.tip.src):''}</div></div>`:''}
${K.length?`<div class="sec"><h2>Weiss die App schon</h2><div class="card list">${K.join('')}</div></div>`:''}
${toBox}${a?`<div class="sec" style="padding-bottom:0"><div class="card" style="padding:14px 16px"><b>${esc(a.n)}</b><p style="margin:4px 0">${esc(a.t)}</p>${link(a.src)}</div></div>`:''}${recs}
${N.length?`<div class="sec"><h2>${K.length>1?'Fehlt noch':'Deine Angaben'}</h2><div class="card">${N.join('')}</div></div>`:''}${mit}
${!t.viele&&[...(S().files||[]),...(S().bills||[])].some(x=>x.fileKey)?'<div class="sec" style="padding-bottom:0"><button class="btn alt w" id="bf_read">Angaben aus einem Dokument lesen</button></div>':''}
<div class="sec"><button class="btn w" style="min-height:54px;font-size:17px" id="bf_next">Weiter zum Brief</button></div>`;
 bindData(L,KN)},

letter(){const L=cur(),t=tplOf(L),C=calc(L),X=compose(L,t.viele?(L.rec||[])[0]:null),ed=BR.edit;
 const mark=s=>esc(s).replace(/\[[^\[\]\n]{1,80} fehlt\]/g,z=>`<button type="button" data-fx style="border:0;font:inherit;background:var(--warnsoft);color:var(--warn);font-weight:700;border-radius:6px;padding:1px 6px;cursor:pointer">${z}</button>`);
 app.innerHTML=head('Dein Brief',esc(titel(L)))+`
${t.kind==='k'?`<div class="sec" style="padding-bottom:0"><div class="card" style="padding:16px;border:0;background:var(--head);color:#fff"><span style="font-size:14px">Kündigung auf</span><br><b style="font-size:24px;letter-spacing:-.02em">${C.termin?long(C.termin):'nächstmöglichen Termin'}</b><p style="margin:8px 0 0;font-size:14.5px">${esc(C.how||'Wähle zuerst, auf wann man kündigen kann.')}</p>${C.due&&C.due>=heute()?`<p style="margin:8px 0 0;font-weight:700">Am besten bis ${long(sendBy(C.due))} absenden.</p>`.replace('bis '+long(heute()),'heute'):''}${t.id==='kk'?'':'<button type="button" class="btn" id="bf_dt" style="margin-top:12px;min-height:44px;padding:0 14px;font-size:14px;background:#fff3;color:#fff">Anderes Datum</button>'}</div>${C.warn?`<div class="warnbox">${esc(C.warn)}</div>`:''}</div>`:''}
<div class="chips" style="padding-top:16px" role="group" aria-label="Ton">${[['n','Neutral'],['f','Freundlich'],['b','Bestimmt']].map(([k,l])=>`<button aria-pressed="${(L.ton||'n')===k}" data-ton="${k}">${l}</button>`).join('')}</div>
<div class="sec"><div class="card" style="padding:16px">${ed?`<label class="s" for="bf_es">Betreff</label><input id="bf_es" value="${esc(X.subj)}" style="width:100%;border:0;border-bottom:1px solid var(--line);background:none;font-weight:700;font-size:16px;padding:6px 0;margin-bottom:12px"><label class="s" for="bf_et">Text</label><textarea id="bf_et" style="width:100%;border:0;background:none;font:inherit;color:inherit;font-size:16px;line-height:1.5;min-height:46vh;resize:vertical">${esc(X.body)}</textarea>`
 :`<p class="s" style="margin:0 0 12px;white-space:pre-line">${esc(t.viele?'An alle gewählten Firmen':toLines(L.to).join('\n')||'Empfänger fehlt')}</p><p style="font-weight:700;margin:0 0 12px">${mark(X.subj)}</p><div id="bf_txt" style="white-space:pre-line;line-height:1.55;overflow-wrap:anywhere">${mark(X.body)}</div><p style="margin:14px 0 0">${adults(L).map(esc).join('<br>')||mark(miss('Dein Name'))}</p>`}</div>
${ed?'<div class="row-btns"><button class="btn ghost" id="bf_ec">Abbrechen</button><button class="btn" id="bf_eo">Übernehmen</button></div>':`<div class="row-btns"><button class="btn alt" id="bf_ed">Text ändern</button><button class="btn alt" id="bf_bk">Angaben ändern</button></div>${L.txt!=null||L.esubj!=null?'<div class="warnbox">Du hast den Text selbst geändert. Neue Angaben werden darum nicht mehr automatisch eingesetzt. <button type="button" id="bf_rs" style="border:0;background:none;font:inherit;font-weight:800;color:inherit;text-decoration:underline;padding:6px 0;cursor:pointer">Vorlage neu einsetzen</button></div>':''}<button class="btn w" style="margin-top:12px;min-height:54px;font-size:17px" id="bf_go">Weiter: Kontrollieren</button>`}</div>${HINW}Lies den Text durch, bevor du ihn sendest.</p>`;
 qa('[data-fx]').forEach(b=>b.onclick=()=>go('data'));
 qa('[data-ton]').forEach(b=>b.onclick=()=>{const k=b.dataset.ton,set=()=>{L.txt=L.esubj=null;L.ton=k;BR.edit=0;keep(L);fresh()};if(L.txt!=null||L.esubj!=null||ed)frage('Ton wechseln?','Die Vorlage wird neu eingesetzt. Deine eigenen Änderungen am Text gehen verloren.','Wechseln','Abbrechen',set);else set()});
 const dt=q1('#bf_dt');if(dt)dt.onclick=()=>termSheet(L);
 if(ed){q1('#bf_ec').onclick=()=>{BR.edit=0;render()};q1('#bf_eo').onclick=()=>{const s=q1('#bf_es').value.trim(),b=q1('#bf_et').value.trim();if(s!==X.subj)L.esubj=s;if(b!==X.body)L.txt=b;BR.edit=0;keep(L);render();window.scrollTo(0,0)};return}
 q1('#bf_ed').onclick=()=>{BR.edit=1;fresh()};q1('#bf_bk').onclick=()=>go('data');const rs=q1('#bf_rs');if(rs)rs.onclick=()=>{const o=[L.txt,L.esubj];L.txt=L.esubj=null;keep(L);render();toast('Vorlage eingesetzt',()=>{[L.txt,L.esubj]=o;keep(L);render()})};
 q1('#bf_go').onclick=()=>{BR.ok=0;go(t.viele?'many':'check')}},

check(){const L=cur(),t=tplOf(L),B=label(L),X=compose(L),mode=BR.mode&&B.k!=='brief'?BR.mode:B.k==='mail'?'mail':'post',ml=mode==='mail',MM=missing(L,mode),T=L.to,C=calc(L),frist=C.due&&C.due>=heute();
 const dup=letters().find(l=>l.id!==L.id&&l.tpl===L.tpl&&l.sent&&days(l.sent)>-90&&nz(l.to&&l.to.name)===nz(T.name)&&(l.f&&l.f.nr||'')===(L.f.nr||'')&&(!L.bid||l.bid===L.bid)&&L.tpl!=='nachfrage');
 const R=(k,v,s)=>`<div style="padding:14px 16px;border-bottom:1px solid var(--line)"><span class="s">${k}</span><div style="font-size:19px;font-weight:700;line-height:1.35;overflow-wrap:anywhere">${v}</div>${s?`<div class="s" style="margin-top:3px">${s}</div>`:''}</div>`;
 const quelle=T.mail?`${esc(T.name||'')}<br>E-Mail-Adresse ${T.murl?`von <a href="${esc(T.murl)}" target="_blank" rel="noopener" style="color:var(--headt)">${esc(T.msrc)}</a>`:esc(T.msrc||'von dir eingetragen')}`:'';
 app.innerHTML=head('Stimmt alles?','Kontrolliere, bevor etwas weggeht.')+`
<div class="sec"><div class="card" style="overflow:hidden">
${R('Geht an',ml?esc(T.mail||'E-Mail-Adresse fehlt'):toLines(T).map(esc).join('<br>')||'Empfänger fehlt',ml?quelle:'')}${R('Betreff',esc(X.subj))}
${ml?R('Anhang',A.NATIVE&&L.pdfon!==0?esc(fname(L)):'Kein Anhang',A.NATIVE?`Der ganze Text steht auch in der E-Mail. <button type="button" id="bf_pt" style="border:0;background:none;font:inherit;color:var(--headt);text-decoration:underline;padding:6px 0;cursor:pointer">${L.pdfon===0?'PDF anhängen':'Ohne PDF senden'}</button>`:'Der ganze Brief steht im Text der E-Mail. Ein Browser darf keine Datei anhängen, die Android-App schon.'):''}
<div style="padding:14px 16px">${pill(B.k,1)}<p style="margin:8px 0 4px;font-size:15px">${esc(B.why)}</p>${link(B.src)}</div></div>
${B.k==='unklar'&&t.F.some(x=>x[0]==='form')?`<div class="card" style="padding:14px 16px;margin-top:12px"><b>Was steht in deinem Vertrag?</b><div class="chips" style="padding:10px 0 2px;flex-wrap:wrap">${[['schrift','«schriftlich»'],['mail','E-Mail genügt']].map(([k,l])=>`<button data-fo="${k}" aria-pressed="false">${l}</button>`).join('')}</div><p class="s" style="margin:8px 0 0">Weisst du es nicht, nimm den eingeschriebenen Brief.</p></div>`:''}
${B.k!=='brief'?`<div class="seg" style="margin:12px 0 0;grid-template-columns:repeat(2,minmax(0,1fr))" role="group" aria-label="Versandart"><button data-mo="post" aria-pressed="${!ml}">Per Post</button><button data-mo="mail" aria-pressed="${ml}">Per E-Mail</button></div>`:''}${ml&&B.k==='unklar'?'<div class="warnbox">Es ist nicht sicher, dass der Anbieter eine E-Mail annimmt. Ohne seine Bestätigung gilt die Kündigung vielleicht nicht.</div>':''}
${frist?`<div class="warnbox">Muss bis <b>${long(C.due)}</b> beim Empfänger sein.</div>`:''}
${dup?`<div class="warnbox" id="bf_dup"><b>Achtung, vielleicht doppelt.</b> Du hast diesen Brief am ${long(dup.sent)} schon an ${esc(dup.to.name)} gesendet.</div>`:''}
<p class="mhead">So sieht der Brief aus</p><button type="button" id="bf_pv" aria-label="Brief gross ansehen" style="display:block;width:100%;padding:0;border:1px solid var(--line);border-radius:10px;background:#fff;overflow:hidden;min-height:200px;cursor:pointer"></button>
${ml&&me().sig&&!isWir(L)?`<label style="display:flex;gap:10px;align-items:center;padding:14px 4px 0"><input type="checkbox" class="bf-c" id="bf_sg" ${L.sigon!==0?'checked':''}> Unterschrift ins PDF einfügen</label>`:''}
${MM.length?`<div class="warnbox" role="alert" id="bf_lock"><b>Noch nicht bereit.</b> Es fehlt: ${MM.map(x=>esc(x[1])).join(', ')}.</div><button class="btn w" style="margin-top:12px" id="bf_fix">Jetzt ergänzen</button>`
 :`<label style="display:flex;gap:12px;align-items:center;padding:16px 4px 4px;font-weight:600"><input type="checkbox" class="bf-c" id="bf_ok" ${BR.ok?'checked':''}> Ich habe Empfänger, Datum und Text geprüft.</label>
${ml?`${navigator.onLine===false?'<div class="warnbox">Du bist gerade ohne Internet. Deine Mail-App legt die E-Mail in den Ausgang und sendet sie später. Kontrolliere dort, ob sie wirklich weg ist.</div>':''}<button class="btn w" style="margin-top:12px;min-height:56px;font-size:17px" id="bf_send">In meiner Mail-App öffnen</button><p class="s" style="text-align:center;margin:8px 0 0">Du drückst dort selbst auf «Senden».</p><div class="row-btns"><button class="btn alt" id="bf_ps">PDF speichern</button><button class="btn alt" id="bf_kp">Text kopieren</button></div>`
 :'<button class="btn w" style="margin-top:12px;min-height:56px;font-size:17px" id="bf_pa">Weiter zum Drucken</button>'}`}</div>${HINW}Bei Streit oder grossen Beträgen frag eine Fachstelle.</p>`;
 preview(L,null,mode);
 qa('[data-fo]').forEach(b=>b.onclick=()=>{L.f.form=b.dataset.fo;BR.mode='';BR.ok=0;rememberVtr(L);keep(L);fresh()});qa('[data-mo]').forEach(b=>b.onclick=()=>{BR.mode=b.dataset.mo;BR.ok=0;fresh()});
 const pt=q1('#bf_pt');if(pt)pt.onclick=()=>{L.pdfon=L.pdfon===0?1:0;keep(L);fresh()};const sg=q1('#bf_sg');if(sg)sg.onchange=()=>{L.sigon=sg.checked?1:0;keep(L);preview(L,null,mode)};
 const fx=q1('#bf_fix');if(fx){fx.onclick=()=>fix(L,MM[0][0]);return}
 const ok=q1('#bf_ok');ok.onchange=()=>{BR.ok=ok.checked?1:0};const chk=fn=>()=>{if(ok.checked){fn();return}toast('Bitte zuerst prüfen und den Haken setzen');ok.closest('label').scrollIntoView({block:'center'})};
 if(ml){q1('#bf_send').onclick=chk(()=>sendMail(L));q1('#bf_ps').onclick=()=>doSave(L,null,'mail');q1('#bf_kp').onclick=chk(()=>noMail(L,null,'So geht es auch ohne Mail-App.'))}
 else q1('#bf_pa').onclick=chk(()=>{if(L.st==='entwurf')L.st='offen';L.due=C.due||'';keep(L);go('paper')})},

paper(){const L=cur(),t=tplOf(L),C=calc(L),k=t.kind==='k',r=k||t.ein,B=label(L),zu=doc(L,null,'post').zu,N=[...adults(L),...(zu?[zu]:[])];
 const st=(n,h,s,b)=>`<div class="row" style="align-items:flex-start"><span class="ic" style="border-radius:50%;background:var(--head);color:#fff;font-weight:800">${n}</span><span class="grow"><span class="t" style="font-size:16px">${h}</span><br><span class="s" style="font-size:14px">${s}</span>${b||''}</span></div>`;
 app.innerHTML=head(k?'So kündigst du richtig':'So sendest du den Brief',esc(titel(L)))+`
<div class="sec">${B.k==='brief'?`<div class="card" style="padding:16px;border:2px solid light-dark(#c62828,#ff8a80)">${pill('brief',1)}<p style="margin:8px 0 4px"><b>${t.id==='wohnung'?'Eine E-Mail zählt hier nicht.':'Sende diesen Brief per Post.'}</b> ${esc(B.why)}</p>${link(B.src)}</div>`:''}
${C.due&&C.due>=heute()?`<div class="card" style="padding:16px;margin-top:12px;border:0;background:var(--head);color:#fff">Muss ankommen bis<br><b style="font-size:24px">${long(C.due)}</b><br><span style="font-size:14px">Gib ihn am besten ${sendBy(C.due)===heute()?'heute':'bis '+long(sendBy(C.due))} auf. Es zählt, wann er ankommt, nicht der Poststempel.</span></div>`:''}
<div class="card list" style="margin-top:12px">${st(1,'PDF drucken','Zu Hause, bei Freunden oder im Copyshop.')}${st(2,'Von Hand unterschreiben',N.length>1?`Es unterschreiben ${esc(N.join(' und '))}, auf dem gleichen Blatt.`:k?'Eine eingefügte Unterschrift genügt nicht.':'Mit Stift auf dem Papier.')}${st(3,r?'Eingeschrieben senden':'Mit der Post senden',r?'Am Postschalter aufgeben und die Quittung behalten.':'A-Post genügt meistens. Brauchst du einen Beweis, sende ihn eingeschrieben.')}${r?st(4,'Quittung hier fotografieren','So findest du sie später wieder.',L.qk?'<br><span class="pill g">Quittung gespeichert</span>':'<br><label class="btn alt" for="bf_qf" style="margin-top:8px;min-height:44px;font-size:14px;cursor:pointer">Quittung fotografieren</label><input type="file" id="bf_qf" accept="image/*,application/pdf" hidden>'):''}</div>
<div class="row-btns"><button class="btn" id="bf_pr">PDF drucken</button><button class="btn alt" id="bf_ps">PDF speichern</button></div><button class="btn alt w" style="margin-top:10px" id="bf_vw">PDF ansehen</button>
<button class="btn w" style="margin-top:22px;min-height:54px" id="bf_done">Ich habe den Brief aufgegeben</button><button class="btn ghost w" style="margin-top:10px" id="bf_later">Später, erinnere mich</button></div>${HINW}</p>`;
 q1('#bf_pr').onclick=()=>doPrint(L);q1('#bf_ps').onclick=()=>doSave(L,null,'post');q1('#bf_vw').onclick=()=>preview(L,null,'post',1);q1('#bf_done').onclick=()=>sentSheet(L,'post');
 q1('#bf_later').onclick=()=>{L.sby=C.due?sendBy(C.due):plus(2);if(L.sby<=heute())L.sby=plus(1);keep(L);toBriefe();toast('Erinnerung am '+fmtD(L.sby))};const qf=q1('#bf_qf');if(qf)qf.onchange=()=>receipt(L,qf.files[0])},

ask(){const L=cur();app.innerHTML=head('Hast du gesendet?',esc(titel(L)))+`
<div class="sec"><div class="card" style="padding:18px;font-size:17px">Deine Mail-App wurde um ${esc(L.tryT||'')} geöffnet. Die App kann nicht sehen, ob du dort auf «Senden» gedrückt hast.</div>
<button class="btn w" style="margin-top:14px;min-height:56px;font-size:17px" id="bf_y">Ja, gesendet</button><button class="btn alt w" style="margin-top:10px" id="bf_n">Nein, nochmals öffnen</button><button class="btn ghost w" style="margin-top:10px" id="bf_h">Es ging keine Mail-App auf</button><button class="btn ghost w" style="margin-top:10px" id="bf_l">Später</button></div>`;
 q1('#bf_y').onclick=()=>sentSheet(L,'mail');q1('#bf_n').onclick=()=>{L.tries=0;keep(L);sendMail(L)};q1('#bf_h').onclick=()=>noMail(L);q1('#bf_l').onclick=toBriefe},

many(){const L=cur(),t=tplOf(L),R=L.rec||[],n=R.length,ok=R.filter(r=>r.st==='ok').length,M0=missing(L,''),X=compose(L);
 const sm='style="min-height:44px;font-size:14px;padding:0 14px"',act=(r,i)=>r.st==='ok'?`<span class="pill g">gesendet ${fmtD(r.d)}</span>`:r.st==='offen'?`<span style="flex-basis:100%;display:flex;gap:8px;align-items:center"><b class="grow" style="font-size:14px">Hast du gesendet?</b><button class="btn" ${sm} data-ry="${i}">Ja</button><button class="btn alt" ${sm} data-rn="${i}">Nein</button></span>`:mailOk(r.mail)?`<button class="btn alt" ${sm} data-ro="${i}">Öffnen</button>`:`<button class="btn alt" ${sm} data-re="${i}">Adresse</button>`;
 app.innerHTML=head('Stimmt alles?',`${ok} von ${n} gesendet`)+`<div class="sec"><div style="height:10px;border-radius:5px;background:var(--chip);overflow:hidden"><div style="height:100%;width:${n?ok/n*100:0}%;background:var(--ok)"></div></div>
<div class="card" style="padding:14px 16px;margin-top:14px"><span class="s">Betreff</span><div style="font-size:18px;font-weight:700">${esc(X.subj)}</div><p style="margin:10px 0 4px">${pill(t.lab,1)}</p><p class="s" style="margin:0">${esc(t.why)}</p></div>
${M0.length?`<div class="warnbox" id="bf_lock" role="alert"><b>Noch nicht bereit.</b> Es fehlt: ${M0.map(x=>esc(x[1])).join(', ')}.</div><button class="btn w" style="margin-top:12px" id="bf_fix">Jetzt ergänzen</button>`:`<p class="mhead">Jede Firma bekommt eine eigene E-Mail</p><div class="card list">${R.map((r,i)=>`<div class="row" style="flex-wrap:wrap"><span class="grow" style="flex-basis:56%"><span class="t">${esc(r.name)}</span><br><span class="s" style="overflow-wrap:anywhere">${mailOk(r.mail)?esc(r.mail)+'<br>Adresse '+esc(r.msrc||'von dir eingetragen'):'E-Mail-Adresse fehlt'}</span></span>${act(r,i)}</div>`).join('')||'<p class="empty">Noch keine Empfänger.</p>'}</div>
<button class="btn alt w" style="margin-top:12px" id="bf_ra">Empfänger hinzufügen</button>${ok&&ok===n?'<button class="btn w" style="margin-top:12px" id="bf_fin">Fertig</button>':'<p class="s" style="margin:10px 4px 0">Du drückst in deiner Mail-App jedes Mal selbst auf «Senden». Du kannst auch später weitermachen.</p>'}`}</div>`;
 const fx=q1('#bf_fix');if(fx){fx.onclick=()=>fix(L,M0[0][0]);return}
 qa('[data-ro]').forEach(b=>b.onclick=()=>sendMail(L,R[+b.dataset.ro]));qa('[data-re]').forEach(b=>b.onclick=()=>recSheet(L,R[+b.dataset.re]));qa('[data-ry]').forEach(b=>b.onclick=()=>recSent(L,R[+b.dataset.ry]));qa('[data-rn]').forEach(b=>b.onclick=()=>{R[+b.dataset.rn].st='';keep(L);fresh()});
 q1('#bf_ra').onclick=()=>recSheet(L);const fi=q1('#bf_fin');if(fi)fi.onclick=()=>finishMany(L)},

detail(){const L=cur(),t=tplOf(L),w=L.st==='gesendet',s=S(),D=[L.fid,L.qk].map(i=>i&&(s.files||[]).find(x=>x.id===i)).filter(Boolean);
 const E=[...(L.hist||[]).map(h=>({...h,ok:1})),...(w&&L.tdue>=heute()?[{d:L.tdue,t:'Muss angekommen sein'}]:[]),...(w&&L.rem?[{d:L.rem,t:'Die App fragt nach der Antwort'}]:[]),...(dOk(L.sfr)?[{d:L.sfr,t:'Letzter Tag für die Schlichtungsbehörde'}]:[])];
 app.innerHTML=head(titel(L),esc(who(L)))+`<div class="sec">${stPill(L)}<div class="card" style="padding:16px 16px 4px;margin-top:12px">${E.map((e,i)=>`<div style="display:flex;gap:12px"><div style="display:flex;flex-direction:column;align-items:center"><span style="width:14px;height:14px;border-radius:50%;margin-top:4px;flex:none;${e.ok?'background:var(--ok)':'border:2px solid var(--mute)'}"></span>${i<E.length-1?'<span style="flex:1;width:2px;background:var(--line);min-height:18px"></span>':''}</div><div style="padding-bottom:14px"><b>${esc(e.t)}</b><br><span class="s">${long(e.d)}${e.ok?'':' · '+rel(e.d)}</span></div></div>`).join('')}</div>
${w?`${faellig(L)?`<div style="margin-top:12px">${frageKarte(L)}</div>`:`<div class="row-btns"><button class="btn" id="bf_an">Antwort ist da</button><button class="btn alt" id="bf_nf">Nachfragen</button></div>`}<button class="btn ghost w" style="margin-top:10px" id="bf_re">${L.rem?'Erinnerung verschieben':'Erinnerung einschalten'}</button>`:''}
${dOk(L.sfr)&&(!w||L.rem&&L.rem<=heute())?`<div style="margin-top:12px">${amtLink()}</div>`:''}
${D.length?`<p class="mhead">Abgelegt</p><div class="card list">${D.map(d=>`<button class="row" data-od="${esc(d.id)}"><span class="ic">${IC.folder}</span><span class="grow"><span class="t">${esc(d.title)}</span><br><span class="s">Ordner «${esc(d.cat)}»</span></span>${CHEV}</button>`).join('')}</div>`:''}
${w&&L.via==='post'&&!L.qk&&(t.kind==='k'||t.ein)?'<label class="btn alt w" for="bf_qf" style="margin-top:12px;cursor:pointer">Quittung fotografieren</label><input type="file" id="bf_qf" accept="image/*,application/pdf" hidden>':''}
${t.id==='adresse'&&L.f.nstr&&me().str!==L.f.nstr?'<button class="btn alt w" style="margin-top:12px" id="bf_na">Neue Adresse in deine Angaben übernehmen</button>':''}
${t.viele?'':'<button class="btn ghost w" style="margin-top:12px" id="bf_ag">Nochmals senden oder drucken</button>'}<button class="btn ghost w" style="margin-top:10px" id="bf_del">Aus der Liste löschen</button></div>`;
 qa('[data-od]').forEach(b=>b.onclick=()=>A.openDoc(b.dataset.od));if(w){if(faellig(L))frageBind();else{q1('#bf_an').onclick=()=>answer(L);q1('#bf_nf').onclick=()=>followUp(L)}q1('#bf_re').onclick=()=>remSheet(L)}
 const na=q1('#bf_na');if(na)na.onclick=()=>{const o=S().me;S().me={...o,str:L.f.nstr,plz:L.f.nplz,ort:L.f.nort};save();render();toast('Deine Adresse ist angepasst',()=>{S().me=o;save();render()})};
 const ag=q1('#bf_ag');if(ag)ag.onclick=()=>{BR.ok=0;BR.mode='';go('check')};q1('#bf_del').onclick=()=>frage('Brief löschen?',`«${esc(titel(L))}» verschwindet aus dieser Liste.${L.fid?' Die Kopie in deinen Dokumenten bleibt.':''}`,'Löschen','Abbrechen',()=>delL(L));const qi=q1('#bf_qf');if(qi)qi.onchange=()=>receipt(L,qi.files[0])}
};
const delL=L=>{const s=S();s.letters=letters().filter(x=>x.id!==L.id);BR.L=null;toBriefe();toast('Gelöscht')};

function bindData(L,KN){const t=tplOf(L),plz=(v,el,set)=>{const o=/^\d{4}$/.test(v)&&A.plz(v);if(o&&el&&!el.value){el.value=o;set(o)}};A.plzLoad();
 const mb=q1('#bf_me');if(mb)mb.onclick=meSheet;
 qa('[data-kn]').forEach(b=>b.onclick=()=>{const k=b.dataset.kn;if(k==='me'){meSheet();return}delete L.src[k];keep(L);fresh();jump(k==='to'?'#bf_tname':'#bf_'+k)});
 qa('[data-kf]').forEach(b=>b.onclick=()=>{useKnown(L,KN[+b.dataset.kf]);keep(L);fresh()});
 let had=!!anb(L);qa('[data-to]').forEach(i=>{const k=i.dataset.to,ev=()=>{L.to[k]=i.value.trim();if(k==='mail')L.to.msrc=L.to.murl='';if(k==='plz')plz(L.to.plz,q1('#bf_tort'),o=>L.to.ort=o);keep(L)};i.oninput=ev;
  i.onchange=()=>{ev();if(k==='name')setTimeout(()=>{if(!!anb(L)===had)return;had=!had;const n=document.activeElement&&document.activeElement.id;fresh();const e=n&&document.getElementById(n);if(e)e.focus()},0)}});
 qa('[data-bk]').forEach(i=>{const k=i.dataset.bk,F=t.F.find(x=>x[0]===k),o=F?F[3]:{},ev=()=>{let v=i.value;if(i.dataset.money){const n=A.money(v);v=v.trim()&&n>0?n:''}else if(i.tagName==='INPUT')v=v.trim();L.f[k]=v;if(k==='tm')L.f.tman='';if(o.plz)plz(v,q1('#bf_'+o.plz),z=>L.f[o.plz]=z);keep(L)};
  i.oninput=ev;i.onchange=()=>{ev();if(i.dataset.money&&i.value.trim()&&A.moneyErr(i.value))toast(A.moneyErr(i.value));if(i.dataset.re)fresh()}});
 qa('[data-mi]').forEach(c=>c.onchange=()=>{L.mit[+c.dataset.mi].on=c.checked?1:0;keep(L);fresh()});qa('[data-mn]').forEach(c=>c.oninput=()=>{const p=L.mit[+c.dataset.mn],g=(me().mit||[]).find(x=>x.id===p.id);p.nr=c.value.trim();if(g)g.nr=p.nr;keep(L)});
 const mp=q1('#bf_mp');if(mp)mp.onclick=()=>persSheet(null,p=>{L.mit=[...(L.mit||[]),{...p,on:1}];keep(L);fresh()});
 qa('[data-rec]').forEach(b=>b.onclick=()=>recSheet(L,L.rec[+b.dataset.rec]));const ra=q1('#bf_ra');if(ra)ra.onclick=()=>recSheet(L);
 const rd=q1('#bf_read');if(rd)rd.onclick=()=>{const D=[...(S().files||[]).map(d=>({x:d,n:d.title,s:d.type})),...(S().bills||[]).map(b=>({x:b,n:b.who,s:'Rechnung '+chf(b.amt)}))].filter(o=>o.x.fileKey).reverse();
  sheet(`<h2>Aus welchem Dokument?</h2><p class="s" style="margin:6px 0 12px">Die App liest es auf deinem Gerät und zeigt dir, was sie gefunden hat.</p><div class="card list">${D.map((o,i)=>`<button class="row" data-dd="${i}"><span class="ic">${IC.folder}</span><span class="grow"><span class="t">${esc(o.n)}</span><br><span class="s">${esc(o.s||'')}</span></span></button>`).join('')}</div>`);layer.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>readDoc(D[+b.dataset.dd].x,L))};
 q1('#bf_next').onclick=()=>{const m=missing(L,'').filter(x=>x[0]!=='txt'&&!(x[0]==='tman'&&L.f.tm!=='tman'));rememberVtr(L);keep(L);
  if(m.length){toast('Es fehlt noch: '+m[0][1]);fix(L,m[0][0]);return}if(L.to.mail&&!mailOk(L.to.mail)){toast('Diese E-Mail-Adresse stimmt nicht');fix(L,'mail');return}if(t.viele&&!(L.rec||[]).length){toast('Bitte mindestens eine Firma hinzufügen');return}BR.edit=0;go('letter')}}
const jump=(s,mk)=>{const el=q1(s);if(!el)return;if(mk&&el.closest('.field'))el.closest('.field').classList.add('unsure');el.scrollIntoView({block:'center'});if(el.tagName!=='SELECT')el.focus({preventScroll:true})};
/* zur fehlenden Angabe springen */
function fix(L,k){if(k==='me'){meSheet();return}if(k==='txt'){BR.edit=1;go('letter');return}if(k==='tman'&&L.f.tm!=='tman'){if(BR.v!=='letter')go('letter');termSheet(L);return}
 delete L.src[k==='mail'?'to':k];if(BR.v==='data')render();else go('data');const T=L.to;jump(k==='to'?!T.name?'#bf_tname':!T.str&&!T.zus?'#bf_tstr':!T.plz?'#bf_tplz':'#bf_tort':k==='mail'?'#bf_tmail':'#bf_'+k,1)}
function termSheet(L){sheet(`<h2>Auf wann kündigen?</h2><p class="s" style="margin:6px 0 12px;font-size:15px">Nimm das Datum aus deinem Vertrag.</p><div class="card"><div class="field"><label for="ts_d">Kündigen auf</label><input type="date" id="ts_d" value="${esc(L.f.tman||calc(L).termin||'')}"></div></div><button class="btn w" style="margin-top:12px" id="ts_ok">Übernehmen</button>${L.f.tman?'<button class="btn ghost w" style="margin-top:10px" id="ts_x">Wieder automatisch rechnen</button>':''}`);
 layer.querySelector('#ts_ok').onclick=()=>{const v=layer.querySelector('#ts_d').value;if(!dOk(v)||v<heute()){toast('Bitte ein Datum in der Zukunft wählen');return}L.f.tman=v;close();keep(L);render()};const x=layer.querySelector('#ts_x');if(x)x.onclick=()=>{L.f.tman='';if(L.f.tm==='tman')L.f.tm='';close();keep(L);render()}}
function recSheet(L,r){const ex=new Set((L.rec||[]).map(x=>nz(x.name))),K=r?[]:known(L).filter(x=>!ex.has(nz(x.name))).slice(0,30),q=x=>layer.querySelector(x);
 sheet(`<h2>${r?'Empfänger ändern':'Empfänger hinzufügen'}</h2>${K.length?`<p class="mhead">Kennt die App schon</p><div class="card list" style="max-height:38vh;overflow:auto">${K.map((x,i)=>`<label class="row" style="cursor:pointer;min-height:54px"><input type="checkbox" class="bf-c" data-rk="${i}"><span class="grow"><span class="t">${esc(x.name)}</span><br><span class="s">${esc(x.s)}</span></span></label>`).join('')}</div><button class="btn w" style="margin-top:10px" id="rs_k">Gewählte hinzufügen</button><p class="mhead">Oder neu eintragen</p>`:'<div style="height:12px"></div>'}
<div class="card"><div class="field">${lbl('rs_n','Firma oder Name')}<input id="rs_n" value="${esc(r?r.name:'')}" autocomplete="off"></div><div class="field">${lbl('rs_m','E-Mail')}<input id="rs_m" type="email" value="${esc(r&&r.mail||'')}" autocomplete="off" autocapitalize="off" placeholder="steht auf Rechnung oder Webseite"></div><div class="field">${lbl('rs_r','Kundennummer',1)}<input id="rs_r" value="${esc(r&&r.nr||'')}" autocomplete="off"></div></div>
<button class="btn ${K.length?'alt ':''}w" style="margin-top:12px" id="rs_ok">Speichern</button>${r?'<button class="btn ghost w" style="margin-top:10px" id="rs_d">Entfernen</button>':''}`);
 L.rec=L.rec||[];const done=()=>{close();keep(L);fresh()},k=q('#rs_k');if(k)k.onclick=()=>{const X=[...layer.querySelectorAll('[data-rk]')].filter(c=>c.checked).map(c=>K[+c.dataset.rk]);if(!X.length){toast('Bitte jemanden auswählen');return}X.forEach(x=>{const v=x.v||x.l&&x.l.to||{};L.rec.push({id:uid('r'),name:x.name,mail:v.mail||'',msrc:v.msrc||'',nr:x.v&&x.v.nr||'',st:''})});done()};
 q('#rs_ok').onclick=()=>{const n=q('#rs_n').value.trim(),m=q('#rs_m').value.trim();if(!n){toast('Bitte einen Namen eingeben');return}if(m&&!mailOk(m)){toast('Diese E-Mail-Adresse stimmt nicht');return}const o={name:n,mail:m,nr:q('#rs_r').value.trim(),msrc:r&&r.mail===m?r.msrc||'':''};if(r)Object.assign(r,o);else L.rec.push({id:uid('r'),st:'',...o});done()};
 const d=q('#rs_d');if(d)d.onclick=()=>{L.rec=L.rec.filter(x=>x!==r);done()}}

/* ---------- Senden, drucken, speichern ---------- */
let pvN=0;
async function preview(L,rec,mode,big){const n=++pvN,box=()=>q1('#bf_pv');try{if(big){const P=await mkPdf(L,rec,mode);await A.idbPut('tmpbrief',P.blob);A.showFile({fileKey:'tmpbrief',fileType:'pdf',title:titel(L),dlName:P.name});return}
 const D=doc(L,rec,mode),C=await raster(layout(D),D,130),el=box();if(n!==pvN||!el)return;el.innerHTML='';C.forEach((x,i)=>{x.style.cssText='display:block;width:100%'+(i?';border-top:1px solid #ccc':'');x.setAttribute('role','img');x.setAttribute('aria-label','Seite '+(i+1));el.append(x)});el.onclick=()=>preview(L,rec,mode,1)}catch(e){const el=box();if(el)el.innerHTML='<p style="padding:20px;color:#333">Vorschau nicht möglich</p>'}}
const mailBody=(L,rec)=>{const m=me();return compose(L,rec).body+'\n\n'+[...adults(L),m.str,[m.plz,m.ort].filter(Boolean).join(' '),m.tel].filter(Boolean).join('\n')};
const hhmm=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
/* Öffnet die Mail-App, sendet nie selbst. Gegen doppeltes Senden: Rückfrage, wenn schon gesendet oder schon geöffnet, und Sperre gegen Doppeltipp */
async function sendMail(L,rec,sure){if(BR.busy)return;if(label(L).k==='brief'){go('paper');return}
 const MM=missing(L,'mail',rec);if(MM.length){toast('Es fehlt noch: '+MM[0][1]);return}
 const T=rec||L.to,was=rec?rec.st==='ok'&&rec.d:L.sent;
 if(!sure&&(was||L.tries&&!rec)){frage('Nochmals senden?',was?`Du hast das am ${long(was)} schon gesendet. ${esc(T.name)} bekommt die Nachricht dann doppelt.`:`Deine Mail-App wurde um ${esc(L.tryT)} schon geöffnet. Schau zuerst dort unter «Gesendet» und «Ausgang» nach.`,'Trotzdem öffnen','Abbrechen',()=>sendMail(L,rec,1));return}
 BR.busy=1;const to=T.mail.trim(),subj=compose(L,rec).subj,body=mailBody(L,rec);
 try{if(A.NATIVE){const paths=[];if(L.pdfon!==0){const P=await mkPdf(L,rec,'mail');paths.push(await A.natTmp(P.blob,P.name))}const r=await A.capP('OrgShare').mail({to,subject:subj,body,paths});if(paths.length&&r&&r.attached===false)toast('Das PDF ging nicht mit. Der ganze Brief steht im Text.')}
  else{const a=document.createElement('a');a.href='mailto:'+encodeURIComponent(to).replace('%40','@')+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body.replace(/\n/g,'\r\n'));a.hidden=true;document.body.append(a);a.click();a.remove()}}
 catch(e){BR.busy=0;noMail(L,rec,/NOMAIL/.test(String(e&&e.message||e))?'Auf diesem Handy ist keine Mail-App eingerichtet.':'Die Mail-App liess sich nicht öffnen.');return}
 setTimeout(()=>{BR.busy=0},1500);if(L.st==='entwurf')L.st='offen';if(rec){if(rec.st!=='ok')rec.st='offen';keep(L);fresh();return}
 L.tries=1;L.tryT=hhmm();L.due=calc(L).due||'';keep(L);go('ask')}
function noMail(L,rec,msg){const D=[(rec||L.to).mail||'',compose(L,rec).subj,mailBody(L,rec)],q=x=>layer.querySelector(x);
 sheet(`<h2>Von Hand senden</h2><p style="margin:10px 0 14px">${esc(msg||'Kein Problem.')} Kopiere die drei Teile in eine neue E-Mail, zum Beispiel auf der Webseite deines Mail-Anbieters.</p><div class="card list">${['Empfänger','Betreff','Text'].map((k,i)=>`<button class="row" data-cp="${i}"><span class="grow"><span class="s">${k}</span><br><span class="t" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(D[i])}</span></span><span class="pill">kopieren</span></button>`).join('')}</div><button class="btn alt w" style="margin-top:12px" id="nm_p">PDF speichern</button><button class="btn w" style="margin-top:10px" id="nm_y">Ich habe gesendet</button><button class="btn ghost w" style="margin-top:10px" id="nm_x">Schliessen</button>`);
 layer.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(D[+b.dataset.cp]).then(()=>{const p=b.querySelector('.pill');p.textContent='kopiert ✓';p.classList.add('g')},()=>toast('Kopieren nicht möglich')));
 q('#nm_p').onclick=()=>doSave(L,rec,'mail');q('#nm_x').onclick=close;q('#nm_y').onclick=()=>{if(rec){close();recSent(L,rec)}else sentSheet(L,'mail')}}
async function doSave(L,rec,mode){const M=missing(L,mode,rec);if(M.length){toast('Es fehlt noch: '+M[0][1]);return}try{const P=await mkPdf(L,rec,mode),ok=await A.dl(P.blob,P.name);if(!A.NATIVE&&ok!==false)toast('PDF gespeichert')}catch(e){toast('Das PDF konnte nicht erstellt werden')}}
async function doPrint(L){const M=missing(L,'post');if(M.length){toast('Es fehlt noch: '+M[0][1]);fix(L,M[0][0]);return}if(BR.busy)return;BR.busy=1;setTimeout(()=>{BR.busy=0},2000);let P;
 try{P=await mkPdf(L,null,'post');if(A.NATIVE){await A.capP('OrgShare').print({path:await A.natTmp(P.blob,P.name),name:P.name});return}
  /* Browser: Seiten als Bilder drucken, das geht ohne PDF-Betrachter auf jedem Gerät */
  if(typeof window.print!=='function')throw 0;const C=await raster(P.lay,P.D,200),w=document.createElement('div'),t=document.title,o=document.getElementById('bfprint');if(o)o.remove();w.id='bfprint';for(const c of C){const i=new Image();i.src=c.toDataURL('image/png');i.alt='';w.append(i);await i.decode()}
  document.body.append(w);document.title=P.name.replace(/\.pdf$/,'');addEventListener('afterprint',()=>{document.title=t;setTimeout(()=>w.remove(),500)},{once:true});window.print()}
 catch(e){toast('Drucken geht hier nicht. Speichere das PDF.');if(A.NATIVE&&P)A.dl(P.blob,P.name)}}

/* Datei als Dokument ablegen, im passenden Ordner */
async function ablegen(L,o,blob,cv){const s=S(),k='f'+Date.now()+Math.random().toString(36).slice(2,6),p=L.pid&&get(L.pid),fo=tplOf(L).folder||p&&tplOf(p).folder||'Sonstiges',F=A.folders();await A.idbPut(k,blob);
 const d={id:uid('d'),cat:(F.find(x=>x.name===fo)||F.find(x=>x.name==='Sonstiges')||F[0]).name,date:heute(),frist:'',fileKey:k,thumb:A.region(cv,0,0,cv.width,cv.height,320).toDataURL('image/jpeg',.7),...o};s.files=s.files||[];s.files.push(d);return d.id}
async function archive(L,via){const s=S();if(L.fid&&(s.files||[]).some(x=>x.id===L.fid))return true;try{const P=await mkPdf(L,tplOf(L).viele?L.rec[0]:null,via);L.fid=await ablegen(L,{title:'Brief: '+titel(L)+(L.to.name?', '+L.to.name:''),type:'Brief & Sonstiges',note:via==='post'?'Mit der Post gesendet':'Per E-Mail gesendet',fileType:'pdf'},P.blob,(await raster(P.lay,P.D,60))[0]);return true}catch(e){return false}}
async function receipt(L,f){if(!f)return;try{const cs=await A.fileToCanvases(f),p=f.type==='application/pdf'||/\.pdf$/i.test(f.name);L.qk=await ablegen(L,{title:'Quittung Einschreiben'+(L.to.name?', '+L.to.name:''),type:'Quittung & Garantie',note:'Zu «'+titel(L)+'»',fileType:p?'pdf':'img'},p?f:await A.smallJpeg(cs[0]),cs[0]);hist(L,'Quittung gespeichert');keep(L);fresh();toast('Quittung gespeichert')}catch(e){toast('Das Foto konnte nicht gespeichert werden')}}
/* Nach wie vielen Tagen fragt die App? Richtwert der Vorlage oder eigene Wahl (S.brem) */
const TAGE=[7,10,14,21,30],remOf=t=>{const e=(S().brem||{})[t.id];return e===0||TAGE.includes(e)?e:t.rem};
const setRem=(t,n)=>{const s=S(),b={...s.brem};if(n===t.rem)delete b[t.id];else b[t.id]=n;s.brem=b;save()};
function sentSheet(L,via){const t=tplOf(L),std=remOf(t),due=calc(L).due,O=[...TAGE.map(n=>[n,`Nach ${n} Tagen`]),[0,'Nicht fragen']];
 /* Läuft eine Kündigungsfrist vorher ab, früher fragen, damit noch Zeit zum Handeln bleibt */
 const frueh=std&&due&&due>=heute()&&plus(std)>=due?TAGE.filter(n=>n<std&&plus(n+2)<due).pop():0,df=frueh||std;
 sheet(`<h2>Gut gemacht</h2><p style="margin:10px 0 12px">Die App legt eine Kopie in deine Dokumente. Wann soll sie dich fragen, ob du eine Antwort bekommen hast?</p><div class="card list" role="radiogroup">${O.map(([n,l])=>`<label class="row" style="cursor:pointer;min-height:52px"><input type="radio" class="bf-c" name="sr" value="${n}" ${n===df?'checked':''}><span class="grow t">${l}</span>${n?`<span class="s">${fmtD(plus(n))}</span>`:''}</label>`).join('')}</div>${frueh?`<p class="s" style="margin:10px 4px 0">Deine Kündigung muss bis ${long(due)} ankommen. Darum fragt die App schon vorher.</p>`:''}<label style="display:flex;gap:10px;align-items:center;margin:14px 4px 0;min-height:44px;cursor:pointer"><input type="checkbox" class="bf-c" id="sr_m"><span>Bei dieser Vorlage immer so</span></label><button class="btn w" style="margin-top:10px" id="sr_ok">Speichern</button>`);
 layer.querySelector('#sr_ok').onclick=async e=>{e.target.disabled=true;const n=+layer.querySelector('[name=sr]:checked').value;if(layer.querySelector('#sr_m').checked)setRem(t,n);const ok=await markSent(L,via,n);close();go('detail',cur());toast((ok?'Kopie abgelegt':'Die Kopie konnte nicht abgelegt werden')+(n?' · Die App fragt am '+fmtD(plus(n)):''))}}
async function markSent(L,via,n){const c=calc(L),neu=!L.fid,ok=await archive(L,via);Object.assign(L,{st:'gesendet',via,sent:heute(),tries:0,sby:'',due:'',tdue:c.due||'',ssubj:compose(L).subj,rem:n?plus(n):''});if(L.tpl==='miete')L.sfr=plus(60);/* Ohne Antwort: Gesuch an die Schlichtungsbehörde spätestens 60 Tage nach dem Versand */hist(L,via==='post'?'Mit der Post gesendet':'Per E-Mail gesendet');if(ok&&neu)hist(L,'Kopie abgelegt');
 /* Nachgefragt: ab jetzt fragt die App nur noch einmal, nämlich zur neuen Nachfrage */
 if(L.pid)for(const x of kette(L))if(x!==L&&x.st==='gesendet'){x.rem='';if(x.id===L.pid)hist(x,'Nachgefragt');keep(x)}
 keep(L);return ok}
function recSent(L,r){r.st='ok';r.d=heute();hist(L,'Gesendet an '+r.name);keep(L);if(L.rec.every(x=>x.st==='ok'))finishMany(L);else fresh()}
async function finishMany(L){const f=L.hist;await markSent(L,'mail',0);L.hist=[...f,{d:heute(),t:'Alle informiert, Kopie abgelegt'}];L.st='antwort';L.ans='Alle informiert';keep(L);go('detail',L)}
function remSheet(L){sheet(`<h2>Wann erinnern?</h2><div class="card" style="margin-top:12px"><div class="field"><label for="rm_d">Datum</label><input type="date" id="rm_d" value="${esc(L.rem>=heute()?L.rem:plus(7))}"></div></div><button class="btn w" style="margin-top:12px" id="rm_ok">Speichern</button>${L.rem?'<button class="btn ghost w" style="margin-top:10px" id="rm_x">Nicht mehr erinnern</button>':''}`);
 const set=v=>{L.rem=v;close();keep(L);render()};layer.querySelector('#rm_ok').onclick=()=>{const v=layer.querySelector('#rm_d').value;if(!dOk(v)){toast('Bitte ein Datum wählen');return}set(v)};const x=layer.querySelector('#rm_x');if(x)x.onclick=()=>set('')}
function answer(L){sheet(`<h2>Was kam zurück?</h2><div class="card list" style="margin-top:12px">${['Bestätigt','Abgelehnt','Andere Antwort'].map((x,i)=>`<label class="row" style="cursor:pointer;min-height:52px"><input type="radio" class="bf-c" name="an" value="${x}" ${i?'':'checked'}><span class="grow t">${x}</span></label>`).join('')}</div><div class="card" style="margin-top:12px"><div class="field">${lbl('an_n','Notiz',1)}<textarea id="an_n" rows="2"></textarea></div></div><button class="btn w" style="margin-top:14px" id="an_ok">Speichern</button><button class="btn alt w" style="margin-top:10px" id="an_f">Speichern und Antwort fotografieren</button>`);
 const sv=f=>{const v=layer.querySelector('[name=an]:checked').value,n=layer.querySelector('#an_n').value.trim();const W=wurzel(L),mi=W.tpl==='miete';if(mi)W.sfr='';for(const x of kette(L))if(x===L||x.st==='gesendet'){x.st='antwort';x.ans=v;x.rem='';hist(x,'Antwort: '+v+(n?'. '+n:''));keep(x)}close();if(f)A.scan();else{render();toast('Gespeichert')}if(mi&&v!=='Bestätigt'&&!f)neinSheet(W)};layer.querySelector('#an_ok').onclick=()=>sv();layer.querySelector('#an_f').onclick=()=>sv(1)}
/* Nachfragen beziehen sich immer auf den ersten Brief. Ein angefangener Entwurf wird weiterverwendet */
const wurzel=L=>L.pid&&get(L.pid)||L,kette=L=>{const w=wurzel(L);return [...new Set([L,w,...letters().filter(x=>x.pid&&x.pid===w.id)])]};
function followUp(L){const w=wurzel(L),da=letters().find(x=>x.pid===w.id&&['entwurf','offen'].includes(x.st));if(da){openL(da.id);return}
 const N=newL('nachfrage');N.to={...L.to};N.src.to='aus deinem Brief';N.pid=w.id;N.f=w.tpl==='nachfrage'?{...w.f}:{refsubj:w.ssubj||compose(w).subj,refdat:w.sent,refvia:w.via};BR.edit=BR.ok=0;BR.mode='';keep(N);go('letter',N)}
/* Nach der Frist fragt die App: «Hast du eine Antwort bekommen?» Sie liest kein Postfach, darum antwortet die Person selbst */
const faellig=L=>L.st==='gesendet'&&dOk(L.rem)&&L.rem<=heute(),fragen=()=>letters().filter(L=>faellig(L)&&!(S().done||{})['br_'+L.id+'_'+L.rem]).sort((a,b)=>a.rem<b.rem?-1:1).slice(0,3);
const vor=d=>{const n=-days(d);return n<=0?'heute':n===1?'gestern':`vor ${n} Tagen`};
const frageKarte=L=>`<div class="card" role="group" aria-label="Antwort bekommen?" style="padding:16px"><div style="display:flex;gap:14px;align-items:center">${icon(tplOf(L))}<span class="grow"><span class="t">Hast du eine Antwort bekommen?</span><br><span class="s">${esc(who(L))} · ${esc(titel(L))}, ${vor(L.sent)} gesendet</span></span></div><div class="row-btns" style="margin-top:14px"><button class="btn" data-fj="${esc(L.id)}">Ja</button><button class="btn alt" data-fk="${esc(L.id)}">Nein</button></div><button class="btn ghost w" style="margin-top:10px" data-fp="${esc(L.id)}">Im Postfach suchen</button></div>`;
const frageBind=()=>{qa('[data-fj]').forEach(b=>b.onclick=()=>{const L=get(b.dataset.fj);if(L)answer(L)});qa('[data-fk]').forEach(b=>b.onclick=()=>{const L=get(b.dataset.fk);if(L)keine(L)});qa('[data-fp]').forEach(b=>b.onclick=()=>{const L=get(b.dataset.fp);if(L)postfach(L)})};
/* Postfach öffnen. Nur Gmail im Browser am Computer kann per Link gleich suchen. Auf dem Handy öffnet der Link bloss den Posteingang,
   für Outlook gibt es keinen belegten Such-Link. Dort liegt das Suchwort in der Zwischenablage. Gesucht wird nur nach dem Anbieter, nie nach Nummern. */
const suchwort=L=>{const n=String(L.to&&L.to.name||'').replace(/\(.*?\)/g,' ').replace(/\b(AG|SA|GmbH|Sàrl|KG|Genossenschaft|Versicherungen|Krankenkasse)\b/g,' ').replace(/["«»]/g,' ').replace(/\s+/g,' ').trim();return n||String(L.to&&L.to.name||'').trim()};
const pc=()=>!A.NATIVE&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform||''));
const POST={gmail:['Gmail','https://mail.google.com/mail/u/0/'],outlook:['Outlook','https://outlook.live.com/mail/'],icloud:['iCloud Mail','https://www.icloud.com/mail/']};
const postVon=m=>{const d=String(m||'').toLowerCase().split('@')[1]||'';return /^(gmail|googlemail)\.com$/.test(d)?'gmail':/^(outlook|hotmail|live|msn)\./.test(d)?'outlook':/^(icloud|me|mac)\.com$/.test(d)?'icloud':''};
function postfach(L){const w=suchwort(L),k=postVon(me().mail),url=x=>POST[x][1]+(x==='gmail'&&pc()?'#search/'+encodeURIComponent('"'+w+'"'):''),auf=x=>{const a=document.createElement('a');a.href=url(x);a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove()};
 if(k==='gmail'&&pc()){auf(k);return}
 const X=A.NATIVE?[['app','Postfach öffnen']]:(k?[k]:['gmail','outlook']).map(x=>[x,POST[x][0]+' öffnen']);
 sheet(`<h2>Im Postfach suchen</h2><p style="margin:10px 0 14px"><span id="po_k">Suchwort:</span> <b>${esc(w)}</b></p><p style="margin:0 0 14px">Tippe im Postfach oben auf «Suchen» und füge es ein. Schau auch im Spam-Ordner nach.</p>${X.map(([x,l],i)=>`<button class="btn ${i?'alt ':''}w" style="margin-top:10px" data-po="${x}">${l}</button>`).join('')}${k||A.NATIVE?'':'<p class="s" style="margin:12px 4px 0">Anderes Postfach? Öffne es selbst und füge das Suchwort dort ein.</p>'}<button class="btn ghost w" style="margin-top:10px" id="po_x">Schliessen</button>`);
 navigator.clipboard&&navigator.clipboard.writeText(w).then(()=>{const e=layer.querySelector('#po_k');if(e)e.textContent='Kopiert:'}).catch(()=>{});
 layer.querySelector('#po_x').onclick=close;layer.querySelectorAll('[data-po]').forEach(b=>b.onclick=async()=>{if(b.dataset.po!=='app'){auf(b.dataset.po);close();return}
  try{await A.capP('OrgShare').inbox();close()}catch(e){toast('Keine Mail-App gefunden. Öffne dein Postfach selbst.')}})}
const frageHtml=()=>{const X=fragen();return X.length?`<div class="sec" style="padding-bottom:0;display:grid;gap:12px">${X.map(frageKarte).join('')}</div>`:''};
/* Tiefere Miete abgelehnt: 30 Tage ab Erhalt der Antwort bis zur Schlichtungsbehörde (OR 270a) */
const AMT=()=>window.MietRechnung.SRC.amt;
const amtLink=()=>`<a class="btn w" style="display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:54px" href="${esc(AMT().u)}" target="_blank" rel="noopener">Schlichtungsbehörde finden</a>`;
function neinSheet(L){const q=x=>layer.querySelector(x);sheet(`<h2>Nicht einverstanden?</h2><p style="margin:10px 0 14px">Dann kannst du innert 30 Tagen zur Schlichtungsbehörde. Das Verfahren ist gratis.</p><div class="card"><div class="field">${lbl('ns_d','Wann kam die Antwort?')}<input type="date" id="ns_d" max="${heute()}" value="${heute()}"></div></div><button class="btn w" style="margin-top:14px;min-height:54px" id="ns_ok">Erinnere mich an die Frist</button><button class="btn ghost w" style="margin-top:10px" id="ns_x">Ich bin einverstanden</button>`);
 q('#ns_x').onclick=close;q('#ns_ok').onclick=()=>{const v=q('#ns_d').value;if(!dOk(v)||v>heute()){toast('Bitte das Datum prüfen');return}const x=parse(v);x.setDate(x.getDate()+30);L.sfr=iso(x);hist(L,'Frist Schlichtungsbehörde: '+fmtD(L.sfr));keep(L);close();render();toast('Frist am '+fmtD(L.sfr)+' eingetragen')}}
function keineMiete(L){const W=wurzel(L),q=x=>layer.querySelector(x);sheet(`<h2>Keine Antwort?</h2><p style="margin:10px 0 14px">Nach 30 Tagen kannst du zur Schlichtungsbehörde. Das Verfahren ist gratis.${W.sfr?` Dein Gesuch muss spätestens am <b>${long(W.sfr)}</b> auf der Post sein.`:''}</p>${amtLink()}<button class="btn alt w" style="margin-top:10px" id="nf_go">Zuerst nachfragen</button><button class="btn ghost w" style="margin-top:10px" id="nf_w">Noch 7 Tage warten</button>`);
 q('#nf_go').onclick=()=>{close();followUp(L)};q('#nf_w').onclick=()=>{L.rem=plus(7);keep(L);close();render();toast('Die App fragt am '+fmtD(plus(7))+' wieder')}}
function keine(L){if(wurzel(L).tpl==='miete'){keineMiete(L);return}sheet(`<h2>Freundlich nachfragen?</h2><p style="margin:10px 0 14px">Die App hat ein Nachfass-Schreiben an ${esc(who(L))} vorbereitet. Du kontrollierst es und sendest es selbst.</p><button class="btn w" style="min-height:54px" id="nf_go">Nachfass-Schreiben ansehen</button><button class="btn alt w" style="margin-top:10px" id="nf_w">Noch 7 Tage warten</button><button class="btn ghost w" style="margin-top:10px" id="nf_x">Nicht mehr fragen</button>`);
 const q=x=>layer.querySelector(x),set=(v,m)=>{const alt=L.rem;L.rem=v;keep(L);close();render();toast(m,()=>{L.rem=alt;keep(L);render()})};
 q('#nf_go').onclick=()=>{close();followUp(L)};q('#nf_w').onclick=()=>set(plus(7),'Die App fragt am '+fmtD(plus(7))+' wieder');q('#nf_x').onclick=()=>set('','Die App fragt nicht mehr')}

/* ---------- Übersicht im Ordner «Briefe» ---------- */
const stPill=L=>L.st==='entwurf'?'<span class="pill">Entwurf</span>':L.st==='offen'?'<span class="pill w">Noch nicht gesendet</span>':L.st==='gesendet'?L.rem&&L.rem<=heute()?'<span class="pill r">Keine Antwort?</span>':'<span class="pill w">Wartet auf Antwort</span>':`<span class="pill g">${esc(L.ans||'Erledigt')}</span>`;
function lrow(L){const s=L.sent?`gesendet ${fmtD(L.sent)}${L.st==='gesendet'&&L.rem?' · Erinnerung '+fmtD(L.rem):''}`:L.due?`muss bis ${fmtD(L.due)} ankommen`:'angefangen '+fmtD(L.made||heute());return `<button class="row" data-bl="${esc(L.id)}">${icon(tplOf(L))}<span class="grow"><span class="t">${esc(titel(L))}</span><br><span class="s">${esc(who(L))} · ${s}</span><br><span style="display:inline-block;margin-top:4px">${stPill(L)}</span></span>${CHEV}</button>`}
const bindRows=()=>qa('[data-bl]').forEach(b=>b.onclick=()=>openL(b.dataset.bl));
function openL(id){const L=get(id);if(!L){toast('Diesen Brief gibt es nicht mehr');return}close();BR.edit=BR.ok=0;BR.mode='';const t=tplOf(L);go(L.st==='entwurf'?missing(L,'').some(x=>x[0]!=='txt')?'data':'letter':L.st==='offen'?t.viele?'many':L.tries?'ask':label(L).k==='mail'&&!L.sby?'check':'paper':'detail',L)}
function toBriefe(){BR.v='start';BR.L=null;const s=S();s.tab='bills';s.bf='briefe';save();render();window.scrollTo(0,0)}
function list(q){const L=[...letters()].reverse().filter(l=>!q||nz(titel(l)+' '+who(l)).includes(nz(q))),n=L.filter(l=>l.st==='gesendet').length;
 return {sub:n?`${n} ${n===1?'Brief wartet':'Briefe warten'} auf Antwort`:'Kündigen, melden, reklamieren',body:'<button class="btn w" id="bf_new" style="min-height:54px;font-size:17px">Brief schreiben</button>'+(A.mieteZeile&&!q?A.mieteZeile():'')+([['Wartet auf Antwort','gesendet'],['Noch nicht gesendet','offen'],['Entwürfe','entwurf'],['Erledigt','antwort']].map(([h,s])=>{const X=L.filter(l=>l.st===s);return X.length?`<p class="mhead">${h}</p><div class="card list">${X.map(lrow).join('')}</div>`:''}).join('')||`<div class="card" style="margin-top:14px"><p class="empty">${q?'Nichts gefunden.':'Noch keine Briefe. Die App füllt Kündigungen, Adressänderungen und Reklamationen für dich aus.'}</p></div>`)}}
const bindList=()=>{const n=q1('#bf_new');if(n)n.onclick=()=>open();const c=q1('[data-mc]');if(c)c.onclick=()=>A.miete();bindRows()};
function open(){close();BR.q='';BR.g='Alle';BR.edit=0;go('start',null)}
/* Erinnerungen für Heute, Fristen und Mitteilungen */
const fristen=()=>letters().flatMap(L=>[...frist1(L),...(dOk(L.sfr)?[{id:'bz_'+L.id+'_'+L.sfr,cat:'Briefe',t:'Miete: letzter Tag für die Schlichtungsbehörde',d:L.sfr,n:`${who(L)} hat die tiefere Miete nicht bestätigt? Bis dann muss dein Gesuch auf der Post sein. Das Verfahren ist gratis.`,src:AMT()}]:[])]),frist1=L=>{if(L.st==='gesendet'&&dOk(L.rem))return[{id:'br_'+L.id+'_'+L.rem,cat:'Briefe',t:'Antwort bekommen? '+who(L),d:L.rem,n:`${titel(L)}, gesendet am ${fmtD(L.sent)}. Tippe an und sag Ja oder Nein.`,rem:0}];
 if(L.st==='offen'&&dOk(L.sby))return[{id:'bs_'+L.id+'_'+L.sby,cat:'Briefe',t:'Brief aufgeben: '+titel(L),d:L.sby,n:L.due?`Muss bis ${fmtD(L.due)} ankommen.`:'Drucken, unterschreiben, senden.',rem:0}];return[]};
const fristOpen=id=>{const m=String(id).match(/^b[rsz]_(.+)_\d{4}-\d\d-\d\d$/);if(!m)return false;openL(m[1]);return true};
/* Was «zurück» auf jeder Seite tut */
function back(){const L=cur(),v=BR.v;if(!L||v==='start')return()=>A.backTo();const zu=['gesendet','antwort'].includes(L.st),p=L.tpl==='nachfrage'&&get(L.pid);
 if(v==='data')return()=>{if(L.st!=='entwurf'){toBriefe();return}const s=get(L.id);go('start',null);if(s)toast('Als Entwurf gespeichert')};
 if(v==='letter')return()=>{if(BR.edit){BR.edit=0;render()}else if(p)go('detail',p);else go('data')};if(v==='check')return()=>go(zu?'detail':'letter');if(v==='many')return()=>go('letter');if(v==='paper')return()=>go('check');return toBriefe}
function view(){if(!cur())BR.v='start';V[BR.v]()}
const speak=()=>A.voice(txt=>{close();const M=match(txt,1);if(M.length&&(M.length<2||M[0].s>M[1].s)){start(M[0].t.id,{name:provOf(txt)});toast('Verstanden: '+M[0].t.de.t);return}BR.q=txt;go('start',null)});

/* ---------- Absender, Personen, Verträge ---------- */
function meSheet(){const m=me(),g=!m.str&&myAdrGuess(),MF=['vor','nach','str','plz','ort','mail','tel'],q=x=>layer.querySelector(x),mi=(k,l,x,frei,w)=>`<div class="field"${w?` style="flex:${w}"`:''}>${lbl('me_'+k,l,frei)}<input id="me_${k}" value="${esc(m[k]||(k==='vor'&&S().name)||'')}" ${x}></div>`;
 sheet(`<h2>Absender für Briefe</h2><p class="s" style="margin:6px 0 12px;font-size:15px">Das gibst du nur einmal ein. Es bleibt auf deinem Gerät.</p>${g?`<button class="card" id="me_g" type="button" style="width:100%;text-align:left;padding:14px 16px;margin-bottom:12px;font:inherit;color:inherit;cursor:pointer"><b>Ist das deine Adresse?</b><br>${esc(g.name)}<br>${esc(g.str)}, ${esc(g.plz)} ${esc(g.ort)}<br><span class="s">aus der Rechnung von ${esc(g.bill.who)}. Antippen zum Einsetzen.</span></button>`:''}
<div class="card"><div style="display:flex">${mi('vor','Vorname','autocomplete="given-name"',0,1)}${mi('nach','Nachname','autocomplete="family-name"',0,1)}</div>${mi('str','Strasse und Nummer','autocomplete="street-address"')}<div style="display:flex">${mi('plz','PLZ','inputmode="numeric" maxlength="5" autocomplete="postal-code"',0,'0 0 34%')}${mi('ort','Ort','autocomplete="address-level2"',0,1)}</div>${mi('mail','E-Mail','type="email" autocomplete="email" autocapitalize="off"','für die Antwort, freiwillig')}${mi('tel','Telefon','type="tel" autocomplete="tel"',1)}</div>
<p class="mhead">Unterschrift (freiwillig)</p><div class="card" style="padding:12px;text-align:center">${m.sig?`<img src="${esc(m.sig)}" alt="Deine Unterschrift" style="max-width:100%;max-height:90px;background:#fff;border-radius:8px">`:'<span class="s">Noch keine</span>'}<div class="row-btns">${m.sig?'<button class="btn ghost" type="button" id="me_sx">Entfernen</button>':''}<button class="btn alt" type="button" id="me_sig" ${m.sig?'':'style="grid-column:1/-1"'}>${m.sig?'Neu zeichnen':'Zeichnen'}</button></div><p class="s" style="margin:8px 0 0">Nur für das PDF per E-Mail. Briefe mit Unterschriftspflicht unterschreibst du immer von Hand.</p></div>
<button class="btn w" style="margin-top:14px" id="me_ok">Speichern</button>`);
 const val=k=>q('#me_'+k).value.trim(),take=()=>Object.fromEntries(MF.map(k=>[k,val(k)]));A.plzLoad();
 const gb=q('#me_g');if(gb)gb.onclick=()=>{const p=g.name.split(/\s+/);if(!val('nach')){q('#me_vor').value=p[0];q('#me_nach').value=p.slice(1).join(' ')}for(const k of ['str','plz','ort'])q('#me_'+k).value=g[k];gb.remove()};
 q('#me_plz').oninput=()=>{const o=/^\d{4}$/.test(val('plz'))&&A.plz(val('plz'));if(o&&!val('ort'))q('#me_ort').value=o};
 q('#me_sig').onclick=()=>{S().me={...me(),...take()};save();sigSheet()};const sx=q('#me_sx');if(sx)sx.onclick=()=>{const o={...me(),...take()};delete o.sig;S().me=o;save();meSheet()};
 q('#me_ok').onclick=()=>{const o=take();if(!o.vor||!o.nach||!o.str||!o.plz||!o.ort){toast('Bitte Name und Adresse ausfüllen');return}if(!/^\d{4,5}$/.test(o.plz)){toast('Die PLZ stimmt nicht');return}if(o.mail&&!mailOk(o.mail)){toast('Diese E-Mail-Adresse stimmt nicht');return}
  const s=S();s.me={...me(),...o};if(!s.name)s.name=o.vor;const L=s.tab==='brief'&&cur();if(L)objekt(L);save();close();render();toast('Gespeichert')}}
function sigSheet(){sheet('<h2>Unterschreiben</h2><p class="s" style="margin:6px 0 12px;font-size:15px">Zeichne mit dem Finger ins weisse Feld.</p><canvas id="sg_c" role="img" aria-label="Feld für die Unterschrift" style="width:100%;height:200px;background:#fff;border:1.5px solid var(--line);border-radius:14px;touch-action:none;display:block"></canvas><div class="row-btns"><button class="btn alt" id="sg_x">Nochmals</button><button class="btn" id="sg_ok">Übernehmen</button></div>');
 const c=layer.querySelector('#sg_c'),k=2;c.width=Math.round(c.clientWidth*k);c.height=Math.round(c.clientHeight*k);const x=c.getContext('2d');x.lineWidth=2.6*k;x.lineCap=x.lineJoin='round';x.strokeStyle='#0b1f5c';let on=0,B=null;
 const P=e=>{const b=c.getBoundingClientRect(),p=[(e.clientX-b.left)/b.width*c.width,(e.clientY-b.top)/b.height*c.height];B=B?[Math.min(B[0],p[0]),Math.min(B[1],p[1]),Math.max(B[2],p[0]),Math.max(B[3],p[1])]:[...p,...p];return p};
 c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch(z){}on=1;const p=P(e);x.beginPath();x.moveTo(...p);x.lineTo(p[0]+.1,p[1]);x.stroke()};c.onpointermove=e=>{if(!on)return;x.lineTo(...P(e));x.stroke()};c.onpointerup=c.onpointercancel=()=>{on=0};
 layer.querySelector('#sg_x').onclick=()=>{x.clearRect(0,0,c.width,c.height);B=null};
 layer.querySelector('#sg_ok').onclick=()=>{if(!B||B[2]-B[0]<30*k){toast('Bitte zuerst unterschreiben');return}const p=8*k,X=Math.max(0,B[0]-p),Y=Math.max(0,B[1]-p),w=Math.min(c.width,B[2]+p)-X,h=Math.min(c.height,B[3]+p)-Y,z=Math.min(1,640/w),o=document.createElement('canvas');o.width=Math.round(w*z);o.height=Math.max(1,Math.round(h*z));const y=o.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,o.width,o.height);y.drawImage(c,X,Y,w,h,0,0,o.width,o.height);S().me={...me(),sig:o.toDataURL('image/jpeg',.85),sigw:o.width,sigh:o.height};save();meSheet()}}
function persSheet(p,done){sheet(`<h2>${p?'Person ändern':'Person hinzufügen'}</h2><div class="card" style="margin-top:12px"><div class="field">${lbl('ps_n','Vorname und Nachname')}<input id="ps_n" value="${esc(p?p.n:'')}" autocomplete="off"></div></div><label style="display:flex;gap:10px;align-items:center;padding:14px 4px"><input type="checkbox" class="bf-c" id="ps_k" ${p&&p.kind?'checked':''}> Unter 18 Jahre, muss nicht unterschreiben</label><button class="btn w" id="ps_ok">Speichern</button>${p?'<button class="btn ghost w" style="margin-top:10px" id="ps_d">Entfernen</button>':''}`);
 const q=x=>layer.querySelector(x);q('#ps_n').focus();q('#ps_ok').onclick=()=>{const n=q('#ps_n').value.trim().replace(/\s+/g,' '),kind=q('#ps_k').checked?1:0,s=S();if(!n.includes(' ')){toast('Bitte Vor- und Nachname eingeben');return}s.me=s.me||{};s.me.mit=s.me.mit||[];if(p)Object.assign(p,{n,kind});else{p={id:uid('p'),n,kind};s.me.mit.push(p)}save();close();if(done)done(p);else render()};const d=q('#ps_d');if(d)d.onclick=()=>{S().me.mit=S().me.mit.filter(x=>x!==p);save();close();render()}}
function vtrSheet(v){const e=v||{},q=x=>layer.querySelector(x),F=[['who','Anbieter'],['nr','Kunden- oder Policennummer'],['tel','Rufnummer'],['zus','Adresszusatz'],['str','Strasse und Nummer'],['plz','PLZ'],['ort','Ort'],['mail','E-Mail']];
 sheet(`<h2>${v?'Vertrag ändern':'Vertrag hinzufügen'}</h2><div class="card" style="margin-top:12px"><div class="field">${lbl('vt_art','Art')}<select id="vt_art">${ARTEN.map(([k,l])=>`<option value="${k}" ${k===e.art?'selected':''}>${l}</option>`).join('')}</select></div>${F.map(([k,l])=>`<div class="field">${lbl('vt_'+k,l,k==='who'?0:1)}<input id="vt_${k}" value="${esc(e[k]||'')}" autocomplete="off" ${k==='mail'?'type="email" autocapitalize="off"':''}></div>`).join('')}<div class="field">${lbl('vt_ende','Vertragsende oder Ablauf',1)}<input type="date" id="vt_ende" value="${esc(e.ende||'')}"></div><div class="field">${lbl('vt_kf','Kündigungsfrist')}<select id="vt_kf">${KF.map(([k,l])=>`<option value="${k}" ${k===(e.kf||'')?'selected':''}>${l}</option>`).join('')}</select></div></div><button class="btn w" style="margin-top:14px" id="vt_ok">Speichern</button>${v?'<button class="btn ghost w" style="margin-top:10px" id="vt_d">Vertrag löschen</button>':''}`);
 q('#vt_ok').onclick=()=>{const o={art:q('#vt_art').value,ende:q('#vt_ende').value,kf:q('#vt_kf').value},s=S();F.forEach(([k])=>o[k]=q('#vt_'+k).value.trim());if(!o.who){toast('Bitte den Anbieter eingeben');return}if(o.mail&&!mailOk(o.mail)){toast('Diese E-Mail-Adresse stimmt nicht');return}if(o.mail!==(e.mail||''))o.msrc=o.murl='';s.vtr=s.vtr||[];if(v)Object.assign(v,o);else s.vtr.push({id:uid('v'),...o});save();close();render();toast('Gespeichert')};
 const d=q('#vt_d');if(d)d.onclick=()=>{const s=S(),i=s.vtr.indexOf(v);s.vtr=s.vtr.filter(x=>x!==v);save();close();render();toast('Vertrag gelöscht',()=>{S().vtr.splice(Math.max(0,i),0,v);save();render()})}}
/* Abschnitt in den Einstellungen */
const profilHtml=()=>{const m=me();return `<h2>Briefe</h2><div class="card list"><button class="row" id="pb_me"><span class="ic">${IC.user}</span><span class="grow"><span class="t">Absender und Unterschrift</span><br><span class="s">${m.nach?esc(`${myName()}, ${m.str||''}, ${m.plz||''} ${m.ort||''}`):'Noch nicht eingetragen'}${m.sig?' · Unterschrift ✓':''}</span></span>${CHEV}</button>${(m.mit||[]).map((p,i)=>`<button class="row" data-pb="${i}"><span class="ic">${IC.user}</span><span class="grow"><span class="t">${esc(p.n)}</span><br><span class="s">${p.kind?'unter 18':'kann mitunterschreiben'}</span></span>${CHEV}</button>`).join('')}</div><button class="btn alt w" style="margin-top:10px" id="pb_p">Weitere Person hinzufügen</button>
<p class="mhead">Meine Verträge</p><div class="card list">${(S().vtr||[]).map(v=>`<button class="row" data-pv="${esc(v.id)}"><span class="ic">${IC.bill}</span><span class="grow"><span class="t">${esc(v.who)}</span><br><span class="s">${esc([(ARTEN.find(x=>x[0]===v.art)||['','Anderes'])[1],v.nr,dOk(v.ende)?'bis '+fmtD(v.ende):''].filter(Boolean).join(' · '))}</span></span>${CHEV}</button>`).join('')||'<p class="s" style="margin:12px 14px">Noch keine. Verträge aus deinen Briefen merkt sich die App von selbst.</p>'}</div><button class="btn alt w" style="margin-top:10px" id="pb_v">Vertrag hinzufügen</button>
<p class="mhead">Antwort bekommen?</p><div class="card list"><button class="row" id="pb_r"><span class="ic">${IC.bell}</span><span class="grow"><span class="t">Wann die App nachfragt</span><br><span class="s">Tage pro Vorlage anpassen</span></span>${CHEV}</button></div>`};
function remAllSheet(){const T=TPL.filter(t=>t.rem),name=t=>t.id==='nachfrage'?'Nachfass-Schreiben':t.de.t;
 sheet(`<h2>Wann die App nachfragt</h2><p style="margin:10px 0 12px">So viele Tage nach dem Senden fragt sie, ob du eine Antwort bekommen hast. Das sind Richtwerte, keine Fristen aus dem Gesetz.</p><div class="card">${T.map(t=>`<div class="field">${lbl('ra_'+t.id,name(t))}<select id="ra_${t.id}">${[...TAGE,0].map(n=>`<option value="${n}" ${n===remOf(t)?'selected':''}>${n?`Nach ${n} Tagen`:'Nicht fragen'}${n===t.rem?' (Vorschlag)':''}</option>`).join('')}</select></div>`).join('')}</div><button class="btn w" style="margin-top:14px" id="ra_ok">Speichern</button>`);
 layer.querySelector('#ra_ok').onclick=()=>{T.forEach(t=>setRem(t,+layer.querySelector('#ra_'+t.id).value));close();render();toast('Gespeichert')}}
const profilBind=()=>{if(!q1('#pb_me'))return;q1('#pb_me').onclick=meSheet;q1('#pb_p').onclick=()=>persSheet();q1('#pb_v').onclick=()=>vtrSheet();q1('#pb_r').onclick=remAllSheet;qa('[data-pb]').forEach(b=>b.onclick=()=>persSheet(me().mit[+b.dataset.pb]));qa('[data-pv]').forEach(b=>b.onclick=()=>vtrSheet(S().vtr.find(v=>v.id===b.dataset.pv)))};
/* Auswahl ab einer Rechnung (o.bill) oder einem Dokument (o.doc) */
function pick(o){const ids=o.bill?['rechnung','raten',...({Telekom:['handy'],Versicherung:['vers','kk'],Gesundheit:['kk'],Wohnen:['miete','mangel','wohnung']}[o.bill.cat]||['abo'])]:({Versicherung:['vers','kk'],Gesundheit:['kk','rechnung'],Wohnen:['miete','wohnung','mangel'],Telekom:['handy'],Arbeit:['zeugnis']}[o.doc.cat]||['handy','vers','abo','rechnung']);
 sheet(`<h2>Welcher Brief?</h2><p class="s" style="margin:6px 0 12px">${esc(o.bill?o.bill.who:o.doc.title)}</p><div class="card list">${ids.map(i=>{const t=TPL.find(x=>x.id===i);return `<button class="row" data-pk="${i}">${icon(t)}<span class="grow"><span class="t">${esc(t.de.t)}</span><br><span style="display:inline-block;margin-top:4px">${pill(t.lab)}</span></span>${CHEV}</button>`}).join('')}</div><button class="btn ghost w" style="margin-top:12px" id="pk_a">Alle Vorlagen</button>`);
 layer.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>start(b.dataset.pk,o));layer.querySelector('#pk_a').onclick=open}

/* angefangener oder gesendeter Brief für die tiefere Miete */
const mieteBrief=()=>{const L=letters().filter(l=>l.tpl==='miete'&&(l.st!=='antwort'||l.sent&&days(l.sent)>-90)).pop();return L?L.id:''};
return {mieteBrief,view,back,open,openL,list,bindList,fristen,fragen,frageHtml,frageBind,fristOpen,intent,provOf,pick,profilHtml,profilBind,start,_test:{TPL,calc,compose,missing,label,mkPdf,newL,match,facts,sub,ratenText,layout,doc,spcAdr,sendMail,sentSheet,suchwort,postVon,BR}}};
