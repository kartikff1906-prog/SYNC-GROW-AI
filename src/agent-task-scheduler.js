const crypto = require('crypto');
const ALLOWED_AGENTS = new Set(['research','analyst','script','video','seo','performance','competitor','audience','topics','hooks','factcheck','creative','voice','community','qa','selfimprove']);
const CADENCES = new Set(['once','daily','weekly','monthly']);
function ensure(db) {
  if (!db.agentTaskScheduler || typeof db.agentTaskScheduler !== 'object') db.agentTaskScheduler = { schedules: [], queue: [], events: [] };
  for (const key of ['schedules','queue','events']) if (!Array.isArray(db.agentTaskScheduler[key])) db.agentTaskScheduler[key] = [];
  return db.agentTaskScheduler;
}
function clean(value, max=6000) { return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max) : ''; }
function nextDate(date,cadence) { const d=new Date(date); if(cadence==='daily')d.setDate(d.getDate()+1); else if(cadence==='weekly')d.setDate(d.getDate()+7); else if(cadence==='monthly')d.setMonth(d.getMonth()+1); else return null; return d.toISOString(); }
function addEvent(store,type,id,detail,now) { store.events.unshift({id:crypto.randomUUID(),type,itemId:id,detail:clean(detail,300),at:now.toISOString()}); store.events=store.events.slice(0,500); }
function create(db,input,now=new Date()) {
  const s=ensure(db), agentId=clean(input?.agentId,40), title=clean(input?.title,120), task=clean(input?.task,6000), due=new Date(input?.dueAt), cadence=CADENCES.has(input?.cadence)?input.cadence:'once';
  if(!ALLOWED_AGENTS.has(agentId)) return {ok:false,error:'Choose a supported specialist agent.'};
  if(!title||!task) return {ok:false,error:'A title and task instructions are required.'};
  if(!Number.isFinite(due.getTime())||due<=now) return {ok:false,error:'Choose a valid future date and time.'};
  if(s.schedules.length>=200) return {ok:false,error:'Agent schedule limit reached (200).'};
  const item={id:crypto.randomUUID(),agentId,title,task,dueAt:due.toISOString(),nextDueAt:due.toISOString(),cadence,status:'active',createdAt:now.toISOString(),lastQueuedAt:null,requiresApproval:true,execution:'private_agent_task_only'};
  s.schedules.unshift(item); addEvent(s,'schedule_created',item.id,`Scheduled ${agentId} · ${cadence}`,now); return {ok:true,item};
}
function queueDue(db,now=new Date()) {
  const s=ensure(db), queued=[];
  for(const item of s.schedules){
    if(item.status!=='active'||!item.nextDueAt) continue;
    const due=new Date(item.nextDueAt); if(!Number.isFinite(due.getTime())||due>now) continue;
    const dueKey=due.toISOString();
    if(item.lastQueuedAt===dueKey) continue;
    const job={id:crypto.randomUUID(),scheduleId:item.id,agentId:item.agentId,title:item.title,task:item.task,dueAt:dueKey,status:'pending_approval',createdAt:now.toISOString(),approvedAt:null,startedAt:null,finishedAt:null,resultSummary:'',error:''};
    s.queue.unshift(job); item.lastQueuedAt=dueKey; queued.push(job);
    if(item.cadence==='once'){item.status='queued';item.nextDueAt=null;} else { let next=nextDate(item.nextDueAt,item.cadence), guard=0; while(next&&new Date(next)<=now&&guard++<240) next=nextDate(next,item.cadence); item.nextDueAt=next; }
    addEvent(s,'job_queued',job.id,`Due task moved to approval queue for ${item.agentId}`,now);
  }
  return queued;
}
function list(db,now=new Date()) {
  const s=ensure(db); return {schedules:s.schedules.map(x=>({...x,dueState:x.status==='active'&&new Date(x.nextDueAt)<=now?'due':x.status})),queue:s.queue.slice(0,100),events:s.events.slice(0,40),summary:{active:s.schedules.filter(x=>x.status==='active').length,pending:s.queue.filter(x=>x.status==='pending_approval').length,approved:s.queue.filter(x=>x.status==='approved').length,running:s.queue.filter(x=>x.status==='running').length,failed:s.queue.filter(x=>x.status==='failed').length,completed:s.queue.filter(x=>x.status==='completed').length}};
}
function approve(db,id,approved,now=new Date()) {
  const s=ensure(db), job=s.queue.find(x=>x.id===id); if(!job)return {ok:false,error:'Scheduled agent task not found.'};
  if(job.status!=='pending_approval')return {ok:false,error:'Only pending tasks can be reviewed.'};
  job.status=approved?'approved':'rejected'; job.approvedAt=now.toISOString(); addEvent(s,approved?'job_approved':'job_rejected',id,approved?'User approved private agent execution':'User rejected scheduled task',now); return {ok:true,job};
}
function start(db,id,now=new Date()) {
  const s=ensure(db), job=s.queue.find(x=>x.id===id); if(!job)return {ok:false,error:'Scheduled agent task not found.'};
  if(job.status!=='approved')return {ok:false,error:'Task must be explicitly approved before execution.'};
  job.status='running'; job.startedAt=now.toISOString(); addEvent(s,'job_started',id,'Approved private agent task started',now); return {ok:true,job};
}
function finish(db,id,result,now=new Date()) {
  const s=ensure(db), job=s.queue.find(x=>x.id===id); if(!job||job.status!=='running')return {ok:false,error:'Running scheduled task not found.'};
  if(result?.ok){job.status='completed';job.resultSummary=clean(result.text,1800);job.error='';}else{job.status='failed';job.error=clean(result?.error||'Agent task failed.',500);}
  job.finishedAt=now.toISOString(); addEvent(s,job.status==='completed'?'job_completed':'job_failed',id,job.status==='completed'?'Private agent task completed':job.error,now); return {ok:true,job};
}
function cancel(db,id,now=new Date()) { const s=ensure(db), item=s.schedules.find(x=>x.id===id); if(!item||item.status!=='active')return {ok:false,error:'Active schedule not found.'};item.status='cancelled';addEvent(s,'schedule_cancelled',id,'Schedule cancelled by user',now);return {ok:true,item}; }
module.exports={ensure,create,queueDue,list,approve,start,finish,cancel,ALLOWED_AGENTS};
