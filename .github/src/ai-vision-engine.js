'use strict';
const fs=require('fs');
const path=require('path');
const {spawn}=require('child_process');
const clamp=(v,a,b,d)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Number(v))):d;
const clean=(v,n=300)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
function run(command,args){
 return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{windowsHide:true});let stderr='';
  child.stderr.on('data',d=>stderr=(stderr+d.toString()).slice(-3000));
  child.on('error',reject);child.on('close',code=>code===0?resolve():reject(new Error(stderr||`Frame extraction failed (${code}).`)));
 });
}
function parseJson(content){
 let raw=String(content||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 const start=raw.indexOf('{'),end=raw.lastIndexOf('}');
 if(start<0||end<start)throw new Error('AI vision returned invalid JSON.');
 return JSON.parse(raw.slice(start,end+1));
}
function normalizeScene(x,scene,index){
 const box=x?.subject_box&&typeof x.subject_box==='object'?x.subject_box:{};
 const crop={x:clamp(box.x,0,1,0.25),y:clamp(box.y,0,1,0.2),width:clamp(box.width,0.05,1,0.5),height:clamp(box.height,0.05,1,0.6)};
 crop.x=Math.min(crop.x,1-crop.width);crop.y=Math.min(crop.y,1-crop.height);
 return {
  sceneId:scene.id,title:clean(scene.onScreenText||scene.title||`Scene ${index+1}`,100),
  visualSummary:clean(x?.visual_summary,500),visibleSubjects:Array.isArray(x?.visible_subjects)?x.visible_subjects.map(v=>clean(v,100)).slice(0,8):[],
  action:clean(x?.visible_action,240),setting:clean(x?.setting,180),composition:clean(x?.composition,300),
  subjectBox:crop,subjectPosition:['left','center','right','unknown'].includes(x?.subject_position)?x.subject_position:'unknown',
  cropRecommendations:Array.isArray(x?.crop_recommendations)?x.crop_recommendations.map(v=>clean(v,220)).slice(0,5):[],
  visualContinuity:clean(x?.continuity_notes,260),thumbnailScore:clamp(x?.thumbnail_score,0,100,50),
  thumbnailReason:clean(x?.thumbnail_reason,260),confidence:clamp(x?.confidence,0,1,0.5),
  uncertainty:clean(x?.uncertainty,260)
 };
}
async function analyzeProject(project,{ffmpegPath,apiKey,model='gpt-4o-mini',workDir}={}){
 if(!apiKey)throw new Error('Add an OpenAI API key in Settings to enable AI Vision review.');
 if(!project||!Array.isArray(project.blueprint?.scenes)||!project.blueprint.scenes.length)throw new Error('A project with scenes is required.');
 if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is unavailable for AI Vision frame extraction.');
 const root=workDir||path.join(require('os').tmpdir(),`omega-ai-vision-${Date.now()}`);
 fs.mkdirSync(root,{recursive:true});
 const scenes=project.blueprint.scenes.slice(0,16),frames=[];
 try{
  for(let i=0;i<scenes.length;i++){
   const scene=scenes[i],block=project.timeline?.sceneBlocks?.find(x=>x.sceneId===scene.id)||{};
   const asset=project.assets?.find(x=>x.id===block.brollAssetId||x.sceneId===scene.id&&x.kind==='video'&&x.status==='downloaded');
   const input=asset?.path||block.brollPath||'';
   if(!input||!fs.existsSync(input)){frames.push({scene,frame:null});continue;}
   const output=path.join(root,`scene-${i}.jpg`);
   await run(ffmpegPath,['-y','-hide_banner','-loglevel','error','-ss',String(Math.max(0,(Number(scene.durationSeconds)||5)*.5)),'-i',input,'-frames:v','1','-vf','scale=768:768:force_original_aspect_ratio=decrease','-q:v','5',output]);
   if(fs.existsSync(output)&&fs.statSync(output).size>500)frames.push({scene,frame:output});else frames.push({scene,frame:null});
  }
  const valid=frames.filter(x=>x.frame);
  if(!valid.length)throw new Error('No downloaded scene footage is available. Add B-roll before running AI Vision review.');
  const content=[{type:'text',text:`Analyze these sampled frames from one video project. Frames are in scene order and each is labeled. Return ONLY valid JSON with top-level keys: project_summary (string), overall_visual_consistency (0-100), continuity_issues (array of strings), thumbnail_winner_scene_id (string, must be one of supplied scene IDs), thumbnail_reason (string), scenes (array). Each scenes item: scene_id, visual_summary, visible_subjects (array), visible_action, setting, composition, subject_box ({x,y,width,height} normalized 0..1 around the main visible subject; if no clear subject use centered broad box), subject_position (left|center|right|unknown), crop_recommendations (array), continuity_notes, thumbnail_score (0..100), thumbnail_reason, confidence (0..1), uncertainty. Do not infer identity, sensitive traits, exact location, or events not clearly visible. Distinguish visible facts from uncertainty. These are single sampled frames, not full temporal understanding. Scene list: ${valid.map(x=>({scene_id:x.scene.id,title:clean(x.scene.onScreenText||x.scene.title||'',80)})).map(x=>JSON.stringify(x)).join('; ')}` }];
  for(const item of valid){content.push({type:'text',text:`Frame for scene_id=${item.scene.id}`});content.push({type:'image_url',image_url:{url:`data:image/jpeg;base64,${fs.readFileSync(item.frame).toString('base64')}`,detail:'low'}});}
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model,response_format:{type:'json_object'},temperature:0.2,messages:[{role:'system',content:'You are a careful visual editor. Analyze only what is visible in the provided images. Never invent unseen action or claim full-video understanding from sampled frames.'},{role:'user',content}]}),signal:AbortSignal.timeout(120000)});
  const data=await response.json();if(!response.ok)throw new Error(data.error?.message||`AI Vision request failed (${response.status})`);
  const parsed=parseJson(data.choices?.[0]?.message?.content);
  const sceneMap=new Map(scenes.map((x,i)=>[String(x.id),i]));
  const normalized=(Array.isArray(parsed.scenes)?parsed.scenes:[]).map(x=>{const index=sceneMap.get(String(x.scene_id));return index===undefined?null:normalizeScene(x,scenes[index],index)}).filter(Boolean);
  const winner=String(parsed.thumbnail_winner_scene_id||'');
  return {engine:'openai-vision-sampled-frames',model,framesAnalyzed:valid.length,scenesAnalyzed:normalized.length,projectSummary:clean(parsed.project_summary,800),overallVisualConsistency:clamp(parsed.overall_visual_consistency,0,100,50),continuityIssues:Array.isArray(parsed.continuity_issues)?parsed.continuity_issues.map(x=>clean(x,240)).slice(0,10):[],thumbnailWinnerSceneId:sceneMap.has(winner)?winner:'',thumbnailReason:clean(parsed.thumbnail_reason,500),scenes:normalized,notice:'AI analysis uses one sampled frame per scene. Subject boxes and crop advice are suggestions, not guaranteed detections or automatic edits. Selected frames are sent to OpenAI for analysis.'};
 }finally{try{fs.rmSync(root,{recursive:true,force:true})}catch{}}
}

