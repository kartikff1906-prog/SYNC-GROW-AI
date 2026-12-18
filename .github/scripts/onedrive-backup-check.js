'use strict';
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const OneDrive=require('../src/onedrive-backup');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'syncgrow-onedrive-'));
try{
 const bytes=Buffer.from('{"posts":[]}');fs.writeFileSync(path.join(root,'workspace.json'),bytes);fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({format:'sync-grow-workspace-backup',version:1,id:'backup_123',files:[]}));
 const manifest={format:'sync-grow-workspace-backup',version:1,id:'backup_123',files:[{name:'workspace.json',size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}]};
 const rows=OneDrive.rowsForBackup(root,manifest);assert.strictEqual(rows.length,2);assert.strictEqual(rows[0].sha256,manifest.files[0].sha256);assert.strictEqual(rows[1].name,'manifest.json');
 assert.throws(()=>OneDrive.rowsForBackup(root,{...manifest,files:[{name:'../escape',size:1,sha256:'x'}]}),/Unsafe/);
 assert.throws(()=>OneDrive.rowsForBackup(root,{...manifest,files:Array(31).fill(manifest.files[0])}),/Invalid/);
 const providers=require('../src/cloud-backup-provider-foundation').listProviders();const p=providers.find(x=>x.id==='onedrive');assert(p&&p.capabilities.restore&&p.capabilities.integrityVerification);
 console.log('OneDrive backup checks passed.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
