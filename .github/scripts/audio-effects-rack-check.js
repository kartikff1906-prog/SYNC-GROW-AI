'use strict';
const assert=require('assert');
const {spawnSync}=require('child_process');
const engine=require('../src/audio-timeline-engine');
const normalized=engine.normalizeClip({
 path:'effects-test.wav',trackType:'voice',durationSeconds:2,
 reverb:1.4,delayMs:1400,delayFeedback:0.99,
 compressorThreshold:-18,compressorRatio:4
});
assert.strictEqual(normalized.reverb,1);
assert.strictEqual(normalized.delayMs,1000);
assert.strictEqual(normalized.delayFeedback,.85);
assert.strictEqual(normalized.compressorThreshold,-18);
assert.strictEqual(normalized.compressorRatio,4);
const filters=engine.buildAudioEffectsFilters(normalized);
assert(filters.some(x=>x.startsWith('aecho=0.85:')),'reverb filter missing');
assert(filters.some(x=>x.startsWith('aecho=1.0:')),'delay filter missing');
assert(filters.some(x=>x.includes('acompressor')),'compressor filter missing');
const graph=engine.buildClipFilter(normalized,0,'fx');
assert(graph.includes('aecho=')&&graph.includes('acompressor'),'effects not integrated in final clip graph');
const renderer=require('fs').readFileSync(require('path').join(__dirname,'../src/renderer.js'),'utf8');
for(const token of ['data-audio-effect="reverb"','data-audio-effect="delayMs"','data-audio-effect="delayFeedback"','data-audio-effect="compressorThreshold"','data-audio-effect="compressorRatio"',"createConvolver()","createDelay(1.1)","createDynamicsCompressor()","persistAudioTimeline().then(renderAudioTimeline)"]){
 if(!renderer.includes(token))throw new Error(`Missing Audio Effects Rack UI/preview contract: ${token}`);
}
const ffmpeg=spawnSync('ffmpeg',['-version'],{encoding:'utf8'});
if(ffmpeg.error&&ffmpeg.error.code==='ENOENT')console.log('FFmpeg unavailable; filter construction checked only.');
else {
 // Use a clean argument list for the runtime render.
 const render=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=0.35','-af',filters.join(','),'-f','null','-'],{encoding:'utf8'});
 if(render.status!==0)throw new Error(`FFmpeg effects render failed: ${render.stderr||render.error}`);
 console.log('Synthetic FFmpeg audio effects render passed.');
}
console.log('Audio Effects Rack normalization, FFmpeg filters, UI and Web Audio preview wiring verified.');
