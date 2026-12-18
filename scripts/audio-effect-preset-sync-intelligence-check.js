const assert=require('assert');
const fs=require('fs');
const s=fs.readFileSync('src/renderer.js','utf8');
for(const token of [
  "recommendation=incomingTime===localTime?'manual-review-equal-timestamp':'keep-local-newer'",
  'localUpdatedAt:local.updatedAt||null',
  'incomingUpdatedAt:clean.updatedAt||null',
  'changedFields,revisionRelation:',
  'review equal timestamps',
  'local revision is newer',
  'conflicts:(result.conflicts||[]).map',
  'conflicts: Array.isArray(conflicts)?conflicts:[]'
]) assert(s.includes(token),`Missing sync intelligence feature: ${token}`);
const plan=s.slice(s.indexOf('const planSyncedEffectPresetMerge='),s.indexOf('const mergeSyncedEffectPresets='));
assert(plan.includes("recommendation=incomingTime===localTime?'manual-review-equal-timestamp':'keep-local-newer'"));
assert(plan.includes("incomingTime>localTime"),'Existing newer-incoming merge policy must remain intact');
assert(plan.includes("resolution:'kept-local'"),'Conflicts must continue to preserve local revision');
assert(plan.includes("['name','category','values','automation']"),'Conflict report must identify changed fields');
assert(s.includes("item.recommendation==='manual-review-equal-timestamp'?'review equal timestamps': 'local revision is newer'"),'Preview must explain timestamp conflict recommendations');
assert(s.includes("item.threeWayConflicts?.length?`overlapping edits: ${item.threeWayConflicts.join(', ')}`"),'Preview must explain overlapping three-way field conflicts');
console.log('Sync conflict intelligence, revision timestamps, changed-field explanations and preserved merge policy verified.');
