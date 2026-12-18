'use strict';
const assert=require('assert');
const fs=require('fs');
const os=require('os');
const path=require('path');
const {spawnSync}=require('child_process');
const R=require('../src/video-project-renderer');

function findBinary(moduleName,envName,command){
 try{const found=require(moduleName);if(found&&fs.existsSync(found))return found;}catch{}
 if(process.env[envName]&&fs.existsSync(process.env[envName]))return process.env[envName];
 const probe=spawnSync(process.platform==='win32'?'where':'which',[command],{encoding:'utf8'});
 return probe.status===0?probe.stdout.split(/\r?\n/)[0].trim():'';
}
(async()=>{
 const ffmpeg=findBinary('ffmpeg-static','FFMPEG_PATH','ffmpeg');
 if(!ffmpeg){console.log('Continuous timeline FFmpeg runtime check skipped: FFmpeg binary is unavailable.');return;}
 const ffprobe=findBinary('ffprobe-static','FFPROBE_PATH','ffprobe');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-grow-preview-test-'));
 try{
  const source=path.join(dir,'source.mp4');
  const sourceResult=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=s=640x360:r=30:d=2','-c:v','libx264','-pix_fmt','yuv420p',source],{encoding:'utf8'});
  assert.strictEqual(sourceResult.status,0,sourceResult.stderr||'Could not create synthetic source footage.');
  const project={id:'vg-preview-runtime01',blueprint:{creativeDirection:{aspectRatio:'16:9'},scenes:[
   {id:'scene-a',durationSeconds:1.2,sourceStartSeconds:0.2},
   {id:'scene-b',durationSeconds:1.2},
   {id:'scene-c',durationSeconds:1.2}
  ]},timeline:{sceneBlocks:[{sceneId:'scene-a',brollAssetId:'asset-a'}]},assets:[{id:'asset-a',sceneId:'scene-a',kind:'video',status:'downloaded',path:source}]};
  const result=await R.createContinuousTimelinePreview({project,options:{editSettings:{transitionDuration:0.3,sceneSettings:{'scene-b':{transitionDuration:0},'scene-c':{transitionDuration:0.25}}}},ffmpegPath:ffmpeg});
  assert.strictEqual(result.ok,true);
  assert.strictEqual(result.sceneCount,3);
  assert.strictEqual(result.transitionCount,1);
  assert(result.size>1000);
  assert(result.dataUrl.startsWith('data:video/mp4;base64,'));
  const output=path.join(dir,'preview.mp4');
  fs.writeFileSync(output,Buffer.from(result.dataUrl.split(',')[1],'base64'));
  if(ffprobe){
   const probe=spawnSync(ffprobe,['-v','error','-show_entries','stream=codec_name,width,height','-show_entries','format=duration','-of','json',output],{encoding:'utf8'});
   assert.strictEqual(probe.status,0,probe.stderr||'ffprobe could not inspect preview output.');
   const metadata=JSON.parse(probe.stdout);
   assert(metadata.streams.some(x=>x.codec_name==='h264'&&x.width===640));
   assert(Number(metadata.format.duration)>0);
  }
  console.log(`Continuous timeline FFmpeg runtime check passed: ${result.sceneCount} scenes, ${result.transitionCount} xfade, ${result.size} bytes.`);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(error=>{console.error(error.stack||error);process.exit(1);});
