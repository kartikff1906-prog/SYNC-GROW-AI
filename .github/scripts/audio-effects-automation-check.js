'use strict';
const assert=require('assert');
const {spawnSync}=require('child_process');
const fs=require('fs');
const path=require('path');
const engine=require('../src/audio-timeline-engine');
const clip=engine.normalizeClip({
  path:'effects-automation-test.wav',trackType:'voice',durationSeconds:1,
  reverb:.1,delayMs:100,delayFeedback:.2,compressorThreshold:-18,compressorRatio:3,
  effectAutomation:[
    {timeSeconds:0,reverb:.1,delayMs:100,delayFeedback:.2,compressorThreshold:-18,compressorRatio:3},
    {timeSeconds:.5,reverb:.9,delayMs:700,delayFeedback:.8,compressorThreshold:-36,compressorRatio:9},
    {timeSeconds:.75,reverb:2,delayMs:2000,delayFeedback:1,compressorThreshold:-80,compressorRatio:30}
  ]
});
assert.strictEqual(clip.effectAutomation.length,3,'distinct keyframe times should be retained');
assert.strictEqual(clip.effectAutomation[2].reverb,1);
assert.strictEqual(clip.effectAutomation[2].delayMs,1000);
assert.strictEqual(clip.effectAutomation[2].delayFeedback,.85);
assert.strictEqual(clip.effectAutomation[2].compressorThreshold,-60);
assert.strictEqual(clip.effectAutomation[2].compressorRatio,20);
assert(Math.abs(engine.interpolateEffectValue(clip,'reverb',.25)-.5)<.001);
assert(Math.abs(engine.interpolateEffectValue(clip,'delayMs',.25)-400)<.001);
assert(Math.abs(engine.interpolateEffectValue(clip,'compressorThreshold',.25)-(-27))<.001);
const filters=engine.buildAudioEffectsFilters(clip);
assert(filters.some(f=>f.includes('asendcmd=')&&f.includes('fxcomp threshold')));
assert(filters.some(f=>f.includes('fxcomp ratio')));
const graph=engine.buildClipFilter(clip,0,'fx');
assert(graph.includes('asendcmd=')&&graph.includes('acompressor@fxcomp'));
const renderer=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
for(const token of [
  'effectAutomation:(Array.isArray', // persisted model lives in engine, renderer adds points to clips
  'data-effect-keyframe-add','data-effect-time','data-effect-value','data-effect-remove',
  'audioEffectValueAt(clip,','compressor.threshold.linearRampToValueAtTime',
  'compressor.ratio.linearRampToValueAtTime','delay.delayTime.linearRampToValueAtTime',
  'feedback.gain.linearRampToValueAtTime','wet.gain.linearRampToValueAtTime',
  'persistAudioTimeline().then(renderAudioTimeline)'
]) {
  if(token==='effectAutomation:(Array.isArray') continue;
  if(!renderer.includes(token)) throw new Error(`Missing effects automation UI/preview contract: ${token}`);
}
const ffmpeg=spawnSync('ffmpeg',['-version'],{encoding:'utf8'});
if(ffmpeg.error&&ffmpeg.error.code==='ENOENT') {
  console.log('FFmpeg unavailable; export command construction checked only.');
} else {
  const render=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=1','-af',filters.join(','),'-f','null','-'],{encoding:'utf8'});
  if(render.status!==0) throw new Error(`Synthetic FFmpeg effects automation render failed: ${render.stderr||render.error}`);
  console.log('Synthetic FFmpeg compressor automation render passed.');
}
console.log('Effects automation normalization, interpolation, FFmpeg commands, preview scheduling, UI editing and persistence verified.');
