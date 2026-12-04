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

export function meetingSentences(text){
 return text.replace(timestamp,'').split(/(?<=[.!?])\s+|\n+/).map(plain).filter(s=>s.length>7);
}
export const topicAnchors=[
 ['Organisation','Organisation de la réunion, date calendrier, événement, lieu, salle, réservation, prestataire et logistique.'],
 ['Budget et ressources','Budget, finances, coûts, devis, dépenses, financement, moyens et ressources.'],
 ['Projets et suivi','Projets, avancement, étapes de travail, résultats, délais, priorités et suivi.'],
 ['Équipe','Équipe, effectifs, recrutement, management, rôles, planning et formation.'],
 ['Communication','Communication, information, diffusion, coordination, partenaires et public.'],
 ['Qualité et fonctionnement','Qualité, pratiques, sécurité, fonctionnement, risques et amélioration des procédures.']
];
const mean=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const firstLower=(x)=>x.charAt(0).toLowerCase()+x.slice(1);
const cap=(x)=>x.charAt(0).toUpperCase()+x.slice(1);
const isUnclear=s=>/\b(?:reste(?:nt)? à|pas (?:encore )?(?:tranché|validé|décidé)|en suspens|désaccord|pas de décision|à confirmer|n[’']a pas été (?:validé|tranché)|aucun accord|n[’']est pas (?:encore )?(?:acté|arrêté|tranché))(?=\s|[.,;:!?]|$)/iu.test(s)||s.endsWith('?');
const hasDecision=s=>/\b(?:a (?:validé|décidé|approuvé|retenu|acté)|ont (?:validé|décidé|approuvé|retenu|acté)|décision prise|est (?:adopté|retenu|approuvé)|a été (?:adopté|retenu|approuvé)|est validé[es]?)(?=\s|[.,;:!?]|$)/iu.test(s)&&!isUnclear(s);
const verbs=/(?:\b(?:la prochaine étape est de|les prochaines étapes sont de|il faudra|il faut|on doit|nous devons|à faire\s*:|action prévue\s*:|s[’']engage à)\s+)(.+)$/iu;
const duePattern=/\s+((?:d[’']ici|avant le|au plus tard le)\s+(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\s+\d{1,2})?|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?:\s+\d{4})?))(?:[.,!?])?$/iu;
function splitActions(s,theme){
 const m=s.match(verbs);if(!m||isUnclear(s))return [];
 return m[1].split(/,?\s+puis\s+(?:de\s+)?/iu).map(chunk=>{
  const seg=chunk.trim();const found=seg.match(duePattern);
  const a=(found?seg.slice(0,found.index):seg).replace(/[.!?;]+$/,'').trim();
  return {theme,action:a?cap(firstLower(a))+'.':'',echeance:found?.[1]??''};
 }).filter(x=>x.action);
}
export function organizeReport(sentences, emb, anchorEmb) {
 if(!sentences.length||sentences.length!==emb.length||anchorEmb.length!==topicAnchors.length)throw new Error('Données de synthèse incomplètes.');
 const groups=new Map(), highlights=[],actions=[],points=[];
 const labels=sentences.map((s,i)=>{
  const similarities=anchorEmb.map((v,k)=>[mean(v,emb[i]),k]).sort((a,b)=>b[0]-a[0]);
  return similarities[0][0]>=0.31?topicAnchors[similarities[0][1]][0]:'Autres échanges';
 });
 for(let i=0;i<sentences.length;i++){
  const text=sentences[i],theme=labels[i];
  const decision=hasDecision(text),open=isUnclear(text),action=splitActions(text,theme);
  const rec={i,text,decision,open,action:action.length>0,score:0};
  if(!groups.has(theme))groups.set(theme,[]);
  groups.get(theme).push(rec);actions.push(...action);
  if(open)points.push(text);
  if(decision)highlights.push(text);
 }
 const themes=[];
 for(const [titre, entries] of groups){
  for(const x of entries)x.score=entries.filter(y=>y!==x).reduce((a,y)=>a+mean(emb[x.i],emb[y.i]),0)/Math.max(1,entries.length-1);
  const order=[...entries].sort((a,b)=>b.score-a.score||a.i-b.i);
  const resume=order.filter(x=>!x.decision&&!x.open&&!x.action).slice(0,5).sort((a,b)=>a.i-b.i).map(x=>x.text);
  const decisions=entries.filter(x=>x.decision).map(x=>x.text);
  if(!decisions.length&&order[0])highlights.push(order[0].text);
  if(resume.length||decisions.length)themes.push({titre,resume,decisions});
 }
 return normalize({bref:dedup([...highlights,...points]).slice(0,6),themes,actions:dedup(actions),points:dedup(points)});
}
