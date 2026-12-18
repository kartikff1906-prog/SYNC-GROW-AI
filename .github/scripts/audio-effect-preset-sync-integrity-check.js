const assert = require('assert');
const fs = require('fs');
const renderer = fs.readFileSync('src/renderer.js', 'utf8');
for (const token of [
  'effectPresetSnapshotDigest=', 'fnv1a32-', 'inspectEffectPresetSyncHistory=',
  "integrity:damaged?'damaged':legacy?'legacy':'valid'",
  'beforeDigest:effectPresetSnapshotDigest(beforeSnapshot)',
  'afterDigest:effectPresetSnapshotDigest(afterSnapshot)',
  'Audio Preset Sync Recovery Center', 'Recovery is disabled.',
  'This legacy snapshot has no integrity digest. Continue?',
  'History storage is unreadable. Recovery is disabled.'
]) assert(renderer.includes(token), `Missing integrity/recovery feature: ${token}`);
const a=renderer.indexOf('const effectPresetSnapshotDigest=');
const b=renderer.indexOf('const allEffectPresets=',a);
assert(a>=0&&b>a,'Integrity helpers must be present in preset sync module');
const helpers=renderer.slice(a,b);
assert(helpers.includes('item.beforeDigest!==beforeDigest||item.afterDigest!==afterDigest'),'Both snapshots must be checked');
assert(helpers.includes('slice(0,20)'),'History retention remains bounded');
const dashboard=renderer.slice(renderer.indexOf('const openEffectPresetSyncRecoveryDashboard='),renderer.indexOf('const loadEffectPresetSyncHistory='));
assert(dashboard.includes("item.integrity==='damaged'"),'Damaged history must be blocked');
assert(dashboard.includes("target.integrity==='legacy'"),'Legacy history must be separately confirmed');
assert(dashboard.includes('window.confirm('),'Restore requires explicit confirmation');
console.log('Audio preset sync integrity checks passed: digest generation, health classification, damaged-snapshot blocking, legacy confirmation and bounded history.');
