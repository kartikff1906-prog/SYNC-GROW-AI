'use strict';
const crypto=require('crypto');
const clamp=(v,min,max,d)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):d;
const clean=(v,n=240)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
function buildEditProposal(project,vision={}){
 const scenes=Array.isArray(project?.blueprint?.scenes)?project.blueprint.scenes:[];
 if(!scenes.length)throw new Error('Project scenes are required to build an edit proposal.');
 const visualById=new Map((Array.isArray(vision.scenes)?vision.scenes:[]).map(x=>[String(x.sceneId),x]));
 const proposalScenes=scenes.slice(0,16).map((scene,index)=>{
  const v=visualById.get(String(scene.id))||{},box=v.subjectBox||{};
  const confidence=clamp(v.confidence,0,1,0),duration=clamp(scene.durationSeconds,1,120,5);
  const subjectX=clamp(Number(box.x)+Number(box.width||.5)/2,0,1,.5);
  const subjectY=clamp(Number(box.y)+Number(box.height||.6)/2,0,1,.5);
  const shot=confidence>=.55?(subjectX<.36?'off-center-left':subjectX>.64?'off-center-right':'subject-led'):'balanced-wide';
  const motion=duration<3.5?'slow-zoom-in':index===0?'cinematic-push':subjectX<.38?'pan-left':subjectX>.62?'pan-right':'slow-zoom-in';
  const transition=index===0?'fade':duration<4?'dissolve':'wipeleft';
  const pacing=duration>=8?'consider-tightening':duration<=3?'hold-for-clarity':'balanced';
  const reasons=[];
  if(confidence<.55)reasons.push('Low subject-box confidence: retain a conservative framing.');
  else reasons.push(`Subject-led framing from sampled position (${subjectX.toFixed(2)}, ${subjectY.toFixed(2)}).`);
  if(duration>=8)reasons.push('Long scene: consider trimming only if narration remains clear.');
  return {sceneId:String(scene.id),title:clean(scene.onScreenText||scene.title||`Scene ${index+1}`,100),confidence,shot,motion,transition,pacing,subjectBox:confidence>=.25?{x:clamp(box.x,0,1,.25),y:clamp(box.y,0,1,.2),width:clamp(box.width,.05,1,.5),height:clamp(box.height,.05,1,.6)}:null,brollQuery:clean(scene.brollSearchQuery||scene.visualConcept,180),reason:reasons.join(' ')};
 });
 return {id:`edit-${crypto.randomUUID()}`,status:'pending-approval',createdAt:new Date().toISOString(),source:'ai-vision-sampled-frame-plus-local-edit-heuristics',sceneCount:proposalScenes.length,scenes:proposalScenes,summary:`Prepared ${proposalScenes.length} scene decisions. Review and approve before any project settings are changed.`,limitations:['This is an edit-decision proposal, not continuous object tracking.','Subject positions come from one sampled frame per scene and may miss movement within a scene.','Pacing, camera motion and transition choices are local heuristics, not guaranteed aesthetic judgments.','No footage is replaced or rendered by creating this proposal.']};
}
function applyApprovedProposal(project,proposal){
 if(!proposal||proposal.status!=='pending-approval')throw new Error('A pending edit proposal is required.');
 const known=new Set((project?.blueprint?.scenes||[]).map(x=>String(x.id)));
 const settings=project.editSettings=project.editSettings&&typeof project.editSettings==='object'?project.editSettings:{};
 settings.sceneSettings=settings.sceneSettings&&typeof settings.sceneSettings==='object'?settings.sceneSettings:{};
 let applied=0;
 for(const item of (proposal.scenes||[]).slice(0,16)){
  if(!known.has(String(item.sceneId)))continue;
  const old=settings.sceneSettings[item.sceneId]||{};const next={...old};
  if(item.subjectBox&&item.confidence>=.25)next.smartCrop={enabled:true,subjectBox:item.subjectBox,confidence:item.confidence,source:'director-edit-proposal'};
  next.motionGraphics={...(old.motionGraphics||{}),motion:item.motion};
  next.transition=['fade','dissolve','cut'].includes(item.transition)?item.transition:old.transition||'fade';
  next.directorShot={shot:item.shot,pacing:item.pacing,reason:item.reason};
  settings.sceneSettings[item.sceneId]=next;applied++;
 }
 if(!applied)throw new Error('No valid scene decisions were available to apply.');
 proposal.status='approved-and-applied';proposal.appliedAt=new Date().toISOString();proposal.appliedScenes=applied;
 project.directorEditProposal=proposal;project.updatedAt=new Date().toISOString();
 project.history=Array.isArray(project.history)?project.history:[];
 project.history.push({at:project.updatedAt,action:'director-edit-proposal-approved',detail:`Applied ${applied} scene edit decisions after user approval.`});
 return {applied,proposal};
}
module.exports={buildEditProposal,applyApprovedProposal};
