'use strict';

const fs=require('fs');
const path=require('path');
const {spawn}=require('child_process');
const PrecisionCaptionEngine=require('./precision-caption-engine');
const MotionGraphicsEngine=require('./motion-graphics-engine');
const BrandDesignEngine=require('./brand-design-engine');
const AudioMastering=require('./audio-mastering');
const AudioTimelineEngine=require('./audio-timeline-engine');

const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
function safeText(v,max=120){return typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';}
function dimensions(ratio,resolution='1080p'){
 const short=resolution==='720p'?720:resolution==='4k'?2160:1080;
 if(ratio==='16:9')return {width:Math.round(short*16/9/2)*2,height:short};
 if(ratio==='1:1')return {width:short,height:short};
 return {width:short,height:Math.round(short*16/9/2)*2};
}
function normalizeSmartCrop(value){
 if(!value||value.enabled!==true)return {enabled:false};
 const box=value.subjectBox&&typeof value.subjectBox==='object'?value.subjectBox:{};
 const width=clamp(box.width,0.05,1,0.5),height=clamp(box.height,0.05,1,0.6);
 const x=Math.min(clamp(box.x,0,1,0.25),1-width),y=Math.min(clamp(box.y,0,1,0.2),1-height);
 return {enabled:true,subjectBox:{x,y,width,height},confidence:clamp(value.confidence,0,1,0.5),source:'ai-vision'};
}
function buildRenderPlan(project,options={}){
  if(!project||!project.id||!Array.isArray(project.blueprint?.scenes)||!project.blueprint.scenes.length)throw new Error('A valid AI Director project with scenes is required.');
  if(project.blueprint.scenes.length>16)throw new Error('A maximum of 16 scenes can be rendered in one project.');
  const ratio=project.blueprint.creativeDirection?.aspectRatio||'9:16';
  const exportPreset=['standard','social','high-quality','compact'].includes(options.exportPreset)?options.exportPreset:'standard';
  const resolution=['720p','1080p','4k'].includes(options.resolution)?options.resolution:'1080p';
  const {width,height}=dimensions(ratio,resolution);
  const quality=exportPreset==='high-quality'?'high':exportPreset==='compact'?'compact':options.quality&&['balanced','high','compact'].includes(options.quality)?options.quality:'balanced';
  const profile=exportPreset==='social'?{crf:22,preset:'veryfast'}:{balanced:{crf:21,preset:'medium'},high:{crf:18,preset:'slow'},compact:{crf:25,preset:'fast'}}[quality];
  const rawEditSettings=options.editSettings||project.editSettings||{};
  const editSettings=PrecisionCaptionEngine.normalizeEditSettings(rawEditSettings,project.blueprint.scenes);
  editSettings.audioMastering=AudioMastering.normalizeSettings(rawEditSettings.audioMastering||{});
  const motionSettings=MotionGraphicsEngine.normalizeMotionSettings((options.editSettings||project.editSettings||{}).motionGraphics,Math.max(1,project.blueprint.scenes.reduce((n,x)=>n+(Number(x.durationSeconds)||5),0)));
  const scenes=project.blueprint.scenes.map((scene,index)=>{
    const block=project.timeline?.sceneBlocks?.find(x=>x.sceneId===scene.id)||{};
    const asset=project.assets?.find(x=>x.id===block.brollAssetId||[scene.id,scene.sourceSceneId].includes(x.sceneId)&&x.kind==='video'&&x.status==='downloaded');
    const candidatePath=asset?.path||block.brollPath||'';
    const source=candidatePath&&fs.existsSync(candidatePath)?candidatePath:'';
    const cfg=editSettings.sceneSettings[scene.id]||{};
    const duration=clamp(cfg.duration||scene.durationSeconds,1,120,5);
    return {id:scene.id,index,duration,source,sourceStartSeconds:clamp(scene.sourceStartSeconds,0,3600,0),headline:safeText(cfg.title,100),caption:safeText(cfg.caption,800),narration:safeText(scene.narration,300),smartCrop:normalizeSmartCrop(cfg.smartCrop),titlePlacement:['top','bottom'].includes(cfg.titlePlacement)?cfg.titlePlacement:'auto',motion:MotionGraphicsEngine.normalizeSceneMotion(cfg.motionGraphics),lowerThird:BrandDesignEngine.normalizeLowerThird(cfg.lowerThird),transition:PrecisionCaptionEngine.TRANSITIONS.has(cfg.transition)?cfg.transition:'fade',requestedTransitionDuration:clamp(cfg.transitionDuration,0,2,editSettings.transitionDuration)};
  });
  const transitionDuration=editSettings.transitionDuration;
  let cursor=0;
  scenes.forEach((scene,index)=>{
    const previous=scenes[index-1];
    const safeMaximum=previous?Math.max(0,Math.min(2,previous.duration/2,scene.duration/2)):0;
    scene.transitionDuration=index===0?0:clamp(scene.requestedTransitionDuration,0,safeMaximum,transitionDuration);
    delete scene.requestedTransitionDuration;
    if(index>0)cursor-=scene.transitionDuration;
    scene.startSeconds=cursor;
    cursor+=scene.duration;
  });
  const sourceDuration=scenes.reduce((n,s)=>n+s.duration,0);
  const totalTransitions=scenes.reduce((n,s)=>n+s.transitionDuration,0);
  const outputDuration=Math.max(1,sourceDuration-totalTransitions);
  const legacyClips=[];
  if(options.voiceover)legacyClips.push({trackType:'voice',path:options.voiceover,name:'Voiceover',startSeconds:0,durationSeconds:outputDuration,volume:editSettings.voiceVolume});
  if(options.music)legacyClips.push({trackType:'music',path:options.music,name:'Background music',startSeconds:0,durationSeconds:outputDuration,volume:editSettings.musicVolume,loop:true});
  const requestedClips=Array.isArray(options.audioClips)?options.audioClips:(Array.isArray(project.timeline?.audioClips)?project.timeline.audioClips:legacyClips);
  const audioClips=AudioTimelineEngine.normalizeClips(requestedClips,outputDuration);
  return {width,height,fps:30,ratio,resolution,exportPreset,quality,...profile,scenes,transitionDuration,sourceDuration,outputDuration,editSettings,motionSettings,audioClips};
}
function escapeFilterPath(value){
  return String(value).replace(/\\/g,'/').replace(/:/g,'\\:').replace(/'/g,"\\'").replace(/,/g,'\\,').replace(/\[/g,'\\[').replace(/\]/g,'\\]');
}
function run(command,args,{onProgress=()=>{},onChild=()=>{},duration=0}={}){
  return new Promise((resolve,reject)=>{
    const child=spawn(command,args,{windowsHide:true});
    let stderr='',stdout='',lastPercent=0;
    child.stdout.on('data',d=>{
      stdout=(stdout+d.toString()).slice(-12000);
      const chunk=d.toString();
      for(const line of chunk.split(/\r?\n/)){
        const [key,value]=line.split('=');
        if(key==='out_time_ms'&&Number.isFinite(Number(value))&&duration>0){
          const percent=Math.min(99,Math.max(lastPercent,Math.round(Number(value)/1000000/duration*100)));
          if(percent>lastPercent){lastPercent=percent;onProgress({stage:'rendering',percent,message:`Rendering video… ${percent}%`});}
        }
      }
    });
    child.stderr.on('data',d=>{stderr=(stderr+d.toString()).slice(-12000);});
    child.on('error',reject);
    onChild(child);
    child.on('close',code=>code===0?resolve({ok:true,stdout}):resolve({ok:false,code,error:stderr||`FFmpeg exited with code ${code}.`}));
  });
}
function runSimple(command,args){
 return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{windowsHide:true});let stderr='';
  child.stderr.on('data',d=>stderr=(stderr+d.toString()).slice(-5000));
  child.on('error',reject);child.on('close',code=>code===0?resolve({ok:true}):resolve({ok:false,error:stderr||`FFmpeg exited with code ${code}.`}));
 });
}
async function createScenePreviews({project,options={},ffmpegPath}){
 if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is not installed.');
 const plan=buildRenderPlan(project,options);
 const previews=[];
 for(const scene of plan.scenes){
  const args=['-y','-hide_banner','-loglevel','error'];
  if(scene.source)args.push('-ss',String(Math.min(1,Math.max(0,scene.duration/4))),'-i',scene.source);
  else args.push('-f','lavfi','-i',`color=c=#111827:s=${plan.width}x${plan.height}:d=1`);
  let previewFilter=`scale=${plan.width}:${plan.height}:force_original_aspect_ratio=increase`;
  if(scene.smartCrop.enabled){const b=scene.smartCrop.subjectBox,cx=(b.x+b.width/2).toFixed(5),cy=(b.y+b.height/2).toFixed(5);previewFilter+=`,crop=${plan.width}:${plan.height}:x='max(0,min(iw-${plan.width},${cx}*iw-${plan.width}/2))':y='max(0,min(ih-${plan.height},${cy}*ih-${plan.height}/2))'`;}
  else previewFilter+=`,crop=${plan.width}:${plan.height}`;
  previewFilter+=',scale=480:-2';
  args.push('-frames:v','1','-vf',previewFilter,'-q:v','5','-f','image2pipe','-vcodec','mjpeg','pipe:1');
  const result=await new Promise((resolve,reject)=>{
   const child=spawn(ffmpegPath,args,{windowsHide:true});const chunks=[];let err='';
   child.stdout.on('data',d=>chunks.push(d));child.stderr.on('data',d=>err=(err+d.toString()).slice(-3000));
   child.on('error',reject);child.on('close',code=>code===0?resolve(Buffer.concat(chunks)):reject(new Error(err||`Preview generation failed for scene ${scene.index+1}.`)));
  });
  previews.push({sceneId:scene.id,index:scene.index,title:scene.headline||`Scene ${scene.index+1}`,duration:scene.duration,hasBroll:!!scene.source,composition:BrandDesignEngine.compositionSuggestion({title:scene.headline,caption:scene.caption,ratio:plan.ratio,motion:scene.motion.motion}),mime:'image/jpeg',dataUrl:`data:image/jpeg;base64,${result.toString('base64')}`});
 }
 return {previews,sceneCount:previews.length,ratio:plan.ratio,width:plan.width,height:plan.height};
}

