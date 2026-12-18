'use strict';
const assert = require('assert');
const fs = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');
const Audio = require('../src/audio-timeline-engine');
const input = path.join(__dirname, 'audio-automation-tone.wav');
const ffmpeg = '/usr/bin/ffmpeg';
const normalized = Audio.normalizeClip({
  path: input, trackType: 'music', durationSeconds: 2, volume: 1,
  volumeAutomation: [
    { timeSeconds: 1.5, value: 0.2 },
    { timeSeconds: 0.5, value: 0.8 },
    { timeSeconds: 0.5, value: 1.7 },
    { timeSeconds: 99, value: 2.5 },
    { timeSeconds: -1, value: -2 }
  ]
}, 0, 2);
assert.deepStrictEqual(normalized.volumeAutomation, [
  { timeSeconds: 0, value: 0 },
  { timeSeconds: 0.5, value: 0.8 },
  { timeSeconds: 1.5, value: 0.2 },
  { timeSeconds: 2, value: 2.5 }
]);
const filter = Audio.buildClipFilter(normalized, 0, 'automated');
assert(filter.includes("volume='if(lt(t\\,2.000)"), 'FFmpeg filter must include a time-varying gain envelope');
assert(filter.includes('adelay=0|0'));
assert(filter.includes(':eval=frame'), 'automation gain must be evaluated per audio frame');
assert.strictEqual(Audio.buildVolumeAutomationExpression({ volume: 0.6, durationSeconds: 1, volumeAutomation: [] }), '0.600');
if (fs.existsSync(ffmpeg)) {
  const generated = spawnSync(ffmpeg, ['-y','-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:duration=2','-c:a','pcm_s16le',input], { encoding: 'utf8' });
  assert.strictEqual(generated.status, 0, generated.stderr);
  const rendered = spawnSync(ffmpeg, ['-hide_banner','-loglevel','error','-i',input,'-filter_complex',`[0:a]${filter.slice(filter.indexOf(']')+1,filter.lastIndexOf('['))}[out]`,'-map','[out]','-f','null','-'], { encoding: 'utf8' });
  assert.strictEqual(rendered.status, 0, `FFmpeg rejected generated automation filter: ${rendered.stderr}\n${filter}`);
  fs.rmSync(input, { force: true });
}
const renderer = fs.readFileSync(path.join(__dirname, '../src/video-project-renderer.js'), 'utf8');
assert(renderer.includes('AudioTimelineEngine.buildClipFilter'));
console.log('Final-export audio automation normalization, FFmpeg expression and render integration verified.');
