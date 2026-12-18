'use strict';
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
function normalizeFps(value=30){const n=Number(value);if(!Number.isFinite(n)||n<=0||n>240)throw new Error('Frame rate must be between 0 and 240 FPS.');return n;}
function toFrame(seconds,fps=30){return Math.round(Math.max(0,Number(seconds)||0)*normalizeFps(fps));}
function fromFrame(frame,fps=30){return Math.max(0,Math.round(Number(frame)||0))/normalizeFps(fps);}
function normalizeScenes(scenes,fps=30){if(!Array.isArray(scenes))throw new Error('Scenes must be an array.');const rate=normalizeFps(fps);let cursor=0;return scenes.map((scene,index)=>{const durationFrames=Math.max(1,toFrame(clamp(scene.durationSeconds,1,120,5),rate));const next={...scene,order:index+1,startFrame:cursor,durationFrames,startSeconds:fromFrame(cursor,rate),durationSeconds:fromFrame(durationFrames,rate)};cursor+=durationFrames;return next;});}
function moveScene(scenes,sceneId,direction,fps=30){const list=normalizeScenes(scenes,fps);const index=list.findIndex(s=>s.id===sceneId);if(index<0)throw new Error('Scene was not found.');const target=index+(direction==='up'?-1:direction==='down'?1:0);if(target<0||target>=list.length)return list;[list[index],list[target]]=[list[target],list[index]];return normalizeScenes(list,fps);}
function setSceneDuration(scenes,sceneId,durationSeconds,fps=30){const list=normalizeScenes(scenes,fps);const index=list.findIndex(s=>s.id===sceneId);if(index<0)throw new Error('Scene was not found.');const frames=Math.max(1,toFrame(clamp(durationSeconds,1,120,list[index].durationSeconds),fps));list[index]={...list[index],durationFrames:frames,durationSeconds:fromFrame(frames,fps)};return normalizeScenes(list,fps);}
function splitSceneAtPlayhead(scenes,sceneId,playheadSeconds,fps=30){
 const list=normalizeScenes(scenes,fps),index=list.findIndex(s=>s.id===sceneId);if(index<0)throw new Error('Scene was not found.');
 const scene=list[index],rate=normalizeFps(fps),offset=Math.max(0,toFrame(playheadSeconds,rate));
 if(offset<1||offset>=scene.durationFrames)throw new Error('Split point must leave at least one frame on both sides.');
 const sourceStart=Math.max(0,toFrame(scene.sourceStartSeconds||0,rate));
 const left={...scene,sourceSceneId:scene.sourceSceneId||scene.id,id:`${scene.id}-a-${Date.now().toString(36)}`,durationFrames:offset,durationSeconds:fromFrame(offset,rate)};
 const right={...scene,sourceSceneId:scene.sourceSceneId||scene.id,id:`${scene.id}-b-${Date.now().toString(36)}`,sourceStartSeconds:fromFrame(sourceStart+offset,rate),durationFrames:scene.durationFrames-offset,durationSeconds:fromFrame(scene.durationFrames-offset,rate),purpose:`${scene.purpose||'Scene'} (continued)`};
 list.splice(index,1,left,right);return normalizeScenes(list,rate);
}
function trimSceneEdges(scenes,sceneId,trimStartSeconds,trimEndSeconds,fps=30){
 const list=normalizeScenes(scenes,fps),index=list.findIndex(s=>s.id===sceneId);if(index<0)throw new Error('Scene was not found.');
 const rate=normalizeFps(fps),scene=list[index],start=Math.max(0,toFrame(trimStartSeconds,rate)),end=Math.max(0,toFrame(trimEndSeconds,rate));
 const remaining=scene.durationFrames-start-end;if(remaining<1)throw new Error('Trim must leave at least one frame in the scene.');
 list[index]={...scene,sourceStartSeconds:fromFrame(toFrame(scene.sourceStartSeconds||0,rate)+start,rate),durationFrames:remaining,durationSeconds:fromFrame(remaining,rate)};
 return normalizeScenes(list,rate);
}
function validateTimeline(scenes,fps=30,maxDurationSeconds=3600){const issues=[];let cursor=0;for(const scene of scenes||[]){if(!scene.id)issues.push('Scene is missing an id.');const start=toFrame(scene.startSeconds,fps),duration=toFrame(scene.durationSeconds,fps);if(start!==cursor)issues.push(`Scene ${scene.id||'?'} is not contiguous on the frame grid.`);if(duration<1)issues.push(`Scene ${scene.id||'?'} has no duration.`);cursor=start+duration;}if(fromFrame(cursor,fps)>maxDurationSeconds)issues.push('Timeline exceeds the project duration limit.');return {ok:issues.length===0,issues,totalFrames:cursor,totalDurationSeconds:fromFrame(cursor,fps)};}
module.exports={normalizeFps,toFrame,fromFrame,normalizeScenes,moveScene,setSceneDuration,splitSceneAtPlayhead,trimSceneEdges,validateTimeline};
