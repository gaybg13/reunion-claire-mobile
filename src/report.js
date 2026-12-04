export const demo=`[00:00:00] L’équipe a validé le maintien de la journée associative le 16 octobre.
[00:00:18] Deux devis de salle sont disponibles. Le choix du prestataire reste à trancher.
[00:00:32] La prochaine étape est de comparer les deux devis, puis de soumettre la comparaison à la direction d’ici vendredi.
[00:00:49] Comme convenu, il faudra attendre la validation avant de confirmer la réservation.`;
export const keys=['bref','themes','actions','points'];
const plain=(s)=>typeof s==='string'?s.replace(/[—–]/g,'-').trim():'';
const arr=(xs)=>Array.isArray(xs)?xs:[];
const lines=(xs)=>arr(xs).map(plain).filter(Boolean);
const dedup=(xs)=>[...new Map(xs.map(x=>[JSON.stringify(x).toLocaleLowerCase('fr'),x])).values()];
export function normalize(raw) {
 if(!raw||typeof raw!=='object'||!keys.every(k=>Array.isArray(raw[k]))) throw new Error('La synthèse locale n’a pas donné de rapport lisible.');
 return {bref:lines(raw.bref),themes:arr(raw.themes).filter(x=>plain(x?.titre)).map(x=>({titre:plain(x.titre),resume:lines(x.resume),decisions:lines(x.decisions)})),
 actions:arr(raw.actions).filter(x=>plain(x?.action)).map(x=>({theme:plain(x.theme)||'Suivi de la réunion',action:plain(x.action),echeance:plain(x.echeance)})),
 points:lines(raw.points)};
}
export function merge(reports) {
 const result=Object.fromEntries(keys.map(k=>[k,dedup(reports.flatMap(r=>r[k]))]));
 const grouped=new Map();
 for(const x of result.themes){
  const k=x.titre.toLocaleLowerCase('fr');const old=grouped.get(k);
  if(old){old.resume=dedup([...old.resume,...x.resume]);old.decisions=dedup([...old.decisions,...x.decisions]);}
  else grouped.set(k,{...x});
 }
 result.themes=[...grouped.values()];result.bref=result.bref.slice(0,6);return result;
}
export function parseReport(raw){
 const s=String(raw).replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'').trim();
 const start=s.indexOf('{'),end=s.lastIndexOf('}');
 if(start<0||end<=start)throw new Error('Le modèle local n’a pas produit le format attendu.');
 return normalize(JSON.parse(s.slice(start,end+1)));
}
export function cut(text,max=4000){
 const parts=[];let current='';
 for(const word of text.match(/\S+\s*/g)??[]){
  if(word.length>max){if(current)parts.push(current.trim());current='';for(let i=0;i<word.length;i+=max)parts.push(word.slice(i,i+max).trim());continue;}
  if(current&&current.length+word.length>max){parts.push(current.trim());current='';}
  current+=word;
 }
 if(current.trim())parts.push(current.trim());return parts;
}
const timestamp=/\[(?:\d{2}:){1,2}\d{2}\]\s*/g;
export function extract(text){
 const ss=text.replace(timestamp,'').split(/(?<=[.!?])\s+|\n+/).map(plain).filter(Boolean);
 const isOpen=s=>/\b(?:reste(?:nt)? à|pas (?:encore )?(?:tranché|validé|décidé)|en suspens|désaccord|pas de décision|à confirmer)(?=\s|[.,;:!?]|$)/i.test(s);
 const isAction=s=>/\b(?:prochaines? étapes?|il (?:faut|faudra)|à faire|s’engage à|on doit|action prévue)\b/i.test(s);
 const isDecision=s=>/\b(?:a (?:validé|décidé|approuvé)|décision prise|est (?:adopté|retenu))(?=\s|[.,;:!?]|$)/i.test(s)&&!isOpen(s);
 const points=ss.filter(isOpen).slice(0,12);
 const decisions=ss.filter(isDecision).slice(0,12);
 const actions=ss.filter(s=>isAction(s)&&!isOpen(s)).slice(0,12).map(s=>({theme:'Suivi de la réunion',action:s,echeance:''}));
 return normalize({bref:[...new Set([...decisions,...ss])].slice(0,4),themes:[{titre:'Échanges',resume:ss.filter(s=>!decisions.includes(s)&&!points.includes(s)).slice(0,18),decisions}],actions,points});
}
