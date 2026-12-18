const assert=require('assert');
const fs=require('fs');
const analytics=require('../src/audio-preset-revision-analytics.js');
const intelligence=require('../src/audio-preset-revision-intelligence.js');
const dashboard=require('../src/audio-preset-revision-dashboard.js');
const now=new Date().toISOString();
globalThis.AudioPresetSnapshotStore={list:revision=>(revision.history||[]).filter(x=>x.snapshot).map(x=>({...x,integrity:{ok:true}}))};
const presets=[
 {id:'custom-a',name:'Voice Clean',category:'Voice',revision:{revisionId:'a2',history:[{revisionId:'a1',deviceId:'desk',createdAt:'2026-01-01T00:00:00Z',parentRevisionIds:[],contentHash:'shared-hash',snapshot:{name:'base'}},{revisionId:'a2',deviceId:'desk',createdAt:now,parentRevisionIds:['a1'],contentHash:'a2hash',snapshot:{name:'current'}}]}},
 {id:'custom-b',name:'Delay Space',category:'Ambient',revision:{revisionId:'b2',history:[{revisionId:'a1',deviceId:'desk',createdAt:'2026-01-02T00:00:00Z',parentRevisionIds:['missing-parent'],contentHash:'shared-hash',snapshot:{name:'other'}},{revisionId:'b2',deviceId:'laptop',createdAt:'not-a-date',parentRevisionIds:[],contentHash:'b2hash'}]}}
];
const collection=dashboard.analyzeCollection(presets,analytics,intelligence);
const relations=dashboard.analyzeCrossPresetRelationships(collection.rows);
assert(relations.relationshipCount>=2,'shared device and shared content hash relationships should be discovered');
assert(relations.anomalies.some(x=>x.code==='cross-preset-revision-id-collision'));
assert(relations.anomalies.some(x=>x.code==='missing-parent-revision'));
assert(relations.anomalies.some(x=>x.code==='invalid-revision-timestamp'));
const health=dashboard.scoreCollectionHealth(collection,relations);
assert(health.score>=0&&health.score<=100);
assert(['healthy','watch','critical'].includes(health.level));
assert(health.signals.some(x=>x.code==='revision-anomalies'));
const trend=dashboard.compareTrend([{month:'2026-01',count:2},{month:'2026-02',count:4},{month:'2026-03',count:3},{month:'2026-04',count:6},{month:'2026-05',count:7},{month:'2026-06',count:8}]);
assert.equal(trend.recentThreeMonthTotal,21);assert.equal(trend.priorThreeMonthTotal,9);assert.equal(trend.threeMonthDelta,12);
const report=dashboard.buildDiagnosticReport(presets,analytics,intelligence);
assert.equal(report.format,'sync-grow-audio-revision-diagnostic');assert.equal(report.version,1);
assert(report.relationships.anomalyCount>=3);assert(report.health.score>=0);assert(!JSON.stringify(report).includes('keyframes'));
const renderer=fs.readFileSync('src/renderer.js','utf8'),html=fs.readFileSync('src/index.html','utf8');
for(const token of ['analyzeCrossPresetRelationships','scoreCollectionHealth','compareTrend','buildDiagnosticReport','data-dashboard-diagnostic','Collection health score','Export diagnostic report'])assert(renderer.includes(token),`Missing dashboard integration: ${token}`);
assert(html.includes('audio-preset-revision-dashboard.js'));
console.log('Cross-preset relationships, health scoring, anomaly detection, trend comparison, diagnostic report privacy and dashboard wiring verified.');
