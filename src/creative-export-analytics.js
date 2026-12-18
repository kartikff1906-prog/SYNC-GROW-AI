'use strict';
const fs=require('fs');
function readJson(file){try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return {events:[]};}}
function analyze(auditFile,queueFile){
 const events=Array.isArray(readJson(auditFile).events)?readJson(auditFile).events:[];
 const queueData=readJson(queueFile);const jobs=Array.isArray(queueData.jobs)?queueData.jobs:[];
 const byJob=new Map(); for(const e of events){if(!e.jobId)continue;const a=byJob.get(e.jobId)||[];a.push(e);byJob.set(e.jobId,a);}
 const durations=[];const profiles={};let outputBytes=0,verifiedOutputs=0,failures=0,retries=0;
 for(const [jobId,items] of byJob){const start=items.find(e=>e.action==='job_created'||e.action==='profile_retry_created');const finish=items.find(e=>e.action==='job_finished'||e.action==='job_failed');if(start&&finish){const ms=Date.parse(finish.timestamp)-Date.parse(start.timestamp);if(Number.isFinite(ms)&&ms>=0)durations.push({jobId,durationMs:ms});}
 for(const e of items){if(e.action==='profile_failed')failures++;if(e.action==='profile_retry_created')retries++;if(e.action==='profile_succeeded'){profiles[e.profileId]=(profiles[e.profileId]||{success:0,bytes:0});profiles[e.profileId].success++;if(Number.isFinite(e.outputSize)){profiles[e.profileId].bytes+=e.outputSize;outputBytes+=e.outputSize;}if(e.outputSha256)verifiedOutputs++;}}
 }
 const completedJobs=jobs.filter(j=>['completed','completed_with_errors','failed','cancelled','interrupted'].includes(j.status)).length;
 const avgDurationMs=durations.length?Math.round(durations.reduce((n,x)=>n+x.durationMs,0)/durations.length):null;
 const profileStats=Object.entries(profiles).map(([profileId,v])=>({profileId,successes:v.success,outputBytes:v.bytes})).sort((a,b)=>b.successes-a.successes);
 return {generatedAt:new Date().toISOString(),eventCount:events.length,jobCount:jobs.length,completedJobs,measuredJobDurations:durations.length,averageJobDurationMs:avgDurationMs,outputBytes,verifiedOutputs,profileFailures:failures,retryJobs:retries,profileStats,limitations:['Duration is measured only when both creation and finish audit events exist.','Storage totals include successful outputs with recorded sizes only.','Source-to-output savings are not calculated unless source byte size is recorded in the audit trail.']};
}
module.exports={analyze};
