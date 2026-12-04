import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
const offline={
 name:'reunion-claire-shell',
 generateBundle(_opts,bundle){
  const files=['./','./index.html','./app.webmanifest','./icone-192.png','./icone-512.png',...Object.keys(bundle).filter(x=>/\.(?:js|css)$/.test(x)).map(x=>'./'+x)];
  const tag=createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0,12);
  this.emitFile({type:'asset',fileName:'sw.js',source:`
const CACHE='reunion-claire-shell-${tag}';
const SHELL=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('reunion-claire-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(v=>v??fetch(e.request))));
});
`});
 }
};
export default defineConfig({base:'./',plugins:[offline],build:{target:'es2022'},worker:{format:'es'}});
