'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const Q=require('../src/creative-export-queue');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-export-queue-'));const file=path.join(dir,'queue.json');
try{
 const made=Q.create(file,{assetId:'asset-1',profileIds:['ig','yt'],attempts:{ig:1,yt:1}});assert(made.ok);const id=made.job.id;
 Q.update(file,id,{status:'running',currentProfile:'ig',profileResults:[{profileId:'yt',status:'succeeded',attempt:1,path:'/saved/yt.mp4'}]});
 const recovered=Q.recover(file);assert.equal(recovered.changed,1);const job=Q.list(file)[0];assert.equal(job.status,'interrupted');assert(job.profileResults.some(x=>x.profileId==='yt'&&x.status==='succeeded'));const failed=job.profileResults.find(x=>x.profileId==='ig');assert.equal(failed.status,'failed');assert.equal(failed.diagnostic.retryable,true);assert.equal(job.recoveryNote.includes('Successful profile outputs remain recorded'),true);
 const retry=Q.create(file,{assetId:'asset-1',profileIds:['ig'],parentJobId:id,attempts:{ig:2}});assert(retry.ok);assert.equal(retry.job.parentJobId,id);assert.deepEqual(retry.job.profileIds,['ig']);
 console.log('Creative export queue profile recovery checks passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