async function createSceneVideoPreview({project,sceneId,options={},ffmpegPath,maxBytes=12*1024*1024}){
 if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is not installed.');
 const plan=buildRenderPlan(project,options);
 const scene=plan.scenes.find(x=>x.id===String(sceneId||''));
 if(!scene)throw new Error('Preview scene was not found in this project.');
 const os=require('os');
 const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-grow-preview-'));
 const output=path.join(tempDir,'scene-preview.mp4');
 try{
  const args=['-y','-hide_banner','-loglevel','error'];
  if(scene.source){
   args.push('-ss',String(Math.max(0,scene.sourceStartSeconds||0)),'-i',scene.source);
  }else{
   args.push('-f','lavfi','-i',`color=c=#111827:s=${plan.width}x${plan.height}:r=30:d=${scene.duration}`);
  }
  let filter=`scale=${plan.width}:${plan.height}:force_original_aspect_ratio=increase`;
  if(scene.smartCrop.enabled){
   const b=scene.smartCrop.subjectBox,cx=(b.x+b.width/2).toFixed(5),cy=(b.y+b.height/2).toFixed(5);
   filter+=`,crop=${plan.width}:${plan.height}:x='max(0,min(iw-${plan.width},${cx}*iw-${plan.width}/2))':y='max(0,min(ih-${plan.height},${cy}*ih-${plan.height}/2))'`;
  }else filter+=`,crop=${plan.width}:${plan.height}`;
  filter+=',scale=640:-2,fps=30,format=yuv420p';
  const result=await runSimple(ffmpegPath,[...args,'-t',String(scene.duration),'-vf',filter,'-an','-c:v','libx264','-preset','ultrafast','-b:v','700k','-maxrate','900k','-bufsize','1400k','-movflags','+faststart','-f','mp4',output]);
  if(!result.ok||!fs.existsSync(output))throw new Error(`Scene preview rendering failed: ${result.error||'Output file is missing.'}`);
  const stat=fs.statSync(output);
  if(stat.size<1000)throw new Error('Scene preview output is unexpectedly small.');
  if(stat.size>Math.max(1024*1024,Math.min(24*1024*1024,Number(maxBytes)||12*1024*1024)))throw new Error('Scene preview exceeds the safe transfer size limit. Try a shorter scene.');
  const data=fs.readFileSync(output);
  return {ok:true,sceneId:scene.id,index:scene.index,title:scene.headline||`Scene ${scene.index+1}`,duration:scene.duration,hasBroll:!!scene.source,mime:'video/mp4',size:stat.size,dataUrl:`data:video/mp4;base64,${data.toString('base64')}`};
 }finally{
  try{fs.rmSync(tempDir,{recursive:true,force:true})}catch{}
 }
}