function normalizeExportReview(raw, frameCount, durationSeconds) {
 const data=typeof raw==='string'?parseJson(raw):raw||{};
 const cleanList=(v,max=8)=>Array.isArray(v)?v.map(x=>clean(x,260)).filter(Boolean).slice(0,max):[];
 const score=clamp(data.overall_score,0,100,50);
 const scenes=Array.isArray(data.frames)?data.frames.slice(0,frameCount).map((x,i)=>({sample:i+1,timestampSeconds:clamp(x.timestamp_seconds,0,Math.max(0,durationSeconds),0),observation:clean(x.observation,350),captionReview:clean(x.caption_review,260),compositionReview:clean(x.composition_review,260),recommendations:cleanList(x.recommendations,4),confidence:clamp(x.confidence,0,1,0.5)})):[];
 return {engine:'openai-vision-export-review',overallScore:score,storytellingReview:clean(data.storytelling_review,700),visualConsistencyReview:clean(data.visual_consistency_review,700),captionReview:clean(data.caption_review,700),strengths:cleanList(data.strengths,6),priorityFixes:cleanList(data.priority_fixes,8),framesAnalyzed:frameCount,frames:scenes,notice:'This review samples up to eight still frames from the final export. It cannot verify motion between samples, full narrative accuracy, factual claims, or audio quality.'};
}
async function analyzeExport(filePath,{ffmpegPath,apiKey,model='gpt-4o-mini',durationSeconds=0,workDir}={}) {
 if(!apiKey)throw new Error('Add an OpenAI API key in Settings to enable export review.');
 if(!filePath||!fs.existsSync(filePath))throw new Error('The exported video file could not be found.');
 if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is unavailable for export frame extraction.');
 const duration=Math.max(1,Number(durationSeconds)||30),count=Math.min(8,Math.max(3,Math.ceil(duration/20)));
 const root=workDir||path.join(require('os').tmpdir(),`omega-export-review-${Date.now()}`);fs.mkdirSync(root,{recursive:true});
 try{
  const frames=[];
  for(let i=0;i<count;i++){
   const timestamp=Math.min(Math.max(0,duration-0.2),duration*(i+0.5)/count),out=path.join(root,`export-${i}.jpg`);
   await run(ffmpegPath,['-y','-hide_banner','-loglevel','error','-ss',timestamp.toFixed(3),'-i',filePath,'-frames:v','1','-vf','scale=768:768:force_original_aspect_ratio=decrease','-q:v','5',out]);
   if(fs.existsSync(out)&&fs.statSync(out).size>500)frames.push({path:out,timestamp});
  }
  if(!frames.length)throw new Error('No review frames could be extracted from the exported video.');
  const content=[{type:'text',text:`Review these sampled still frames from a finished video export in chronological order. Give practical editorial feedback. Return ONLY JSON with keys: overall_score (0-100), storytelling_review, visual_consistency_review, caption_review, strengths (array), priority_fixes (array), frames (array with timestamp_seconds, observation, caption_review, composition_review, recommendations array, confidence 0..1). Do not claim to understand motion or events between frames. Do not infer identities, sensitive traits, exact locations, or unsupported facts. If text is too small to read, say so. Distinguish uncertainty. Total duration ${duration.toFixed(1)} seconds.`}];
  for(let i=0;i<frames.length;i++){content.push({type:'text',text:`Export frame ${i+1} at ${frames[i].timestamp.toFixed(2)} seconds`});content.push({type:'image_url',image_url:{url:`data:image/jpeg;base64,${fs.readFileSync(frames[i].path).toString('base64')}`,detail:'low'}});}
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model,response_format:{type:'json_object'},temperature:0.2,messages:[{role:'system',content:'You are a cautious senior video editor. Review only visible evidence in the provided sampled frames. Never claim full-video understanding.'},{role:'user',content}]}),signal:AbortSignal.timeout(120000)});
  const data=await response.json();if(!response.ok)throw new Error(data.error?.message||`OpenAI export review failed (${response.status})`);
  return {...normalizeExportReview(data.choices?.[0]?.message?.content,frames.length,duration),model};
 }finally{try{fs.rmSync(root,{recursive:true,force:true})}catch{}}
}

