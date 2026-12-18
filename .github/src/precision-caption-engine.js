'use strict';

const fs=require('fs');
const path=require('path');
const MotionGraphicsEngine=require('./motion-graphics-engine');
const BrandDesignEngine=require('./brand-design-engine');
const WORD_RE=/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const TRANSITIONS=new Set(['fade','wipeleft','wiperight','slideleft','slideright','smoothleft','smoothright','circleopen','circleclose','dissolve','pixelize','radial']);
function clean(v,max=500){return typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';}
function escAss(v){return String(v||'').replace(/\\/g,'\\\\').replace(/{/g,'\\{').replace(/}/g,'\\}').replace(/\r?\n/g,'\\N');}
function timeAss(seconds){const cs=Math.max(0,Math.round(Number(seconds||0)*100));const h=Math.floor(cs/360000),m=Math.floor(cs/6000)%60,s=Math.floor(cs/100)%60,c=cs%100;return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(c).padStart(2,'0')}`;}
function normalizeEditSettings(input={},scenes=[]){
 const mode=['word','phrase','sentence'].includes(input.captionMode)?input.captionMode:'phrase';
 const position=['top','middle','bottom'].includes(input.captionPosition)?input.captionPosition:'bottom';
 const fontSize=Math.max(18,Math.min(72,Math.round(Number(input.captionFontSize)||36)));
 const style=['clean','bold','minimal'].includes(input.captionStyle)?input.captionStyle:'bold';
 const voiceVolume=Math.max(0,Math.min(2,Number(input.voiceVolume??1)));
 const musicVolume=Math.max(0,Math.min(1,Number(input.musicVolume??0.2)));
 const ducking=input.ducking!==false;
 const transitionDuration=Math.max(0.1,Math.min(1,Number(input.transitionDuration)||0.35));
 const sceneSettings={};
 for(const scene of scenes){
  const raw=input.sceneSettings?.[scene.id]||{};
  sceneSettings[scene.id]={
   caption:clean(raw.caption??scene.narration,800),
   title:clean(raw.title??scene.onScreenText,100),
   transition:TRANSITIONS.has(raw.transition)?raw.transition:'fade',
   transitionDuration:Math.max(0,Math.min(2,Number.isFinite(Number(raw.transitionDuration))?Number(raw.transitionDuration):transitionDuration)),
   duration:Math.max(1,Math.min(120,Number(raw.duration)||Number(scene.durationSeconds)||5)),
   motionGraphics:MotionGraphicsEngine.normalizeSceneMotion(raw.motionGraphics),
   lowerThird:BrandDesignEngine.normalizeLowerThird(raw.lowerThird),
   smartCrop:raw.smartCrop&&raw.smartCrop.enabled===true?{enabled:true,subjectBox:{x:Math.max(0,Math.min(0.95,Number(raw.smartCrop.subjectBox?.x)||0)),y:Math.max(0,Math.min(0.95,Number(raw.smartCrop.subjectBox?.y)||0)),width:Math.max(0.05,Math.min(1,Number(raw.smartCrop.subjectBox?.width)||0.5)),height:Math.max(0.05,Math.min(1,Number(raw.smartCrop.subjectBox?.height)||0.6))},confidence:Math.max(0,Math.min(1,Number(raw.smartCrop.confidence)||0.5)),source:'ai-vision'}:{enabled:false},
   titlePlacement:['top','bottom','auto'].includes(raw.titlePlacement)?raw.titlePlacement:'auto'
  };
 }
 return {captionMode:mode,captionPosition:position,captionFontSize:fontSize,captionStyle:style,voiceVolume,musicVolume,ducking,transitionDuration,sceneSettings,motionGraphics:MotionGraphicsEngine.normalizeMotionSettings(input.motionGraphics),brandKit:BrandDesignEngine.normalizeBrandKit(input.brandKit)};
}
function makeCues(scenes,settings={},wordTimings={}){
 const edit=normalizeEditSettings(settings,scenes);
 const cues=[];let cursor=0;
 scenes.forEach(scene=>{
  const cfg=edit.sceneSettings[scene.id]||{};
  const text=clean(cfg.caption,800);
  const words=text.match(WORD_RE)||[];
  const duration=cfg.duration||Number(scene.durationSeconds)||5;
  const sceneStart=Number.isFinite(Number(scene.startSeconds))?Number(scene.startSeconds):cursor;
  const provided=Array.isArray(wordTimings[scene.id])?wordTimings[scene.id]:null;
  let timings=[];
  const weights=words.map(w=>Math.max(1,w.length));const total=weights.reduce((a,b)=>a+b,0)||1;let at=0;
  timings=words.map((word,i)=>{
   const start=at;at+=duration*weights[i]/total;
   const fallback={word,start,end:at};
   const t=provided?.[i];
   if(t&&Number.isFinite(Number(t.start))&&Number.isFinite(Number(t.end))&&Number(t.end)>Number(t.start))
    return {word,start:Math.max(0,Math.min(duration,Number(t.start))),end:Math.max(0,Math.min(duration,Number(t.end)))};
   return fallback;
  });
  if(edit.captionMode==='word'){
   timings.forEach(t=>{if(t.end>t.start)cues.push({start:sceneStart+t.start,end:sceneStart+t.end,text:t.word});});
  }else if(edit.captionMode==='sentence'){
   const sentences=text.split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean);
   let wordIndex=0;
   sentences.forEach(sentence=>{
    const count=(sentence.match(WORD_RE)||[]).length;
    const chunk=timings.slice(wordIndex,wordIndex+count);wordIndex+=count;
    if(chunk.length)cues.push({start:sceneStart+chunk[0].start,end:sceneStart+chunk[chunk.length-1].end,text:sentence});
   });
   if(wordIndex<timings.length){const chunk=timings.slice(wordIndex);if(chunk.length)cues.push({start:sceneStart+chunk[0].start,end:sceneStart+chunk[chunk.length-1].end,text:chunk.map(x=>x.word).join(' ')});}
  }else{
   const group=4;
   for(let i=0;i<timings.length;i+=group){
    const chunk=timings.slice(i,i+group);
    if(!chunk.length)continue;
    cues.push({start:sceneStart+chunk[0].start,end:sceneStart+chunk[chunk.length-1].end,text:chunk.map(x=>x.word).join(' ')});
   }
  }
  cursor=sceneStart+duration;
 });
 return cues;
}
function alignWordTimings(scenes,transcriptWords){
 const source=(Array.isArray(transcriptWords)?transcriptWords:[]).map(x=>({word:clean(x.word,80),start:Number(x.start),end:Number(x.end)})).filter(x=>x.word&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.end>x.start);
 const norm=v=>String(v||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const result={};let cursor=0;
 for(const scene of scenes){
  const words=clean(scene.caption||scene.narration,3000).match(WORD_RE)||[];const aligned=[];
  for(const word of words){
   const target=norm(word);let found=-1;
   for(let j=cursor;j<Math.min(source.length,cursor+9);j++){if(norm(source[j].word)===target){found=j;break;}}
   if(found<0){aligned.push(null);continue;}
   const sceneOffset=Number(scene.startSeconds)||0;
   aligned.push({start:Math.max(0,source[found].start-sceneOffset),end:Math.max(0,source[found].end-sceneOffset)});cursor=found+1;
  }
  if(aligned.some(Boolean))result[scene.id]=aligned.map(x=>x||{start:0,end:0});
 }
 return result;
}
function buildAss(scenes,settings={},wordTimings={},resolution={}){
 const edit=normalizeEditSettings(settings,scenes),cues=makeCues(scenes,edit,wordTimings);
 const align=edit.captionPosition==='top'?8:edit.captionPosition==='middle'?5:2;
 const bold=edit.captionStyle==='bold'?'-1':'0';
 const outline=edit.captionStyle==='minimal'?1:3;
 const marginV=edit.captionPosition==='top'?100:edit.captionPosition==='middle'?0:130;
 const header=`[Script Info]
ScriptType: v4.00+
WrapStyle: 2
ScaledBorderAndShadow: yes
PlayResX: ${Math.max(2,Number(resolution.width)||1920)}
PlayResY: ${Math.max(2,Number(resolution.height)||1080)}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,${edit.captionFontSize},&H00FFFFFF,&H0000FFFF,&HCC000000,&H88000000,${bold},0,0,0,100,100,0,0,1,${outline},1,${align},90,90,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
 const events=cues.map(c=>`Dialogue: 0,${timeAss(c.start)},${timeAss(c.end)},Default,,0,0,0,,${escAss(c.text)}`);
 return header+events.join('\n')+'\n';
}
function writeAss(file,scenes,settings,wordTimings,resolution){fs.writeFileSync(file,buildAss(scenes,settings,wordTimings,resolution),'utf8');return file;}
module.exports={TRANSITIONS,normalizeEditSettings,makeCues,buildAss,writeAss,timeAss,alignWordTimings};
