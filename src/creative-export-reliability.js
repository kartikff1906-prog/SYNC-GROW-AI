'use strict';
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const MAX_DIAGNOSTIC=1200;
function classifyFailure(message=''){
 const raw=String(message||'').slice(0,MAX_DIAGNOSTIC),s=raw.toLowerCase();
 let category='unknown',retryable=false,action='Inspect the source file and diagnostic details.';
 if(/no space|disk full|enospc/.test(s)){category='disk_space';retryable=true;action='Free workspace disk space, then retry the failed profile.';}
 else if(/timed out|timeout|killed|signal/.test(s)){category='timeout_or_interruption';retryable=true;action='Check system load and retry the failed profile.';}
 else if(/ffmpeg.*unavailable|could not start ffmpeg/.test(s)){category='toolchain_unavailable';retryable=false;action='Install or restore the packaged FFmpeg toolchain.';}
 else if(/invalid data|could not find codec|unsupported|decoder/.test(s)){category='unsupported_or_corrupt_media';retryable=false;action='Inspect or replace the source media.';}
 else if(/permission|access is denied|eacces|eperm/.test(s)){category='permission';retryable=true;action='Check output-folder permissions, then retry.';}
 return {category,retryable,action,message:raw};
}
function verifyOutput(file){
 try{const stat=fs.statSync(file);if(!stat.isFile()||stat.size<=0)return {ok:false,error:'Output is missing, not a regular file, or empty.'};const fd=fs.openSync(file,'r');const buffer=Buffer.alloc(Math.min(16,stat.size));fs.readSync(fd,buffer,0,buffer.length,0);fs.closeSync(fd);if(!buffer.length)return {ok:false,error:'Output header could not be read.'};return {ok:true,size:stat.size,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),extension:path.extname(file).toLowerCase()};}catch{return {ok:false,error:'Output file could not be inspected.'};}
}
function checkpoint(job,profileResult){
 const results=Array.isArray(job.profileResults)?job.profileResults.slice():[];
 const index=results.findIndex(x=>x.profileId===profileResult.profileId);
 const entry={...profileResult,updatedAt:new Date().toISOString(),attempt:Number(profileResult.attempt)||1};
 if(index>=0)results[index]=entry;else results.push(entry);
 const done=results.filter(x=>x.status==='succeeded'||x.status==='failed').length;
 return {...job,profileResults:results,completed:done,checkpointAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
}
function retryableProfiles(job){return (job.profileResults||[]).filter(x=>x.status==='failed'&&x.diagnostic?.retryable).map(x=>x.profileId);}
function quarantineOutput(file,quarantineDir){try{if(!fs.existsSync(file))return {ok:false,error:'Output does not exist.'};fs.mkdirSync(quarantineDir,{recursive:true});const target=path.join(quarantineDir,`${path.basename(file)}.${Date.now()}.corrupt`);fs.renameSync(file,target);return {ok:true,path:target};}catch(error){return {ok:false,error:String(error.message||error).slice(0,300)};}}
function nextAttempt(job,profileId){const prior=(job.profileResults||[]).filter(x=>x.profileId===profileId).reduce((n,x)=>Math.max(n,Number(x.attempt)||1),0);return prior+1;}
function failedProfiles(job){return (job.profileResults||[]).filter(x=>x.status==='failed').map(x=>x.profileId);}
module.exports={classifyFailure,verifyOutput,checkpoint,retryableProfiles,failedProfiles,quarantineOutput,nextAttempt};
