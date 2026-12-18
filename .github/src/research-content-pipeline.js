'use strict';
const crypto=require('crypto');
const AGENT_STAGES=[
 {id:'research',agentId:'research',label:'Research synthesis'},
 {id:'audience',agentId:'audience',label:'Audience fit'},
 {id:'script',agentId:'script',label:'Script writing'},
 {id:'factcheck',agentId:'factcheck',label:'Fact-check review'},
 {id:'creative',agentId:'creative',label:'Creative production brief'},
 {id:'qa',agentId:'qa',label:'Editorial QA'}
];
function ensure(db){if(!db.researchContentPipelines||typeof db.researchContentPipelines!=='object')db.researchContentPipelines={items:[],events:[]};for(const k of ['items','events'])if(!Array.isArray(db.researchContentPipelines[k]))db.researchContentPipelines[k]=[];return db.researchContentPipelines;}
function clean(v,n=4000){return typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';}
function create(db,input={}){const s=ensure(db),topic=clean(input.topic,300);if(!topic)return {ok:false,error:'Enter a research topic.'};const item={id:crypto.randomUUID(),topic,platform:clean(input.platform,60)||'Instagram Reel',language:clean(input.language,40)||'Hinglish',audience:clean(input.audience,300)||'Beginner creators in India',researchInput:clean(input.research,6000),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),status:'queued',currentStage:null,stages:AGENT_STAGES.map(x=>({...x,status:'pending',output:'',completedAt:null})),packageId:null,approvalRequired:true,externalActionsPerformed:false};s.items.unshift(item);s.items=s.items.slice(0,100);s.events.unshift({at:item.createdAt,pipelineId:item.id,event:'created',detail:'Research-to-content pipeline created; publishing remains disabled.'});return {ok:true,item};}
function start(db,id){const s=ensure(db),p=s.items.find(x=>x.id===id);if(!p)return {ok:false,error:'Pipeline not found.'};if(!['queued','failed'].includes(p.status))return {ok:false,error:'Pipeline is not ready to run.'};p.status='running';p.currentStage='research';p.updatedAt=new Date().toISOString();return {ok:true,item:p};}
function stage(db,id,stageId,output,status='completed'){const p=ensure(db).items.find(x=>x.id===id);if(!p)return {ok:false,error:'Pipeline not found.'};const st=p.stages.find(x=>x.id===stageId);if(!st)return {ok:false,error:'Unknown pipeline stage.'};st.output=clean(output,12000);st.status=status;st.completedAt=new Date().toISOString();p.currentStage=stageId;p.updatedAt=new Date().toISOString();return {ok:true,item:p};}
function finish(db,id,result={}){const p=ensure(db).items.find(x=>x.id===id);if(!p)return {ok:false,error:'Pipeline not found.'};p.status=result.ok?'awaiting_human_review':'failed';p.packageId=result.packageId||null;p.error=result.error?clean(result.error,1000):null;p.updatedAt=new Date().toISOString();ensure(db).events.unshift({at:p.updatedAt,pipelineId:id,event:p.status,detail:result.ok?'Content package created; manual review and approval required.':p.error});return {ok:true,item:p};}
function selectEvidence(db,topic,limit=8){
 const items=Array.isArray(db?.researchEvidence?.items)?db.researchEvidence.items:[];
 const terms=clean(topic,300).toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);
 return items.map(item=>{const hay=`${item.title||''} ${item.snippet||''} ${item.source||''}`.toLowerCase();const score=terms.reduce((n,t)=>n+(hay.includes(t)?1:0),0);return {item,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,limit).map(({item})=>({id:item.id,title:clean(item.title,500),url:clean(item.url,1000),source:clean(item.source,160),publishedAt:clean(item.publishedAt,50),retrievedAt:clean(item.retrievedAt,50),snippet:clean(item.snippet,900),verificationStatus:item.verificationStatus||'unverified',reviewStatus:item.reviewStatus||'not_reviewed'}));
}
function evidenceContext(items=[]){return items.length?items.map((x,i)=>`[SOURCE ${i+1} | ID ${x.id}] ${x.title} | Publisher: ${x.source||'unknown'} | Published: ${x.publishedAt||'unknown'} | URL: ${x.url||'unavailable'} | Status: ${x.verificationStatus}; review: ${x.reviewStatus}. Summary: ${x.snippet||'No feed summary.'}`).join('\n'):'No matching saved source leads were found. Do not invent citations.';}
function list(db){const s=ensure(db);return {items:s.items.slice(0,50),events:s.events.slice(0,100),summary:{total:s.items.length,awaitingReview:s.items.filter(x=>x.status==='awaiting_human_review').length,running:s.items.filter(x=>x.status==='running').length,failed:s.items.filter(x=>x.status==='failed').length}};}
module.exports={AGENT_STAGES,ensure,create,start,stage,finish,list,selectEvidence,evidenceContext};
