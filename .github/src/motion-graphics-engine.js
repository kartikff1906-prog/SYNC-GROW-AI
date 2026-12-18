'use strict';

const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const safeText=(v,max=120)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const MOTION_PRESETS=new Set(['none','slow-zoom-in','slow-zoom-out','pan-left','pan-right','pan-up','pan-down','cinematic-push']);
const TITLE_ANIMATIONS=new Set(['fade','slide-up','slide-left','pop','none']);
function normalizeSceneMotion(value){
 const input=value&&typeof value==='object'?value:{};
 return {
  motion:MOTION_PRESETS.has(input.motion)?input.motion:'none',
  titleAnimation:TITLE_ANIMATIONS.has(input.titleAnimation)?input.titleAnimation:'fade',
  accent:input.accent==='gold'?'gold':input.accent==='blue'?'blue':'white',
  titleScale:clamp(input.titleScale,0.7,1.5,1)
 };
}
function normalizeMotionSettings(value={},outputDuration=30){
 const input=value&&typeof value==='object'?value:{};
 const intro=input.intro&&typeof input.intro==='object'?input.intro:{};
 const outro=input.outro&&typeof input.outro==='object'?input.outro:{};
 return {
  intro:{enabled:intro.enabled===true,title:safeText(intro.title,100),subtitle:safeText(intro.subtitle,160),duration:clamp(intro.duration,1,8,3)},
  outro:{enabled:outro.enabled===true,title:safeText(outro.title,100),subtitle:safeText(outro.subtitle,160),duration:clamp(outro.duration,1,8,3)}
 };
}
function sceneMotionFilter(preset,width,height,duration){
 const motion=MOTION_PRESETS.has(preset)?preset:'none';
 if(motion==='none')return '';
 const zoom=motion==='slow-zoom-out'?'max(1.12-on*0.0007,1)':motion==='cinematic-push'?'min(zoom+0.0008,1.16)':'min(zoom+0.00055,1.12)';
 let x='iw/2-(iw/zoom/2)',y='ih/2-(ih/zoom/2)';
 const progress=`min(1,on/${Math.max(30,Math.round(clamp(duration,1,120,5)*30))})`;
 if(motion==='pan-left')x=`(iw-iw/zoom)*(1-${progress})`;
 if(motion==='pan-right')x=`(iw-iw/zoom)*(${progress})`;
 if(motion==='pan-up')y=`(ih-ih/zoom)*(1-${progress})`;
 if(motion==='pan-down')y=`(ih-ih/zoom)*(${progress})`;
 return `zoompan=z='${zoom}':x='${x}':y='${y}':d=1:s=${width}x${height}:fps=30`;
}
function titleAnimationExpressions(animation,width,height,duration){
 const a=TITLE_ANIMATIONS.has(animation)?animation:'fade';
 if(a==='none')return {x:'(w-text_w)/2',y:'h*0.20',alpha:'1',size:'base'};
 if(a==='slide-up')return {x:'(w-text_w)/2',y:`h*0.20+if(lt(t,0.65),(1-t/0.65)*h*0.10,0)`,alpha:`min(1,t/0.5)`,size:'base'};
 if(a==='slide-left')return {x:`(w-text_w)/2+if(lt(t,0.65),(1-t/0.65)*w*0.25,0)`,y:'h*0.20',alpha:`min(1,t/0.5)`,size:'base'};
 if(a==='pop')return {x:'(w-text_w)/2',y:'h*0.20',alpha:`min(1,t/0.25)`,size:`max(1,base*(0.88+0.12*min(1,t/0.35)))`};
 return {x:'(w-text_w)/2',y:'h*0.20',alpha:`min(1,t/0.6)`,size:'base'};
}
function accentColor(accent){return accent==='gold'?'#F6C453':accent==='blue'?'#72B7FF':'white';}
module.exports={MOTION_PRESETS,TITLE_ANIMATIONS,normalizeSceneMotion,normalizeMotionSettings,sceneMotionFilter,titleAnimationExpressions,accentColor,safeText};
