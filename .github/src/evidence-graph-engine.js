'use strict';
function clean(v,n=500){return typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';}
function build(db={}){
  const sources=db.researchEvidence?.items||[],claims=db.claimLedger?.claims||[],packages=db.contentPackages||[];
  const nodes=[],edges=[],sourceIds=new Set(sources.map(x=>x.id)),claimIds=new Set(claims.map(x=>x.id));
  const usedSources=new Set();
  for(const s of sources){nodes.push({id:`source:${s.id}`,type:'source',label:clean(s.title,180)||'Untitled source',status:s.verificationStatus||'unverified',url:s.url||'',publisher:clean(s.source,120),publishedAt:s.publishedAt||null});}
  for(const c of claims){nodes.push({id:`claim:${c.id}`,type:'claim',label:clean(c.claim,220),status:c.status||'unverified',createdAt:c.createdAt||null});for(const sid of c.sourceIds||[]){if(!sourceIds.has(sid))continue;usedSources.add(sid);edges.push({id:`claim-source:${c.id}:${sid}`,from:`claim:${c.id}`,to:`source:${sid}`,type:'linked_evidence'});}}
  for(const p of packages){const pid=clean(p.id,100);if(!pid)continue;nodes.push({id:`package:${pid}`,type:'content_package',label:clean(p.title||p.topic,180)||'Content package',status:clean(p.approvalStatus||p.status,80)||'unknown'});for(const s of p.sourceEvidence||[]){if(!s?.id||!sourceIds.has(s.id))continue;usedSources.add(s.id);edges.push({id:`package-source:${pid}:${s.id}`,from:`package:${pid}`,to:`source:${s.id}`,type:'research_input'});}for(const cid of p.claimIds||[]){if(claimIds.has(cid))edges.push({id:`package-claim:${pid}:${cid}`,from:`package:${pid}`,to:`claim:${cid}`,type:'contains_claim'});}}
  const degree=new Map(nodes.map(n=>[n.id,0]));for(const e of edges){degree.set(e.from,(degree.get(e.from)||0)+1);degree.set(e.to,(degree.get(e.to)||0)+1);}
  const isolated=nodes.filter(n=>!degree.get(n.id)).map(n=>({id:n.id,type:n.type,label:n.label}));
  const disputed=claims.filter(c=>['disputed','rejected','needs_more_evidence'].includes(c.status)).map(c=>({id:c.id,claim:clean(c.claim,180),status:c.status,sourceCount:(c.sourceIds||[]).length}));
  return {nodes:nodes.slice(0,1000),edges:edges.slice(0,3000),isolated:isolated.slice(0,200),disputed:disputed.slice(0,200),summary:{sources:sources.length,claims:claims.length,contentPackages:packages.length,edges:edges.length,isolatedNodes:isolated.length,unlinkedSources:sources.filter(s=>!usedSources.has(s.id)).length,disputedClaims:disputed.length,verifiedClaims:claims.filter(c=>c.status==='verified').length},notice:'This is a relationship view of locally stored records. Edges mean a record links to a source; they do not establish factual truth or source reliability.'};
}
module.exports={build};
