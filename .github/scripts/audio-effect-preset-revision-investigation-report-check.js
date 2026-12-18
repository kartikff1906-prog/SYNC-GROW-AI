const assert=require('assert');
const fs=require('fs');
const api=require('../src/audio-preset-revision-dashboard.js');
const rows=[{id:'p1',name:'Lead',revision:{revisionId:'r3',history:[
 {revisionId:'r1',parentRevisionIds:[],deviceId:'desk',createdAt:'2026-01-01',snapshot:{name:'A'}},
 {revisionId:'r2',parentRevisionIds:['r1'],deviceId:'desk',createdAt:'2026-02-01',snapshot:{name:'B'}},
 {revisionId:'r3',parentRevisionIds:['r2','gone'],deviceId:'laptop',createdAt:'2026-03-01'}
]}}];
const trace=api.traceRevisionAncestry(rows,'p1','r3');
assert(trace.ok);assert.deepEqual(trace.nodes.map(x=>x.revisionId),['r3','r2','r1']);assert(trace.missingParents.includes('gone'));assert(trace.edges.some(x=>x.missing));
assert.equal(api.traceRevisionAncestry(rows,'p1','nope').reason,'revision-not-found');
assert.equal(api.traceRevisionAncestry(rows,'bad','r3').reason,'preset-not-found');
const cyclic=[{id:'p',revision:{history:[{revisionId:'a',parentRevisionIds:['b']},{revisionId:'b',parentRevisionIds:['a']}]}}];
assert(api.traceRevisionAncestry(cyclic,'p','a').cycles.includes('a'));
const relationships={anomalies:[{code:'missing-parent-revision',severity:'warning',detail:'Missing parent',presetIds:['p1']}]};
const report=api.buildInvestigationReport(rows,relationships,{severity:'all'},{presetId:'p1',revisionId:'r3'});
assert.equal(report.format,'sync-grow-audio-revision-investigation');assert.equal(report.selectedAncestry.nodes.length,3);assert(report.summary.matchingFindings>=1);
const serialized=JSON.stringify(report);assert(!serialized.includes('"snapshot":{"name"'));assert(!serialized.includes('automationValues'));
const renderer=fs.readFileSync('src/renderer.js','utf8');
for(const token of ['data-investigation-export','buildInvestigationReport','traceRevisionAncestry','Export investigation bundle'])assert(renderer.includes(token),`Missing UI wiring: ${token}`);
console.log('Investigation ancestry tracing, missing-parent reporting, cycle detection, bounded metadata report and renderer export wiring verified.');
