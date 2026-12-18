const assert = require('assert');
const fs = require('fs');
const intelligence = require('../src/audio-preset-revision-intelligence.js');
const renderer = fs.readFileSync('src/renderer.js', 'utf8');
const html = fs.readFileSync('src/index.html', 'utf8');
const entries = [
  {revisionId:'rev-a',deviceId:'desktop',createdAt:'2026-01-01',contentHash:'abc',snapshot:{name:'Clean',category:'Voice',values:{gain:1,eq:2},automation:[]}},
  {revisionId:'rev-b',deviceId:'laptop',createdAt:'2026-01-02',contentHash:'def',snapshot:{name:'Clean',category:'Podcast',values:{gain:1,eq:3},automation:[]}},
  {revisionId:'rev-c',deviceId:'tablet',createdAt:'2026-01-03',contentHash:'ghi'}
];
let meta = intelligence.setBookmark({}, 'rev-a', true);
meta = intelligence.setTags(meta, 'rev-a', ['favorite','voice','favorite']);
assert(meta['rev-a'].bookmarked && meta['rev-a'].tags.length === 2, 'bookmark and unique tags should normalize');
assert(intelligence.filterEntries(entries,'laptop',meta).length === 1, 'search should match device metadata');
assert(intelligence.filterEntries(entries,'favorite',meta).length === 1, 'search should match revision tags');
assert(intelligence.filterEntries(entries,'',meta,true).map(x=>x.revisionId).join() === 'rev-a', 'bookmark filter should retain only bookmarked revisions');
const diff = intelligence.compareSnapshots(entries[0],entries[1]);
assert(diff.available && diff.count === 2, 'snapshot diff should report category and nested value changes');
assert(!intelligence.compareSnapshots(entries[0],entries[2]).available, 'metadata-only revisions must not claim full snapshot comparison');
const plan = intelligence.planCleanup(entries,1,meta,'rev-c');
assert(plan.protected === 1 && !plan.candidates.includes('rev-a') && !plan.candidates.includes('rev-c'), 'cleanup planning must protect bookmarks and current revision');
for (const token of ['data-revision-search','data-revision-bookmarked','data-revision-bookmark','data-revision-tags','data-revision-meta-save','compareSnapshots','filterEntries','Cleanup preview','planCleanup(normalized?.history||[],limit,meta,normalized?.revisionId)']) assert(renderer.includes(token), `Missing explorer integration: ${token}`);
assert(html.includes('audio-preset-revision-intelligence.js'), 'revision intelligence module must load');
assert(html.indexOf('audio-preset-revision-intelligence.js') < html.indexOf('renderer.js'), 'revision intelligence must load before renderer');
console.log('Revision search, bookmark/tag persistence hooks, snapshot field diff and safe cleanup planning verified.');
