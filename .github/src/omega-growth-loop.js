'use strict';
const crypto = require('crypto');
const STAGES = [
  {id:'research',label:'Research',needsNote:true},
  {id:'strategy',label:'Strategy',needsNote:true},
  {id:'creation',label:'Content creation',needsNote:true},
  {id:'qa',label:'Quality & fact-check',needsNote:true},
  {id:'approval',label:'Human approval',needsApproval:true},
  {id:'publish_ready',label:'Publishing hand-off',needsApproval:true},
  {id:'analytics',label:'Analytics review',needsNote:true},
  {id:'learning',label:'Learning & memory',needsNote:true}
];
const clean=(v,n=2000)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
function ensure(db){db.omega=db.omega||{};if(!Array.isArray(db.omega.growthRuns))db.omega.growthRuns=[];return db.omega.growthRuns;}
function create(db,input={}){const runs=ensure(db);const topic=clean(input.topic,240);if(!topic)throw new Error('Enter a growth-loop topic.');const run={id:crypto.randomUUID(),topic,platform:clean(input.platform,50)||'Not specified',objective:clean(input.objective,240)||'Improve useful audience engagement',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),status:'in_progress',currentStage:'research',stages:STAGES.map((s,i)=>({id:s.id,label:s.label,status:i===0?'in_progress':'locked',note:'',updatedAt:null})),audit:[{at:new Date().toISOString(),event:'run_created',detail:'Created a human-supervised growth loop.'}],publishing:{automatic:false,externalActionPerformed:false,approvalRequired:true}};runs.unshift(run);db.omega.growthRuns=runs.slice(0,100);return run;}
function get(db,id){return ensure(db).find(x=>x.id===id);}
function updateStage(db,input={}){const run=get(db,input.id);if(!run)throw new Error('Growth run not found.');if(run.status!=='in_progress')throw new Error('This growth run is not active.');const idx=STAGES.findIndex(s=>s.id===run.currentStage);const spec=STAGES[idx];const stage=run.stages[idx];if(spec.needsApproval&&!input.approved)throw new Error('Explicit human approval is required for this stage.');const note=clean(input.note,2000);if(spec.needsNote&&!note)throw new Error('Add a short evidence or outcome note before completing this stage.');stage.status=spec.needsApproval?'approved':'completed';stage.note=note||'Explicit human approval recorded.';stage.updatedAt=new Date().toISOString();run.audit.unshift({at:stage.updatedAt,event:spec.needsApproval?'human_approval':'stage_completed',detail:`${spec.label}: ${stage.note}`});if(idx===STAGES.length-1){run.status='completed';run.currentStage='completed';}else{run.currentStage=STAGES[idx+1].id;run.stages[idx+1].status='in_progress';}run.updatedAt=new Date().toISOString();return run;}
function list(db){return ensure(db).slice(0,30);}
module.exports={STAGES,ensure,create,updateStage,list};
