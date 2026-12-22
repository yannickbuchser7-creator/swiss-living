// Spracherkennung Deutsch (NVIDIA FastConformer CTC, 4 Bit) – läuft nur auf dem Gerät, lädt nichts von fremden Servern.
// Neue Fassung = neuer Dateiname (lib/ wird im Gerät dauerhaft gespeichert).
import * as ort from './ort.wasm.min.mjs';
ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;
ort.env.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;
const MODEL='de-ctc-q4.onnx',BLANK=1024,NFFT=512,HOP=160,NM=80;
let P=null,TOK=null,LEX=[],LEXK='';

/* ---------- Laden ---------- */
async function fetchBuf(f,prog){const r=await fetch(new URL(f,import.meta.url).href);if(!r.ok)throw new Error(f+' '+r.status);const n=+r.headers.get('content-length')||0;
 if(!r.body||!n)return new Uint8Array(await r.arrayBuffer());
 let a=new Uint8Array(n),l=0,t=0;const rd=r.body.getReader();for(;;){const {done,value}=await rd.read();if(done)break;if(l+value.length>a.length){const b=new Uint8Array((l+value.length)*2);b.set(a);a=b}a.set(value,l);l+=value.length;if(Date.now()-t>200){t=Date.now();prog(l,Math.max(l,n))}}
 return a.length===l?a:a.slice(0,l)}
function load(prog){if(!P){P=(async()=>{TOK=await (await fetch(new URL('tokens.json',import.meta.url).href)).json();mkPieces();
  let m=await fetchBuf(MODEL,prog);const s=await ort.InferenceSession.create(m,{executionProviders:['wasm'],graphOptimizationLevel:'all'});m=null;return s})();P.catch(()=>{P=null})}return P}

/* ---------- Ton zu Mel-Spektrum (wie im Training: Preemphase, Hann 25 ms, 80 Bänder, pro Band normiert) ---------- */
const WIN=new Float64Array(NFFT),COS=new Float64Array(NFFT/2),SIN=new Float64Array(NFFT/2),REV=new Uint16Array(NFFT);let MEL=null;
for(let i=0;i<400;i++)WIN[56+i]=.5-.5*Math.cos(2*Math.PI*i/399);
for(let i=0;i<NFFT/2;i++){COS[i]=Math.cos(2*Math.PI*i/NFFT);SIN[i]=Math.sin(2*Math.PI*i/NFFT)}
for(let i=0;i<NFFT;i++){let r=0;for(let b=0;b<9;b++)if(i>>b&1)r|=1<<(8-b);REV[i]=r}
function melBank(){const f=h=>h<1000?h/(200/3):15+Math.log(h/1000)/(Math.log(6.4)/27),inv=m=>m<15?m*200/3:1000*Math.exp((m-15)*Math.log(6.4)/27),top=f(8000),p=[];for(let i=0;i<NM+2;i++)p.push(inv(top*i/(NM+1)));
 return Array.from({length:NM},(_,i)=>{const [a,b,c]=[p[i],p[i+1],p[i+2]],w=[];let s=-1;for(let k=0;k<=NFFT/2;k++){const h=k*16000/NFFT,v=Math.max(0,Math.min((h-a)/(b-a),(c-h)/(c-b)))*2/(c-a);if(v>0){if(s<0)s=k;w.push(v)}}return [Math.max(0,s),w]})}
