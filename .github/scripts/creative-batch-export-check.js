'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const {spawnSync}=require('child_process');const Batch=require('../src/creative-batch-export');
const image={id:'a1',path:'/tmp/creative.png',kind:'image'};const video={id:'v1',path:'/tmp/creative.mp4',kind:'video'};
assert.equal(Batch.plan(image,['instagram_feed','linkedin_image']).jobs.length,2);
assert.equal(Batch.plan(image,['instagram_reel']).ok,false);
assert.equal(Batch.plan(video,['instagram_reel','youtube_short','tiktok_video']).jobs.length,3);
assert.equal(Batch.plan(video,['instagram_feed']).ok,false);
assert.equal(Batch.plan(image,[]).ok,false);
assert.equal(Batch.plan(image,['unknown']).ok,false);
(async()=>{const stopped=await Batch.run({asset:video,profileIds:['instagram_reel','youtube_short'],shouldStop:()=>true});assert.equal(stopped.stopped,true);assert.equal(stopped.completed,0);
 let ffmpeg=process.env.SYNC_GROW_FFMPEG||null;try{if(!ffmpeg)ffmpeg=require('ffmpeg-static')}catch{}if(!ffmpeg||!fs.existsSync(ffmpeg)){const probe=spawnSync('which',['ffmpeg'],{encoding:'utf8'});ffmpeg=probe.status===0?probe.stdout.trim():null;}
 if(ffmpeg){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-grow-batch-'));try{const input=path.join(dir,'source.png');const made=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=red:s=96x64:d=1','-frames:v','1',input]);assert.equal(made.status,0,'fixture image should be generated');const results=await Batch.run({asset:{id:'fixture',path:input,kind:'image'},profileIds:['instagram_feed','linkedin_image'],attempts:{instagram_feed:3,linkedin_image:2},outputDir:path.join(dir,'out'),ffmpegPath:ffmpeg,exportOne:async r=>({asset:{path:r.path}})});assert.equal(results.successCount,2,JSON.stringify(results));assert.equal(results.results.find(x=>x.profileId==='instagram_feed').attempt,3);assert.equal(results.results.find(x=>x.profileId==='linkedin_image').attempt,2);for(const item of results.results){assert(fs.existsSync(item.path));assert(item.size>0);}assert(fs.existsSync(input),'original source must remain');console.log('Creative batch export real FFmpeg integration passed.');}finally{fs.rmSync(dir,{recursive:true,force:true});}}
 else console.log('Creative batch export FFmpeg integration skipped (FFmpeg unavailable).');
 console.log('Creative batch export checks passed.');})().catch(e=>{console.error(e);process.exit(1)});
