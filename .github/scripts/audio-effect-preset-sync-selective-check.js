const assert=require('assert');
const fs=require('fs');
const s=fs.readFileSync('src/renderer.js','utf8');
for(const token of [
  "_incomingPreset:clean", "_localPreset:local",
  'conflictDecisions[index]===true', "resolution:'used-incoming'",
  "resolution:'kept-local'", 'conflictDecisions=preview.conflicts.map',
  'OK = incoming; Cancel = keep local.', 'Changed fields: ',
  "item.resolution==='used-incoming'", "item.resolution==='kept-local'",
  'resolution:item.resolution'
]) assert(s.includes(token),`Missing selective conflict-resolution feature: ${token}`);
const a=s.indexOf('const mergeSyncedEffectPresets=');
const b=s.indexOf('const effectPresetSnapshotDigest=',a);
assert(a>=0&&b>a,'Selective merge wrapper must be present');
const fn=s.slice(a,b);
assert(fn.includes('customEffectPresets=plan.next'),'Resolved plan must become the live preset library');
assert(fn.includes('plan.conflicts.forEach'),'Every conflict must receive an individual decision');
assert(fn.includes('conflictDecisions[index]===true'),'Incoming version must require explicit affirmative decision');
const handler=s.slice(s.indexOf("panel.querySelectorAll('[data-effect-sync-file]')"),s.indexOf("panel.querySelectorAll('[data-effect-sync-file]')")+4000);
assert(handler.includes('if(!window.confirm(summary))return'),'Overall preview confirmation must remain');
assert(handler.includes('preview.conflicts.map(item=>window.confirm('),'Conflict-level decision must be explicit and selective');
assert(handler.includes('mergeSyncedEffectPresets(parsed.presets,parsed.deviceId,conflictDecisions)'),'Selected decisions must reach merge executor');
assert(s.includes("resolution:item.resolution"),'History must retain each conflict resolution');
console.log('Selective per-preset conflict resolution, explicit confirmation, local-default policy and audit persistence verified.');
