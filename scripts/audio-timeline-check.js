'use strict';
const assert=require('assert');
const Engine=require('../src/audio-timeline-engine');
const clips=Engine.normalizeClips([
 {id:'v1',trackType:'voice',path:'/tmp/voice.wav',startSeconds:0,durationSeconds:12,volume:1.1,fadeInSeconds:0.2},
 {id:'m1',trackType:'music',path:'/tmp/music.wav',startSeconds:0,durationSeconds:30,volume:0.18,loop:true},
 {id:'s1',trackType:'sfx',path:'/tmp/whoosh.wav',startSeconds:4.5,durationSeconds:1.2,volume:0.7,fadeOutSeconds:0.2}
],30);
assert.equal(clips.length,3);
assert.equal(clips[1].loop,true);
assert.equal(clips[2].startSeconds,4.5);
assert.equal(Engine.normalizeClips([{trackType:'voice',path:'/tmp/a.wav',muted:true}],30).length,0);
assert.deepEqual(Engine.normalizeClips([{trackType:'voice',path:'/tmp/a.wav'},{trackType:'sfx',path:'/tmp/b.wav',solo:true}],30).map(x=>x.trackType),['sfx']);
assert.equal(Engine.validateClips([{trackType:'sfx',path:'/tmp/a.wav',startSeconds:29,durationSeconds:5}],30).ok,false);
assert.equal(Engine.validateClips([{trackType:'voice',path:'/tmp/a.wav'}],30).ok,true);
assert.throws(()=>Engine.normalizeClips(Array.from({length:33},(_,i)=>({path:`/tmp/${i}.wav`})),30),/maximum of 32/);
const filter=Engine.buildClipFilter(clips[2],4,'sfx0');
assert(filter.includes('adelay=4500|4500')&&filter.includes('afade=t=out'));
console.log('Audio timeline normalization, solo/mute, bounds and FFmpeg filter checks passed.');
