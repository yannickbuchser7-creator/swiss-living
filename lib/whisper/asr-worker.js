// Spracherkennung Whisper (base, q8) – läuft nur auf dem Gerät, lädt nichts von fremden Servern.
import {pipeline,env} from './transformers.min.js';
env.allowRemoteModels=false;env.allowLocalModels=true;env.useBrowserCache=false;
env.localModelPath='./models/';
env.backends.onnx.wasm.wasmPaths=new URL('./',import.meta.url).href;
if(self.crossOriginIsolated)env.backends.onnx.wasm.numThreads=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1));else env.backends.onnx.wasm.numThreads=1;
let P=null;
function load(prog){if(!P){P=pipeline('automatic-speech-recognition','whisper-base',{dtype:'q8',device:'wasm',progress_callback:prog});P.catch(()=>{P=null})}return P}
self.onmessage=async e=>{const m=e.data;
 try{if(m.t==='load'){await load(x=>{if(x&&x.status==='progress'&&x.file)self.postMessage({t:'prog',f:x.file,l:x.loaded||0,n:x.total||0})});self.postMessage({t:'ready',th:env.backends.onnx.wasm.numThreads})}
  else if(m.t==='asr'){const p=await load(()=>{});const t0=performance.now();const r=await p(m.a,{language:'german',task:'transcribe'});self.postMessage({t:'text',id:m.id,text:String(r&&r.text||'').trim(),ms:Math.round(performance.now()-t0)})}}
 catch(x){self.postMessage({t:'err',id:m.id,e:String(x&&x.message||x)})}};
