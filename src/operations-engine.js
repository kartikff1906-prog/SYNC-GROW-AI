// Multi-agent operations governance: autonomy levels, capability policy, approvals and recovery records.
const AgentBrain = require('./agent-brain');
const PUBLIC_ACTIONS = new Set(['publish','public_reply','schedule_public','change_permissions','install_dependency','modify_production','destructive_action']);
const CAPABILITIES = new Set(['private_reasoning','local_memory','local_analysis','local_render','read_public_authorized_data',...PUBLIC_ACTIONS]);
const AUTONOMY_LEVELS = new Set(['manual','supervised','bounded']);
function ensure(db) {
  db.brain=db.brain||{}; db.brain.operations=db.brain.operations||{};
  const o=db.brain.operations;
  o.emergencyStop=!!o.emergencyStop; o.stopReason=String(o.stopReason||'');
  o.maxConcurrency=Math.max(1,Math.min(6,Number(o.maxConcurrency)||3));
  o.autonomyLevel=AUTONOMY_LEVELS.has(o.autonomyLevel)?o.autonomyLevel:'supervised';
  o.policy=o.policy&&typeof o.policy==='object'?o.policy:{};
  o.approvals=Array.isArray(o.approvals)?o.approvals.slice(0,100):[];
  o.rollbackLog=Array.isArray(o.rollbackLog)?o.rollbackLog.slice(0,50):[];
  o.activity=Array.isArray(o.activity)?o.activity.slice(0,100):[];
  return db;
}
function record(db,type,detail) { ensure(db); db.brain.operations.activity.unshift({at:new Date().toISOString(),type:String(type).slice(0,40),detail:String(detail||'').slice(0,400)}); db.brain.operations.activity=db.brain.operations.activity.slice(0,100); }
function authorize(action,{userApproved=false,emergencyStop=false,autonomyLevel='supervised'}={}) {
  if(!CAPABILITIES.has(action)) return {ok:false,error:'Unknown or disallowed agent capability.'};
  if(emergencyStop && action!=='private_reasoning') return {ok:false,error:'Emergency Stop is active; operations are paused.'};
  if(PUBLIC_ACTIONS.has(action) && userApproved!==true) return {ok:false,requiresApproval:true,error:`Explicit user approval is required for ${action}.`};
  if(PUBLIC_ACTIONS.has(action) && autonomyLevel!=='bounded' && userApproved!==true) return {ok:false,requiresApproval:true,error:`${action} is not allowed at ${autonomyLevel} autonomy without explicit approval.`};
  return {ok:true};
}
function setAutonomyLevel(db,level) {
  ensure(db); if(!AUTONOMY_LEVELS.has(level)) return {ok:false,error:'Invalid autonomy level.'};
  if(db.brain.operations.emergencyStop) return {ok:false,error:'Resume operations before changing autonomy level.'};
  const previous=db.brain.operations.autonomyLevel; db.brain.operations.autonomyLevel=level;
  record(db,'autonomy_change',`${previous} → ${level}`); return {ok:true,status:status(db)};
}
function requestApproval(db,{action,summary,resourceId=''}) {
  ensure(db); if(!PUBLIC_ACTIONS.has(action)) return {ok:false,error:'Approval requests are only for protected public or system actions.'};
  if(db.brain.operations.emergencyStop) return {ok:false,error:'Emergency Stop is active; new approvals are blocked.'};
  const item={id:require('crypto').randomUUID(),action,summary:String(summary||'').slice(0,300),resourceId:String(resourceId||'').slice(0,160),status:'pending',requestedAt:new Date().toISOString(),reviewedAt:null};
  db.brain.operations.approvals.unshift(item); db.brain.operations.approvals=db.brain.operations.approvals.slice(0,100); record(db,'approval_requested',`${action}: ${item.summary}`); return {ok:true,item};
}
function reviewApproval(db,{id,approved=false,note=''}) {
  ensure(db); if(db.brain.operations.emergencyStop) return {ok:false,error:'Emergency Stop is active; approval review is blocked.'};
  const item=db.brain.operations.approvals.find(x=>x.id===id); if(!item) return {ok:false,error:'Approval request not found.'};
  if(item.status!=='pending') return {ok:false,error:'Approval request has already been reviewed.'};
  item.status=approved===true?'approved':'rejected'; item.reviewedAt=new Date().toISOString(); item.reviewNote=String(note||'').slice(0,300);
  record(db,'approval_reviewed',`${item.action}: ${item.status}`); return {ok:true,item};
}
function createRollbackPoint(db,label='manual checkpoint') {
  ensure(db); const o=db.brain.operations;
  const point={id:require('crypto').randomUUID(),label:String(label).slice(0,120),createdAt:new Date().toISOString(),snapshot:{autonomyLevel:o.autonomyLevel,maxConcurrency:o.maxConcurrency,policy:{...o.policy}}};
  o.rollbackLog.unshift(point); o.rollbackLog=o.rollbackLog.slice(0,50); record(db,'rollback_checkpoint',point.label); return point;
}
function rollbackPolicy(db,id) {
  ensure(db); const o=db.brain.operations; const point=o.rollbackLog.find(x=>x.id===id); if(!point) return {ok:false,error:'Rollback checkpoint not found.'};
  const before={autonomyLevel:o.autonomyLevel,maxConcurrency:o.maxConcurrency,policy:{...o.policy}};
  o.autonomyLevel=point.snapshot.autonomyLevel; o.maxConcurrency=point.snapshot.maxConcurrency; o.policy={...point.snapshot.policy};
  record(db,'policy_rollback',`Restored policy checkpoint ${point.label}; prior state retained in audit history.`);
  return {ok:true,restored:{...point.snapshot},previous:before};
}
function status(db) { ensure(db); const o=db.brain.operations; return {emergencyStop:o.emergencyStop,stopReason:o.stopReason,maxConcurrency:o.maxConcurrency,autonomyLevel:o.autonomyLevel,agents:AgentBrain.AGENTS.map(a=>({id:a.id,name:a.name,role:a.role})),pendingApprovals:o.approvals.filter(x=>x.status==='pending').length,approvals:o.approvals.slice(0,20),rollbackLog:o.rollbackLog.slice(0,10),activity:o.activity.slice(0,20)}; }
function setEmergencyStop(db,enabled,reason='') { ensure(db); db.brain.operations.emergencyStop=!!enabled; db.brain.operations.stopReason=enabled?String(reason||'Stopped by user').slice(0,200):''; record(db,enabled?'emergency_stop':'resume',enabled?db.brain.operations.stopReason:'Operations resumed by user'); return status(db); }
module.exports={ensure,record,authorize,status,setEmergencyStop,setAutonomyLevel,requestApproval,reviewApproval,createRollbackPoint,rollbackPolicy,PUBLIC_ACTIONS,AUTONOMY_LEVELS};
