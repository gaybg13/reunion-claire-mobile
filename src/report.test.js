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
