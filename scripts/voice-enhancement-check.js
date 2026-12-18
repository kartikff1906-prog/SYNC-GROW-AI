'use strict';
const assert = require('assert');
const fs = require('fs');
const Voice = require('../src/voice-enhancement');
for (const preset of ['light', 'balanced', 'studio']) {
  const plan = Voice.buildEnhancementPlan(preset);
  assert(plan.filters.includes('afftdn='), `${preset} must include denoising`);
  assert(plan.filters.includes('highpass='), `${preset} must remove low-frequency rumble`);
  assert(plan.filters.includes('acompressor='), `${preset} must control dynamics`);
  assert(plan.filters.includes('loudnorm='), `${preset} must normalize loudness`);
}
assert.throws(() => Voice.buildEnhancementPlan('extreme'), /supported/);
const result = Voice.summarizeResult({ input: '/tmp/source.wav', output: '/tmp/enhanced.m4a', preset: 'balanced' });
assert.strictEqual(result.originalPreserved, true);
assert.strictEqual(result.codec, 'aac');
assert.throws(() => Voice.summarizeResult({ input: '', output: '/tmp/out.m4a' }), /required/);
const main = fs.readFileSync('src/main.js', 'utf8');
const preload = fs.readFileSync('src/preload.js', 'utf8');
const renderer = fs.readFileSync('src/renderer.js', 'utf8');
assert(main.includes("secureHandle('video-project:enhance-voice'"), 'voice enhancement IPC handler must be registered');
assert(preload.includes('enhanceVideoProjectVoice'), 'preload bridge must be exposed');
assert(renderer.includes('enhanceProjectVoice') && renderer.includes('projectVoiceEnhancementPreset'), 'voice enhancement controls must be wired');
console.log('Voice enhancement checks passed.');
