const crypto = require('crypto');
const TYPES = new Set(['reminder','performance_review','research_review','growth_checkin']);
const CADENCES = new Set(['once','daily','weekly','monthly']);
function ensure(db) {
  if (!db.scheduledOperations || typeof db.scheduledOperations !== 'object') db.scheduledOperations = { items: [], events: [] };
  if (!Array.isArray(db.scheduledOperations.items)) db.scheduledOperations.items = [];
  if (!Array.isArray(db.scheduledOperations.events)) db.scheduledOperations.events = [];
  return db.scheduledOperations;
}
function clean(v,n=240){ return typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n) : ''; }
function nextDate(date,cadence){ const d=new Date(date); if(cadence==='daily')d.setDate(d.getDate()+1); else if(cadence==='weekly')d.setDate(d.getDate()+7); else if(cadence==='monthly')d.setMonth(d.getMonth()+1); else return null; return d.toISOString(); }
function create(db,input,now=new Date()) {
  const s=ensure(db); if(!input||typeof input!=='object')return {ok:false,error:'Invalid scheduled operation.'};
  const title=clean(input.title,120), details=clean(input.details,600), type=TYPES.has(input.type)?input.type:'reminder', cadence=CADENCES.has(input.cadence)?input.cadence:'once';
  const when=new Date(input.dueAt); if(!title)return {ok:false,error:'A title is required.'}; if(!Number.isFinite(when.getTime())||when<=now)return {ok:false,error:'Choose a valid future date and time.'};
  if(s.items.length>=300)return {ok:false,error:'Schedule limit reached (300).'};
  const item={id:crypto.randomUUID(),title,details,type,cadence,dueAt:when.toISOString(),nextDueAt:when.toISOString(),status:'active',createdAt:now.toISOString(),lastCompletedAt:null,completedCount:0,requiresHumanAction:true,execution:'reminder_only'};
  s.items.unshift(item); event(s,'created',item.id,`Created ${type} · ${cadence}` ,now); return {ok:true,item};
}
function event(s,kind,id,note,now=new Date()){s.events.unshift({id:crypto.randomUUID(),kind,itemId:id,note:clean(note,300),at:now.toISOString()});s.events=s.events.slice(0,500);}
function list(db,now=new Date()) { const s=ensure(db); const t=now.getTime(); return {items:s.items.map(x=>({...x,dueState:x.status==='active'&&new Date(x.nextDueAt).getTime()<=t?'due':x.status})),events:s.events.slice(0,30),summary:{total:s.items.length,active:s.items.filter(x=>x.status==='active').length,due:s.items.filter(x=>x.status==='active'&&new Date(x.nextDueAt).getTime()<=t).length,completed:s.items.filter(x=>x.status==='completed').length}}; }
function complete(db,id,now=new Date()){const s=ensure(db),x=s.items.find(i=>i.id===id);if(!x)return {ok:false,error:'Scheduled item not found.'};if(x.status!=='active')return {ok:false,error:'Only active items can be completed.'};x.lastCompletedAt=now.toISOString();x.completedCount++;if(x.cadence==='once'){x.status='completed';x.nextDueAt=null;}else{x.nextDueAt=nextDate(x.nextDueAt,x.cadence);if(!x.nextDueAt)x.status='completed';}event(s,'completed',id,x.status==='completed'?'One-time reminder completed':`Completed; next due ${x.nextDueAt}`,now);return {ok:true,item:x};}
function snooze(db,id,minutes=60,now=new Date()){const s=ensure(db),x=s.items.find(i=>i.id===id);if(!x||x.status!=='active')return {ok:false,error:'Active scheduled item not found.'};const m=Math.max(5,Math.min(10080,Number(minutes)||60));x.nextDueAt=new Date(now.getTime()+m*60000).toISOString();event(s,'snoozed',id,`Snoozed ${m} minutes`,now);return {ok:true,item:x};}
function cancel(db,id,now=new Date()){const s=ensure(db),x=s.items.find(i=>i.id===id);if(!x||x.status!=='active')return {ok:false,error:'Active scheduled item not found.'};x.status='cancelled';event(s,'cancelled',id,'Cancelled by user',now);return {ok:true,item:x};}
// Claim due reminders exactly once per due timestamp. This only emits a notification;
// it never runs agents or performs external actions.
function claimDueNotifications(db,now=new Date()) {
  const s=ensure(db), t=now.getTime(), claimed=[];
  for(const x of s.items){
    if(x.status!=='active'||!x.nextDueAt)continue;
    const due=new Date(x.nextDueAt); if(!Number.isFinite(due.getTime())||due.getTime()>t)continue;
    const key=due.toISOString(); if(x.notificationSentFor===key)continue;
    x.notificationSentFor=key; x.lastNotifiedAt=now.toISOString();
    x.notificationStatus=(t-due.getTime())>24*60*60*1000?'missed':'notified';
    claimed.push({id:x.id,title:x.title,details:x.details,type:x.type,dueAt:key,missed:x.notificationStatus==='missed'});
    event(s,x.notificationStatus==='missed'?'missed_notification':'notification_sent',x.id,x.notificationStatus==='missed'?'Overdue reminder notification claimed':'Due reminder notification claimed',now);
  }
  return claimed;
}
module.exports={ensure,create,list,complete,snooze,cancel,claimDueNotifications};
