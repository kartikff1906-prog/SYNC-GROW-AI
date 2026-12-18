'use strict';

const crypto = require('crypto');
const TRACK_TYPES = new Set(['voice','music','sfx']);
const clamp = (v,min,max,fallback) => Number.isFinite(Number(v)) ? Math.max(min,Math.min(max,Number(v))) : fallback;
const clean = (v,max=240) => typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max) : '';

function normalizeClip(input={}, index=0, outputDuration=3600) {
  const trackType = TRACK_TYPES.has(input.trackType) ? input.trackType : 'sfx';
  const filePath = clean(input.path,4096);
  if (!filePath) return null;
  const duration = clamp(input.durationSeconds,0.05,3600,Math.max(0.05,outputDuration));
  const startSeconds = clamp(input.startSeconds,0,3600,0);
  const sourceStartSeconds = clamp(input.sourceStartSeconds,0,3600,0);
  const fadeInSeconds = clamp(input.fadeInSeconds,0,Math.min(10,duration),0);
  const fadeOutSeconds = clamp(input.fadeOutSeconds,0,Math.min(10,duration),0);
  return {
    id: clean(input.id,80) || `audio-${index+1}-${crypto.createHash('sha1').update(`${filePath}:${index}`).digest('hex').slice(0,8)}`,
    trackType, path:filePath, name:clean(input.name)||filePath.split(/[\\/]/).pop(),
    startSeconds, sourceStartSeconds, durationSeconds:duration,
    volume:clamp(input.volume,0,2.5,trackType==='music'?0.2:1),
    pan:clamp(input.pan,-1,1,0),
    eqBass:clamp(input.eqBass,-12,12,0), eqMid:clamp(input.eqMid,-12,12,0), eqTreble:clamp(input.eqTreble,-12,12,0),
    eqAutomation:(Array.isArray(input.eqAutomation)?input.eqAutomation:[]).slice(0,100).map(point=>({timeSeconds:clamp(point?.timeSeconds,0,duration,0),bass:clamp(point?.bass,-12,12,0),mid:clamp(point?.mid,-12,12,0),treble:clamp(point?.treble,-12,12,0)})).sort((a,b)=>a.timeSeconds-b.timeSeconds).filter((point,index,points)=>index===0||point.timeSeconds>points[index-1].timeSeconds),
    reverb:clamp(input.reverb,0,1,0), delayMs:clamp(input.delayMs,0,1000,0), delayFeedback:clamp(input.delayFeedback,0,0.85,0.25), compressorThreshold:clamp(input.compressorThreshold,-60,0,0), compressorRatio:clamp(input.compressorRatio,1,20,1),
    effectAutomation:(Array.isArray(input.effectAutomation)?input.effectAutomation:[]).slice(0,100).map(point=>({timeSeconds:clamp(point?.timeSeconds,0,duration,0),reverb:clamp(point?.reverb,0,1,0),delayMs:clamp(point?.delayMs,0,1000,0),delayFeedback:clamp(point?.delayFeedback,0,0.85,0.25),compressorThreshold:clamp(point?.compressorThreshold,-60,0,0),compressorRatio:clamp(point?.compressorRatio,1,20,1)})).sort((a,b)=>a.timeSeconds-b.timeSeconds).filter((point,index,points)=>index===0||point.timeSeconds>points[index-1].timeSeconds),
    panAutomation:(Array.isArray(input.panAutomation)?input.panAutomation:[]).slice(0,100).map(point=>({timeSeconds:clamp(point?.timeSeconds,0,duration,0),value:clamp(point?.value,-1,1,0)})).sort((a,b)=>a.timeSeconds-b.timeSeconds).filter((point,index,points)=>index===0||point.timeSeconds>points[index-1].timeSeconds),
    volumeAutomation:(Array.isArray(input.volumeAutomation)?input.volumeAutomation:[]).slice(0,100).map(point=>({timeSeconds:clamp(point?.timeSeconds,0,duration,0),value:clamp(point?.value,0,2.5,0)})).sort((a,b)=>a.timeSeconds-b.timeSeconds).filter((point,index,points)=>index===0||point.timeSeconds>points[index-1].timeSeconds),
    muted:input.muted===true, solo:input.solo===true,
    fadeInSeconds, fadeOutSeconds, loop:input.loop===true || trackType==='music'
  };
}
function normalizeClips(clips, outputDuration=3600) {
  if (!Array.isArray(clips)) return [];
  if (clips.length > 32) throw new Error('A maximum of 32 audio clips is supported per render.');
  const normalized=clips.map((clip,index)=>normalizeClip(clip,index,outputDuration)).filter(Boolean);
  const hasSolo=normalized.some(x=>x.solo&&!x.muted);
  return normalized.filter(x=>!x.muted&&(!hasSolo||x.solo));
}
function validateClips(clips, outputDuration=3600) {
  try {
    const normalized=normalizeClips(clips,outputDuration);
    const issues=[];
    normalized.forEach((clip,index)=>{
      if (clip.startSeconds >= outputDuration) issues.push(`Audio clip ${index+1} starts after the project ends.`);
      if (clip.startSeconds+clip.durationSeconds > outputDuration+0.001) issues.push(`Audio clip ${index+1} extends beyond the project duration.`);
    });
    return {ok:issues.length===0,issues,clips:normalized};
  } catch (error) { return {ok:false,issues:[error.message],clips:[]}; }
}
function buildVolumeAutomationExpression(clip) {
  const base=clamp(clip.volume,0,2.5,1),points=Array.isArray(clip.volumeAutomation)?clip.volumeAutomation:[];
  if(!points.length)return base.toFixed(3);
  const initialPoint=points.find(point=>Number(point.timeSeconds)===0),initialValue=initialPoint?clamp(initialPoint.value,0,2.5,0):base;
  let expression=initialValue.toFixed(3),previousTime=0,previousValue=initialValue;
  for(const point of points){
    const time=clamp(point.timeSeconds,0,clip.durationSeconds,0),value=clamp(point.value,0,2.5,0);
    if(time<=previousTime)continue;
    const segment=`(${previousValue.toFixed(3)}+(${(value-previousValue).toFixed(3)})*(t-${previousTime.toFixed(3)})/${(time-previousTime).toFixed(3)})`;
    expression=`if(lt(t\\,${time.toFixed(3)})\\,if(lt(t\\,${previousTime.toFixed(3)})\\,${expression}\\,${segment})\\,${value.toFixed(3)})`;
    previousTime=time;previousValue=value;
  }
  return `'${expression}'`;
}

