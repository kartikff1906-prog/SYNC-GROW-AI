'use strict';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const os=require('os');
const {spawnSync}=require('child_process');
const R=require('../src/video-project-renderer');
const smart=R.normalizeSmartCrop({enabled:true,subjectBox:{x:.72,y:.64,width:.4,height:.5},confidence:.91});
assert.strictEqual(smart.enabled,true);
assert(smart.subjectBox.x<=.6&&smart.subjectBox.y<=.5);
assert.strictEqual(R.normalizeSmartCrop({enabled:false}).enabled,false);
const project={id:'smart-reframe-check',blueprint:{creativeDirection:{aspectRatio:'9:16'},scenes:[{id:'s1',durationSeconds:3,narration:'',onScreenText:'Focus subject'}]},editSettings:{sceneSettings:{s1:{smartCrop:{enabled:true,subjectBox:{x:.7,y:.55,width:.2,height:.3},confidence:.9},titlePlacement:'auto'}}}};
const plan=R.buildRenderPlan(project,{resolution:'720p'});
assert.strictEqual(plan.scenes[0].smartCrop.enabled,true);
assert(plan.scenes[0].smartCrop.subjectBox.x>.6);
assert.strictEqual(plan.scenes[0].titlePlacement,'auto');
(async()=>{
 const ffmpeg=process.env.FFMPEG_PATH||'/usr/bin/ffmpeg';
 if(!fs.existsSync(ffmpeg)){console.log('Smart reframe unit checks passed; FFmpeg render integration skipped.');return;}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-smart-reframe-'));
 try{
  const input=path.join(dir,'input.mp4'),output=path.join(dir,'output.mp4');
  const made=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24:duration=3','-c:v','libx264','-pix_fmt','yuv420p',input],{encoding:'utf8'});
  if(made.status!==0)throw new Error(made.stderr||'Input fixture generation failed.');
  project.assets=[{id:'a1',kind:'video',sceneId:'s1',path:input,status:'downloaded'}];
  project.timeline={sceneBlocks:[{sceneId:'s1',brollAssetId:'a1'}]};
  const rendered=await R.renderProject({project,options:{resolution:'720p',exportPreset:'social',editSettings:project.editSettings},outputFile:output,ffmpegPath:ffmpeg,ffprobePath:process.env.FFPROBE_PATH||'/usr/bin/ffprobe'});
  assert(fs.existsSync(output));
  assert.strictEqual(rendered.width,720);
  assert.strictEqual(rendered.height,1280);
  const previews=await R.createScenePreviews({project,options:{resolution:'720p',editSettings:project.editSettings},ffmpegPath:ffmpeg});
  assert.strictEqual(previews.previews.length,1);
  const fontPath=['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',path.join(process.env.WINDIR||'C:\\Windows','Fonts','arial.ttf')].find(fs.existsSync)||'';
  const cover=await R.createVideoThumbnail({input,outputFile:path.join(dir,'ai-cover.jpg'),ffmpegPath:ffmpeg,atSeconds:1,title:'SMART THUMBNAIL',subtitle:'Subject-aware cover',fontPath});
  assert(fs.existsSync(cover.thumbnail)&&cover.size>1000);
  console.log('Smart crop FFmpeg export, crop-aware scene preview and title/subtitle thumbnail integration passed.');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});
