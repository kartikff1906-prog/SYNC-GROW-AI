'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const Engine = require('../src/audio-timeline-engine');
const clip = Engine.normalizeClip({
  path: 'synthetic-eq-tone.wav', durationSeconds: 0.3, eqBass: 1,
  eqAutomation: [
    { timeSeconds: 0, bass: 0, mid: 0, treble: 0 },
    { timeSeconds: 0.15, bass: 6, mid: -3, treble: 4 },
    { timeSeconds: 0.15, bass: 9, mid: 9, treble: 9 },
    { timeSeconds: 4, bass: 30, mid: -30, treble: 30 }
  ]
});
assert.deepStrictEqual(clip.eqAutomation, [
  { timeSeconds: 0, bass: 0, mid: 0, treble: 0 },
  { timeSeconds: 0.15, bass: 6, mid: -3, treble: 4 },
  { timeSeconds: 0.3, bass: 12, mid: -12, treble: 12 }
]);
assert(Math.abs(Engine.interpolateEqValue(clip, 'bass', 0.075) - 3) < 0.001);
assert(Math.abs(Engine.interpolateEqValue(clip, 'mid', 0.075) + 1.5) < 0.001);
const filter = Engine.buildClipFilter(clip, 0, 'eqtest');
assert(filter.includes('equalizer@eq_bass=f=120'));
assert(filter.includes('equalizer@eq_mid=f=1000'));
assert(filter.includes('equalizer@eq_treble=f=8000'));
assert(filter.includes('asendcmd=c='));
assert(filter.includes('eq_bass gain 6.00'));
const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
for (const token of ['3-Band EQ Automation', 'data-eq-keyframe-add', 'data-eq-remove', 'data-eq-band', 'createBiquadFilter', 'audioEqValueAt', 'linearRampToValueAtTime']) {
  assert(renderer.includes(token), `Missing EQ automation UI/preview integration: ${token}`);
}
const ffmpeg = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=120:duration=0.3', '-af', filter.slice(filter.indexOf(']') + 1, filter.lastIndexOf('[')), '-f', 'null', '-'], { encoding: 'utf8' });
if (ffmpeg.error && ffmpeg.error.code === 'ENOENT') {
  console.log('EQ automation normalization, interpolation and UI/preview wiring verified; FFmpeg unavailable, runtime render skipped.');
} else {
  assert.strictEqual(ffmpeg.status, 0, `FFmpeg EQ automation render failed: ${ffmpeg.stderr}`);
  console.log('EQ automation normalization, interpolation, UI/preview wiring and actual FFmpeg runtime render verified.');
}
