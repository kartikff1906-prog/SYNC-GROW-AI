'use strict';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const os=require('os');
const {spawnSync}=require('child_process');
const Engine=require('../src/ai-vision-engine');
assert.strictEqual(Engine.parseJson('```json\n{"ok":true}\n```').ok,true);
const normalized=Engine.normalizeScene({subject_box:{x:0.9,y:0.9,width:0.5,height:0.5},subject_position:'left',thumbnail_score:91,confidence:0.8},{id:'s1',onScreenText:'Test'},0);
assert(normalized.subjectBox.x<=0.5&&normalized.subjectBox.y<=0.5);
assert.strictEqual(normalized.thumbnailScore,91);
assert.strictEqual(normalized.subjectPosition,'left');
(async()=>{
 const ffmpeg=process.env.FFMPEG_PATH||'/usr/bin/ffmpeg';
 if(!fs.existsSync(ffmpeg)){console.log('AI Vision unit checks passed; FFmpeg integration skipped (binary unavailable).');return;}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-vision-check-'));
 try{
  const clip=path.join(dir,'scene.mp4');
  const fixture=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=12:duration=2','-c:v','libx264','-pix_fmt','yuv420p',clip],{encoding:'utf8'});
  if(fixture.status!==0)throw new Error(fixture.stderr||'Fixture render failed.');
  const project={id:'vision-check',blueprint:{scenes:[{id:'s1',durationSeconds:2,onScreenText:'Scene one'},{id:'s2',durationSeconds:3,onScreenText:'No footage'}]},assets:[{id:'a1',kind:'video',sceneId:'s1',path:clip,status:'downloaded'}],timeline:{sceneBlocks:[{sceneId:'s1',brollAssetId:'a1'}]}};
  const oldFetch=global.fetch;let captured;
  global.fetch=async(url,options)=>{captured=JSON.parse(options.body);return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({project_summary:'A test project',overall_visual_consistency:82,continuity_issues:['Check the title style.'],thumbnail_winner_scene_id:'s1',thumbnail_reason:'Clear composition.',scenes:[{scene_id:'s1',visual_summary:'A colorful test pattern.',visible_subjects:['Test pattern'],visible_action:'Static image',setting:'Abstract background',composition:'Centered detail',subject_box:{x:.2,y:.2,width:.6,height:.6},subject_position:'center',crop_recommendations:['Keep centered.'],continuity_notes:'Matches the palette.',thumbnail_score:88,thumbnail_reason:'Strong color.',confidence:.8,uncertainty:'Synthetic test frame.'}]})}}]})};};
  const result=await Engine.analyzeProject(project,{ffmpegPath:ffmpeg,apiKey:'test-key',model:'test-vision',workDir:path.join(dir,'work')});
  global.fetch=oldFetch;
  assert.strictEqual(result.framesAnalyzed,1);
  assert.strictEqual(result.scenesAnalyzed,1);
  assert.strictEqual(result.thumbnailWinnerSceneId,'s1');
  assert(captured.messages[0].role==='system');
  assert(captured.messages[1].content.some(x=>x.type==='image_url'));
  assert(result.notice.includes('sent to OpenAI'));
  console.log('AI Vision frame extraction, image payload, result normalization, subject box and thumbnail recommendation checks passed.');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});
