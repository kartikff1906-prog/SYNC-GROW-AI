const assert=require('assert');
const fs=require('fs');
const api=require('../src/audio-preset-revision-dashboard.js');
const rows=[
{id:'custom-one',name:'Voice',revision:{revisionId:'r2',history:[{revisionId:'r1',parentRevisionIds:[],deviceId:'desk',createdAt:'2026-01-01',snapshot:{name:'old'}},{revisionId:'r2',parentRevisionIds:['r1'],deviceId:'desk',createdAt:'2026-02-01',snapshot:{name:'new'}}]}},
{id:'custom-two',name:'Delay',revision:{revisionId:'d2',history:[{revisionId:'d2',parentRevisionIds:['missing'],deviceId:'laptop',createdAt:'2026-03-01'}]}}
];
const graph=api.buildRevisionGraph(rows);
assert.equal(graph.totalNodes,3);assert(graph.edges.some(x=>x.from&&x.to));assert(graph.missingParents.some(x=>x.parentRevisionId==='missing'));
const workspace=api.buildInvestigationWorkspace(rows,{anomalies:[{code:'timestamp-check',severity:'warning',detail:'Bad timestamp',presetIds:['custom-two']}]});
assert(workspace.totalAnomalies>=2);assert(workspace.anomalies.some(x=>x.code==='snapshot-unavailable'));
assert(workspace.anomalies.some(x=>x.code==='missing-parent-revision'));
assert.equal(api.buildInvestigationWorkspace(rows,{anomalies:[]},{severity:'critical'}).anomalies.length,0);
assert.equal(api.buildInvestigationWorkspace(rows,{anomalies:[]},{presetId:'custom-two'}).anomalies.every(x=>x.presetIds.includes('custom-two')),true);
const renderer=fs.readFileSync('src/renderer.js','utf8');
const moduleSource=fs.readFileSync('src/audio-preset-revision-dashboard.js','utf8');
for(const token of ['buildInvestigationWorkspace','data-investigation-graph','data-investigation-search','data-investigation-severity','data-investigation-node','Investigation workspace'])assert(renderer.includes(token),`Missing investigation UI contract ${token}`);
assert(moduleSource.includes('revision-lineage-cycle'),'Cycle detection contract missing from dashboard module');
console.log('Revision graph construction, missing-parent visibility, anomaly filtering, preset filtering and renderer investigation workspace verified.');
