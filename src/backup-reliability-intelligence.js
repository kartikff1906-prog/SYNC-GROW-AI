'use strict';
const fs=require('fs');const path=require('path');const crypto=require('crypto');
const Backup=require('./workspace-backup-manager');
const DRILL_PREFIX='drill-';
function readJson(file){try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(_){return null;}}
function collectDrills(root){
 const rows=[];if(!root||!fs.existsSync(root))return rows;
 for(const name of fs.readdirSync(root).sort()){
  if(!name.startsWith(DRILL_PREFIX))continue;
  const report=readJson(path.join(root,name,'drill-report.json'));
  if(report&&typeof report.completedAt==='string')rows.push(report);
 }
 return rows.sort((a,b)=>Date.parse(a.completedAt)-Date.parse(b.completedAt));
}
function analyze(backupRoot,drillRoot,{now=Date.now(),maxAgeDays=30}={}){
 const listed=Backup.list(backupRoot).backups,drills=collectDrills(drillRoot);
 const drillByBackup=new Map();for(const d of drills){const arr=drillByBackup.get(d.backupId)||[];arr.push(d);drillByBackup.set(d.backupId,arr);}
 const rows=listed.map(item=>{
  const verified=Backup.verify(item.path),manifest=verified.manifest||readJson(path.join(item.path,'manifest.json'));
  const created=Date.parse(manifest?.createdAt||item.createdAt),ageDays=Number.isFinite(created)?Math.max(0,(now-created)/86400000):null;
  const history=drillByBackup.get(item.id)||[],latest=history[history.length-1]||null;
  const metadataIssues=[];
  if(!manifest)metadataIssues.push('manifest_unreadable');
  else {
   for(const field of ['id','createdAt','format','version','files'])if(manifest[field]===undefined||manifest[field]===null)metadataIssues.push(`missing_${field}`);
   if(!Array.isArray(manifest.files)||!manifest.files.some(x=>x&&x.name==='workspace.json'))metadataIssues.push('workspace_metadata_missing');
   if(Array.isArray(manifest.files))for(const f of manifest.files)if(!f||typeof f.name!=='string'||!Number.isFinite(Number(f.size))||!/^[a-f0-9]{64}$/i.test(String(f.sha256||'')))metadataIssues.push(`invalid_file_metadata:${f?.name||'unknown'}`);
  }
  const integrity=!!verified.ok,drillPassed=!!latest&&latest.status==='passed';
  const ageScore=ageDays===null?0:ageDays<=maxAgeDays?100:Math.max(0,100-(ageDays-maxAgeDays)*2);
  const score=Math.round((integrity?45:0)+(drillPassed?35:0)+(metadataIssues.length===0?10:0)+(ageScore/10));
  const status=!integrity?'failed':metadataIssues.length?'needs_review':!drillPassed?'not_drill_tested':ageDays>maxAgeDays?'stale':'certified';
  return {id:item.id,createdAt:manifest?.createdAt||item.createdAt,ageDays:ageDays===null?null:Math.round(ageDays*10)/10,integrityOk:integrity,drillCount:history.length,passedDrills:history.filter(x=>x.status==='passed').length,latestDrill:latest?{id:latest.id,completedAt:latest.completedAt,status:latest.status}:null,metadataIssues,score,status,fileCount:item.fileCount,totalBytes:item.totalBytes};
 });
 const total=drills.length,passed=drills.filter(x=>x.status==='passed').length;
 const dated=rows.filter(x=>x.ageDays!==null);
 const integrityPass=rows.filter(x=>x.integrityOk).length;
 const history=rows.map(x=>({backupId:x.id,ageDays:x.ageDays,score:x.score,status:x.status}));
 const trends={oldestBackupAgeDays:dated.length?Math.max(...dated.map(x=>x.ageDays)):null,newestBackupAgeDays:dated.length?Math.min(...dated.map(x=>x.ageDays)):null,integrityPassRate:rows.length?Math.round(integrityPass/rows.length*100):null,drillSuccessRate:total?Math.round(passed/total*100):null};
 return {generatedAt:new Date(now).toISOString(),summary:{backupCount:rows.length,integrityPassed:integrityPass,drillCount:total,drillPassed:passed,metadataIssueCount:rows.reduce((n,x)=>n+x.metadataIssues.length,0),certifiedCount:rows.filter(x=>x.status==='certified').length},trends,backups:rows,drillHistory:drills.map(x=>({id:x.id,backupId:x.backupId,completedAt:x.completedAt,status:x.status,fileCount:x.fileCount,totalBytes:x.totalBytes}))};
}
function exportCertification(analysis,destination){
 if(!analysis||!Array.isArray(analysis.backups))throw new Error('A completed reliability analysis is required.');
 const report={schema:'sync-grow-omega-recovery-certification',version:2,...analysis};
 const target=path.resolve(destination);fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,JSON.stringify(report,null,2),{mode:0o600});
 return {ok:true,path:target,backupCount:report.summary.backupCount,certifiedCount:report.summary.certifiedCount};
}
module.exports={analyze,collectDrills,exportCertification};
