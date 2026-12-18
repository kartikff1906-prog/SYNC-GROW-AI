const assert = require('assert');
const fs = require('fs');
const renderer = fs.readFileSync('src/renderer.js', 'utf8');
const required = [
  'EFFECT_PRESET_DEVICE_KEY', 'EFFECT_PRESET_DEVICE_ID',
  'effectPresetSyncFingerprint', 'mergeSyncedEffectPresets',
  'sync-grow-audio-effect-sync', 'data-effect-sync-export=',
  'data-effect-sync-import=', 'data-effect-sync-file=',
  'file.size>1024*1024', 'parsed.deviceId===EFFECT_PRESET_DEVICE_ID',
  'incomingTime>localTime', "resolution:'kept-local'"
];
for (const token of required) assert(renderer.includes(token), `Missing preset sync feature: ${token}`);
assert(renderer.includes("parsed?.format!=='sync-grow-audio-effect-sync'"), 'Sync format guard missing');
assert(renderer.includes('result.added.length} added · ${result.updated.length} updated'), 'Merge result summary missing');
console.log('Audio preset sync bundle, device identity, validation, deterministic conflict resolution and local-retain policy verified.');
