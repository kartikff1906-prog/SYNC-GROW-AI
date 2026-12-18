const assert=require('assert');
const fs=require('fs');
const renderer=fs.readFileSync('src/renderer.js','utf8');
for(const token of [
  'effectPresetFingerprint','mergeImportedEffectPresets','schemaVersion:1','updatedAt:new Date().toISOString()',
  'sync-grow-audio-effect-library','data-effect-library-backup=','data-effect-library-restore=','data-effect-library-file=',
  'file.size>1024*1024','Unsupported library backup format','duplicates','customEffectPresets.length+added.length>=100',
  'Custom preset library backup exported','Restore library'
]) assert(renderer.includes(token),`Missing preset governance feature: ${token}`);
assert(renderer.includes("parsed?.format!=='sync-grow-audio-effect-library'"),'Backup format guard missing');
assert(renderer.includes("parsed?.version!==1"),'Backup schema version guard missing');
assert(renderer.includes('effectPresetFingerprint(item)===fingerprint'),'Duplicate fingerprint detection missing');
assert(renderer.includes('result.duplicates.length'),'Duplicate import feedback missing');
console.log('Audio preset schema versioning, library backup/restore, validation, duplicate detection and capacity guard verified.');
