'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const crypto=require('crypto');const Drill=require('../src/disaster-recovery-drill');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'syncgrow-drill-'));
try{
 const backup=path.join(root,'backup'),drills=path.join(root,'drills');fs.mkdirSync(backup);
 const db={posts:[{id:'p1'}],assets:[],settings:{theme:'dark'},media:{mediaPath:'C:/media/a.mp4'}};
 const bytes=Buffer.from(JSON.stringify(db));fs.writeFileSync(path.join(backup,'workspace.json'),bytes);
 const manifest={format:'sync-grow-workspace-backup',version:1,id:'backup_123',files:[{name:'workspace.json',size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}]};fs.writeFileSync(path.join(backup,'manifest.json'),JSON.stringify(manifest));
 const before=crypto.createHash('sha256').update(fs.readFileSync(path.join(backup,'workspace.json'))).digest('hex');
 const result=Drill.runDrill(backup,drills,{now:1700000000000});assert(result.ok);assert.equal(result.report.status,'passed');assert.equal(result.report.consistency.summary.postCount,1);assert.equal(result.report.consistency.summary.mediaReferenceCount,1);assert.equal(result.report.productionWorkspaceModified,false);
 const after=crypto.createHash('sha256').update(fs.readFileSync(path.join(backup,'workspace.json'))).digest('hex');assert.equal(before,after);
 const corrupt=path.join(root,'corrupt');fs.mkdirSync(corrupt);fs.writeFileSync(path.join(corrupt,'workspace.json'),'{bad');fs.writeFileSync(path.join(corrupt,'manifest.json'),JSON.stringify({...manifest,files:[{name:'workspace.json',size:4,sha256:'bad'}]}));assert.throws(()=>Drill.runDrill(corrupt,drills));
 assert.throws(()=>Drill.runDrill(backup,backup));
 console.log('Disaster recovery drill checks passed.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
