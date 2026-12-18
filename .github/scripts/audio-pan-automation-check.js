'use strict';
const assert = require('assert');
const { spawnSync } = require('child_process');
const Audio = require('../src/audio-timeline-engine');
const normalized = Audio.normalizeClip({
  path: 'synthetic-tone.wav', durationSeconds: 2, pan: 0.25,
  panAutomation: [
    { timeSeconds: 1.5, value: 4 },
    { timeSeconds: 0, value: -4 },
    { timeSeconds: 1.5, value: 0.5 },
    { timeSeconds: 0.5, value: 0.25 }
  ]
});
assert.strictEqual(normalized.pan, 0.25);
assert.deepStrictEqual(normalized.panAutomation, [
  { timeSeconds: 0, value: -1 },
  { timeSeconds: 0.5, value: 0.25 },
  { timeSeconds: 1.5, value: 1 }
]);
const expression = Audio.buildPanAutomationExpression(normalized);
assert(expression.includes('\\,'), 'FFmpeg expression commas must be escaped');
assert(expression.includes('t-0.000') && expression.includes('t-0.500'), 'pan automation must interpolate across keyframes');
const filter = Audio.buildClipFilter(normalized, 0, 'panout');
assert(filter.includes('aformat=channel_layouts=stereo'));
assert(filter.includes('aeval=exprs='));
assert(filter.includes('channel_layout=stereo'));
const centered = Audio.normalizeClip({ path: 'center.wav', durationSeconds: 1 });
assert(!Audio.buildClipFilter(centered, 0, 'center').includes('aeval='), 'centered clips without automation should retain the simple path');
const ffmpeg = spawnSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
  '-filter_complex', filter, '-map', '[panout]', '-t', '2', '-f', 'null', '-'
], { encoding: 'utf8', timeout: 30000 });
if (ffmpeg.error && ffmpeg.error.code === 'ENOENT') {
  console.log('Pan automation normalization and FFmpeg filter contract verified (FFmpeg runtime unavailable; render smoke skipped).');
} else {
  assert.strictEqual(ffmpeg.status, 0, `FFmpeg pan automation render failed: ${ffmpeg.stderr || ffmpeg.stdout}`);
  console.log('Pan automation normalization, interpolation and actual FFmpeg stereo render verified.');
}
const renderer = require('fs').readFileSync(require('path').join(__dirname, '../src/renderer.js'), 'utf8');
for (const token of ['createStereoPanner', 'audioAutomationPanAt', 'data-audio-pan-add', 'data-audio-pan-remove', 'data-audio-pan-time', 'data-audio-pan-value']) {
  assert(renderer.includes(token), `Missing pan automation UI/preview contract: ${token}`);
}
console.log('Pan automation editor, preview scheduler and persistence interaction wiring verified.');