function buildPanAutomationExpression(clip) {
  const base=clamp(clip.pan,-1,1,0),points=Array.isArray(clip.panAutomation)?clip.panAutomation:[];
  if(!points.length)return base.toFixed(4);
  const initialPoint=points.find(point=>Number(point.timeSeconds)===0),initialValue=initialPoint?clamp(initialPoint.value,-1,1,0):base;
  let expression=initialValue.toFixed(4),previousTime=0,previousValue=initialValue;
  for(const point of points){
    const time=clamp(point.timeSeconds,0,clip.durationSeconds,0),value=clamp(point.value,-1,1,0);
    if(time<=previousTime)continue;
    const segment=`(${previousValue.toFixed(4)}+(${(value-previousValue).toFixed(4)})*(t-${previousTime.toFixed(3)})/${(time-previousTime).toFixed(3)})`;
    expression=`if(lt(t\,${time.toFixed(3)})\,if(lt(t\,${previousTime.toFixed(3)})\,${expression}\,${segment})\,${value.toFixed(4)})`;
    previousTime=time;previousValue=value;
  }
  return expression.replace(/,/g,'\\,');
}

const EQ_BANDS = Object.freeze({bass:{frequency:120,width:1},mid:{frequency:1000,width:1.1},treble:{frequency:8000,width:1}});
function interpolateEqValue(clip, band, timeSeconds) {
  const base=clamp(clip[`eq${band[0].toUpperCase()}${band.slice(1)}`],-12,12,0);
  const points=(Array.isArray(clip.eqAutomation)?clip.eqAutomation:[]).filter(point=>Number.isFinite(Number(point.timeSeconds))&&Number(point.timeSeconds)>=0&&Number(point.timeSeconds)<=clip.durationSeconds).slice().sort((a,b)=>a.timeSeconds-b.timeSeconds);
  if(!points.length||timeSeconds<Number(points[0].timeSeconds))return base;
  let previous={timeSeconds:0,value:base};
  for(const point of points){const current={timeSeconds:Number(point.timeSeconds),value:clamp(point[band],-12,12,0)};if(timeSeconds<=current.timeSeconds){const span=current.timeSeconds-previous.timeSeconds;if(span<=0)return current.value;const ratio=Math.max(0,Math.min(1,(timeSeconds-previous.timeSeconds)/span));return previous.value+(current.value-previous.value)*ratio;}previous=current;}
  return previous.value;
}
function buildEqAutomationCommands(clip, band) {
  const allPoints=(Array.isArray(clip.eqAutomation)?clip.eqAutomation:[]).slice().sort((a,b)=>a.timeSeconds-b.timeSeconds),initial=allPoints.find(point=>Number(point.timeSeconds)===0);
  const base=initial?clamp(initial[band],-12,12,0):clamp(clip[`eq${band[0].toUpperCase()}${band.slice(1)}`],-12,12,0),points=allPoints.filter(point=>Number.isFinite(Number(point.timeSeconds))&&Number(point.timeSeconds)>0&&Number(point.timeSeconds)<=clip.durationSeconds);
  if(!points.length)return '';
  const samples=[];let previous={timeSeconds:0,value:base};
  for(const point of points){const next={timeSeconds:Number(point.timeSeconds),value:clamp(point[band],-12,12,0)},steps=Math.max(1,Math.min(80,Math.ceil((next.timeSeconds-previous.timeSeconds)*20)));for(let i=1;i<=steps;i++){const ratio=i/steps,time=previous.timeSeconds+(next.timeSeconds-previous.timeSeconds)*ratio,value=previous.value+(next.value-previous.value)*ratio;samples.push(`${time.toFixed(3)} eq_${band} gain ${value.toFixed(2)}`);}previous=next;}
  return samples.slice(0,2000).join('\\;');
}
function buildEqFilters(clip) {
  const bands=Object.entries(EQ_BANDS);
  if(!bands.some(([band])=>Math.abs(clamp(clip[`eq${band[0].toUpperCase()}${band.slice(1)}`],-12,12,0))>0.001)||Array.isArray(clip.eqAutomation)&&clip.eqAutomation.length)return bands.map(([band,config])=>{const initial=(Array.isArray(clip.eqAutomation)?clip.eqAutomation:[]).find(point=>Number(point.timeSeconds)===0),gain=initial?clamp(initial[band],-12,12,0):clamp(clip[`eq${band[0].toUpperCase()}${band.slice(1)}`],-12,12,0),commands=buildEqAutomationCommands(clip,band),filter=`equalizer@eq_${band}=f=${config.frequency}:width_type=o:width=${config.width}:g=${gain.toFixed(2)}`;return commands?`asendcmd=c='${commands}',${filter}`:filter;});
  return bands.map(([band,config])=>`equalizer=f=${config.frequency}:width_type=o:width=${config.width}:g=${clamp(clip[`eq${band[0].toUpperCase()}${band.slice(1)}`],-12,12,0).toFixed(2)}`);
}

