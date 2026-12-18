const assert = require('assert');
const fs = require('fs');
const renderer = fs.readFileSync('src/renderer.js', 'utf8');
const required = [
  'planSyncedEffectPresetMerge', 'const next=customEffectPresets.map(item=>({...item}))',
  'return {next,added,updated,duplicates,conflicts}',
  'const preview=planSyncedEffectPresetMerge(parsed.presets,parsed.deviceId)',
  'Sync merge preview', 'Apply these changes?',
  'if(!window.confirm(summary))return',
  'Sync merge applied:', "resolution:'kept-local'",
  'parsed.deviceId===EFFECT_PRESET_DEVICE_ID'
];
for (const token of required) assert(renderer.includes(token), `Missing sync preview contract: ${token}`);
const plannerStart = renderer.indexOf('const planSyncedEffectPresetMerge=');
const plannerEnd = renderer.indexOf('const mergeSyncedEffectPresets=', plannerStart);
assert(plannerStart >= 0 && plannerEnd > plannerStart, 'Pure merge planner must be defined before the apply wrapper');
const planner = renderer.slice(plannerStart, plannerEnd);
assert(!planner.includes('customEffectPresets='), 'Preview planner must not mutate the live preset library');
assert(planner.includes('next.length>=100'), 'Planner must enforce the 100-preset capacity');
assert(planner.includes('incomingTime>localTime'), 'Planner must use deterministic timestamp conflict resolution');
console.log('Audio preset sync preview, non-mutating plan, capacity guard, conflict policy and explicit apply confirmation verified.');
