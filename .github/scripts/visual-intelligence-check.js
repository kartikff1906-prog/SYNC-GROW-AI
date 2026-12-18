'use strict';
const assert=require('assert');
const fs=require('fs');
const Engine=require('../src/visual-intelligence-engine');
const flat=Buffer.alloc(96*54*3,128),dark=Buffer.alloc(96*54*3,5);
const a=Engine.stats(flat),b=Engine.stats(dark);
assert.strictEqual(a.brightness,128);
assert.strictEqual(a.blackPct,0);
assert.strictEqual(b.blackPct,100);
assert(Engine.scoreFrame(b).score<Engine.scoreFrame(a).score);
(async()=>{
 const project={blueprint:{creativeDirection:{aspectRatio:'9:16'},scenes:[{id:'s1',durationSeconds:5,narration:'Short line'}]}};
 const result=await Engine.analyzeProject(project,{ffmpegPath:process.env.FFMPEG_PATH,aspectRatio:'9:16'});
 assert.strictEqual(result.sceneCount,1);
 assert.strictEqual(result.scenes[0].hasFootage,false);
 assert(result.scenes[0].recommendations.some(x=>x.includes('B-roll')));
 assert.strictEqual(result.isGenerativeAI,false);
 console.log('Visual frame metric math, scoring, missing-footage recommendations and safe capability disclosure checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
