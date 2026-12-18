'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const R=require('../src/creative-export-reliability');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-export-reliability-'));
try{
 assert.equal(R.classifyFailure('No space left on device').category,'disk_space');
 assert.equal(R.classifyFailure('No space left on device').retryable,true);
 assert.equal(R.classifyFailure('FFmpeg unavailable').retryable,false);
 const file=path.join(dir,'ok.mp4');fs.writeFileSync(file,Buffer.from('fake-media-header'));const check=R.verifyOutput(file);assert(check.ok);assert.equal(check.size,17);assert.equal(check.sha256.length,64);
 const missing=R.verifyOutput(path.join(dir,'missing.mp4'));assert.equal(missing.ok,false);
 let job={profileResults:[]};job=R.checkpoint(job,{profileId:'ig',status:'failed',diagnostic:R.classifyFailure('timeout'),attempt:2});job=R.checkpoint(job,{profileId:'yt',status:'succeeded',attempt:1});assert.equal(job.completed,2);assert.deepEqual(R.retryableProfiles(job),['ig']);assert.deepEqual(R.failedProfiles(job),['ig']);assert.equal(R.nextAttempt(job,'ig'),3);const corrupt=path.join(dir,'corrupt.mp4');fs.writeFileSync(corrupt,'bad');const quarantined=R.quarantineOutput(corrupt,path.join(dir,'quarantine'));assert(quarantined.ok);assert(fs.existsSync(quarantined.path));assert.equal(fs.existsSync(corrupt),false);
 console.log('Creative export reliability checks passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
