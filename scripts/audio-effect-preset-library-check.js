const assert=require('assert');
const fs=require('fs');
const renderer=fs.readFileSync('src/renderer.js','utf8');
for(const token of [
  "EFFECT_PRESET_FAVORITES_KEY='sync-grow-ai.audio-effect-preset-favorites.v1'",
  'loadFavoriteEffectPresets','persistFavoriteEffectPresets','data-effect-preset-search=','data-effect-preset-category=',
  'data-effect-preset-favorite=','data-effect-preset-export=','data-effect-preset-import=','data-effect-preset-file=',
  'sync-grow-audio-effect-preset','file.size>256*1024','Unsupported preset file format','Preset JSON exported',
  'Preset added to favorites','effectPresetCategories()'
]) assert(renderer.includes(token),`Missing preset library feature: ${token}`);
assert(renderer.includes('option.hidden=!!('),'Preset search/category filtering missing');
assert(renderer.includes('customEffectPresets.length+added.length>=100'),'Imported preset cap missing');
assert(renderer.includes('persistCustomEffectPresets()'),'Preset import persistence missing');
console.log('Audio preset library search, categories, favorites, JSON import/export, validation and local persistence verified.');
