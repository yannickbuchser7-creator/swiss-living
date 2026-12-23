/* Organisierd: kleiner PDF-Schreiber für Briefe im Schweizer Format (Adressfenster rechts).
   Eigener Code, keine fremde Bibliothek. Läuft ganz auf dem Gerät. */
(function(){
'use strict';
/* Zeichenbreiten von Helvetica und Helvetica-Bold (Zeichen 32 bis 255, WinAnsi) */
const W0='278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,537,333,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,549,611,556,556,556,556,500,556,500'.split(',').map(Number);
const W1='278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,552,400,549,333,333,333,576,556,333,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,549,611,611,611,611,611,556,611,556'.split(',').map(Number);
const CP={0x20AC:128,0x201A:130,0x192:131,0x201E:132,0x2026:133,0x2020:134,0x2021:135,0x2C6:136,0x2030:137,0x160:138,0x2039:139,0x152:140,0x17D:142,0x2018:145,0x2019:146,0x201C:147,0x201D:148,0x2022:149,0x2013:150,0x2014:151,0x2DC:152,0x2122:153,0x161:154,0x203A:155,0x153:156,0x17E:158,0x178:159};
const clean=s=>String(s||'').normalize('NFC').replace(/[\u00a0\u202f\u2009]/g,' ').replace(/[\u200b-\u200f\ufeff\u00ad]/g,'').replace(/[\u2011\u2212]/g,'-').replace(/\t/g,' ').replace(/\r/g,'');
const code=c=>{const u=c.codePointAt(0);return u>=32&&u<127||u>=160&&u<256?u:CP[u]||0};
const encodable=s=>[...clean(s)].every(c=>c==='\n'||code(c));
const mm=x=>x*72/25.4,PW=595.28,PH=841.89,FONT='Helvetica,Arial,"Liberation Sans",sans-serif';
let mctx=null;
function measure(s,size,bold,vec){
 if(vec){let w=0;const T=bold?W1:W0;for(const c of s)w+=T[code(c)-32]||556;return w*size/1000}
 mctx=mctx||document.createElement('canvas').getContext('2d');mctx.font=(bold?'bold ':'')+'100px '+FONT;return mctx.measureText(s).width*size/100}

/* D: from[], to[], ein, datum, subj, body, gr, sign[], sig {url,w,h}, linie, zu, zuT
   Ergebnis: Seiten mit Zeichenbefehlen, y von oben, in Punkten */
function layout(D){
 const all=[...D.from,...D.to,D.datum,D.subj,D.body,D.gr,...D.sign,D.zu||''].join('\n'),vec=encodable(all),pages=[[]];let y=0;
 const X=mm(25),R=PW-mm(20),BOT=PH-mm(22),last=()=>pages[pages.length-1];
 const wrap=(s,size,bold,w)=>{const out=[];for(const ln of clean(s).split('\n')){let cur='';for(let word of ln.split(/ +/)){
   while(measure(word,size,bold,vec)>w){let k=word.length-1;while(k>1&&measure(word.slice(0,k),size,bold,vec)>w)k--;if(cur){out.push(cur);cur=''}out.push(word.slice(0,k));word=word.slice(k)}
   const t=cur?cur+' '+word:word;if(cur&&measure(t,size,bold,vec)>w){out.push(cur);cur=word}else cur=t}out.push(cur)}return out};
 const text=(s,x,yy,size,bold)=>{if(s)last().push({t:clean(s),x,y:yy,s:size,b:!!bold})};
 const need=h=>{if(y+h>BOT){pages.push([]);y=mm(25)}};
 y=mm(20)+8;D.from.forEach(l=>wrap(l,10,0,mm(80)).forEach(z=>{text(z,X,y,10);y+=13.5}));
 const ax=mm(120);let ay=mm(52);if(D.ein)text(D.ein,ax,ay-17,10,1);D.to.forEach(l=>wrap(l,11,0,R-ax).forEach(z=>{text(z,ax,ay,11);ay+=14.5}));
 y=Math.max(mm(95),ay+20,y+20);text(D.datum,X,y,11);y+=34;
 wrap(D.subj,12,1,R-X).forEach(z=>{text(z,X,y,12,1);y+=16});y+=12;
 clean(D.body).replace(/\n{3,}/g,'\n\n').split('\n\n').forEach(p=>{const L=wrap(p,11,0,R-X);if(L.length<5)need(L.length*15.2);L.forEach(z=>{need(15);text(z,X,y,11);y+=15.2});y+=8});
 const rows=Math.ceil(D.sign.length/2),sigH=D.sig||D.linie?52:24;need(22+rows*(sigH+34)+(D.zu?90:0));y+=6;text(D.gr,X,y,11);
 for(let r=0;r<rows;r++){const y0=y+sigH;
  if(r===0&&D.sig){const k=Math.min(mm(55)/D.sig.w,44/D.sig.h);last().push({i:1,x:X,y:y+8,w:D.sig.w*k,h:D.sig.h*k})}
  for(let c=0;c<2;c++){const nm=D.sign[r*2+c];if(!nm)continue;const x=X+c*mm(82);if(D.linie)last().push({l:1,x,y:y0+4,w:mm(68)});wrap(nm,11,0,mm(76)).forEach((z,i)=>text(z,x,y0+17+i*13,11))}
  y=y0+30}
 if(D.zu){y+=22;text(D.zuT,X,y,10);y+=48;last().push({l:1,x:X,y,w:mm(68)});text(D.zu,X,y+13,11);y+=20}
 if(pages.length>1)pages.forEach((p,i)=>p.push({t:'Seite '+(i+1)+' von '+pages.length,x:R-60,y:PH-mm(12),s:9}));
 return {pages,vec}}

const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('Bild nicht lesbar'));i.src=u});
/* Seiten als Bild: für die Vorschau, zum Drucken im Browser und für Schriftzeichen, die Helvetica im PDF nicht kennt (z. B. ć) */
async function raster(lay,D,dpi){const k=dpi/72,img=D.sig?await loadImg(D.sig.url):null;
 return lay.pages.map(P=>{const c=document.createElement('canvas');c.width=Math.round(PW*k);c.height=Math.round(PH*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.strokeStyle='#444';x.lineWidth=.7*k;
  for(const o of P){if(o.i)x.drawImage(img,o.x*k,o.y*k,o.w*k,o.h*k);else if(o.l){x.beginPath();x.moveTo(o.x*k,o.y*k);x.lineTo((o.x+o.w)*k,o.y*k);x.stroke()}else{x.font=(o.b?'bold ':'')+o.s*k+'px '+FONT;x.fillText(o.t,o.x*k,o.y*k)}}return c})}

async function pdf(D,title){const lay=layout(D),objs=['',''];/* 1 Katalog, 2 Seitenbaum */const add=s=>{objs.push(s);return objs.length};
 const n2=n=>(Math.round(n*100)/100).toString(),str=s=>'('+[...s].map(c=>{const n=code(c);return n===40||n===41||n===92?'\\'+String.fromCharCode(n):String.fromCharCode(n)}).join('')+')';
 const jpg=(u,w,h)=>{const b=atob(u.split(',')[1]);return add(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n${b}\nendstream`)};
 const kids=[],page=(res,cs)=>{const c=add(`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`);kids.push(add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<<${res}>>/Contents ${c} 0 R>>`))};
 if(lay.vec){const F=['Helvetica','Helvetica-Bold'].map(n=>add(`<</Type/Font/Subtype/Type1/BaseFont/${n}/Encoding/WinAnsiEncoding>>`)),im=D.sig?jpg(D.sig.url,D.sig.w,D.sig.h):0;
  for(const P of lay.pages)page(`/Font<</F0 ${F[0]} 0 R/F1 ${F[1]} 0 R>>${im?`/XObject<</S ${im} 0 R>>`:''}`,P.map(o=>o.i?`q ${n2(o.w)} 0 0 ${n2(o.h)} ${n2(o.x)} ${n2(PH-o.y-o.h)} cm /S Do Q`:o.l?`0.3 G 0.7 w ${n2(o.x)} ${n2(PH-o.y)} m ${n2(o.x+o.w)} ${n2(PH-o.y)} l S`:`BT /F${o.b?1:0} ${o.s} Tf ${n2(o.x)} ${n2(PH-o.y)} Td ${str(o.t)} Tj ET`).join('\n'))}
 else for(const c of await raster(lay,D,200)){const im=jpg(c.toDataURL('image/jpeg',.9),c.width,c.height);page(`/XObject<</S ${im} 0 R>>`,`q ${PW} 0 0 ${PH} 0 0 cm /S Do Q`)}
 objs[0]='<</Type/Catalog/Pages 2 0 R/Lang(de-CH)>>';objs[1]=`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k=>k+' 0 R').join(' ')}]>>`;
 const info=add(`<</Title<FEFF${clean(title).split('').map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('')}>/Producer(Organisierd)>>`);
 let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});const x=out.length;
 out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${objs.length+1}/Root 1 0 R/Info ${info} 0 R>>\nstartxref\n${x}\n%%EOF`;
 const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i);
 return {blob:new Blob([u],{type:'application/pdf'}),pages:lay.pages.length,lay}}

window.BriefPdf={layout,raster,pdf,clean};
})();
