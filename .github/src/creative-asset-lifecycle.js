'use strict';
const fs=require('fs');
const path=require('path');
function inspect(assets,posts){
 const list=Array.isArray(assets)?assets:[],drafts=Array.isArray(posts)?posts:[],byId=new Map(list.map(a=>[a.id,a]));
 const rows=list.map(a=>{let exists=false,size=0,mtime=null;try{const s=fs.statSync(a.path);exists=s.isFile();size=exists?s.size:0;mtime=exists?s.mtime.toISOString():null;}catch(_){}const post=drafts.find(p=>p.id===a.postId);const parent=a.optimizedFrom?byId.get(a.optimizedFrom):null;return {id:a.id,name:a.name||path.basename(a.path||''),path:a.path,kind:a.kind,postId:a.postId,postTitle:post?.title||null,exists,size,mtime,addedAt:a.addedAt||null,optimizedFrom:a.optimizedFrom||null,parentName:parent?.name||null,exportProfileId:a.exportProfileId||null,exportedAt:a.exportedAt||null,orphaned:!post,derivative:!!a.optimizedFrom};});
 const children=new Map();for(const r of rows)if(r.optimizedFrom){const v=children.get(r.optimizedFrom)||[];v.push(r.id);children.set(r.optimizedFrom,v)}
 const lineage=rows.map(r=>({...r,derivativeIds:children.get(r.id)||[]}));
 const duplicatePaths=new Map();for(const r of rows)if(r.exists){const k=path.resolve(r.path);const v=duplicatePaths.get(k)||[];v.push(r);duplicatePaths.set(k,v)}
 const sharedPathGroups=[...duplicatePaths.values()].filter(g=>g.length>1).map(g=>({path:g[0].path,assetIds:g.map(x=>x.id),referenceCount:g.length,postTitles:g.map(x=>x.postTitle).filter(Boolean)}));
 const orphaned=lineage.filter(x=>x.orphaned),missing=lineage.filter(x=>!x.exists),unreferencedDerivatives=lineage.filter(x=>x.derivative&&!x.exists);
 const cleanupCandidates=orphaned.filter(x=>x.exists).map(x=>({assetId:x.id,name:x.name,path:x.path,size:x.size,reason:'Asset link references a calendar draft that no longer exists.',risk:'Review references and backups before unlinking.'}));
 return {generatedAt:new Date().toISOString(),assetCount:rows.length,existingCount:rows.filter(x=>x.exists).length,missingCount:missing.length,orphanedCount:orphaned.length,derivativeCount:rows.filter(x=>x.derivative).length,totalExistingBytes:rows.reduce((n,x)=>n+x.size,0),lineage,sharedPathGroups,cleanupCandidates,policy:'Preview only. No files are deleted, moved, overwritten, or unlinked.',limitations:['A calendar draft reference is treated as in-use; this does not inspect external applications or backups.','Orphaned links may still be needed outside this workspace.','Filesystem paths and timestamps describe the current local machine.']};
}
module.exports={inspect};
