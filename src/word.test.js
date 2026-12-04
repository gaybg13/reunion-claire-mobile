import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeWord} from './word.js';
import {extract,demo} from './report.js';
test('un rapport Word est généré localement',async()=>{
 const b=await makeWord(extract(demo),{title:'Réunion test',date:'2026-10-16',location:'Lille',draft:true});
 assert.match(b.type,/wordprocessingml/);
 assert.equal(Buffer.from(await b.arrayBuffer()).subarray(0,2).toString(),'PK');
 assert.ok(b.size>1000);
});
