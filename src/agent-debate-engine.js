// OMEGA X: live Central Brain debate orchestration. Additive; never publishes or performs external actions.
const crypto = require('node:crypto');
const REVIEWERS = Object.freeze([
  { id:'analyst', label:'Evidence & Strategy Analyst', focus:'Evaluate objective fit, evidence quality, feasibility, trade-offs and measurable success criteria.' },
  { id:'factcheck', label:'Fact Checking Reviewer', focus:'Challenge factual assumptions, identify unsupported claims, missing sources and verification steps.' },
  { id:'audience', label:'Audience Reviewer', focus:'Evaluate documented audience needs, clarity, likely usefulness and sample limitations. Do not infer sensitive traits.' }
]);
function clean(value, max=2000) { return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,max); }
function prepare(input={}) {
  const claim=clean(input.claim,1200);
  if(!claim) throw new Error('Decision question is required.');
  const evidence=(Array.isArray(input.evidence)?input.evidence:[]) .slice(0,8).map((e,i)=>({id:i+1,label:clean(e.label,100)||`Evidence ${i+1}`,detail:clean(e.detail,250),source:clean(e.source,300),quality:['verified','user_supplied','hypothesis'].includes(e.quality)?e.quality:'hypothesis'})).filter(e=>e.detail);
  return {id:crypto.randomUUID(),createdAt:new Date().toISOString(),mode:'live_central_brain',question:claim,evidence,reviewers:REVIEWERS.map(x=>({id:x.id,label:x.label,focus:x.focus})),status:'running'};
}
async function run(input,{runPerspective,shouldStop=()=>false,onProgress=()=>{}}={}) {
  if(typeof runPerspective!=='function') throw new Error('Live agent reasoning provider is unavailable.');
  const result=prepare(input);
  const evidenceText=result.evidence.map(e=>`[${e.quality.toUpperCase()}] ${e.label}: ${e.detail}${e.source?` (source: ${e.source})`:''}`).join('\n')||'No evidence supplied.';
  const perspectives=[];
  for(const reviewer of REVIEWERS){
    if(shouldStop()) throw new Error('Emergency Stop activated. Debate halted before the next agent.');
    onProgress({stage:'review',agent:reviewer.id});
    const text=await runPerspective({agentId:reviewer.id,task:`Review this decision independently. Your specific review focus: ${reviewer.focus}\n\nDECISION QUESTION:\n${result.question}\n\nSUPPLIED EVIDENCE (treat labels as user-provided; do not upgrade their reliability):\n${evidenceText}\n\nReturn concise sections: Position; Supporting evidence (cite evidence IDs or say none); Risks / counterarguments; Missing information; Recommended test or verification. Clearly distinguish facts, assumptions and hypotheses. Do not invent metrics, citations or external research.`});
    if(shouldStop()) throw new Error('Emergency Stop activated. Debate halted after reviewer response.');
    perspectives.push({agentId:reviewer.id,agent:reviewer.label,output:clean(text,7000),completedAt:new Date().toISOString()});
  }
  onProgress({stage:'synthesis',agent:'analyst'});
  const synthesis=await runPerspective({agentId:'analyst',task:`You are the Central Brain synthesis lead. Reconcile the independent reviewer reports below. Do not simply average them. Identify genuine agreement and unresolved disagreement.\n\nDECISION QUESTION:\n${result.question}\n\nEVIDENCE:\n${evidenceText}\n\nREVIEWER REPORTS:\n${perspectives.map(p=>`### ${p.agent}\n${p.output.slice(0,800)}`).join('\n\n')}\n\nReturn these exact headings: Consensus; Minority opinion / unresolved disagreement; Evidence gaps; Decision (Proceed / Run bounded test / Gather evidence / Do not proceed); Next actions (numbered); Human approval required. Never claim statistical confidence or certainty. Recommend reversible tests where evidence is weak.`});
  if(shouldStop()) throw new Error('Emergency Stop activated before consensus could be saved.');
  result.perspectives=perspectives; result.synthesis=clean(synthesis,9000); result.status='completed'; result.completedAt=new Date().toISOString();
  result.audit={reviewerCount:perspectives.length,synthesisAgent:'analyst',evidenceCount:result.evidence.length,externalActionsTaken:false,publishingPerformed:false,confidenceScore:null,confidenceNote:'No numerical confidence score is generated; reviewer agreement is qualitative.'};
  return result;
}
module.exports={REVIEWERS,prepare,run};