function normalizeCaptionStory(raw, scenes) {
 const data=typeof raw==='string'?parseJson(raw):raw||{};
 const allowed=new Map(scenes.map((x,i)=>[String(x.id),i]));
 const suggestions=(Array.isArray(data.scenes)?data.scenes:[]).map((x)=>{
  const index=allowed.get(String(x.scene_id)); if(index===undefined)return null;
  const source=scenes[index];
  return {sceneId:source.id,sceneNumber:index+1,originalCaption:clean(source.caption||source.narration||'',700),optimizedCaption:clean(x.optimized_caption,700),onScreenTitle:clean(x.on_screen_title,120),purpose:clean(x.story_purpose,220),reason:clean(x.reason,320),confidence:clamp(x.confidence,0,1,0.5),readingPace:['slow','balanced','fast','unknown'].includes(x.reading_pace)?x.reading_pace:'unknown'};
 }).filter(Boolean);
 return {engine:'openai-caption-story-optimizer',model:'',overallAssessment:clean(data.overall_assessment,700),hookReview:clean(data.hook_review,500),flowReview:clean(data.flow_review,500),endingReview:clean(data.ending_review,500),priorityActions:Array.isArray(data.priority_actions)?data.priority_actions.map(x=>clean(x,260)).filter(Boolean).slice(0,8):[],scenes:suggestions,notice:'AI-generated text is a proposal only. Review names, facts, tone and timing before manually applying any caption. No project settings were changed.'};
}
async function optimizeCaptionStory(project,{apiKey,model='gpt-4o-mini'}={}) {
 if(!apiKey)throw new Error('Add an OpenAI API key in Settings to enable AI caption and storytelling optimization.');
 const source=project?.blueprint?.scenes;
 if(!Array.isArray(source)||!source.length)throw new Error('A video project with at least one scene is required.');
 const scenes=source.slice(0,16).map((x,i)=>({id:String(x.id||`scene-${i+1}`),title:clean(x.onScreenText||x.title||'',120),caption:clean(x.caption||x.narration||x.voiceover||'',700),durationSeconds:clamp(x.durationSeconds,1,120,5)}));
 const payload=scenes.map((x,i)=>({scene_id:x.id,scene_number:i+1,title:x.title,caption:x.caption,duration_seconds:x.durationSeconds}));
 const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model,response_format:{type:'json_object'},temperature:0.35,messages:[{role:'system',content:'You are a careful short-form video script editor. Preserve the creator’s intended meaning and factual claims. Do not invent facts, statistics, testimonials, names or promises. Improve clarity, spoken rhythm, hook strength, scene-to-scene progression and concise on-screen captions. Keep each caption appropriate to its scene duration; do not force a CTA if the source does not support one. Return valid JSON only.'},{role:'user',content:`Review this video script in chronological order. Return JSON with overall_assessment, hook_review, flow_review, ending_review, priority_actions (array), and scenes (array). Each scene item must contain scene_id, optimized_caption, on_screen_title, story_purpose, reason, confidence (0..1), reading_pace (slow|balanced|fast|unknown). Include every supplied scene_id exactly once. Do not add scene IDs. Keep the optimized caption faithful to the original.
${JSON.stringify(payload)}`}]}),signal:AbortSignal.timeout(90000)});
 const data=await response.json();if(!response.ok)throw new Error(data.error?.message||`OpenAI caption optimization failed (${response.status})`);
 const report=normalizeCaptionStory(data.choices?.[0]?.message?.content,scenes);report.model=model;return report;
}

module.exports={analyzeProject,normalizeScene,parseJson,normalizeExportReview,analyzeExport,normalizeCaptionStory,optimizeCaptionStory};
