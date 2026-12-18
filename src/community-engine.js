'use strict';
const crypto = require('node:crypto');
const now = () => new Date().toISOString();
function ensure(db){db.communityOps=db.communityOps&&typeof db.communityOps==='object'?db.communityOps:{};const s=db.communityOps;s.version=2;s.drafts=Array.isArray(s.drafts)?s.drafts:[];s.events=Array.isArray(s.events)?s.events:[];s.rules=Array.isArray(s.rules)?s.rules:defaultRules();s.lastReview=s.lastReview||null;return s;}
function defaultRules(){return [
 {id:'high-risk-hold',name:'Hold high-risk comments',kind:'risk',value:'high',action:'manual_review',enabled:true},
 {id:'spam-hold',name:'Hold suspected spam',kind:'intent',value:'spam',action:'manual_review',enabled:true},
 {id:'negative-priority',name:'Prioritize criticism for human review',kind:'sentiment',value:'negative',action:'priority_review',enabled:true}
];}
function classifyPriority(review={}){if(review.risk==='high')return 'urgent';if(review.intent==='question'||review.sentiment==='negative')return 'priority';if(review.intent==='spam')return 'low';return 'normal';}
function enrich(posts=[]){
  return posts.map(p=>({
    ...p,
    comments:(p.comments||[]).map(c=>{
      const r=c.review||{};
      const priority=classifyPriority(r);
      const hold=r.risk==='high'||r.intent==='spam'||r.needsHuman===true;
      const reason=r.risk==='high'?'High-risk language requires human review.':r.intent==='spam'?'Potential spam should not receive an automated reply.':r.sentiment==='negative'?'Negative feedback is prioritized for a thoughtful human response.':'Suggested response is a draft only.';
      return {...c,community:{priority,queueStatus:hold?'needs_review':'draft_ready',requiresHuman:hold,reason}};
    })
  }));
}
function recordReview(db,posts){const s=ensure(db),flat=posts.flatMap(p=>p.comments||[]);s.lastReview={at:now(),posts:posts.length,comments:flat.length,urgent:flat.filter(c=>c.community?.priority==='urgent').length,priority:flat.filter(c=>c.community?.priority==='priority').length,needsReview:flat.filter(c=>c.community?.requiresHuman).length};s.events.unshift({id:crypto.randomUUID(),at:s.lastReview.at,type:'review_completed',...s.lastReview});s.events=s.events.slice(0,200);return s.lastReview;}
function saveDraft(db,payload={}){const s=ensure(db),commentId=String(payload.commentId||'').trim(),message=String(payload.message||'').trim();if(!commentId||!message)return {ok:false,error:'Comment ID and reply draft are required.'};if(message.length>1000)return {ok:false,error:'Reply draft exceeds 1000 characters.'};const prior=s.drafts.find(x=>x.commentId===commentId&&x.status!=='sent');const item={id:prior?.id||crypto.randomUUID(),commentId,message:message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,''),status:'draft',updatedAt:now(),createdAt:prior?.createdAt||now(),approvedAt:null,sentAt:null};if(prior)Object.assign(prior,item);else s.drafts.unshift(item);s.events.unshift({id:crypto.randomUUID(),at:now(),type:'draft_saved',commentId});s.events=s.events.slice(0,200);return {ok:true,item};}
function markSent(db,commentId,providerReplyId){const s=ensure(db),id=String(commentId);const item=s.drafts.find(x=>x.commentId===id&&x.status!=='sent');if(item){item.status='sent';item.sentAt=now();item.providerReplyId=providerReplyId||null;}s.events.unshift({id:crypto.randomUUID(),at:now(),type:'reply_sent',commentId:id});s.events=s.events.slice(0,200);return item||null;}
function summary(db){const s=ensure(db);return {version:s.version,lastReview:s.lastReview,drafts:s.drafts.length,pending:s.drafts.filter(x=>x.status==='draft').length,sent:s.drafts.filter(x=>x.status==='sent').length,rules:s.rules.filter(x=>x.enabled).length,recentEvents:s.events.slice(0,20)};}
module.exports={ensure,defaultRules,enrich,recordReview,saveDraft,markSent,summary,classifyPriority};
