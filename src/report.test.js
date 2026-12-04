import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cut,demo,extract,merge,parseReport} from './report.js';
test('un débat sans choix ne devient pas une décision',()=>{
 const r=extract(demo);
 assert.match(r.themes[0].decisions[0],/16 octobre/);
 assert.equal(r.points.length,1);
 assert.match(r.points[0],/prestataire/);
 assert.ok(r.actions.some(x=>x.action.includes('devis')));
});
test('structure de la synthèse, échéance non inventée',()=>{
 const raw=' ```json\n'+JSON.stringify({bref:['Thème — synthèse'],themes:[{titre:'Budget',resume:['Deux devis'],decisions:[]}],actions:[{action:'Comparer les devis'}],points:['Budget non tranché']})+'\n```';
 const p=parseReport(raw);assert.equal(p.bref[0],'Thème - synthèse');
 assert.equal(p.actions[0].echeance,'');
 assert.equal(merge([p,p]).themes.length,1);
 assert.throws(()=>parseReport('texte libre'));
});
test('découpage sans omission',()=>{
 const s=Array(90).fill('Texte bref.').join(' ');const segments=cut(s,110);
 assert.equal(segments.join(' '),s);assert.ok(segments.every(x=>x.length<=110));
});

import {meetingSentences,organizeReport,topicAnchors} from './report.js';
test('la synthèse respecte les décisions, scinde les actions et garde le sujet ouvert',()=>{
 const s=meetingSentences(demo);
 const v=Array.from({length:topicAnchors.length},(_,i)=>Array.from({length:topicAnchors.length},(_,j)=>+(i===j)));
 const r=organizeReport(s,s.map(()=>v[0]),v);
 assert.ok(r.themes.flatMap(t=>t.decisions).some(x=>x.includes('16 octobre')));
 assert.equal(r.themes.flatMap(t=>t.decisions).length,1);
 assert.ok(r.points.some(x=>x.includes('prestataire')));
 assert.equal(r.actions.filter(x=>x.action.includes('devis')).length,1);
 assert.ok(r.actions.some(x=>x.echeance.includes('vendredi')));
});
