'use strict';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const M=require('../src/motion-graphics-engine');
const R=require('../src/video-project-renderer');
for(const value of ['none','slow-zoom-in','slow-zoom-out','pan-left','pan-right','pan-up','pan-down','cinematic-push'])assert(M.MOTION_PRESETS.has(value));
assert.strictEqual(M.normalizeSceneMotion({motion:'bad'}).motion,'none');
assert.strictEqual(M.normalizeSceneMotion({motion:'pan-left',titleAnimation:'slide-up',accent:'gold'}).accent,'gold');
assert.strictEqual(M.normalizeSceneMotion({motion:'pan-left'}).titleAnimation,'fade');
assert.strictEqual(M.normalizeMotionSettings({intro:{enabled:true,title:'Launch',duration:5},outro:{enabled:true,title:'Subscribe'}}).intro.title,'Launch');
assert.strictEqual(M.normalizeMotionSettings({intro:{duration:99}}).intro.duration,8);
const pan=M.sceneMotionFilter('pan-left',1920,1080,6);
assert(pan.includes('zoompan=')&&pan.includes('1920x1080'));
assert(M.titleAnimationExpressions('slide-up',1920,1080,5).y.includes('t'));
const project={id:'vg-motion-test1',blueprint:{creativeDirection:{aspectRatio:'16:9'},scenes:[
{id:'a',durationSeconds:4,narration:'Opening narration',onScreenText:'Opening'},
{id:'b',durationSeconds:4,narration:'Middle narration',onScreenText:'Middle'}
]}};
const plan=R.buildRenderPlan(project,{editSettings:{sceneSettings:{a:{motionGraphics:{motion:'slow-zoom-in',titleAnimation:'slide-up',accent:'gold'}},b:{motionGraphics:{motion:'pan-right',titleAnimation:'pop'}}},motionGraphics:{intro:{enabled:true,title:'My Intro',subtitle:'Welcome',duration:2},outro:{enabled:true,title:'Thanks',subtitle:'Follow for more',duration:2}}}});
assert.strictEqual(plan.scenes[0].motion.motion,'slow-zoom-in');
assert.strictEqual(plan.scenes[1].motion.motion,'pan-right');
assert.strictEqual(plan.motionSettings.intro.enabled,true);
assert.strictEqual(plan.motionSettings.outro.title,'Thanks');
assert.strictEqual(typeof R.renderProject,'function');
console.log('Motion presets, title animation, accent styles, intro/outro normalization and render-plan integration passed.');
