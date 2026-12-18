'use strict';
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const ALLOWED=/^(workspace\.json(?:\.bak[1-3])?|creative-export-(?:queue|audit)\.json|media-workload-policy\.json)$/;
function hash(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function walk(value,fn,key=''){if(!value||typeof value!=='object')return;if(Array.isArray(value)){for(const item of value)walk(item,fn,key);return;}for(const [k,v] of Object.entries(value)){fn(k,v);walk(v,fn,k);}}
function inspectWorkspace(file){
 const raw=fs.readFileSync(file,'utf8'),db=JSON.parse(raw);
 if(!db||typeof db!=='object'||Array.isArray(db))throw new Error('Workspace root must be a JSON object.');
 const checks=[];const add=(id,ok,detail)=>checks.push({id,ok:!!ok,detail});
 add('workspace_json_parse',true,'Workspace JSON parsed successfully.');
 for(const key of ['posts','assets','settings','creativeExportQueue','creativeExportAudit']){
  if(Object.prototype.hasOwnProperty.call(db,key)){const value=db[key];const ok=key==='settings'?!!value&&typeof value==='object'&&!Array.isArray(value):Array.isArray(value)||!!value&&typeof value==='object';add(`shape_${key}`,ok,ok?`${key} has a supported container shape.`:`${key} has an unexpected data type.`);}
 }
 let mediaRefs=0,postCount=Array.isArray(db.posts)?db.posts.length:0,assetCount=Array.isArray(db.assets)?db.assets.length:0;
 walk(db,(key,value)=>{if(typeof value==='string'&&/(media|file|asset).*(path|url)|^(src|filepath|filePath|mediaPath)$/i.test(key)&&value.trim())mediaRefs++;});
 add('workspace_root',true,'Workspace root is a JSON object.');
 return {checks,summary:{postCount,assetCount,mediaReferenceCount:mediaRefs,topLevelKeys:Object.keys(db).length},warnings:mediaRefs?['Media files are excluded from workspace backups; recorded media references were counted but target file existence was not checked.']:['Media files are excluded from workspace backups; no media references were detected in recognized fields.']};
}
function runDrill(backupDir,drillRoot,{now=Date.now()}={}){
 const source=path.resolve(backupDir),root=path.resolve(drillRoot);
 if(source===root||source.startsWith(root+path.sep)||root.startsWith(source+path.sep))throw new Error('Drill staging and source backup paths must not contain one another.');
 const manifestPath=path.join(source,'manifest.json');const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 if(!manifest||manifest.format!=='sync-grow-workspace-backup'||manifest.version!==1||!Array.isArray(manifest.files))throw new Error('Unsupported backup manifest.');
 const id=String(manifest.id||'');if(!/^[a-zA-Z0-9_-]{1,160}$/.test(id))throw new Error('Invalid backup ID.');
 fs.mkdirSync(root,{recursive:true});const drillId=`drill-${now}-${crypto.randomBytes(4).toString('hex')}`,stage=path.join(root,drillId);fs.mkdirSync(stage,{recursive:false});
 try{
  for(const item of manifest.files){if(!item||typeof item.name!=='string'||!ALLOWED.test(item.name)||path.basename(item.name)!==item.name)throw new Error('Unsafe or unsupported backup filename.');const sourceFile=path.join(source,item.name),sourceStat=fs.lstatSync(sourceFile);if(!sourceStat.isFile()||sourceStat.isSymbolicLink())throw new Error('Backup entries must be regular files; links are not accepted.');fs.copyFileSync(sourceFile,path.join(stage,item.name));}
  fs.copyFileSync(manifestPath,path.join(stage,'manifest.json'));
  const stagedManifest=JSON.parse(fs.readFileSync(path.join(stage,'manifest.json'),'utf8'));
  const files=stagedManifest.files.map(item=>{const p=path.join(stage,item.name),stat=fs.statSync(p),actual=hash(p);return {name:item.name,ok:stat.size===item.size&&actual===item.sha256,size:stat.size,sha256:actual};});
  const workspace=files.find(x=>x.name==='workspace.json');if(!workspace?.ok)throw new Error('Isolated drill workspace database failed checksum verification.');
  const consistency=inspectWorkspace(path.join(stage,'workspace.json'));
  const failed=files.filter(x=>!x.ok);if(failed.length)throw new Error(`Isolated drill detected ${failed.length} file integrity failure(s).`);
  const report={id:drillId,backupId:id,completedAt:new Date(now).toISOString(),status:consistency.checks.every(x=>x.ok)?'passed':'needs_review',isolated:true,productionWorkspaceModified:false,fileCount:files.length,totalBytes:files.reduce((n,x)=>n+x.size,0),files,consistency};
  fs.writeFileSync(path.join(stage,'drill-report.json'),JSON.stringify(report,null,2),{mode:0o600});
  return {ok:true,report,stagingPath:stage};
 }catch(error){try{fs.rmSync(stage,{recursive:true,force:true});}catch{}throw error;}
}
module.exports={inspectWorkspace,runDrill};
