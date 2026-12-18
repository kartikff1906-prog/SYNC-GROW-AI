'use strict';
const assert = require('assert');
const { NETWORKS, validateSchedule } = require('../src/publishing-engine');
const future = new Date(Date.now() + 86400000);
const local = `${future.getFullYear()}-${String(future.getMonth()+1).padStart(2,'0')}-${String(future.getDate()).padStart(2,'0')}T18:30`;
const base = { approved:true, mediaUrl:'https://cdn.example.com/creator.mp4', dateTime:future.toISOString(), dateTimeLocal:local };
assert.deepStrictEqual(Object.keys(NETWORKS).sort(), ['facebook','instagram','linkedin','tiktok','youtube']);
for (const network of Object.keys(NETWORKS)) {
  const mediaType = network === 'instagram' ? 'reel' : network === 'youtube' ? 'short' : 'video';
  const result = validateSchedule({ ...base, network, mediaType });
  assert.strictEqual(result.ok, true, `${network} should validate`);
}
assert.strictEqual(validateSchedule({ ...base, network:'myspace' }).ok, false);
assert.strictEqual(validateSchedule({ ...base, network:'instagram', mediaType:'video' }).ok, false);
assert.strictEqual(validateSchedule({ ...base, mediaUrl:'http://example.com/a.mp4' }).ok, false);
assert.strictEqual(validateSchedule({ ...base, mediaUrl:'https://user:pass@example.com/a.mp4' }).ok, false);
assert.strictEqual(validateSchedule({ ...base, dateTime:new Date(Date.now()-1000).toISOString() }).ok, false);
assert.strictEqual(validateSchedule({ ...base, dateTimeLocal:'tomorrow' }).ok, false);
console.log('Publishing engine checks passed.');
