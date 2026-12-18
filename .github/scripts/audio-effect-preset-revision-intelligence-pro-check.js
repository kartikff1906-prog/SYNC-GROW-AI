const assert=require('assert');
const fs=require('fs');
const intelligence=require('../src/audio-preset-revision-intelligence.js');
const analytics=require('../src/audio-preset-revision-analytics.js');
globalThis.AudioPresetRevisionAnalytics=analytics;
const entries=[
 {revisionId:'r1',deviceId:'desk',createdAt:'2026-01-01T00:00:00Z',contentHash:'a',parentRevisionIds:[],snapshot:{name:'A'}},
 {revisionId:'r2',deviceId:'laptop',createdAt:'2026-02-01T00:00:00Z',contentHash:'b',parentRevisionIds:['r1']},
 {revisionId:'r3',deviceId:'desk',createdAt:'2026-03-01T00:00:00Z',contentHash:'c',parentRevisionIds:['r1'],snapshot:{name:'C'}}
];
assert.deepEqual(intelligence.filterEntries(entries,'',{},false,{sort:'oldest'}).map(x=>x.revisionId),['r1','r2','r3']);
assert.deepEqual(intelligence.filterEntries(entries,'',{},false,{sort:'newest'}).map(x=>x.revisionId),['r3','r2','r1']);
assert.equal(intelligence.filterEntries(entries,'',{},false,{hasSnapshot:true}).length,2);
assert.equal(intelligence.filterEntries(entries,'',{},false,{device:'laptop'}).length,1);
const risk=intelligence.scoreRisk({damagedCount:1,snapshotCount:2,verifiedCount:1,rootCount:2,revisionCount:38},{revisionId:'r2',history:entries});
assert(risk.score>0);assert(['low','medium','high'].includes(risk.level));assert(risk.signals.some(x=>x.code==='damaged-snapshots'));
const clean=intelligence.scoreRisk({damagedCount:0,snapshotCount:3,verifiedCount:3,rootCount:1,revisionCount:3},{revisionId:'r1',history:[{revisionId:'r1',snapshot:{name:'A'}}]});
assert.equal(clean.level,'low');
const report=intelligence.buildReport({revisionId:'r1',history:[entries[0]]},{id:'custom-x',name:'Test'},{});
assert.equal(report.format,'sync-grow-audio-revision-analytics');assert.equal(report.version,1);assert.equal(report.revisions.length,1);assert(report.risk);
const renderer=fs.readFileSync('src/renderer.js','utf8'),html=fs.readFileSync('src/index.html','utf8');
for(const token of ['data-revision-sort','data-revision-report','scoreRisk(a,normalized)','buildReport(normalized,preset,preset.revisionMeta)'])assert(renderer.includes(token),`Missing UI integration: ${token}`);
assert(html.includes('audio-preset-revision-intelligence.js'));
console.log('Revision risk scoring, advanced sorting/filtering, analytics report generation and UI wiring verified.');
