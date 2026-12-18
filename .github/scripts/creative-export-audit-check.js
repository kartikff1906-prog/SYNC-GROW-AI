'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const A=require('../src/creative-export-audit');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-export-audit-'));const file=path.join(dir,'audit.json');
const created=A.append(file,{actor:'local-user',action:'job_created',jobId:'j1',assetId:'a1',status:'queued'});
A.append(file,{action:'profile_succeeded',jobId:'j1',assetId:'a1',profileId:'instagram_reel',outputPath:'C:/exports/out.mp4',outputSize:1234,outputSha256:'a'.repeat(64)});
A.append(file,{action:'profile_retry_created',jobId:'j2',parentJobId:'j1',assetId:'a1',profileId:'tiktok_video'});
assert.ok(created.id&&created.timestamp);assert.equal(A.list(file,{jobId:'j1'}).length,2);assert.equal(A.list(file,{assetId:'a1'}).length,3);const report=A.report(file,{assetId:'a1'});assert.equal(report.eventCount,3);assert.equal(report.outputs[0].sha256,'a'.repeat(64));assert.equal(report.lineage.length,3);assert.equal(A.list(file,{limit:1}).length,1);fs.rmSync(dir,{recursive:true,force:true});console.log('Creative export audit trail checks passed.');
