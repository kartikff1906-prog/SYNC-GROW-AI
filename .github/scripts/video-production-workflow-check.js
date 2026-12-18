'use strict';
const assert=require('assert');
const fs=require('fs');
const main=fs.readFileSync(require.resolve('../src/main.js'),'utf8');
const preload=fs.readFileSync(require.resolve('../src/preload.js'),'utf8');
const renderer=fs.readFileSync(require.resolve('../src/renderer.js'),'utf8');
assert(main.includes("secureHandle('video-project:preview'"));
assert(main.includes("secureHandle('video-project:cancel-render'"));
assert(main.includes('enqueueVideoRender'));
assert(main.includes('activeVideoRenders'));
assert(main.includes('createVideoThumbnail'));
assert(main.includes('thumbnailDataUrl'));
assert(preload.includes("ipcRenderer.invoke('video-project:preview'"));
assert(preload.includes("ipcRenderer.invoke('video-project:cancel-render'"));
assert(renderer.includes('previewDirectedProject'));
assert(renderer.includes('projectExportPreset'));
assert(renderer.includes('projectResolution'));
assert(renderer.includes('cancelDirectedProjectRender'));
assert(renderer.includes('projectRenderProgressBar'));
assert(renderer.includes('onVideoProjectRenderProgress'));


assert(renderer.includes('data-scene-motion='));
assert(renderer.includes('data-scene-title-animation='));
assert(renderer.includes('data-scene-accent='));
assert(renderer.includes('projectIntroEnabled'));
assert(renderer.includes('projectOutroEnabled'));
assert(renderer.includes('projectBrandEnabled'));
assert(renderer.includes('projectWatermarkEnabled'));
assert(renderer.includes('data-lower-third-enabled='));
assert(renderer.includes('data-lower-third-title='));
assert(renderer.includes('Composition:'));


assert(renderer.includes('pickProjectLogo'));
assert(renderer.includes('pickProjectFont'));
assert(renderer.includes('projectBrandTemplate'));
assert(renderer.includes('projectCoverTitle'));
assert(renderer.includes('projectCoverSubtitle'));
assert(main.includes("extensions:['png','webp','jpg','jpeg']"));
assert(main.includes("extensions:['ttf','otf']"));
assert(main.includes("title:payload?.coverTitle||''"));
console.log('Preview, render queue, cancellation, export preset, thumbnail, motion graphics, brand assets and cover UI/IPC wiring checks passed.');

assert(renderer.includes('analyzeProjectVisuals'));
assert(renderer.includes('projectVisualAnalysisResult'));
assert(renderer.includes('analyzeVideoProjectVisuals'));
assert(main.includes("video-project:visual-analysis"));
assert(preload.includes("video-project:visual-analysis"));

assert(renderer.includes('runProjectAIVision'));
assert(renderer.includes('projectAIVisionResult'));
assert(renderer.includes('analyzeVideoProjectWithAI'));
assert(main.includes("video-project:ai-vision"));
assert(preload.includes("video-project:ai-vision"));

assert(renderer.includes('applyAIVisionEdits'));
assert(renderer.includes('generateAIVisionCover'));
assert(renderer.includes('Apply AI crop & title suggestions'));
assert(main.includes("video-project:apply-ai-edits"));
assert(main.includes("video-project:generate-ai-cover"));
assert(preload.includes("applyAIVideoEdits"));
assert(preload.includes("generateAIVideoCover"));

assert(renderer.includes('Apply AI crop & title suggestions'));
assert(main.includes('mergeVideoEditSettings'));

assert(main.includes('VideoQualityAssurance.analyzeQuality') && main.includes('blackdetect') && main.includes('silencedetect'), 'Post-render technical QA must run after export');
assert(renderer.includes('Post-Export Quality Assurance') && renderer.includes('qualityAssurance'), 'Post-export QA report must be displayed');
console.log('Post-export video quality assurance UI and FFmpeg scan wiring verified.');
