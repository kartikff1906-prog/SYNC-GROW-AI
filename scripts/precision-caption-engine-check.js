'use strict';
const assert=require('assert');
const C=require('../src/precision-caption-engine');
const scenes=[
 {id:'s1',durationSeconds:4,startSeconds:0,narration:'Hello world from Sync Grow'},
 {id:'s2',durationSeconds:5,startSeconds:3.65,narration:'Build videos with precision captions'}
];
const word=C.makeCues(scenes,{captionMode:'word'});
assert(word.length,9);
assert.strictEqual(word[0].text,'Hello');
assert(word[0].end>word[0].start);
const phrase=C.makeCues(scenes,{captionMode:'phrase'});
assert(phrase.length<word.length);
assert.strictEqual(phrase[0].text,'Hello world from Sync');
const sentence=C.makeCues(scenes,{captionMode:'sentence'});
assert.strictEqual(sentence.length,2);
const aligned=C.alignWordTimings(scenes,[
 {word:'Hello',start:0.1,end:0.35},{word:'world',start:0.4,end:0.7},
 {word:'from',start:0.75,end:0.9},{word:'Sync',start:0.92,end:1.2},
 {word:'Grow',start:1.25,end:1.5},{word:'Build',start:3.7,end:4.0},
 {word:'videos',start:4.1,end:4.4},{word:'with',start:4.5,end:4.65},
 {word:'precision',start:4.7,end:5.1},{word:'captions',start:5.2,end:5.6}
]);
assert.strictEqual(aligned.s1[0].start,0.1);
assert(Math.abs(aligned.s2[0].start-0.05)<0.0001);
const ass=C.buildAss(scenes,{captionMode:'word',captionPosition:'top',captionStyle:'minimal',captionFontSize:42},aligned);
assert(ass.includes('[Events]'));
assert(ass.includes('Dialogue: 0,0:00:00.10'));
assert(ass.includes('Style: Default,Arial,42'));
assert(C.buildAss(scenes,{captionMode:'phrase'},{},{width:1080,height:1920}).includes('PlayResY: 1920'));
const safe=C.normalizeEditSettings({captionMode:'hack',voiceVolume:9,musicVolume:-1,sceneSettings:{s1:{transition:'malicious'}}},scenes);
assert.strictEqual(safe.captionMode,'phrase');
assert.strictEqual(safe.voiceVolume,2);
assert.strictEqual(safe.musicVolume,0);
assert.strictEqual(safe.sceneSettings.s1.transition,'fade');
console.log('Precision caption cue timing, Whisper word alignment, ASS generation and edit-setting validation checks passed.');
