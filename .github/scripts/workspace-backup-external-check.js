'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const B=require('../src/workspace-backup-manager');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'sync-grow-external-'));
try{
 const data=path.join(root,'data'),local=path.join(root,'local'),external=path.join(root,'usb');fs.mkdirSync(data);fs.mkdirSync(external);
 fs.writeFileSync(path.join(data,'workspace.json'),JSON.stringify({schemaVersion:1,posts:[{id:'external-test'}]}));fs.writeFileSync(path.join(data,'creative-export-queue.json'),JSON.stringify({jobs:[]}));
 const made=B.create(data,local,'external-check');assert(made.ok);
 const copied=B.exportExternal(made.backup.path,external);assert(copied.ok);assert(B.verify(copied.path).ok);
 const repeat=B.exportExternal(made.backup.path,external);assert(repeat.ok&&repeat.alreadyPresent,'identical copy should be idempotent');
 const localList=B.list(local),externalList=B.inspectExternal(external);assert(externalList.ok);assert.strictEqual(externalList.backups.length,1);assert(externalList.backups[0].verified);
 const comparison=B.compareLocations(local,external);assert(comparison.ok);assert.strictEqual(comparison.rows[0].status,'verified_on_both');
 fs.writeFileSync(path.join(copied.path,'workspace.json'),'tampered');assert(!B.verify(copied.path).ok);
 const blocked=B.exportExternal(made.backup.path,local);assert(!blocked.ok,'conflicting existing destination must not overwrite');
 const unsafe=B.exportExternal(made.backup.path,path.join(made.backup.path,'nested'));assert(!unsafe.ok,'nested destination must be rejected');
 console.log('External backup copy, verification, comparison and conflict checks passed.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
