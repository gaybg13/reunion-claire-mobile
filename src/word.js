import {Document,Packer,Paragraph,TextRun,HeadingLevel} from 'docx';
export async function makeWord(r,meta){
 const p=(s,opt={})=>new Paragraph({text:s,...opt});
 const h=(s)=>p(s,{heading:HeadingLevel.HEADING_1});
 const sub=(s)=>p(s,{heading:HeadingLevel.HEADING_2});
 const bullets=(xs)=>xs.map(s=>p(s,{bullet:{level:0}}));
 const date=meta.date?meta.date.split('-').reverse().join('/'):'';
 const dateLocation=[date,meta.location].filter(Boolean).join(' · ');
 const children=[p('COMPTE RENDU DE RÉUNION'),p(meta.title,{heading:HeadingLevel.TITLE})];
 if(dateLocation)children.push(p(dateLocation));
 if(meta.draft)children.push(p('Brouillon de lecture automatique à relire.'));
 children.push(h('En bref'),...(r.bref.length?bullets(r.bref):[p('Aucun point saillant identifié.')]),h('Synthèse des échanges'));
 for(const t of r.themes){
  children.push(sub(t.titre),...bullets(t.resume));
  for(const s of t.decisions)children.push(new Paragraph({children:[new TextRun({text:'DÉCISION : ',bold:true}),new TextRun(s)]}));
 }
 children.push(h('Actions à mettre en place'));
 const actions=new Map();
 for(const x of r.actions){if(!actions.has(x.theme))actions.set(x.theme,[]);actions.get(x.theme).push(x);}
 for(const [theme,items] of actions){
  children.push(sub(theme));
  for(const a of items)children.push(p('☐ '+a.action+(a.echeance?' · Échéance : '+a.echeance:'')));
 }
 if(!r.actions.length)children.push(p('Aucune action explicite identifiée.'));
 children.push(h('Points à clarifier'),...(r.points.length?bullets(r.points):[p('Aucun sujet non tranché identifié.')]));
 return Packer.toBlob(new Document({creator:'Réunion Claire',title:meta.title,sections:[{children}]}));
}
