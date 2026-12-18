// OMEGA Memory 2.0: local semantic memory with provenance, lifecycle and review governance.
// Backward-compatible: legacy records are normalized in place; no existing memory is discarded.
const crypto = require('crypto');
const STOP = new Set('the and for with that this from into your you are was were have has had our their they them about what when where how why can could should would will not but all any use using used its it is a to of in on at by as an or be we i me my'.split(' '));
function tokens(value) { return String(value || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s_-]/gu, ' ').split(/[\s_-]+/).filter(x => x.length > 1 && !STOP.has(x)).slice(0, 500); }
function validDate(value) { if (!value) return null; const d = new Date(value); return Number.isFinite(d.getTime()) ? d.toISOString() : null; }
function clamp(value, fallback=0.5) { const n=Number(value); return Number.isFinite(n) ? Math.max(0,Math.min(1,n)) : fallback; }
function ensureMemory(db) {
  db.brain = db.brain || {}; db.brain.semanticMemories = Array.isArray(db.brain.semanticMemories) ? db.brain.semanticMemories : [];
  // Additive migration of v1 and older records. Keep IDs, text, timestamps and all legacy fields.
  for (const m of db.brain.semanticMemories) {
    if (!m || typeof m !== 'object') continue;
    if (!Array.isArray(m.terms)) m.terms=tokens(m.text);
    if (!Array.isArray(m.tags)) m.tags=[];
    if (!m.source) m.source='legacy_local_memory';
    m.confidence=clamp(m.confidence); m.relevance=clamp(m.relevance);
    if (!m.status) m.status='active';
    if (!m.scope) m.scope='shared';
    if (!m.createdAt) m.createdAt=m.at || new Date().toISOString();
    if (!Object.prototype.hasOwnProperty.call(m,'reviewedAt')) m.reviewedAt=null;
    if (!Object.prototype.hasOwnProperty.call(m,'reviewNote')) m.reviewNote='';
    if (!Object.prototype.hasOwnProperty.call(m,'outcome')) m.outcome=null;
    if (!Object.prototype.hasOwnProperty.call(m,'supersededBy')) m.supersededBy=null;
  }
  db.brain.memoryVersion=2; return db;
}
function addMemory(db, {text,type='observation',agent='central',tags=[],metadata={},source='user_or_local',confidence=0.5,relevance=0.5,expiresAt=null,reviewAt=null,scope='shared',outcome=null}={}) {
  ensureMemory(db); const body=String(text||'').trim().slice(0,4000); if(!body) return null;
  const cleanTags=[...new Set((Array.isArray(tags)?tags:[]).map(x=>String(x).toLowerCase().slice(0,40)))].slice(0,12);
  const entry={id:crypto.randomUUID(),at:new Date().toISOString(),createdAt:new Date().toISOString(),type:String(type).slice(0,40),agent:String(agent).slice(0,48),text:body,tags:cleanTags,terms:[...new Set(tokens(body))].slice(0,100),metadata:metadata&&typeof metadata==='object'&&!Array.isArray(metadata)?metadata:{},source:String(source||'user_or_local').slice(0,80),confidence:clamp(confidence),relevance:clamp(relevance),expiresAt:validDate(expiresAt),reviewAt:validDate(reviewAt),reviewedAt:null,reviewNote:'',status:'active',scope:['shared','agent_only','user_only'].includes(scope)?scope:'shared',outcome:outcome?String(outcome).slice(0,80):null,supersededBy:null};
  db.brain.semanticMemories.unshift(entry); db.brain.semanticMemories=db.brain.semanticMemories.slice(0,1000); return entry;
}
function searchMemory(db, query, {limit=10,type=null,agent=null,includeReview=false,scope=null}={}) {
  ensureMemory(db); const q=[...new Set(tokens(query))]; if(!q.length)return [];
  const now=Date.now(); const scored=db.brain.semanticMemories.filter(m=>m&&m.status!=='archived'&&m.status!=='superseded'&&(!m.expiresAt||new Date(m.expiresAt).getTime()>now)&&(!type||m.type===type)&&(!agent||m.agent===agent)&&(!scope||m.scope===scope)&&(includeReview||m.status!=='needs_review')).map(m=>{
    const terms=new Set([...(m.terms||tokens(m.text)),...(m.tags||[]).flatMap(tokens)]); let overlap=0; for(const term of q)if(terms.has(term))overlap++;
    const coverage=overlap/q.length, precision=overlap/Math.max(1,terms.size), ageDays=Math.max(0,(now-new Date(m.at||m.createdAt).getTime())/86400000), recency=Number.isFinite(ageDays)?Math.exp(-ageDays/180):0.5;
    const reviewPenalty=m.status==='needs_review'?0.55:1; const score=(0.58*coverage+0.14*precision+0.08*recency+0.10*clamp(m.confidence)+0.10*clamp(m.relevance))*reviewPenalty*(overlap?1:0);
    return {...m,score:Number(score.toFixed(4))};
  }).filter(m=>m.score>0).sort((a,b)=>b.score-a.score||String(b.at).localeCompare(String(a.at)));
  return scored.slice(0,Math.max(1,Math.min(30,Number(limit)||10)));
}
function reviewMemory(db,id,decision,note='') {
  ensureMemory(db); const m=db.brain.semanticMemories.find(x=>x&&x.id===id); if(!m)return {ok:false,error:'Memory record not found.'};
  const allowed=['keep','needs_review','archive']; if(!allowed.includes(decision))return {ok:false,error:'Decision must be keep, needs_review or archive.'};
  m.status=decision==='keep'?'active':decision; m.reviewedAt=new Date().toISOString(); m.reviewNote=String(note||'').slice(0,500);
  return {ok:true,item:m};
}
function markSuperseded(db,id,replacementId,note='') {
  ensureMemory(db); const old=db.brain.semanticMemories.find(x=>x&&x.id===id), replacement=db.brain.semanticMemories.find(x=>x&&x.id===replacementId);
  if(!old||!replacement||old.id===replacement.id)return {ok:false,error:'Both distinct memory records must exist.'};
  old.status='superseded';old.supersededBy=replacement.id;old.reviewedAt=new Date().toISOString();old.reviewNote=String(note||'Superseded by a newer learning.').slice(0,500);return {ok:true,item:old};
}
function maintenanceReport(db) {
  ensureMemory(db); const now=Date.now(), rows=db.brain.semanticMemories; const expired=rows.filter(m=>m.expiresAt&&new Date(m.expiresAt).getTime()<=now).length;
  const dueReview=rows.filter(m=>m.status!=='archived'&&m.status!=='superseded'&&m.reviewAt&&new Date(m.reviewAt).getTime()<=now).length;
  return {version:2,total:rows.length,active:rows.filter(m=>m.status==='active'&&(!m.expiresAt||new Date(m.expiresAt).getTime()>now)).length,needsReview:rows.filter(m=>m.status==='needs_review').length,expired,reviewDue:dueReview,archived:rows.filter(m=>m.status==='archived').length,superseded:rows.filter(m=>m.status==='superseded').length};
}
function summarizeLearning(db) { ensureMemory(db); const memories=db.brain.semanticMemories,counts={},agents={};for(const m of memories){counts[m.type]=(counts[m.type]||0)+1;agents[m.agent]=(agents[m.agent]||0)+1;}return {total:memories.length,byType:counts,byAgent:agents,governance:maintenanceReport(db),recent:memories.slice(0,8).map(m=>({id:m.id,at:m.at,type:m.type,agent:m.agent,status:m.status,text:String(m.text||'').slice(0,180)}))}; }
module.exports={ensureMemory,addMemory,searchMemory,summarizeLearning,reviewMemory,markSuperseded,maintenanceReport,tokens};
