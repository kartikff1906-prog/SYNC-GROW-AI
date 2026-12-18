const assert=require('assert');
const fs=require('fs');
const analytics=require('../src/audio-preset-revision-analytics.js');
const intelligence=require('../src/audio-preset-revision-intelligence.js');
const dashboard=require('../src/audio-preset-revision-dashboard.js');
globalThis.AudioPresetSnapshotStore={list:revision=>(revision.history||[]).filter(x=>x.snapshot).map(x=>({...x,integrity:{ok:true}}))};
const presets=[
 {id:'custom-a',name:'Clean Voice',category:'Voice',revision:{revisionId:'a2',history:[{revisionId:'a1',deviceId:'desk',createdAt:'2026-01-01T00:00:00Z',parentRevisionIds:[],snapshot:{name:'old'}},{revisionId:'a2',deviceId:'desk',createdAt:'2026-02-01T00:00:00Z',parentRevisionIds:['a1'],snapshot:{name:'new'}}]}},
 {id:'custom-b',name:'Broken Delay',category:'Ambient',revision:{revisionId:'b2',history:[{revisionId:'b1',deviceId:'laptop',createdAt:'2026-01-04T00:00:00Z',parentRevisionIds:[],snapshot:{name:'base'}},{revisionId:'b2',deviceId:'laptop',createdAt:'2026-02-04T00:00:00Z',parentRevisionIds:['b1'],snapshot:{name:'changed'}}]}}
];
const result=dashboard.analyzeCollection(presets,analytics,intelligence);
assert.equal(result.presetCount,2);assert.equal(result.totalRevisions,4);assert.equal(result.timeline.length,2);assert.equal(result.health,'healthy');
assert.equal(dashboard.filterRows(result.rows,'broken').length,1);
assert.equal(dashboard.filterRows(result.rows,'','low').length,2);
const report=dashboard.buildReport(presets,analytics,intelligence);
assert.equal(report.format,'sync-grow-audio-revision-dashboard');assert.equal(report.version,1);assert.equal(report.presets.length,2);assert(!JSON.stringify(report).includes('automation'));
const renderer=fs.readFileSync('src/renderer.js','utf8'),html=fs.readFileSync('src/index.html','utf8');
for(const token of ['openAudioPresetRevisionDashboard','data-effect-revision-dashboard','AudioPresetRevisionDashboard','data-dashboard-export','data-dashboard-risk'])assert(renderer.includes(token),`Missing dashboard UI token ${token}`);
assert(html.includes('audio-preset-revision-dashboard.js'));
console.log('Collection analytics, risk filtering, timeline aggregation, privacy-bounded report export and dashboard UI wiring verified.');
