// Spracherkennung Whisper (base, q8) – läuft nur auf dem Gerät, lädt nichts von fremden Servern.
// Neue Fassung = neuer Dateiname (lib/ wird im Gerät dauerhaft gespeichert).
import {pipeline,env} from './transformers.min.js';
env.allowRemoteModels=false;env.allowLocalModels=true;env.useBrowserCache=false;
env.localModelPath='./models/';
env.backends.onnx.wasm.wasmPaths=new URL('./',import.meta.url).href;
env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;
let P=null;
function load(prog){if(!P){P=pipeline('automatic-speech-recognition','whisper-base',{dtype:'q8',device:'wasm',progress_callback:prog});P.catch(()=>{P=null})}return P}
/* Wortliste als «vorheriger Text» (Prompt): Whisper trifft diese Namen, Orte und Begriffe dann öfter */
async function asr(a,prompt){const p=await load(()=>{});
 if(!prompt)return String((await p(a,{language:'german',task:'transcribe'})).text||'');
 const tk=p.tokenizer,sp=t=>tk.convert_tokens_to_ids([t])[0];
 let pr=tk.encode(' '+prompt.trim(),{add_special_tokens:false});if(pr.length>180)pr=pr.slice(0,180);
 const init=[sp('<|startofprev|>'),...pr,sp('<|startoftranscript|>'),sp('<|de|>'),sp('<|transcribe|>'),sp('<|notimestamps|>')];
 const inp=await p.processor(a);const out=await p.model.generate({...inp,decoder_input_ids:[init],max_new_tokens:Math.min(140,Math.round(14+a.length/16000*7))});
 const ids=(out.tolist?out.tolist():out)[0].map(Number).slice(init.length);return tk.decode(ids,{skip_special_tokens:true})}
self.onmessage=async e=>{const m=e.data;
 try{if(m.t==='load'){await load(x=>{if(x&&x.status==='progress'&&x.file)self.postMessage({t:'prog',f:x.file,l:x.loaded||0,n:x.total||0})});self.postMessage({t:'ready',th:env.backends.onnx.wasm.numThreads})}
  else if(m.t==='asr'){const t0=performance.now();let text='';try{text=await asr(m.a,m.p)}catch(x){if(!m.p)throw x;text=await asr(m.a,'')}self.postMessage({t:'text',id:m.id,text:String(text||'').trim(),ms:Math.round(performance.now()-t0)})}}
 catch(x){self.postMessage({t:'err',id:m.id,e:String(x&&x.message||x)})}};