const EFFECT_LIMITS = Object.freeze({reverb:[0,1],delayMs:[0,1000],delayFeedback:[0,.85],compressorThreshold:[-60,0],compressorRatio:[1,20]});
function interpolateEffectValue(clip, key, timeSeconds) {
  const [min,max]=EFFECT_LIMITS[key]||[0,1],base=clamp(clip[key],min,max,key==='compressorRatio'?1:0);
  const points=(Array.isArray(clip.effectAutomation)?clip.effectAutomation:[]).filter(point=>Number.isFinite(Number(point.timeSeconds))&&Number(point.timeSeconds)>=0&&Number(point.timeSeconds)<=clip.durationSeconds).slice().sort((a,b)=>a.timeSeconds-b.timeSeconds);
  if(!points.length||timeSeconds<Number(points[0].timeSeconds))return base;
  let previous={timeSeconds:0,value:base};
  for(const point of points){const current={timeSeconds:Number(point.timeSeconds),value:clamp(point[key],min,max,base)};if(timeSeconds<=current.timeSeconds){const span=current.timeSeconds-previous.timeSeconds;if(span<=0)return current.value;const ratio=Math.max(0,Math.min(1,(timeSeconds-previous.timeSeconds)/span));return previous.value+(current.value-previous.value)*ratio;}previous=current;}
  return previous.value;
}
function buildEffectAutomationCommands(clip, key) {
  if(!['compressorThreshold','compressorRatio'].includes(key))return '';
  const points=(Array.isArray(clip.effectAutomation)?clip.effectAutomation:[]).filter(point=>Number.isFinite(Number(point.timeSeconds))&&Number(point.timeSeconds)>0&&Number(point.timeSeconds)<=clip.durationSeconds).slice().sort((a,b)=>a.timeSeconds-b.timeSeconds);
  if(!points.length)return '';
  const [min,max]=EFFECT_LIMITS[key],base=clamp(clip[key],min,max,key==='compressorRatio'?1:0),samples=[];let previous={timeSeconds:0,value:base};
  for(const point of points){const next={timeSeconds:Number(point.timeSeconds),value:clamp(point[key],min,max,base)},steps=Math.max(1,Math.min(80,Math.ceil((next.timeSeconds-previous.timeSeconds)*20)));for(let i=1;i<=steps;i++){const ratio=i/steps,time=previous.timeSeconds+(next.timeSeconds-previous.timeSeconds)*ratio,value=previous.value+(next.value-previous.value)*ratio;samples.push(`${time.toFixed(3)} fxcomp ${key==='compressorThreshold'?'threshold':'ratio'} ${key==='compressorThreshold'?Math.pow(10,value/20).toFixed(6):value.toFixed(3)}`);}previous=next;}
  return samples.slice(0,2000).join('\;');
}
function buildAudioEffectsFilters(clip) {
  const filters=[];
  const reverb=clamp(clip.reverb,0,1,0),delayMs=clamp(clip.delayMs,0,1000,0),feedback=clamp(clip.delayFeedback,0,0.85,0.25);
  if(reverb>0.001) filters.push(`aecho=0.85:${(0.2+reverb*0.45).toFixed(3)}:35|58|82:${(0.08+reverb*0.22).toFixed(3)}|${(0.06+reverb*0.16).toFixed(3)}|${(0.04+reverb*0.12).toFixed(3)}`);
  if(delayMs>=1) filters.push(`aecho=1.0:${(0.15+feedback*0.75).toFixed(3)}:${Math.round(delayMs)}:${feedback.toFixed(3)}`);
  const threshold=clamp(clip.compressorThreshold,-60,0,0),ratio=clamp(clip.compressorRatio,1,20,1),automation=Array.isArray(clip.effectAutomation)?clip.effectAutomation:[];
  if(ratio>1.001||automation.some(point=>Number(point.compressorRatio)>1.001)){
    const initial=automation.find(point=>Number(point.timeSeconds)===0),initialThreshold=initial?clamp(initial.compressorThreshold,-60,0,threshold):threshold,initialRatio=initial?clamp(initial.compressorRatio,1,20,ratio):ratio;
    const commands=[buildEffectAutomationCommands(clip,'compressorThreshold'),buildEffectAutomationCommands(clip,'compressorRatio')].filter(Boolean).join('\;');
    const compressor=`acompressor@fxcomp=threshold=${Math.pow(10,initialThreshold/20).toFixed(6)}:ratio=${initialRatio.toFixed(3)}:attack=20:release=250:makeup=1`;
    filters.push(commands?`asendcmd=c='${commands}',${compressor}`:compressor);
  }
  return filters;
}