function fft(re,im){for(let n=2;n<=NFFT;n<<=1){const h=n>>1,st=NFFT/n;for(let i=0;i<NFFT;i+=n)for(let j=0,k=0;j<h;j++,k+=st){const a=i+j,b=a+h,tr=re[b]*COS[k]+im[b]*SIN[k],ti=im[b]*COS[k]-re[b]*SIN[k];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}}
function feat(a){if(!MEL)MEL=melBank();const n=Math.max(2,Math.floor(a.length/HOP)),o=new Float32Array(NM*n),re=new Float64Array(NFFT),im=new Float64Array(NFFT),pw=new Float64Array(NFFT/2+1);
 for(let t=0;t<n;t++){const s=t*HOP-NFFT/2;im.fill(0);for(let i=0;i<NFFT;i++){const k=s+i;re[REV[i]]=k<0||k>=a.length?0:(a[k]-(k?.97*a[k-1]:0))*WIN[i]}
  fft(re,im);for(let k=0;k<=NFFT/2;k++)pw[k]=re[k]*re[k]+im[k]*im[k];
  for(let m=0;m<NM;m++){const [s0,w]=MEL[m];let e=0;for(let k=0;k<w.length;k++)e+=pw[s0+k]*w[k];o[m*n+t]=Math.log(e+5.960464477539063e-8)}}
 for(let m=0;m<NM;m++){let u=0,v=0;const b=m*n;for(let t=0;t<n;t++)u+=o[b+t];u/=n;for(let t=0;t<n;t++)v+=(o[b+t]-u)**2;v=Math.sqrt(v/(n-1))+1e-5;for(let t=0;t<n;t++)o[b+t]=(o[b+t]-u)/v}
 return [o,n]}
async function logits(a){const s=await load(()=>{}),[f,n]=feat(a);const r=await s.run({audio_signal:new ort.Tensor('float32',f,[1,NM,n]),length:new ort.Tensor('int64',BigInt64Array.from([BigInt(n)]),[1])});const o=r.logprobs||r[s.outputNames[0]];return {d:o.data,T:o.dims[1],V:o.dims[2]}}

/* ---------- Text aus den Wahrscheinlichkeiten ---------- */
/* Wörter mit Anfang und Ende (in Zeitschritten) */
function greedy(L){const W=[];let q=BLANK;for(let t=0;t<L.T;t++){let b=0,bv=-1e9;const o=t*L.V;for(let v=0;v<L.V;v++)if(L.d[o+v]>bv){bv=L.d[o+v];b=v}
  if(b!==q&&b!==BLANK){let s=TOK[b];if(s!=='<unk>'){if(s[0]==='▁'||!W.length){W.push({x:'',a:t,b:t});s=s.replace('▁','')}const w=W[W.length-1];w.x+=s;w.b=t}}else if(b===q&&b!==BLANK&&W.length)W[W.length-1].b=t;q=b}
 return W.filter(w=>w.x)}
const txt=W=>W.map(w=>w.x).join(' ').replace(/ ([,.?!])/g,'$1').replace(/ß/g,'ss').trim();

/* ---------- Wortliste: klingt ein bekanntes Wort fast gleich gut wie das Gehörte, gewinnt das bekannte ---------- */
let PIECE=null;function mkPieces(){PIECE=new Map();TOK.forEach((t,i)=>{if(i&&i<BLANK)PIECE.set(t.toLowerCase(),[...(PIECE.get(t.toLowerCase())||[]),i])})}
/* bester Pfad (Viterbi, CTC) für einen Text in den Zeitschritten a..b, alle Zerlegungen in Wortstücke erlaubt, Gross/klein egal */
function score(L,s,a,b){const S='▁'+s.toLowerCase().replace(/ /g,'▁'),n=S.length,arcs=[];
 for(let i=0;i<n;i++)for(let l=1;l<=Math.min(12,n-i);l++){const ids=PIECE.get(S.slice(i,i+l));if(ids)for(const id of ids)arcs.push([i,i+l,id])}
 const N=-1e9,K=arcs.length;let B=new Float64Array(n+1).fill(N),E=new Float64Array(K).fill(N);B[0]=0;
 const byEnd=Array.from({length:n+1},()=>[]);arcs.forEach((x,k)=>byEnd[x[1]].push(k));
 for(let t=a;t<=b;t++){const o=t*L.V,bl=L.d[o+BLANK],E2=new Float64Array(K);
  for(let k=0;k<K;k++){const [i,,id]=arcs[k];let v=Math.max(E[k],B[i]);for(const j of byEnd[i])if(arcs[j][2]!==id&&E[j]>v)v=E[j];E2[k]=v+L.d[o+id]}
  const B2=new Float64Array(n+1);for(let i=0;i<=n;i++){let v=B[i];for(const j of byEnd[i])if(E[j]>v)v=E[j];B2[i]=v+bl}
  B=B2;E=E2}
 let r=B[n];for(const j of byEnd[n])if(E[j]>r)r=E[j];return r}
const nrm=s=>s.toLowerCase().replace(/ß/g,'ss').replace(/[^a-zäöüéèêàâç0-9]/g,'');
/* grober Klang: gleiche Zeichen für ähnlich klingende Laute, damit nur ähnliche Kandidaten geprüft werden */
const snd=s=>nrm(s).replace(/sch/g,'S').replace(/ch|ck|qu|[gkcq]/g,'k').replace(/ph|[vw]/g,'f').replace(/tz|[zß]/g,'s').replace(/[dt]/g,'t').replace(/[bp]/g,'p').replace(/[éèêä]/g,'e').replace(/[ày]/g,'i').replace(/ie/g,'i').replace(/h/g,'').replace(/(.)\1+/g,'$1');
function ed(a,b,mx){if(Math.abs(a.length-b.length)>mx)return 99;let d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0],lo=d[0]=i;for(let j=1;j<=b.length;j++){const q=d[j];d[j]=Math.min(q+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=q;if(d[j]<lo)lo=d[j]}if(lo>mx)return 99}return d[b.length]}
function setLex(l){LEX=[];const seen=new Set();for(const e of l||[]){const s=String(e[0]||'').trim(),n=nrm(s);if(n.length<2||seen.has(n))continue;seen.add(n);LEX.push({s,out:e[1]||s,n,k:snd(s),w:+e[2]||0,c:s.split(' ').length,f:nrm(s.split(' ')[0]),z:nrm(s.split(' ').pop())})}}
const TUNE={ch:.75,max:10,rel:.5,same:4};
function bias(L,W){if(!LEX.length||!W.length)return W;const clean=W.filter(w=>/[a-zäöü0-9]/i.test(w.x)),C=[];
 for(let i=0;i<clean.length;i++)for(let l=1;l<=Math.min(5,clean.length-i);l++){const seg=clean.slice(i,i+l),h=seg.map(w=>w.x).join(' '),n=nrm(h),k=snd(h);if(n.length>34)break;
  /* bis zur Mitte der Lücke zum Nachbarwort */const a=i?((clean[i-1].b+seg[0].a+1)>>1):Math.max(0,seg[0].a-3),b=i+l<clean.length?((seg[l-1].b+clean[i+l].a-1)>>1):Math.min(L.T-1,seg[l-1].b+3);if(b<=a)continue;
  const pv=i?nrm(clean[i-1].x):'',nx=i+l<clean.length?nrm(clean[i+l].x):'';
  let base=null;for(const e of LEX){if(e.c>1&&(e.f===pv||e.z===nx))continue;/* nicht «am am fünften» */if(e.n===n){if(e.s.toLowerCase()!==h.toLowerCase()||e.out!==e.s)C.push({i,l,g:.5+e.n.length*.05,e});else C.push({i,l,g:.5+e.n.length*.05,e,same:1});continue}
   const mx=Math.max(1,Math.floor(Math.max(e.k.length,k.length)*TUNE.rel));if(ed(e.k,k,mx)>mx)continue;
   if(base===null)base=score(L,h,a,b);const s=score(L,e.s,a,b),g=s-base+Math.min(TUNE.max,e.n.length*TUNE.ch)+e.w+(e.k===k?TUNE.same:0);if(g>0)C.push({i,l,g,e})}}
 /* beste, nicht überlappende Ersetzungen (dynamisch) */
 const N=clean.length,best=new Array(N+1).fill(0),ch=new Array(N+1).fill(null);for(let i=N-1;i>=0;i--){best[i]=best[i+1];for(const c of C)if(c.i===i&&c.g+best[i+c.l]>best[i]){best[i]=c.g+best[i+c.l];ch[i]=c}}
 const o=[];for(let i=0;i<N;){const c=ch[i];if(c){o.push({x:c.same?clean.slice(i,i+c.l).map(w=>w.x).join(' '):c.e.out,a:clean[i].a,b:clean[i+c.l-1].b});i+=c.l}else{o.push(clean[i]);i++}}
 return o}

let Q=Promise.resolve();
self.onmessage=e=>{Q=Q.then(()=>go(e.data))};
async function go(m){try{
 if(m.t==='load'){await load((l,n)=>self.postMessage({t:'prog',l,n}));self.postMessage({t:'ready',th:ort.env.wasm.numThreads})}
 else if(m.t==='lex')setLex(m.l);
 else if(m.t==='tune')Object.assign(TUNE,m.o);
 else if(m.t==='asr'){const t0=performance.now(),L=await logits(m.a),g=greedy(L);const t1=performance.now();const text=txt(m.live?g:bias(L,g));self.postMessage({t:'text',id:m.id,text,raw:txt(g),ms:Math.round(t1-t0),ms2:Math.round(performance.now()-t1)})}}
 catch(x){self.postMessage({t:'err',id:m.id,e:String(x&&x.message||x)})}}
