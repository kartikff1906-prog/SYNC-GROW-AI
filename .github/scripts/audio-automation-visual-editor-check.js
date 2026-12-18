const fs = require('fs');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
const required = [
  'data-audio-automation-graph', 'data-audio-keyframe-drag',
  'viewBox="0 0 400 100"', 'drag.clip.volumeAutomation[drag.index].timeSeconds',
  'drag.clip.volumeAutomation[drag.index].value', "addEventListener('pointerdown'",
  "addEventListener('pointermove'", "addEventListener('pointerup'",
  "addEventListener('pointercancel'", 'recordAudioEdit();persistAudioTimeline().then(renderAudioTimeline)'
];
for (const token of required) {
  if (!source.includes(token)) throw new Error(`Missing visual audio automation editor contract: ${token}`);
}
if (!source.includes('aria-label="Volume automation graph for')) throw new Error('Automation graph accessibility label is missing.');
console.log('Visual audio automation graph, draggable keyframes and persistence contract verified.');
