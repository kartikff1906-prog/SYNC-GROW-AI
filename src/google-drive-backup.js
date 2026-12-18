'use strict';
const fs=require('fs');const path=require('path');const crypto=require('crypto');
const API='https://www.googleapis.com/drive/v3';
function safeBackupFiles(dir,manifest){if(!manifest||manifest.format!=='sync-grow-workspace-backup'||!Array.isArray(manifest.files))throw new Error('Invalid workspace backup manifest.');const rows=[...manifest.files,{name:'manifest.json',size:fs.statSync(path.join(dir,'manifest.json')).size}];return rows.map(row=>{if(path.basename(row.name)!==row.name||!/^([a-zA-Z0-9_.-]+)$/.test(row.name))throw new Error('Unsafe backup filename.');const file=path.join(dir,row.name);const st=fs.statSync(file);if(!st.isFile()||st.size>50*1024*1024)throw new Error(`Backup file is missing or exceeds 50 MB: ${row.name}`);return {name:row.name,path:file,size:st.size,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')};});}
async function refreshAccessToken(credentials){if(!credentials?.refreshToken||!credentials?.clientId)throw new Error('Google Drive is not connected. Connect an account first.');const body=new URLSearchParams({client_id:credentials.clientId,refresh_token:credentials.refreshToken,grant_type:'refresh_token'});const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error_description||data.error||`Google token refresh failed (${response.status}).`);return {...credentials,accessToken:data.access_token,expiresAt:Date.now()+(Number(data.expires_in)||3600)*1000};}
async function driveRequest(url,token,options={}){const response=await fetch(url,{...options,headers:{...(options.headers||{}),Authorization:`Bearer ${token}`},signal:options.signal||AbortSignal.timeout(60000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message||`Google Drive API request failed (${response.status}).`);return data;}
async function uploadBackup(dir,manifest,credentials){const rows=safeBackupFiles(dir,manifest);let folderId=credentials.folderId;if(!folderId){const folder=await driveRequest(`${API}/files?fields=id,name`,credentials.accessToken,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'SYNC GROW AI Backups',mimeType:'application/vnd.google-apps.folder'})});folderId=folder.id;}
 const prior=await listCloudBackups({...credentials,folderId});const existing=(prior.find(x=>x.id===manifest.id)?.files||[]);const uploaded=[];for(const row of rows){const cloudName=`${manifest.id}__${row.name}`;const found=existing.filter(x=>x.name===cloudName);if(found.length>1)throw new Error(`Duplicate cloud objects found for ${row.name}; resolve them in Google Drive before retrying.`);if(found.length===1){if(found[0].sha256!==row.sha256||found[0].size!==row.size)throw new Error(`Cloud backup conflict for ${row.name}; no existing file was overwritten.`);uploaded.push({name:row.name,id:found[0].id,size:found[0].size,sha256:row.sha256,alreadyPresent:true});continue;}const metadata={name:cloudName,parents:[folderId],appProperties:{syncGrowBackupId:manifest.id,sha256:row.sha256}};const boundary=`syncgrow_${crypto.randomBytes(12).toString('hex')}`;const bytes=fs.readFileSync(row.path);const head=Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`);const tail=Buffer.from(`\r\n--${boundary}--`);const body=Buffer.concat([head,bytes,tail]);const file=await driveRequest(`${API}/files?uploadType=multipart&fields=id,name,size,md5Checksum`,credentials.accessToken,{method:'POST',headers:{'content-type':`multipart/related; boundary=${boundary}`},body});uploaded.push({name:row.name,id:file.id,size:Number(file.size)||row.size,sha256:row.sha256});}
 const check=await listCloudBackups({...credentials,folderId});const remote=check.find(x=>x.id===manifest.id);const matched=new Set((remote?.files||[]).filter(x=>uploaded.some(u=>u.name===x.name.replace(`${manifest.id}__`, '')&&u.sha256===x.sha256)).map(x=>x.name));const verified=uploaded.every(u=>matched.has(`${manifest.id}__${u.name}`));if(!verified)throw new Error('Cloud upload metadata verification failed.');return {folderId,backupId:manifest.id,uploaded,verified};}
async function listCloudBackups(credentials){const q=encodeURIComponent(`'${credentials.folderId}' in parents and trashed=false`);const data=await driveRequest(`${API}/files?q=${q}&pageSize=1000&fields=files(id,name,size,createdTime,appProperties)`,credentials.accessToken);const groups={};for(const f of data.files||[]){const id=f.appProperties?.syncGrowBackupId;if(!id)continue;(groups[id]||= []).push({id:f.id,name:f.name,size:Number(f.size)||0,sha256:f.appProperties?.sha256||null,createdAt:f.createdTime});}return Object.entries(groups).map(([id,files])=>({id,fileCount:files.length,totalBytes:files.reduce((n,x)=>n+x.size,0),files}));}

async function downloadDriveFile(fileId,token){
 const response=await fetch(`${API}/files/${encodeURIComponent(fileId)}?alt=media`,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(120000)});
 if(!response.ok){let detail='';try{detail=(await response.json()).error?.message||''}catch(_){}throw new Error(detail||`Google Drive download failed (${response.status}).`);}
 return Buffer.from(await response.arrayBuffer());
}
function validateCloudRestorePlan(backupId,cloudBackup){
 if(!/^[a-zA-Z0-9_-]{1,160}$/.test(String(backupId||'')))throw new Error('Invalid cloud backup ID.');
 const files=cloudBackup?.files||[];const manifestRow=files.find(x=>x.name===`${backupId}__manifest.json`);
 if(!manifestRow)throw new Error('Cloud backup manifest is missing.');
 const names=new Set(files.map(x=>x.name));
 return {manifestFileId:manifestRow.id,expectedFileCount:files.length};
}
async function downloadCloudBackup(credentials,backupId,destinationRoot){
 const backups=await listCloudBackups(credentials);const cloud=backups.find(x=>x.id===backupId);if(!cloud)throw new Error('Cloud backup was not found in Google Drive.');
 const plan=validateCloudRestorePlan(backupId,cloud);const manifestBytes=await downloadDriveFile(plan.manifestFileId,credentials.accessToken);const manifestMeta=cloud.files.find(x=>x.name===`${backupId}__manifest.json`);const manifestHash=crypto.createHash('sha256').update(manifestBytes).digest('hex');if(manifestMeta?.sha256&&manifestMeta.sha256!==manifestHash)throw new Error('Cloud manifest failed SHA-256 metadata verification.');let manifest;
 try{manifest=JSON.parse(manifestBytes.toString('utf8'));}catch{throw new Error('Cloud backup manifest is not valid JSON.');}
 if(manifest.format!=='sync-grow-workspace-backup'||manifest.version!==1||manifest.id!==backupId||!Array.isArray(manifest.files)||!manifest.files.some(x=>x.name==='workspace.json'))throw new Error('Cloud backup manifest is invalid or does not match the selected backup.');
 if(manifest.files.length>30)throw new Error('Cloud backup contains too many files.');
 const root=path.resolve(destinationRoot);fs.mkdirSync(root,{recursive:true});const target=path.join(root,`cloud_${backupId}_${Date.now()}`);
 const stage=path.join(root,`.cloud-restore-${crypto.randomBytes(8).toString('hex')}`);fs.mkdirSync(stage,{recursive:false});
 try{
  const manifestFile=cloud.files.find(x=>x.name===`${backupId}__manifest.json`);if(!manifestFile)throw new Error('Cloud manifest object is missing.');
  fs.writeFileSync(path.join(stage,'manifest.json'),manifestBytes,{flag:'wx'});
  for(const item of manifest.files){
   if(!/^(workspace\.json(?:\.bak[1-3])?|creative-export-(?:queue|audit)\.json|media-workload-policy\.json)$/.test(item.name)||path.basename(item.name)!==item.name)throw new Error(`Unsafe file in cloud manifest: ${item.name}`);
   const remote=cloud.files.find(x=>x.name===`${backupId}__${item.name}`);if(!remote)throw new Error(`Cloud backup file is missing: ${item.name}`);
   if(remote.sha256&&remote.sha256!==item.sha256)throw new Error(`Cloud metadata hash mismatch: ${item.name}`);
   const bytes=await downloadDriveFile(remote.id,credentials.accessToken);const hash=crypto.createHash('sha256').update(bytes).digest('hex');
   if(bytes.length!==item.size||hash!==item.sha256)throw new Error(`Downloaded cloud file failed SHA-256 verification: ${item.name}`);
   fs.writeFileSync(path.join(stage,item.name),bytes,{flag:'wx'});
  }
  fs.renameSync(stage,target);return {ok:true,path:target,backupId,files:manifest.files.length,totalBytes:manifest.files.reduce((n,x)=>n+x.size,0)};
 }catch(error){fs.rmSync(stage,{recursive:true,force:true});throw error;}
}

module.exports={safeBackupFiles,refreshAccessToken,uploadBackup,listCloudBackups,downloadDriveFile,validateCloudRestorePlan,downloadCloudBackup};
