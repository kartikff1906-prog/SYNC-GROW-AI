'use strict';
const assert = require('assert');
const fs = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');
const Mastering = require('../src/audio-mastering');

assert.strictEqual(Mastering.buildMasterFilter({ enabled: false }), 'alimiter=limit=0.95', 'disabled mastering must preserve the legacy limiter chain');
for (const preset of ['balanced', 'podcast', 'social', 'cinematic', 'custom']) {
  const settings = Mastering.normalizeSettings({ enabled: true, preset });
  const filter = Mastering.buildMasterFilter(settings);
  assert(filter.includes('loudnorm='), `${preset} must normalize integrated loudness`);
  assert(filter.includes('alimiter='), `${preset} must apply peak limiting`);
  assert(settings.targetLufs >= -24 && settings.targetLufs <= -9);
  assert(settings.truePeakDb >= -3 && settings.truePeakDb <= -0.3);
}
assert.strictEqual(Mastering.normalizeSettings({ enabled: true, targetLufs: -99, truePeakDb: 2 }).targetLufs, -24);
assert.strictEqual(Mastering.normalizeSettings({ enabled: true, targetLufs: -99, truePeakDb: 2 }).truePeakDb, -0.3);
assert(Mastering.buildMasterFilter({ enabled: true, compression: 'light' }).includes('acompressor='));
assert(Mastering.buildMasterFilter({ enabled: true, compression: 'medium' }).includes('acompressor='));
assert(!Mastering.buildMasterFilter({ enabled: true, compression: 'none' }).includes('acompressor='));
const summary = Mastering.summarizeSettings({ enabled: true, preset: 'social' });
assert(summary.active && summary.targetDescription.includes('-14 LUFS'));

const rendererEngine = fs.readFileSync(path.join(__dirname, '../src/video-project-renderer.js'), 'utf8');
const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
assert(rendererEngine.includes("require('./audio-mastering')"));
assert(rendererEngine.includes('AudioMastering.buildMasterFilter'));
assert(renderer.includes('projectMasteringEnabled') && renderer.includes('projectMasteringLufs'));
assert(renderer.includes('masteringPreset?.addEventListener'), 'mastering preset must sync recommended target values');
assert(renderer.includes('audioMastering:{enabled:'));

// Real FFmpeg smoke: process a generated tone through every mastering preset.
const ffmpeg = '/usr/bin/ffmpeg';
if (fs.existsSync(ffmpeg)) {
  for (const preset of ['balanced', 'podcast', 'social', 'cinematic']) {
    const settings = Mastering.normalizeSettings({ enabled: true, preset });
    const filter = Mastering.buildMasterFilter(settings);
    const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.35', '-af', filter, '-f', 'null', '-'], { encoding: 'utf8' });
    assert.strictEqual(result.status, 0, `${preset} FFmpeg filter failed: ${result.stderr}`);
  }
}
console.log('Audio mastering checks passed.');
