const fs = require('fs');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
const required = [
  'continuousTimelineAudioSync', 'audioSyncEnabled=false', 'audioSyncGeneration=0',
  'audioSyncTask=Promise.resolve()', 'startAudioPreview(video.currentTime||0)',
  "addEventListener('play'", "addEventListener('pause'", "addEventListener('ended'",
  "addEventListener('seeked'", 'if(audioSyncEnabled)syncPreviewAudio()',
  'audioSyncGeneration++;stopAudioPreview(false)',
  "audioSyncButton.setAttribute('aria-pressed',String(audioSyncEnabled))"
];
for (const token of required) {
  if (!source.includes(token)) throw new Error(`Missing synchronized A/V preview contract: ${token}`);
}
const audioStart = source.indexOf('const startAudioPreview=async');
if (audioStart < 0 || !source.slice(audioStart, audioStart + 12000).includes('source.start(when')) {
  throw new Error('Existing Web Audio clip scheduler is not connected to the preview workflow.');
}
console.log('Synchronized audio/video preview contract verified.');