function buildClipFilter(clip,inputIndex,label) {
  const delay=Math.round(clip.startSeconds*1000);
  const hasAutomation=Array.isArray(clip.volumeAutomation)&&clip.volumeAutomation.length>0;
  const volumeFilter=`volume=${buildVolumeAutomationExpression(clip)}${hasAutomation?':eval=frame':''}`;
  const filters=[`aresample=48000`,`atrim=start=${clip.sourceStartSeconds.toFixed(3)}:duration=${clip.durationSeconds.toFixed(3)}`,'asetpts=PTS-STARTPTS',volumeFilter];
  filters.push(...buildAudioEffectsFilters(clip));
  const hasEq=Array.isArray(clip.eqAutomation)&&clip.eqAutomation.length>0||['eqBass','eqMid','eqTreble'].some(key=>Math.abs(clamp(clip[key],-12,12,0))>0.001);
  if(hasEq)filters.push(...buildEqFilters(clip));
  const hasPanAutomation=Array.isArray(clip.panAutomation)&&clip.panAutomation.length>0;
  if(hasPanAutomation||Math.abs(clamp(clip.pan,-1,1,0))>0.0001){
    const pan=buildPanAutomationExpression(clip);
    const left=`val(0)*(1-max(${pan}\,0))`,right=`val(1)*(1+min(${pan}\,0))`;
    filters.push(`aformat=channel_layouts=stereo`,`aeval=exprs='${left}|${right}':channel_layout=stereo`);
  }
  if (clip.fadeInSeconds>0) filters.push(`afade=t=in:st=0:d=${Math.min(clip.fadeInSeconds,clip.durationSeconds).toFixed(3)}`);
  if (clip.fadeOutSeconds>0) filters.push(`afade=t=out:st=${Math.max(0,clip.durationSeconds-clip.fadeOutSeconds).toFixed(3)}:d=${clip.fadeOutSeconds.toFixed(3)}`);
  filters.push(`adelay=${delay}|${delay}`);
  return `[${inputIndex}:a]${filters.join(',')}[${label}]`;
}
module.exports={TRACK_TYPES:[...TRACK_TYPES],normalizeClip,normalizeClips,validateClips,buildVolumeAutomationExpression,buildPanAutomationExpression,buildEqFilters,buildEqAutomationCommands,interpolateEqValue,interpolateEffectValue,buildEffectAutomationCommands,buildAudioEffectsFilters,buildClipFilter};
