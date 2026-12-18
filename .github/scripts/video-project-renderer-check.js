'use strict';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const R=require('../src/video-project-renderer');
const source=__filename;
const project={
 id:'vg-test-project01',
 blueprint:{creativeDirection:{aspectRatio:'16:9'},scenes:[
  {id:'scene-001',durationSeconds:6,onScreenText:'Opening title',narration:'A clear opening caption.'},
  {id:'scene-002',durationSeconds:8,onScreenText:'Second scene',narration:'Second scene narration.'},
  {id:'scene-003',durationSeconds:5,onScreenText:'Closing',narration:'A closing caption.'}
 ]},
 timeline:{sceneBlocks:[{sceneId:'scene-002',brollAssetId:'asset-1'}]},
 assets:[{id:'asset-1',kind:'video',path:source,status:'downloaded',sceneId:'scene-002'}]
};
const plan=R.buildRenderPlan(project,{quality:'high'});
const audioPlan=R.buildRenderPlan(project,{audioClips:[{trackType:'voice',path:source,name:'Voice',startSeconds:1,durationSeconds:8,volume:1},{trackType:'sfx',path:source,name:'Whoosh',startSeconds:4,durationSeconds:1.5,volume:0.6}]});
assert.strictEqual(audioPlan.audioClips.length,2);
assert.strictEqual(audioPlan.audioClips[1].startSeconds,4);
assert.strictEqual(audioPlan.audioClips[1].trackType,'sfx');
assert.strictEqual(plan.width,1920);
assert.strictEqual(plan.height,1080);
assert.strictEqual(plan.scenes.length,3);
assert.strictEqual(plan.scenes[1].source,source);
assert.strictEqual(plan.scenes[0].caption,'A clear opening caption.');
assert.strictEqual(plan.transitionDuration,0.35);
assert.strictEqual(plan.outputDuration,18.3);
assert.strictEqual(plan.preset,'slow');
assert.strictEqual(plan.scenes[1].startSeconds,5.65);
const edited=R.buildRenderPlan(project,{editSettings:{transitionDuration:0.5,sceneSettings:{'scene-002':{transition:'wipeleft',duration:9,title:'Edited title',caption:'Edited caption'}}}});
assert.strictEqual(edited.scenes[1].transition,'wipeleft');
assert.strictEqual(edited.scenes[1].duration,9);
assert.strictEqual(edited.scenes[1].headline,'Edited title');
assert.strictEqual(edited.scenes[1].caption,'Edited caption');
assert.strictEqual(edited.scenes[1].startSeconds,5.5);

// Per-scene incoming transition timing overrides the global fallback.
const perSceneTransitions=R.buildRenderPlan(project,{editSettings:{
 transitionDuration:0.5,
 sceneSettings:{
  'scene-002':{transition:'wipeleft',transitionDuration:0.9},
  'scene-003':{transition:'dissolve',transitionDuration:0.2}
 }
}});
assert.strictEqual(perSceneTransitions.scenes[0].transitionDuration,0);
assert.strictEqual(perSceneTransitions.scenes[1].transitionDuration,0.9);
assert.strictEqual(perSceneTransitions.scenes[2].transitionDuration,0.2);
assert.strictEqual(perSceneTransitions.scenes[1].transition,'wipeleft');
assert.strictEqual(perSceneTransitions.scenes[2].transition,'dissolve');
assert(Math.abs(perSceneTransitions.outputDuration-17.9)<0.0001);

// Excessive overlap is bounded to half the shorter adjacent scene (and <= 2s).
const boundedTransitions=R.buildRenderPlan(project,{editSettings:{transitionDuration:0.5,sceneSettings:{
 'scene-002':{transitionDuration:99},
 'scene-003':{transitionDuration:-3}
}}});
assert.strictEqual(boundedTransitions.scenes[1].transitionDuration,2);
assert.strictEqual(boundedTransitions.scenes[2].transitionDuration,0);

const portrait=R.buildRenderPlan({...project,blueprint:{...project.blueprint,creativeDirection:{aspectRatio:'9:16'}}});
assert.strictEqual(portrait.width,1080);
assert.strictEqual(portrait.height,1920);
const social=R.buildRenderPlan(project,{exportPreset:'social',resolution:'720p'});
assert.strictEqual(social.width,1280);
assert.strictEqual(social.height,720);
assert.strictEqual(social.preset,'veryfast');
assert.strictEqual(social.exportPreset,'social');
const fourK=R.buildRenderPlan({...project,blueprint:{...project.blueprint,creativeDirection:{aspectRatio:'9:16'}}},{resolution:'4k'});
assert.strictEqual(fourK.width,2160);
assert.strictEqual(fourK.height,3840);
const square=R.dimensions('1:1');
assert.deepStrictEqual(square,{width:1080,height:1080});
assert.deepStrictEqual(R.dimensions('16:9','720p'),{width:1280,height:720});
assert.deepStrictEqual(R.dimensions('1:1','4k'),{width:2160,height:2160});
assert.strictEqual(typeof R.createScenePreviews,'function');
assert.strictEqual(typeof R.createVideoThumbnail,'function');
assert.throws(()=>R.buildRenderPlan({id:'x',blueprint:{scenes:[]}}));
assert.strictEqual(R.escapeFilterPath(String.raw`C:\Media\clip's.mp4`),String.raw`C\:/Media/clip\'s.mp4`);
console.log('Professional video assembly planning, timing, asset mapping, export resolutions, preview and thumbnail API checks passed.');
