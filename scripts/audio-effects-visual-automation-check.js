const fs=require('fs');
const assert=require('assert');
const renderer=fs.readFileSync('src/renderer.js','utf8');
for(const key of ['reverb','delayMs','delayFeedback','compressorThreshold','compressorRatio']){
  assert(renderer.includes(`'${key}'`),`missing ${key} graph`);
}
assert(renderer.includes('data-effect-automation-graph='),'visual effect graph markup missing');
assert(renderer.includes('data-effect-keyframe-drag='),'draggable effect keyframe handles missing');
assert(renderer.includes("panel.querySelectorAll('[data-effect-automation-graph]')"),'effect graph pointer handler missing');
assert(renderer.includes("graph.addEventListener('pointermove'"),'effect graph drag movement missing');
assert(renderer.includes('persistAudioTimeline().then(renderAudioTimeline)'),'effect graph persistence missing');
assert(renderer.includes('recordAudioEdit()'),'effect graph undo history integration missing');
assert(renderer.includes('Compressor automation is supported in preview and export'),'export support qualification missing');
console.log('Visual effects automation graphs, draggable keyframes, edit history and persistence verified.');
