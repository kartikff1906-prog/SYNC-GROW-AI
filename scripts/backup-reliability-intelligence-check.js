'use strict';
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const B=require('../src/workspace-backup-manager'),D=require('../src/disaster-recovery-drill'),R=require('../src/backup-reliability-intelligence');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'syncgrow-omega85-'));
try{
 const data=path.join(root,'data'),backs=path.join(root,'backups'),drills=path.join(root,'drills');fs.mkdirSync(data,{recursive:true});
 fs.writeFileSync(path.join(data,'workspace.json'),JSON.stringify({posts:[{id:'a'}],assets:[],settings:{}}));
 const made=B.create(data,backs,'certification');assert(made.ok);
 const drill=D.runDrill(made.backup.path,drills,{now:1700000000000});assert(drill.ok);
 const reportRoot=path.join(drills,path.basename(drill.stagingPath),'drill-report.json');
 // Drill reports are consumed from the drill root's direct child folders.
 const analysis=R.analyze(backs,drills,{now:1700000000000});
 assert.strictEqual(analysis.summary.backupCount,1);
 assert.strictEqual(analysis.summary.integrityPassed,1);
 assert.strictEqual(analysis.summary.drillCount,1);
 assert.strictEqual(analysis.summary.drillPassed,1);
 assert.strictEqual(analysis.backups[0].status,'certified');
 const output=path.join(root,'certification.json');assert(R.exportCertification(analysis,output).ok);
 const saved=JSON.parse(fs.readFileSync(output,'utf8'));assert.strictEqual(saved.schema,'sync-grow-omega-recovery-certification');
 // Tampering is reflected in comparative reliability scoring.
 fs.writeFileSync(path.join(made.backup.path,'workspace.json'),'tampered');
 const degraded=R.analyze(backs,drills,{now:1700000000000});assert.strictEqual(degraded.backups[0].integrityOk,false);assert.strictEqual(degraded.backups[0].status,'failed');
}finally{fs.rmSync(root,{recursive:true,force:true});}
console.log('OMEGA recovery reliability intelligence checks passed.');