async function createContinuousTimelinePreview({project,options={},ffmpegPath,maxBytes=24*1024*1024,maxDurationSeconds=90}){
 if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is not installed.');
 const plan=buildRenderPlan(project,options);
 if(!plan.scenes.length)throw new Error('Timeline has no scenes to preview.');
 if(plan.scenes.length>16)throw new Error('Continuous preview supports up to 16 scenes.');
 if(plan.outputDuration>Math.max(10,Math.min(180,Number(maxDurationSeconds)||90)))throw new Error('Timeline preview exceeds the safe 90-second preview limit. Shorten the project or preview individual scenes.');
 const os=require('os'),tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-grow-timeline-preview-'));
 const output=path.join(tempDir,'timeline-preview.mp4');
 const width=640,height=Math.max(360,Math.round(width/(plan.width/plan.height)/2)*2);
 try{
  const args=['-y','-hide_banner','-loglevel','error'];
  plan.scenes.forEach(scene=>{
   if(scene.source)args.push('-ss',String(Math.max(0,scene.sourceStartSeconds||0)),'-stream_loop','-1','-i',scene.source);
   else args.push('-f','lavfi','-i',`color=c=#111827:s=${width}x${height}:r=30:d=${scene.duration}`);
  });
  const graph=[];
  plan.scenes.forEach((scene,index)=>{
   let filter=`[${index}:v]fps=30,scale=${width}:${height}:force_original_aspect_ratio=increase`;
   if(scene.smartCrop.enabled){
    const b=scene.smartCrop.subjectBox,cx=(b.x+b.width/2).toFixed(5),cy=(b.y+b.height/2).toFixed(5);
    filter+=`,crop=${width}:${height}:x='max(0,min(iw-${width},${cx}*iw-${width}/2))':y='max(0,min(ih-${height},${cy}*ih-${height}/2))'`;
   }else filter+=`,crop=${width}:${height}`;
   filter+=`,fps=30,trim=duration=${scene.duration.toFixed(4)},setsar=1,format=yuv420p[v${index}]`;
   graph.push(filter);
  });
  let current='v0',elapsed=plan.scenes[0].duration;
  for(let i=1;i<plan.scenes.length;i++){
   const scene=plan.scenes[i],duration=Math.max(0,scene.transitionDuration||0);
   if(duration>0){
    const next=`x${i}`,offset=Math.max(0,elapsed-duration);
    graph.push(`[${current}][v${i}]xfade=transition=${scene.transition}:duration=${duration.toFixed(4)}:offset=${offset.toFixed(4)},format=yuv420p[${next}]`);
    current=next;elapsed+=scene.duration-duration;
   }else{
    const joined=`c${i}`,next=`x${i}`;
    graph.push(`[${current}][v${i}]concat=n=2:v=1:a=0[${joined}]`);
    graph.push(`[${joined}]settb=1/30[${next}]`);
    current=next;elapsed+=scene.duration;
   }
  }
  const result=await runSimple(ffmpegPath,[...args,'-filter_complex',graph.join(';'),'-map',`[${current}]`,'-an','-t',String(plan.outputDuration),'-r','30','-c:v','libx264','-preset','ultrafast','-b:v','600k','-maxrate','800k','-bufsize','1200k','-pix_fmt','yuv420p','-movflags','+faststart','-f','mp4',output]);
  if(!result.ok||!fs.existsSync(output))throw new Error(`Continuous timeline preview failed: ${result.error||'Output file is missing.'}`);
  const stat=fs.statSync(output);
  if(stat.size<1000)throw new Error('Continuous preview output is unexpectedly small.');
  const limit=Math.max(2*1024*1024,Math.min(40*1024*1024,Number(maxBytes)||24*1024*1024));
  if(stat.size>limit)throw new Error('Continuous preview exceeds the safe transfer size limit. Reduce preview duration or resolution.');
  const data=fs.readFileSync(output);
  return {ok:true,mime:'video/mp4',dataUrl:`data:video/mp4;base64,${data.toString('base64')}`,size:stat.size,width,height,fps:30,sceneCount:plan.scenes.length,sourceDuration:plan.sourceDuration,outputDuration:plan.outputDuration,transitionCount:plan.scenes.filter((x,i)=>i>0&&x.transitionDuration>0).length,scenes:plan.scenes.map(x=>({sceneId:x.id,title:x.headline||`Scene ${x.index+1}`,startSeconds:x.startSeconds,duration:x.duration,transition:x.transition,transitionDuration:x.transitionDuration}))};
 }finally{try{fs.rmSync(tempDir,{recursive:true,force:true})}catch{}}
}
async function createVideoThumbnail({input,outputFile,ffmpegPath,atSeconds=1,title='',subtitle='',fontPath=''}){
 if(!input||!fs.existsSync(input))throw new Error('Rendered video is not available for thumbnail generation.');
 const temp=path.join(path.dirname(outputFile),`.cover-${Date.now()}-${Math.random().toString(16).slice(2,6)}`);
 fs.mkdirSync(temp,{recursive:true});
 try{
  const filters=['scale=640:-2:force_original_aspect_ratio=decrease'];
  if(title&&fontPath&&fs.existsSync(fontPath)){
   const titleFile=path.join(temp,'title.txt');fs.writeFileSync(titleFile,String(title).slice(0,100),'utf8');
   filters.push('drawbox=x=0:y=ih*0.58:w=iw:h=ih*0.42:color=black@0.48:t=fill');
   filters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(titleFile)}':expansion=none:fontcolor=white:fontsize=30:borderw=2:bordercolor=black@0.5:x=(w-text_w)/2:y=h*0.68`);
   if(subtitle){const subFile=path.join(temp,'subtitle.txt');fs.writeFileSync(subFile,String(subtitle).slice(0,140),'utf8');filters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(subFile)}':expansion=none:fontcolor=white:fontsize=18:borderw=1:bordercolor=black@0.5:x=(w-text_w)/2:y=h*0.84`);}
  }
  const result=await runSimple(ffmpegPath,['-y','-hide_banner','-loglevel','error','-ss',String(Math.max(0,Number(atSeconds)||0)),'-i',input,'-frames:v','1','-vf',filters.join(','),'-q:v','3',outputFile]);
  if(!result.ok||!fs.existsSync(outputFile)||fs.statSync(outputFile).size<1000)throw new Error(`Thumbnail generation failed: ${result.error||'Output file is missing.'}`);
  return {thumbnail:outputFile,size:fs.statSync(outputFile).size};
 }finally{try{fs.rmSync(temp,{recursive:true,force:true})}catch{}}
}
async function renderProject({project,options={},outputFile,ffmpegPath,ffprobePath,onProgress=()=>{}}){
  if(!ffmpegPath||!fs.existsSync(ffmpegPath))throw new Error('FFmpeg is not installed. Run the Windows media setup first.');
  const plan=buildRenderPlan(project,options);
  const voice=options.voiceover||'',music=options.music||'';
  for(const f of [voice,music].filter(Boolean))if(!fs.existsSync(f)||!fs.statSync(f).isFile())throw new Error('A selected voiceover or music file is no longer available.');
  const outDir=path.dirname(outputFile);fs.mkdirSync(outDir,{recursive:true});
  if(options.fontPath&&(!fs.existsSync(options.fontPath)||!fs.statSync(options.fontPath).isFile()||!/\.(ttf|otf)$/i.test(options.fontPath)))throw new Error('Custom font must be an existing TTF or OTF file.');
  const fontPath=options.fontPath||[
    path.join(process.env.WINDIR||'C:\\Windows','Fonts','arial.ttf'),
    path.join(process.env.WINDIR||'C:\\Windows','Fonts','segoeui.ttf'),
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
  ].find(fs.existsSync)||'';
  if((plan.scenes.some(x=>x.headline||x.caption)||plan.motionSettings.intro.enabled||plan.motionSettings.outro.enabled)&&!fontPath)throw new Error('A supported font is required for scene captions.');
  const tempDir=path.join(outDir,`.omega-project-render-${Date.now()}-${Math.random().toString(16).slice(2,8)}`);
  fs.mkdirSync(tempDir,{recursive:true});
  const args=['-y','-hide_banner','-loglevel','error'];
  const inputIndexes=[];
  plan.scenes.forEach(scene=>{
    if(scene.source){args.push('-stream_loop','-1','-ss',String(scene.sourceStartSeconds||0),'-i',scene.source);}
    else {args.push('-f','lavfi','-i',`color=c=#111827:s=${plan.width}x${plan.height}:r=30:d=${scene.duration}`);}
    inputIndexes.push(inputIndexes.length);
  });
  const audioInputs=[];
  plan.audioClips.forEach((clip)=>{
    if(!path.isAbsolute(clip.path)||!fs.existsSync(clip.path)||!fs.statSync(clip.path).isFile())throw new Error(`Audio timeline source is unavailable: ${clip.name}`);
    const index=inputIndexes.length+audioInputs.length;
    if(clip.loop)args.push('-stream_loop','-1');
    args.push('-i',clip.path);
    audioInputs.push({clip,index});
  });
  let logoIndex=-1;
  const brandForLogo=BrandDesignEngine.normalizeBrandKit(plan.editSettings.brandKit);
  if(brandForLogo.enabled&&brandForLogo.logoPath){
    if(!fs.existsSync(brandForLogo.logoPath)||!fs.statSync(brandForLogo.logoPath).isFile())throw new Error('Selected brand logo is no longer available.');
    if(!/\.(png|webp|jpg|jpeg)$/i.test(brandForLogo.logoPath))throw new Error('Brand logo must be PNG, WebP or JPEG.');
    logoIndex=inputIndexes.length+audioInputs.length;
    args.push('-loop','1','-i',brandForLogo.logoPath);
  }
  const graph=[];
  plan.scenes.forEach((scene,i)=>{
    const crop=scene.smartCrop.enabled?(()=>{
      const b=scene.smartCrop.subjectBox,cx=(b.x+b.width/2).toFixed(5),cy=(b.y+b.height/2).toFixed(5);
      return `crop=${plan.width}:${plan.height}:x='max(0,min(iw-${plan.width},${cx}*iw-${plan.width}/2))':y='max(0,min(ih-${plan.height},${cy}*ih-${plan.height}/2))'`;
    })():`crop=${plan.width}:${plan.height}`;
    const base=`trim=duration=${scene.duration},setpts=PTS-STARTPTS,scale=${plan.width}:${plan.height}:force_original_aspect_ratio=increase,${crop},setsar=1,fps=30,settb=AVTB,format=yuv420p`;
    const motion=MotionGraphicsEngine.sceneMotionFilter(scene.motion.motion,plan.width,plan.height,scene.duration);
    graph.push(`[${inputIndexes[i]}:v]${base}${motion?`,${motion}`:''}[v${i}]`);
  });
  let current='v0',elapsed=plan.scenes[0].duration;
  for(let i=1;i<plan.scenes.length;i++){
    const next=`x${i}`,offset=Math.max(0,elapsed-plan.transitionDuration);
    graph.push(`[${current}][v${i}]xfade=transition=${plan.scenes[i].transition}:duration=${plan.scenes[i].transitionDuration}:offset=${offset.toFixed(3)}[${next}]`);
    current=next;elapsed+=plan.scenes[i].duration-plan.transitionDuration;
  }
  const overlayFilters=[];
  let cursor=0;
  plan.scenes.forEach((scene,i)=>{
    const start=Math.max(0,cursor),end=Math.max(start,cursor+scene.duration);
    if(scene.headline){
      const file=path.join(tempDir,`scene-title-${i}.txt`);
      fs.writeFileSync(file,scene.headline,'utf8');
      const anim=MotionGraphicsEngine.titleAnimationExpressions(scene.motion.titleAnimation,plan.width,plan.height,scene.duration);
      const color=MotionGraphicsEngine.accentColor(scene.motion.accent);
      const local=`(t-${start.toFixed(3)})`;
      const alpha=anim.alpha.replace(/\bt\b/g,local);
      const x=anim.x.replace(/\bt\b/g,local);
      const defaultY=anim.y.replace(/\bt\b/g,local);
      const titlePosition=scene.titlePlacement==='auto'?(scene.smartCrop.enabled?(scene.smartCrop.subjectBox.y+scene.smartCrop.subjectBox.height/2>0.58?'top':'bottom'):'auto'):scene.titlePlacement;
      const y=titlePosition==='top'?'h*0.10':titlePosition==='bottom'?'h*0.82':defaultY;
      const fontSize=Math.round(plan.width*0.045*scene.motion.titleScale);
      overlayFilters.push(`drawbox=x=0:y=ih*0.12:w=iw:h=ih*0.17:color=black@0.28:t=fill:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
      overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(file)}':expansion=none:fontcolor=${color}:fontsize=${fontSize}:borderw=3:bordercolor=black@0.65:x='${x}':y='${y}':alpha='${alpha}':enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    }
    cursor+=scene.duration-(i<plan.scenes.length-1?plan.transitionDuration:0);
  });
  const brand=BrandDesignEngine.normalizeBrandKit(plan.editSettings.brandKit);
  if(brand.enabled&&brand.watermarkEnabled&&(brand.watermark||brand.brandName)){
    const watermarkFile=path.join(tempDir,'brand-watermark.txt');fs.writeFileSync(watermarkFile,brand.watermark||brand.brandName,'utf8');
    const positions={
      'bottom-right':'w-text_w-48:h-text_h-48',
      'bottom-left':'48:h-text_h-48',
      'top-left':'48:48',
      'top-right':'w-text_w-48:48'
    };
    const [wx,wy]=positions[brand.watermarkPosition].split(':');
    const opacity=brand.watermarkOpacity;
    overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(watermarkFile)}':expansion=none:fontcolor=${BrandDesignEngine.color(brand.accent)}@${opacity}:fontsize=${Math.round(plan.width*0.022)}:borderw=1:bordercolor=black@0.35:x=${wx}:y=${wy}`);
  }
  plan.scenes.forEach((scene,i)=>{
    if(!scene.lowerThird.enabled||!scene.lowerThird.title)return;
    const start=Math.max(0,scene.startSeconds),end=Math.min(plan.outputDuration,start+scene.duration);
    const titleFile=path.join(tempDir,`lower-third-title-${i}.txt`),subFile=path.join(tempDir,`lower-third-subtitle-${i}.txt`);
    fs.writeFileSync(titleFile,scene.lowerThird.title,'utf8');fs.writeFileSync(subFile,scene.lowerThird.subtitle||'','utf8');
    const top=scene.lowerThird.position==='top';
    const boxY=top?'h*0.08':'h*0.72';
    const titleY=top?'h*0.105':'h*0.745';
    const accent=BrandDesignEngine.color(scene.lowerThird.accent);
    overlayFilters.push(`drawbox=x=iw*0.055:y=${boxY}:w=iw*0.72:h=ih*0.15:color=black@0.58:t=fill:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    overlayFilters.push(`drawbox=x=iw*0.055:y=${boxY}:w=iw*0.012:h=ih*0.15:color=${accent}:t=fill:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(titleFile)}':expansion=none:fontcolor=white:fontsize=${Math.round(plan.width*0.032)}:borderw=1:bordercolor=black@0.35:x=w*0.085:y=${titleY}:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    if(scene.lowerThird.subtitle)overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(subFile)}':expansion=none:fontcolor=white:fontsize=${Math.round(plan.width*0.021)}:borderw=1:bordercolor=black@0.3:x=w*0.085:y=${top?'h*0.165':'h*0.805'}:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
  });
  const addMotionCard=(kind,config,start,duration)=>{
    if(!config.enabled||!config.title)return;
    const titleFile=path.join(tempDir,`${kind}-title.txt`),subFile=path.join(tempDir,`${kind}-subtitle.txt`);
    fs.writeFileSync(titleFile,config.title,'utf8');fs.writeFileSync(subFile,config.subtitle||'','utf8');
    const end=start+Math.min(duration,config.duration);
    const local=`(t-${start.toFixed(3)})`;
    const alpha=`min(1,${local}/0.55)`;
    overlayFilters.push(`drawbox=x=0:y=0:w=iw:h=ih:color=black@0.42:t=fill:enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(titleFile)}':expansion=none:fontcolor=white:fontsize=${Math.round(plan.width*0.065)}:borderw=3:bordercolor=black@0.5:x=(w-text_w)/2:y=h*0.40:alpha='${alpha}':enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
    if(config.subtitle)overlayFilters.push(`drawtext=fontfile='${escapeFilterPath(fontPath)}':textfile='${escapeFilterPath(subFile)}':expansion=none:fontcolor=white:fontsize=${Math.round(plan.width*0.028)}:borderw=2:bordercolor=black@0.5:x=(w-text_w)/2:y=h*0.52:alpha='${alpha}':enable='between(t,${start.toFixed(3)},${end.toFixed(3)})'`);
  };
  addMotionCard('intro',plan.motionSettings.intro,0,plan.motionSettings.intro.duration);
  addMotionCard('outro',plan.motionSettings.outro,Math.max(0,plan.outputDuration-plan.motionSettings.outro.duration),plan.motionSettings.outro.duration);
  if(logoIndex>=0){
    const logoWidth=Math.max(80,Math.round(plan.width*brandForLogo.logoScale));
    const logoPos={
      'top-left':'32:32','top-right':'W-w-32:32',
      'bottom-left':'32:H-h-32','bottom-right':'W-w-32:H-h-32'
    }[brandForLogo.logoPosition];
    graph.push(`[${logoIndex}:v]scale=${logoWidth}:-1:force_original_aspect_ratio=decrease[brandlogo]`);
    graph.push(`[${current}][brandlogo]overlay=x=${logoPos.split(':')[0]}:y=${logoPos.split(':')[1]}:format=auto:eof_action=repeat:shortest=1[brandedlogo]`);
    current='brandedlogo';
  }
  if(overlayFilters.length)graph.push(`[${current}]${overlayFilters.join(',')}[titled]`);
  let videoLabel=overlayFilters.length?'titled':current;
  if(plan.scenes.some(x=>x.caption)){
    const assFile=path.join(tempDir,'captions.ass');
    PrecisionCaptionEngine.writeAss(assFile,plan.scenes,plan.editSettings,options.wordTimings||{},{width:plan.width,height:plan.height});
    const assLabel='captioned';
    graph.push(`[${videoLabel}]subtitles='${escapeFilterPath(assFile)}'[${assLabel}]`);
    videoLabel=assLabel;
  }
  const masterFilter=AudioMastering.buildMasterFilter(plan.editSettings.audioMastering);
  const voiceLabels=[],musicLabels=[],sfxLabels=[];
  audioInputs.forEach(({clip,index},i)=>{
    const label=`aud${i}`;
    graph.push(AudioTimelineEngine.buildClipFilter(clip,index,label));
    if(clip.trackType==='voice')voiceLabels.push(label);
    else if(clip.trackType==='music')musicLabels.push(label);
    else sfxLabels.push(label);
  });
  const mixBus=(labels,label)=>{
    if(!labels.length)return '';
    if(labels.length===1)return labels[0];
    const inputs=labels.map(x=>`[${x}]`).join('');
    graph.push(`${inputs}amix=inputs=${labels.length}:duration=longest:dropout_transition=0[${label}]`);
    return label;
  };
  const voiceBus=mixBus(voiceLabels,'voicebus');
  const musicBus=mixBus(musicLabels,'musicbus');
  const sfxBus=mixBus(sfxLabels,'sfxbus');
  const finalLabels=[];
  if(voiceBus&&musicBus&&plan.editSettings.ducking){
    graph.push(`[${voiceBus}]asplit=2[voicekey][voiceout]`);
    graph.push(`[${musicBus}][voicekey]sidechaincompress=threshold=0.025:ratio=8:attack=20:release=350[duckedmusic]`);
    finalLabels.push('duckedmusic');
  }else if(musicBus)finalLabels.push(musicBus);
  if(voiceBus)finalLabels.push(voiceBus&&musicBus&&plan.editSettings.ducking?'voiceout':voiceBus);
  if(sfxBus)finalLabels.push(sfxBus);
  if(finalLabels.length){
    if(finalLabels.length===1)graph.push(`[${finalLabels[0]}]${masterFilter},apad,atrim=duration=${plan.outputDuration.toFixed(3)}[aout]`);
    else graph.push(`${finalLabels.map(x=>`[${x}]`).join('')}amix=inputs=${finalLabels.length}:duration=longest:dropout_transition=0,${masterFilter},apad,atrim=duration=${plan.outputDuration.toFixed(3)}[aout]`);
  }
  args.push('-filter_complex',graph.join(';'),'-map',`[${videoLabel}]`);
  if(finalLabels.length)args.push('-map','[aout]','-c:a','aac','-b:a','192k');else args.push('-an');
  args.push('-progress','pipe:1','-nostats','-t',plan.outputDuration.toFixed(3),'-r','30','-c:v','libx264','-preset',plan.preset,'-crf',String(plan.crf),'-pix_fmt','yuv420p','-movflags','+faststart',outputFile);
  onProgress({stage:'rendering',percent:1,message:'Preparing FFmpeg render.'});
  let renderComplete=false;
  try{
    const result=await run(ffmpegPath,args,{onProgress,onChild:options.onChild||(()=>{}),duration:plan.outputDuration});
    if(!result.ok){if(result.code!==undefined&&result.code!==0&&options.isCancelled?.())throw new Error('Render cancelled by user.');throw new Error(`FFmpeg render failed: ${result.error}`);}
    if(!fs.existsSync(outputFile)||fs.statSync(outputFile).size<30000)throw new Error('Render finished but the MP4 output is missing or unexpectedly small.');
    let verified={duration:plan.outputDuration,hasVideo:true,hasAudio:audioInputs.length>0};
    if(ffprobePath&&fs.existsSync(ffprobePath)){
      const probe=await new Promise(resolve=>{
        const child=spawn(ffprobePath,['-v','error','-show_entries','format=duration,size,format_name:stream=codec_type,codec_name,width,height,r_frame_rate','-of','json',outputFile],{windowsHide:true});
        let out='';child.stdout.on('data',d=>out+=d.toString());child.on('close',code=>{try{resolve(code===0?JSON.parse(out):null)}catch{resolve(null)}});child.on('error',()=>resolve(null));
      });
      const videoStream=probe?.streams?.find(x=>x.codec_type==='video');
      if(!videoStream)throw new Error('Rendered file failed FFprobe video-stream validation.');
      const hasAudio=probe.streams.some(x=>x.codec_type==='audio');
      if(audioInputs.length>0&&!hasAudio)throw new Error('Rendered file is missing the requested audio stream.');
      if(Number(videoStream.width)!==plan.width||Number(videoStream.height)!==plan.height)throw new Error('Rendered file resolution does not match the selected export profile.');
      verified={duration:Number(probe.format?.duration)||plan.outputDuration,size:Number(probe.format?.size)||fs.statSync(outputFile).size,hasVideo:true,hasAudio,width:videoStream.width,height:videoStream.height,videoCodec:videoStream.codec_name||'',audioCodec:probe.streams.find(x=>x.codec_type==='audio')?.codec_name||'',container:probe.format?.format_name||'',frameRate:videoStream.r_frame_rate||'30/1'};
    }else verified.size=fs.statSync(outputFile).size;
    onProgress({stage:'complete',percent:100,message:'MP4 export verified.'});
    renderComplete=true;
    return {output:outputFile,...verified,exportPreset:plan.exportPreset,resolution:plan.resolution,quality:plan.quality,sceneCount:plan.scenes.length,sourceDuration:plan.sourceDuration,transitionDuration:plan.transitionDuration,captionCues:PrecisionCaptionEngine.makeCues(plan.scenes,plan.editSettings,options.wordTimings||{}).length,usedBroll:plan.scenes.filter(x=>x.source).length,usedPlaceholders:plan.scenes.filter(x=>!x.source).length};
  }finally{try{fs.rmSync(tempDir,{recursive:true,force:true})}catch{}if(!renderComplete){try{fs.rmSync(outputFile,{force:true})}catch{}}}
}
module.exports={dimensions,normalizeSmartCrop,buildRenderPlan,renderProject,createScenePreviews,createSceneVideoPreview,createContinuousTimelinePreview,createVideoThumbnail,escapeFilterPath};
