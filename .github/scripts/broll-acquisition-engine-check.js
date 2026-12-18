'use strict';
const assert=require('assert');
const path=require('path');
const B=require('../src/broll-acquisition-engine');
const videos=[
 {id:101,alt:'cinematic mountain hiking sunrise',url:'https://www.pexels.com/video/101/',duration:9,width:1080,height:1920,user:{name:'Creator A'},image:'https://images.pexels.com/a.jpg',video_files:[{id:1,file_type:'video/mp4',quality:'hd',width:1080,height:1920,link:'https://videos.pexels.com/video-files/101/hd.mp4'}]},
 {id:102,alt:'office meeting teamwork',url:'https://www.pexels.com/video/102/',duration:8,width:1920,height:1080,user:{name:'Creator B'},image:'https://images.pexels.com/b.jpg',video_files:[{id:2,file_type:'video/mp4',quality:'hd',width:1920,height:1080,link:'https://videos.pexels.com/video-files/102/hd.mp4'}]},
 {id:103,alt:'mountain trail hiking',url:'https://www.pexels.com/video/103/',duration:7,width:720,height:1280,user:{name:'Creator C'},video_files:[]}
];
const ranked=B.rankCandidates(videos,'mountain hiking sunrise','9:16',8);
assert.strictEqual(ranked.length,2);
assert.strictEqual(ranked[0].id,'101');
assert(ranked[0].score>ranked[1].score);
assert.strictEqual(ranked[0].attribution,'Video by Creator A on Pexels');
assert(B.validateDownloadUrl('https://videos.pexels.com/video-files/1/a.mp4'));
assert(!B.validateDownloadUrl('https://evil.example/videos.pexels.com/a.mp4'));
assert(!B.validateDownloadUrl('http://videos.pexels.com/a.mp4'));
assert.strictEqual(path.normalize(B.safeProjectAssetPath('/user/assets','vg-abc12345','101')),path.normalize(path.join('/user/assets','vg-abc12345','broll','101.mp4')));
assert.throws(()=>B.safeProjectAssetPath('/user/assets','../../x','101'));
console.log('B-roll acquisition ranking, normalization, attribution and path-safety checks passed.');
