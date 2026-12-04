import './style.css';
import {extract,demo} from './report.js';
const $=id=>document.getElementById(id);
let source=null,sourceName='',objectURL=null,rec=null,stream=null,tick=null,worker=null,active=false,opening=false,generation=0,report=null,draft=false,recordStarted=0;
const clean=(s)=>String(s||'').replace(/[—–]/g,'-').trim();
const setStatus=(s,error=false)=>{$('status').textContent=s;$('status').toggleAttribute('data-error',error);};
const update=()=>{
 $('record').disabled=active||opening||Boolean(rec)||!$('consent').checked;
 $('stop').hidden=!rec;
 $('import').disabled=active||opening||Boolean(rec);
 $('transcribe').disabled=active||opening||Boolean(rec)||!source;
 $('generate').disabled=active||opening||Boolean(rec)||!$('transcript').value.trim();
 $('demo').disabled=active||opening||Boolean(rec);
 $('quick').disabled=$('generate').disabled;
 $('cancel').hidden=!active;
 $('transcript').readOnly=active;
};
function clearReport(){report=null;$('result').hidden=true;}
function save(blob,filename) {
 const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
function setSource(f,name) {
 if(objectURL)URL.revokeObjectURL(objectURL);
 source=f;sourceName=name||'Réunion';objectURL=URL.createObjectURL(f);
 $('audio').src=objectURL;$('audio').hidden=false;$('save-audio').hidden=false;$('file-name').textContent=sourceName;
 $('transcript').value='';setStatus('Audio prêt. Tu peux le sauvegarder ou lancer la transcription.');clearReport();update();
}
function resetSource(){
 if(objectURL)URL.revokeObjectURL(objectURL);
 objectURL=null;source=null;sourceName='';$('audio').removeAttribute('src');$('audio').hidden=true;$('save-audio').hidden=true;
 $('file-name').textContent='Aucun enregistrement sélectionné.';
}
function stopTracks(){if(stream)stream.getTracks().forEach(x=>x.stop());stream=null;clearInterval(tick);}
async function record() {
 opening=true;update();
 try{
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw new Error('Le micro nécessite un navigateur compatible et une adresse HTTPS.');
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const mt=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(x=>MediaRecorder.isTypeSupported(x));
  const inst=new MediaRecorder(stream,mt?{mimeType:mt}:undefined);
  const chunks=[];let failed=false;
  inst.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  inst.onerror=()=>{failed=true;stopTracks();rec=null;setStatus('Le micro a rencontré une erreur.',true);update();};
  inst.onstop=()=>{
   stopTracks();rec=null;
   if(!failed&&chunks.length){
    const type=inst.mimeType||chunks[0].type;
    const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
    setSource(new Blob(chunks,{type}),'Reunion-'+new Date().toISOString().slice(0,16).replace(':','-')+'.'+ext);
   } else if(!failed)setStatus('Aucun audio n’a été enregistré.',true);
   update();
  };
  rec=inst;inst.start(1000);recordStarted=Date.now();$('timer').textContent='0:00';
  tick=setInterval(()=>{const s=Math.floor((Date.now()-recordStarted)/1000);$('timer').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},500);
  setStatus('Micro actif. Arrête l’enregistrement à la fin de la réunion.');
 }catch(e){stopTracks();rec=null;setStatus(e?.name==='NotAllowedError'?'Le navigateur n’a pas autorisé le micro. Tu peux importer un audio.':e.message,true);}
 finally{opening=false;update();}
}
async function mono16(blob) {
 if(blob.size>170*1024*1024)throw new Error('Ce fichier est trop grand pour un premier essai sur téléphone. Utilise un extrait ou importe une transcription.');
 const C=window.AudioContext||window.webkitAudioContext;
 const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 if(!C||!O)throw new Error('Ce navigateur ne sait pas décoder les fichiers audio.');
 const base=new C();let decoded;
 try{decoded=await base.decodeAudioData(await blob.arrayBuffer());}
 finally{await base.close().catch(()=>{});}
 if(decoded.duration>7200)throw new Error('L’enregistrement dépasse deux heures. Sépare-le en plusieurs fichiers pour cette version.');
 const offline=new O(1,Math.max(1,Math.ceil(decoded.duration*16000)),16000);
 const n=offline.createBufferSource();n.buffer=decoded;n.connect(offline.destination);n.start();
 return (await offline.startRendering()).getChannelData(0).slice();
}
function end(){if(worker){worker.terminate();worker=null;}active=false;update();}
function run(task,data,turn,onDone,onFail){
 if(turn!==generation)return;
 worker=new Worker(new URL('./inference.js',import.meta.url),{type:'module'});
 const fail=s=>{end();onFail(s);};
 worker.onmessage=({data:r})=>{
  if(turn!==generation)return;
  if(r.kind==='status'){setStatus(r.s);return;}
  if(r.kind==='error'){fail(r.s);return;}
  if(r.kind==='done'){end();onDone(r.result);}
 };
 worker.onerror=e=>{if(turn===generation)fail(e.message||'Le moteur local ne répond pas.');};
 worker.postMessage({task,...data},data.samples?[data.samples.buffer]:[]);
}
function element(tag,text,parent){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;
}
function list(xs,parent,empty,tag='ul'){
 if(!xs.length){element('p',empty,parent);return;}
 const ul=element(tag,'',parent);for(const x of xs)element('li',x,ul);
}
function show(data,fallback=false){
 report=data;draft=fallback;
 const r=$('report');r.replaceChildren();
 $('result-note').textContent=fallback?'Mode secours : extraits repérés automatiquement, sans synthèse IA. À relire.':'Synthèse locale construite à partir des passages de la réunion. Vérifie le rapport avant diffusion.';
 element('h3','En bref',r);list(data.bref,r,'Aucun élément identifié.');
 element('h3','Synthèse des échanges',r);
 for(const t of data.themes){element('h4',t.titre,r);if(t.resume.length)list(t.resume,r,'');for(const d of t.decisions)element('p','Décision : '+d,r).className='decision';}
 element('h3','Actions à mettre en place',r);list(data.actions.map(x=>x.action+(x.echeance?' · '+x.echeance:'')),r,'Aucune action explicite identifiée.','ol');
 element('h3','Points à clarifier',r);list(data.points,r,'Aucun sujet non tranché identifié.');
 $('result').hidden=false;
}
const filePrefix=()=>clean($('title').value||'Reunion').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,80)||'Reunion';
$('record').onclick=record;
$('consent').onchange=update;
$('stop').onclick=()=>{if(rec&&rec.state==='recording')rec.stop();};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(/\.txt$/i.test(f.name)){
  try{const x=await f.text();resetSource();$('transcript').value=x;$('file-name').textContent=f.name;clearReport();setStatus('Transcription importée.');update();}
  catch(err){setStatus(err.message,true);}
 }else setSource(f,f.name);
};
$('save-audio').onclick=()=>{if(source)save(source,sourceName);};
$('demo').onclick=()=>{resetSource();$('transcript').value=demo;$('title').value='Journée associative - exemple';clearReport();setStatus('Exemple fictif chargé. Tu peux générer son rapport.');update();};
$('transcript').oninput=()=>{clearReport();update();};
$('cancel').onclick=()=>{generation++;end();setStatus('Traitement annulé. Ton audio et ton texte restent disponibles sur cet écran.');};
$('transcribe').onclick=async()=>{
 if(!source||active)return;const now=++generation;active=true;clearReport();update();setStatus('Lecture du fichier audio…');
 try{
  const samples=await mono16(source);
  run('transcribe',{samples},now,text=>{$('transcript').value=text;update();setStatus('Transcription prête. Tu peux la corriger avant de générer le rapport.');},
  msg=>setStatus('Transcription indisponible : '+msg+' Tu peux importer ou coller le texte.',true));
 }catch(e){if(now===generation){end();setStatus(e.message,true);}}
};
$('generate').onclick=()=>{
 const text=$('transcript').value.trim();if(!text||active)return;
 const now=++generation;active=true;clearReport();update();setStatus('Préparation de la synthèse locale…');
 try{run('report',{text},now,x=>{show(x);setStatus('Rapport prêt.');},()=>{
  show(extract(text),true);setStatus('La synthèse IA n’a pas abouti sur cet appareil. Un brouillon par extraction est disponible.',true);
 });}catch(e){end();show(extract(text),true);setStatus('Moteur local indisponible. Brouillon par extraction uniquement.',true);}
};
$('quick').onclick=()=>{const t=$('transcript').value.trim();if(t){show(extract(t),true);setStatus('Brouillon de lecture prêt.');}};
$('word').onclick=async()=>{
 if(!report)return;
 try{
  const {makeWord}=await import('./word.js');
  const meta={title:clean($('title').value)||'Réunion',date:$('date').value,location:clean($('location').value),draft};
  save(await makeWord(report,meta),filePrefix()+' - Compte rendu.docx');
 }catch(e){setStatus('Le Word n’a pas pu être créé : '+e.message,true);}
};
$('txt').onclick=()=>save(new Blob(['\uFEFF'+$('transcript').value],{type:'text/plain;charset=utf-8'}),filePrefix()+' - Transcription.txt');
window.addEventListener('pagehide',()=>{stopTracks();if(worker)worker.terminate();});
$('title').value='';update();
if('serviceWorker' in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('./sw.js').catch(()=>{});
