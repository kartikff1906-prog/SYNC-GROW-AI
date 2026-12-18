'use strict';
const Profiles=require('./creative-export-profiles');
const Optimizer=require('./creative-asset-optimizer');
const path=require('path');
const Reliability=require('./creative-export-reliability');
function plan(asset,profileIds){
 if(!asset||typeof asset.path!=='string')return {ok:false,error:'Invalid source asset.'};
 const ids=Array.isArray(profileIds)?[...new Set(profileIds)].slice(0,8):[];
 if(!ids.length)return {ok:false,error:'Select at least one export profile.'};
 const jobs=[];
 for(const id of ids){const profile=Profiles.PROFILES[id];if(!profile)return {ok:false,error:`Unknown export profile: ${id}`};const preview=Profiles.preview(asset,profile.platform,id);if(!preview.ok)return preview;if(!preview.compatible)return {ok:false,error:`${profile.platform} ${profile.placement} is not compatible with ${path.extname(asset.path)}.`};if(!['image','thumbnail','video'].includes(profile.kind))return {ok:false,error:'Unsupported profile kind.'};jobs.push({profileId:id,profile:{...profile},sourceAssetId:asset.id||null});}
 return {ok:true,jobs,originalPreserved:true,manualApprovalRequired:true};
}
async function run({asset,profileIds,outputDir,ffmpegPath,shouldStop,exportOne,onProgress,waitWhilePaused,onResult,attempts={}}){
 const p=plan(asset,profileIds);if(!p.ok)return p;const results=[];
 for(const job of p.jobs){if(typeof waitWhilePaused==='function')await waitWhilePaused();if(typeof shouldStop==='function'&&shouldStop())return {ok:false,stopped:true,error:'Batch export stopped by Emergency Stop.',results,completed:results.length,total:p.jobs.length};
  if(typeof onProgress==='function')onProgress({phase:'starting',profileId:job.profileId,completed:results.length,total:p.jobs.length});const result=await Optimizer.optimize(asset,{outputDir,ffmpegPath,profile:job.profile});
  if(!result.ok){const attempt=Number(attempts[job.profileId])||1;const failed={profileId:job.profileId,ok:false,error:result.error,attempt,diagnostic:Reliability.classifyFailure(result.error)};results.push(failed);if(typeof onResult==='function')onResult({profileId:job.profileId,status:'failed',error:result.error,attempt,diagnostic:failed.diagnostic});if(typeof onProgress==='function')onProgress({phase:'completed',profileId:job.profileId,completed:results.length,total:p.jobs.length});continue;}
  const integrity=Reliability.verifyOutput(result.path);if(!integrity.ok){const quarantined=Reliability.quarantineOutput(result.path,path.join(outputDir||path.dirname(result.path),'quarantine'));const attempt=Number(attempts[job.profileId])||1;const failed={profileId:job.profileId,ok:false,error:integrity.error,attempt,quarantinedPath:quarantined.path||null,diagnostic:Reliability.classifyFailure(integrity.error)};results.push(failed);if(typeof onResult==='function')onResult({profileId:job.profileId,status:'failed',error:integrity.error,attempt,quarantinedPath:quarantined.path||null,diagnostic:failed.diagnostic});if(typeof onProgress==='function')onProgress({phase:'completed',profileId:job.profileId,completed:results.length,total:p.jobs.length});continue;}let linked=null;if(typeof exportOne==='function'){try{linked=await exportOne(result,job);if(!linked)throw new Error('Export could not be linked.');}catch(e){try{require('fs').unlinkSync(result.path)}catch(_){}results.push({profileId:job.profileId,ok:false,error:'Export could not be linked to the calendar draft; unlinked output was removed.'});if(typeof onProgress==='function')onProgress({phase:'completed',profileId:job.profileId,completed:results.length,total:p.jobs.length});continue;}}
  const attempt=Number(attempts[job.profileId])||1;results.push({profileId:job.profileId,ok:true,attempt,integrity,path:result.path,name:result.name,size:result.size,originalSize:result.originalSize,savedBytes:result.savedBytes,savedPercent:result.savedPercent,linkedAsset:linked?.asset||null});if(typeof onResult==='function')onResult({profileId:job.profileId,status:'succeeded',attempt,path:result.path,size:result.size,integrity});if(typeof onProgress==='function')onProgress({phase:'completed',profileId:job.profileId,completed:results.length,total:p.jobs.length});
 }
 return {ok:results.some(x=>x.ok),results,completed:results.length,total:p.jobs.length,successCount:results.filter(x=>x.ok).length,failureCount:results.filter(x=>!x.ok).length,originalPreserved:true,createdAt:new Date().toISOString()};
}
module.exports={plan,run};
