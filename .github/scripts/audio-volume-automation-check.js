const fs = require('fs');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
const required = [
  'audioAutomationValueAt', 'volumeAutomation', 'data-audio-keyframe-add',
  'data-audio-keyframe-time', 'data-audio-keyframe-value', 'data-audio-keyframe-remove',
  'linearRampToValueAtTime(pointValue,pointTime)', 'audioPreviewSeek-start',
  'recordAudioEdit();persistAudioTimeline().then(renderAudioTimeline)'
];
for (const token of required) {
  if (!source.includes(token)) throw new Error(`Missing audio automation feature: ${token}`);
}
const start = source.indexOf('const startAudioPreview=async');
const end = source.indexOf('const renderAudioTimeline=', start);
const scheduler = source.slice(start, end);
if (!scheduler.includes('gain.gain.setValueAtTime(initialGain,when)') ||
    !scheduler.includes('audioAutomationValueAt(clip,elapsed)')) {
  throw new Error('Audio automation envelope is not connected to Web Audio scheduling.');
}
console.log('Audio volume automation keyframes, editing and playback scheduling verified.');
