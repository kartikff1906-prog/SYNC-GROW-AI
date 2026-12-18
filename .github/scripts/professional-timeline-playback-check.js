const fs = require('fs');
const path = require('path');
const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
const required = [
  'continuousTimelineSeek', 'continuousTimelineClock', 'continuousTimelineRuler',
  'continuousTimelinePlayhead', 'continuousTimelineProgress', 'continuousTimelineStop',
  "addEventListener('timeupdate'", "addEventListener('seeked'",
  "addEventListener('play'", "addEventListener('pause'",
  "addEventListener('ended'", 'video.currentTime=Math.max(0,Math.min(totalSeconds,Number(seek.value)||0))'
];
for (const token of required) {
  if (!renderer.includes(token)) throw new Error(`Missing timeline playback contract: ${token}`);
}
if (!renderer.includes('data-preview-jump')) throw new Error('Scene marker seeking is missing.');
console.log('Professional timeline playback UI contract verified.');
