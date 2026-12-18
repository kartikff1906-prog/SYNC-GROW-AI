'use strict';
const fs=require('fs');
const {spawn}=require('child_process');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function stats(frame){
 const pixels=frame.length/3,ys=new Float64Array(pixels),sat=new Float64Array(pixels);
 let sum=0,sum2=0,satSum=0,black=0,bright=0;
 for(let i=0,p=0;i<frame.length;i+=3,p++){
  const r=frame[i],g=frame[i+1],b=frame[i+2];
  const y=.2126*r+.7152*g+.0722*b;ys[p]=y;sum+=y;sum2+=y*y;
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b);sat[p]=hi?((hi-lo)/hi):0;satSum+=sat[p];
  if(y<18)black++;if(y>242)bright++;
 }
 const mean=sum/pixels,contrast=Math.sqrt(Math.max(0,sum2/pixels-mean*mean));
 let edge=0,edgeCount=0;
 for(let y=1;y<53;y++)for(let x=1;x<95;x++){const i=y*96+x;edge+=Math.abs(ys[i]-ys[i-1])+Math.abs(ys[i]-ys[i-96]);edgeCount++;}
 return {brightness:Math.round(mean),contrast:Math.round(contrast),saturation:Math.round(satSum/pixels*100),blackPct:Math.round(black/pixels*100),highlightPct:Math.round(bright/pixels*100),edgeDensity:Math.round(edge/edgeCount)};
}
function runFrame(ffmpeg,input,atSeconds){
 return new Promise((resolve,reject)=>{
  const args=['-hide_banner','-loglevel','error','-ss',String(Math.max(0,atSeconds)),'-i',input,'-frames:v','1','-vf','scale=96:54:force_original_aspect_ratio=decrease,pad=96:54:(ow-iw)/2:(oh-ih)/2','-f','rawvideo','-pix_fmt','rgb24','pipe:1'];
  const child=spawn(ffmpeg,args,{windowsHide:true});const chunks=[];let err='';
  child.stdout.on('data',d=>chunks.push(d));child.stderr.on('data',d=>err=(err+d.toString()).slice(-3000));
  child.on('error',reject);child.on('close',code=>{const buf=Buffer.concat(chunks);if(code!==0||buf.length<96*54*3)return reject(new Error(err||'Could not sample a video frame.'));resolve(stats(buf.subarray(0,96*54*3)));});
 });
}
function scoreFrame(m){
 let score=100,notes=[];
 if(m.brightness<38){score-=22;notes.push('Frame may be too dark; lift exposure or choose a brighter moment.');}
 else if(m.brightness>220){score-=16;notes.push('Highlights may be clipped; reduce exposure or choose another frame.');}
 if(m.contrast<22){score-=12;notes.push('Low contrast; add separation between subject and background.');}
 if(m.saturation<8){score-=6;notes.push('Muted color; consider a subtle brand-accent treatment.');}
 if(m.blackPct>35){score-=20;notes.push('Large near-black area detected; check for fades or empty frames.');}
 if(m.highlightPct>28){score-=10;notes.push('Large near-white area detected; check for overexposure.');}
 if(m.edgeDensity<3){score-=8;notes.push('Low visual detail; consider a stronger source frame or B-roll.');}
 if(!notes.length)notes.push('Frame metrics look balanced; keep this shot under review.');
 return {score:clamp(score,0,100),notes};
}
async function analyzeProject(project,{ffmpegPath,aspectRatio='9:16'}={}){
 if(!project||!Array.isArray(project.blueprint?.scenes)||!project.blueprint.scenes.length)throw new Error('A project with scenes is required.');
 const ffmpegAvailable=!!(ffmpegPath&&fs.existsSync(ffmpegPath));
 const scenes=project.blueprint.scenes.slice(0,16),results=[];
 for(let i=0;i<scenes.length;i++){
  const scene=scenes[i],block=project.timeline?.sceneBlocks?.find(x=>x.sceneId===scene.id)||{};
  const asset=project.assets?.find(x=>x.id===block.brollAssetId||x.sceneId===scene.id&&x.kind==='video'&&x.status==='downloaded');
  const source=asset?.path||block.brollPath||'';
  const duration=clamp(Number(scene.durationSeconds)||5,1,120);
  const hasFootage=!!(source&&fs.existsSync(source));
  if(hasFootage&&!ffmpegAvailable)throw new Error('FFmpeg is required to sample downloaded footage for local visual analysis.');
  const result={sceneId:scene.id,title:String(scene.onScreenText||scene.title||`Scene ${i+1}`).slice(0,100),duration,hasFootage,aspectRatio,frame:null,score:0,notes:[],recommendations:[]};
  if(result.hasFootage){
   try{result.frame=await runFrame(ffmpegPath,source,Math.max(0,duration*.5));const rated=scoreFrame(result.frame);result.score=rated.score;result.notes=rated.notes;}
   catch(e){result.notes.push(`Frame sampling unavailable: ${e.message}`);}
  }else{result.score=42;result.notes.push('No downloaded footage; scene will use generated background. Add a relevant B-roll clip for stronger visual storytelling.');}
  const words=(String(scene.narration||'').trim().match(/\S+/g)||[]).length;
  if(words>42)result.recommendations.push('Narration is dense for one scene; split the message or extend scene duration.');
  if(result.duration<2.5)result.recommendations.push('Short scene: ensure the visual communicates immediately.');
  if(!result.hasFootage)result.recommendations.push('Prioritize a relevant B-roll search for this scene.');
  result.recommendations.push(aspectRatio==='9:16'?'Keep the main subject centered in the middle 60% width; reserve top/bottom zones for interface and captions.':aspectRatio==='1:1'?'Keep the main subject near center; leave breathing room around square crop edges.':'Keep key action inside the central 80% width and preserve title/caption safe zones.');
  result.thumbnailAdvice=result.frame?(result.score>=75?'Good candidate for a thumbnail frame.': 'Review a brighter or more visually distinct frame before using it as the cover.'):'Add footage before selecting a thumbnail frame.';
  results.push(result);
 }
 const average=Math.round(results.reduce((n,x)=>n+x.score,0)/Math.max(1,results.length));
 const grade=average>=85?'Strong':average>=70?'Good':average>=50?'Needs review':'Improve visuals';
 return {engine:'local-frame-metrics-v1',isGenerativeAI:false,averageScore:average,grade,sceneCount:results.length,scenes:results,summary:`${grade}: ${results.filter(x=>x.hasFootage).length}/${results.length} scenes have footage. Scores are deterministic frame-metric heuristics, not semantic AI or face/object recognition.`};
}
module.exports={analyzeProject,scoreFrame,stats};
