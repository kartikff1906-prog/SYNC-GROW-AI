'use strict';
const assert=require('assert');const E=require('../src/creative-export-profiles');
assert(E.list().length>=8,'profiles available');
let r=E.preview({path:'/tmp/reel.mov',kind:'video'},'Instagram');assert(r.ok&&r.profile.ratio==='9:16'&&r.requiresConversion&&r.originalPreserved&&!r.exportPerformed);
r=E.preview({path:'/tmp/thumb.png',kind:'thumbnail'},'YouTube');assert(r.ok&&r.profile.width===1280&&r.profile.height===720);
r=E.preview({path:'/tmp/post.jpg',kind:'image'},'LinkedIn');assert(r.ok&&r.profile.ratio==='1.91:1');
r=E.preview({path:'/tmp/audio.mp3',kind:'audio'},'TikTok');assert(!r.ok);
console.log('Creative export profile checks passed.');
