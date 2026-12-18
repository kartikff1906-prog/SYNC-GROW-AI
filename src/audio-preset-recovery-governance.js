(function(root){
  'use strict';
  const ACTIONS=new Set(['restore-snapshot','prune-snapshots','import-revision']);
  const STATES=new Set(['proposed','approved','executed','blocked','cancelled']);
  const cleanText=(value,max=160)=>String(value??'').trim().slice(0,max);
  function createPlan(input={}){
    const action=cleanText(input.action,48),presetId=cleanText(input.presetId,120),revisionId=cleanText(input.revisionId,120);
    if(!ACTIONS.has(action))return{ok:false,reason:'unsupported-action'};
    if(!presetId)return{ok:false,reason:'preset-id-required'};
    if(action!=='prune-snapshots'&&!revisionId)return{ok:false,reason:'revision-id-required'};
    const integrity=cleanText(input.integrity||'unknown',24).toLowerCase();
    const blocked=action==='restore-snapshot'&&integrity!=='verified';
    return{ok:true,plan:{id:cleanText(input.id||`recovery-${Date.now()}`,100),action,presetId,revisionId:revisionId||null,integrity,requestedBy:cleanText(input.requestedBy||'local-user',80),reason:cleanText(input.reason,500),createdAt:new Date().toISOString(),state:blocked?'blocked':'proposed',approvalRequired:true,approval:null,execution:null,blockReason:blocked?'restore-requires-verified-snapshot':null}};
  }
  function decide(plan,decision={}){
    if(!plan||!plan.ok&& !plan.id)return{ok:false,reason:'invalid-plan'};
    if(plan.state!=='proposed')return{ok:false,reason:'plan-not-pending'};
    const approved=decision.approved===true;
    return{ok:true,plan:{...plan,state:approved?'approved':'cancelled',approval:{approved,by:cleanText(decision.by||'local-user',80),at:new Date().toISOString(),note:cleanText(decision.note,300)}}};
  }
  function markExecuted(plan,details={}){
    if(!plan||plan.state!=='approved')return{ok:false,reason:'explicit-approval-required'};
    return{ok:true,plan:{...plan,state:'executed',execution:{at:new Date().toISOString(),by:cleanText(details.by||'local-user',80),reference:cleanText(details.reference,160)}}};
  }
  function appendAudit(ledger,entry,limit=200){
    const rows=Array.isArray(ledger)?ledger:[],max=Math.max(1,Math.min(1000,Number(limit)||200));
    const safe={id:cleanText(entry?.id||`audit-${Date.now()}`,100),at:new Date().toISOString(),event:cleanText(entry?.event,60),planId:cleanText(entry?.planId,100),presetId:cleanText(entry?.presetId,120),state:STATES.has(entry?.state)?entry.state:'blocked',actor:cleanText(entry?.actor||'local-user',80),detail:cleanText(entry?.detail,300)};
    if(!safe.event||!safe.planId)return{ok:false,reason:'event-and-plan-id-required',ledger:rows.slice(0,max)};
    return{ok:true,ledger:[safe,...rows].slice(0,max),entry:safe};
  }
  function planRetention(history=[],limit=20,metadata={},currentRevisionId=''){
    const rows=Array.isArray(history)?history:[],keep=Math.max(1,Math.min(500,Number(limit)||20));
    const protectedIds=new Set([currentRevisionId,...Object.entries(metadata||{}).filter(([,v])=>v&&v.bookmarked).map(([id])=>id)].filter(Boolean));
    const snapshots=rows.filter(x=>x&&x.snapshot),protectedRows=snapshots.filter(x=>protectedIds.has(x.revisionId));
    const eligible=snapshots.filter(x=>!protectedIds.has(x.revisionId)).sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));
    const slots=Math.max(0,keep-protectedRows.length),remove=eligible.slice(slots),retain=eligible.slice(0,slots);
    return{limit:keep,totalSnapshots:snapshots.length,protected:protectedRows.length,retained:protectedRows.length+retain.length,candidates:remove.map(x=>({revisionId:x.revisionId,createdAt:x.createdAt||null})),blocked:Math.max(0,protectedRows.length-keep),requiresApproval:true,appliesChanges:false};
  }
  function summarizeQueue(plans=[]){const rows=Array.isArray(plans)?plans:[];return{total:rows.length,pending:rows.filter(x=>x.state==='proposed').length,approved:rows.filter(x=>x.state==='approved').length,blocked:rows.filter(x=>x.state==='blocked').length,cancelled:rows.filter(x=>x.state==='cancelled').length,executed:rows.filter(x=>x.state==='executed').length};}
  function transitionWithAudit(plans=[],ledger=[],planId='',decision={},actor='local-user'){const rows=Array.isArray(plans)?plans:[],index=rows.findIndex(x=>x&&x.id===planId);if(index<0)return{ok:false,reason:'plan-not-found',plans:rows,ledger:Array.isArray(ledger)?ledger:[]};const result=decide(rows[index],{...decision,by:actor});if(!result.ok)return{...result,plans:rows,ledger:Array.isArray(ledger)?ledger:[]};const next=rows.slice();next[index]=result.plan;const audit=appendAudit(ledger,{event:result.plan.state==='approved'?'approval-granted':'approval-rejected',planId:result.plan.id,presetId:result.plan.presetId,state:result.plan.state,actor,detail:result.plan.approval?.note||''});if(!audit.ok)return{ok:false,reason:'audit-write-rejected',plans:rows,ledger:Array.isArray(ledger)?ledger:[]};return{ok:true,plans:next,ledger:audit.ledger,plan:result.plan,entry:audit.entry};}

  function validatePreflight(plan,context={}){
    const checks=[];const add=(code,status,detail)=>checks.push({code,status,detail:cleanText(detail,300)});
    if(!plan||!plan.id||!ACTIONS.has(plan.action)){add('plan-validity','blocked','Plan is missing or uses an unsupported action.');return{status:'blocked',ready:false,checks,planId:plan?.id||null,executionAllowed:false};}
    add('approval-state',plan.state==='approved'?'pass':'blocked',plan.state==='approved'?'Plan has an explicit approval record.':'Plan must be approved before preflight can pass.');
    const preset=context.preset||null;add('preset-exists',preset?'pass':'blocked',preset?'Target preset exists in the current local collection.':'Target preset was not found in the current local collection.');
    if(plan.action!=='prune-snapshots'){
      const history=Array.isArray(preset?.revision?.history)?preset.revision.history:[];
      const revision=history.find(x=>x&&x.revisionId===plan.revisionId)||null;
      add('revision-exists',revision?'pass':'blocked',revision?'Requested revision exists in recorded history.':'Requested revision is not present in recorded history.');
      const snapshot=revision?.snapshot||null;add('snapshot-available',snapshot?'pass':'blocked',snapshot?'Snapshot payload is present locally.':'Snapshot payload is missing or was not retained.');
      const integrity=cleanText(revision?.snapshotIntegrity||revision?.integrity||plan.integrity||'unknown',24).toLowerCase();
      add('snapshot-integrity',integrity==='verified'?'pass':'blocked',integrity==='verified'?'Snapshot integrity is marked verified.':`Snapshot integrity is ${integrity}; verified integrity is required.`);
      if(plan.action==='restore-snapshot'){
        const current=preset?.revision?.revisionId||'';add('target-difference',current!==plan.revisionId?'pass':'warning',current!==plan.revisionId?'Requested revision differs from current revision.':'Requested revision is already the current revision.');
      }
      if(plan.action==='import-revision'){
        const conflict=history.some(x=>x&&x.revisionId===plan.revisionId&&x.contentHash&&revision?.contentHash&&x.contentHash!==revision.contentHash);
        add('revision-conflict',conflict?'blocked':'pass',conflict?'Revision ID collision with different content was detected.':'No conflicting revision ID/content pair was detected.');
      }
    } else {
      const retention=context.retention||null;add('retention-preview',retention&&Array.isArray(retention.candidates)?'pass':'warning',retention?`${retention.candidates.length} candidate snapshot(s) identified; preview only.`:'No retention preview was supplied.');
      add('protected-snapshots',retention&&retention.blocked>0?'warning':'pass',retention&&retention.blocked>0?'Protected snapshots exceed the requested retention limit; preserve them.':'No protected-snapshot overflow reported.');
    }
    const blocked=checks.some(x=>x.status==='blocked'),warnings=checks.some(x=>x.status==='warning');
    return{format:'sync-grow-audio-recovery-preflight',version:1,planId:plan.id,presetId:plan.presetId,revisionId:plan.revisionId||null,checkedAt:new Date().toISOString(),status:blocked?'blocked':warnings?'review':'ready',ready:!blocked,checks,executionAllowed:false,limitations:['Preflight is a point-in-time metadata and snapshot check.','A ready result is not an execution command or a guarantee against later changes.','No restore, import, prune or deletion operation is performed.']};
  }

  function createExecutionTicket(plan,preflight,context={}){
    if(!plan||plan.state!=='approved'||!plan.approval?.approved)return{ok:false,reason:'explicit-approval-required'};
    if(!preflight||preflight.planId!==plan.id||preflight.ready!==true||preflight.executionAllowed!==false)return{ok:false,reason:'fresh-ready-preflight-required'};
    const contextVersion=cleanText(context.contextVersion||'',120);
    return{ok:true,ticket:{id:cleanText(context.id||`ticket-${Date.now()}`,100),planId:plan.id,presetId:plan.presetId,revisionId:plan.revisionId||null,action:plan.action,preflightAt:preflight.checkedAt||null,preflightDigest:requireDigest(preflight),contextVersion,createdAt:new Date().toISOString(),state:'prepared',confirmationRequired:true,executionPerformed:false,checkpoint:{required:true,status:'not-created',reference:null},events:[{event:'ticket-prepared',at:new Date().toISOString(),detail:'Guarded execution ticket prepared; no operation was run.'}]}};
  }
  function requireDigest(value){
    const stable={planId:value.planId,status:value.status,checks:(value.checks||[]).map(x=>({code:x.code,status:x.status,detail:x.detail}))};
    let hash=2166136261;for(const ch of JSON.stringify(stable)){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619);}return(hash>>>0).toString(16).padStart(8,'0');
  }
  function appendOperationEvent(ticket,event={},limit=100){
    if(!ticket||!ticket.id)return{ok:false,reason:'ticket-required'};
    const allowed=new Set(['checkpoint-recorded','preflight-revalidated','confirmation-requested','execution-blocked','execution-completed','execution-failed','rollback-recorded','ticket-cancelled']);
    if(!allowed.has(event.type))return{ok:false,reason:'unsupported-operation-event'};
    const row={type:event.type,at:new Date().toISOString(),actor:cleanText(event.actor||'local-user',80),detail:cleanText(event.detail,300),reference:cleanText(event.reference,160)||null};
    const max=Math.max(1,Math.min(500,Number(limit)||100));
    return{ok:true,ticket:{...ticket,events:[row,...(Array.isArray(ticket.events)?ticket.events:[])].slice(0,max)}};
  }
  function recordRollbackCheckpoint(ticket,checkpoint={}){
    if(!ticket||ticket.state!=='prepared')return{ok:false,reason:'prepared-ticket-required'};
    const reference=cleanText(checkpoint.reference,160),verified=checkpoint.verified===true;
    if(!reference||!verified)return{ok:false,reason:'verified-checkpoint-reference-required'};
    const next={...ticket,checkpoint:{required:true,status:'verified',reference,verifiedAt:new Date().toISOString()},state:'checkpointed'};
    const event=appendOperationEvent(next,{type:'checkpoint-recorded',reference,detail:'Verified rollback checkpoint metadata recorded; no data was changed.'});
    return event;
  }
  function revalidateExecutionTicket(ticket,plan,preflight,context={}){
    if(!ticket||!plan||ticket.planId!==plan.id)return{ok:false,reason:'ticket-plan-mismatch'};
    if(ticket.state!=='checkpointed'||ticket.checkpoint?.status!=='verified')return{ok:false,reason:'verified-checkpoint-required'};
    if(plan.state!=='approved'||!plan.approval?.approved)return{ok:false,reason:'approval-no-longer-valid'};
    if(!preflight||preflight.ready!==true||preflight.planId!==plan.id)return{ok:false,reason:'fresh-preflight-required'};
    if(ticket.contextVersion&&ticket.contextVersion!==cleanText(context.contextVersion||'',120))return{ok:false,reason:'context-changed-rebuild-ticket'};
    const digest=requireDigest(preflight),next={...ticket,latestPreflightAt:preflight.checkedAt||null,latestPreflightDigest:digest};
    return appendOperationEvent(next,{type:'preflight-revalidated',detail:'Approval, plan identity and current preflight rechecked. Execution remains disabled in this release.'});
  }
  function requestExecutionConfirmation(ticket,phrase){
    if(!ticket||ticket.state!=='checkpointed'||ticket.checkpoint?.status!=='verified')return{ok:false,reason:'verified-checkpoint-required'};
    if(cleanText(phrase,80)!=='CONFIRM RECOVERY')return{ok:false,reason:'exact-confirmation-phrase-required'};
    const result=appendOperationEvent(ticket,{type:'confirmation-requested',detail:'Explicit confirmation phrase accepted for a future execution adapter.'});
    return result.ok?{ok:true,ticket:{...result.ticket,confirmationAccepted:true,executionPerformed:false}}:result;
  }
  function buildReport(plans=[],ledger=[],retention=null){
    const safePlans=(Array.isArray(plans)?plans:[]).slice(-100).map(p=>({id:p.id,action:p.action,presetId:p.presetId,revisionId:p.revisionId||null,state:p.state,approvalRequired:true,approval:p.approval||null,execution:p.execution||null,blockReason:p.blockReason||null}));
    return{format:'sync-grow-audio-recovery-governance',version:1,generatedAt:new Date().toISOString(),plans:safePlans,audit:(Array.isArray(ledger)?ledger:[]).slice(0,200),retention:retention||null,summary:{plans:safePlans.length,pending:safePlans.filter(x=>x.state==='proposed').length,approved:safePlans.filter(x=>x.state==='approved').length,blocked:safePlans.filter(x=>x.state==='blocked').length,auditEntries:Array.isArray(ledger)?ledger.length:0},limitations:['Planning and approval metadata only; this report does not execute recovery actions.','Snapshot integrity must be independently verified before restore.','Retention candidates are previews and require a separate explicit operation.']};
  }
  const api={createPlan,decide,markExecuted,appendAudit,planRetention,summarizeQueue,transitionWithAudit,validatePreflight,createExecutionTicket,appendOperationEvent,recordRollbackCheckpoint,revalidateExecutionTicket,requestExecutionConfirmation,buildReport,ACTIONS:[...ACTIONS],STATES:[...STATES]};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.AudioPresetRecoveryGovernance=api;
})(typeof window!=='undefined'?window:globalThis);
