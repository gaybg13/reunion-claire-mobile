import {env,pipeline} from '@huggingface/transformers';
import {meetingSentences,topicAnchors,organizeReport} from './report.js';
env.allowLocalModels=false;
env.backends.onnx.wasm.numThreads=1;
const update=(s)=>{if(typeof postMessage==='function')postMessage({kind:'status',s});};
const pct=(prefix)=>(p)=>{
 if(p.status==='progress'&&p.total>5e5)update(prefix+' : '+Math.round(p.progress||0)+' %');
};
function stamp(t){const n=Math.max(0,Math.floor(t||0));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');}
async function transcribe(samples) {
 update('Chargement du modèle de transcription…');
 const asr=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8',progress_callback:pct('Modèle de transcription')});
 const lines=[];
 const max=16000*120;
 try{
  for(let i=0;i<samples.length;i+=max){
   update('Transcription : '+stamp(i/16000)+' / '+stamp(samples.length/16000));
   const r=await asr(samples.subarray(i,Math.min(i+max,samples.length)),{language:'french',task:'transcribe',return_timestamps:true,chunk_length_s:25,stride_length_s:4});
   if(r.chunks?.length){for(const x of r.chunks)if(x.text?.trim()) lines.push('['+stamp(i/16000+(x.timestamp?.[0]??0))+'] '+x.text.trim());}
   else if(r.text?.trim())lines.push('['+stamp(i/16000)+'] '+r.text.trim());
  }
 }finally{await asr.dispose();}
 if(!lines.length)throw new Error('Aucune parole exploitable détectée.');
 return lines.join('\n');
}
export async function summarize(text) {
 const sentences=meetingSentences(text);
 if(!sentences.length)throw new Error('Aucun passage exploitable dans ce texte.');
 if(sentences.length>1200)throw new Error('Cette transcription est trop longue : traite-la en deux parties.');
 update('Chargement du modèle de synthèse locale…');
 const pipe=await pipeline('feature-extraction','Xenova/paraphrase-multilingual-MiniLM-L12-v2',{device:typeof process==='undefined'?'wasm':'cpu',dtype:'q8',progress_callback:pct('Modèle de synthèse')});
 const get=async (lines)=>{
  const tensor=await pipe(lines,{pooling:'mean',normalize:true,truncation:true});
  return tensor.tolist();
 };
 try{
  const prototypes=await get(topicAnchors.map(x=>x[1]));const emb=[];
  for(let i=0;i<sentences.length;i+=8){
   update('Organisation du rapport : '+Math.min(sentences.length,i+8)+'/'+sentences.length+' passages…');
   emb.push(...await get(sentences.slice(i,i+8)));
  }
  return organizeReport(sentences,emb,prototypes);
 }finally{await pipe.dispose();}
}

if(typeof self!=='undefined')self.onmessage=async({data})=>{
 try{
  const result=data.task==='transcribe'?await transcribe(data.samples):await summarize(data.text);
  postMessage({kind:'done',result});
 } catch(e){postMessage({kind:'error',s:e?.message??String(e)});}
};
