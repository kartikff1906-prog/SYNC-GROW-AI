'use strict';
const VideoProjectEngine = require('./video-project-engine');
const os = require('os');
const cleanPath = value => typeof value === 'string' ? value.trim().slice(0, 4096) : '';

function estimateRenderResources(project, options = {}, deps = {}) {
  const scenes = Array.isArray(project?.blueprint?.scenes) ? project.blueprint.scenes : [];
  const duration = scenes.reduce((sum, scene) => {
    const value = Number(scene.durationSeconds ?? scene.duration ?? scene.durationSec ?? 5);
    return sum + (Number.isFinite(value) && value > 0 ? Math.min(value, 3600) : 5);
  }, 0);
  const resolution = String(options.resolution || options.exportPreset || '1080p').toLowerCase();
  const pixels = resolution.includes('4k') || resolution.includes('2160') ? 3840*2160 :
    resolution.includes('720') ? 1280*720 :
    resolution.includes('480') ? 854*480 : 1920*1080;
  const bitrateMbps = pixels >= 3840*2160 ? 28 : pixels <= 854*480 ? 2.5 : pixels <= 1280*720 ? 5 : 10;
  const estimatedOutputBytes = Math.ceil(duration * bitrateMbps * 1000000 / 8 * 1.12);
  const cpus = typeof deps.cpus === 'function' ? deps.cpus() : os.cpus();
  const totalMemory = typeof deps.totalMemory === 'function' ? deps.totalMemory() : os.totalmem();
  const cpuCount = Math.max(1, Array.isArray(cpus) ? cpus.length : 1);
  const memoryGB = Math.max(0, Number(totalMemory) || 0) / (1024**3);
  const speedFactor = cpuCount >= 12 && memoryGB >= 16 ? 0.65 : cpuCount >= 8 && memoryGB >= 8 ? 0.9 : cpuCount >= 4 ? 1.5 : 2.4;
  const estimatedRenderSeconds = Math.ceil(duration * speedFactor * (pixels/(1920*1080)) ** 0.65);
  const freeBytes = typeof deps.freeBytes === 'function' ? deps.freeBytes(options.outputDirectory) : null;
  const requiredBytes = estimatedOutputBytes + 512*1024*1024;
  const diskKnown = Number.isFinite(freeBytes) && freeBytes >= 0;
  const diskReady = !diskKnown || freeBytes >= requiredBytes;
  const encoder = cpuCount >= 8 && memoryGB >= 8 ? 'H.264 software · medium preset (balanced)' : 'H.264 software · fast preset (lower CPU pressure)';
  const recommendations = [
    {id:'encoder',label:'Encoding profile',value:encoder,reason:'Compatibility-first H.264 recommendation; no hardware encoder is assumed.'},
    {id:'resolution',label:'Resolution',value:resolution.includes('4k')||resolution.includes('2160')?'4K export · confirm source quality':resolution.includes('720')?'720p export':'1080p export',reason:'Choose the lowest resolution that meets the delivery requirement.'},
    {id:'threads',label:'CPU workload',value:`${cpuCount} logical CPU thread(s) detected`,reason:'Keep other heavy applications closed during long exports.'}
  ];
  return {
    durationSeconds:duration,
    estimatedOutputBytes,
    estimatedOutputMB:Math.ceil(estimatedOutputBytes/1048576),
    estimatedRenderSeconds,
    estimatedRenderMinutes:Math.max(1,Math.ceil(estimatedRenderSeconds/60)),
    hardware:{logicalCpuCount:cpuCount,memoryGB:Math.round(memoryGB*10)/10},
    disk:{known:diskKnown,freeBytes:diskKnown?freeBytes:null,requiredBytes,ready:diskReady},
    recommendations,
    disclaimer:'Estimates are heuristic, not benchmarks. Actual file size and render time vary with footage complexity, codec settings, effects, hardware, thermal limits and storage speed.'
  };
}
function runProductionPreflight(project, options = {}, deps = {}) {
  const exists = typeof deps.exists === 'function' ? deps.exists : () => false;
  const issues = [], warnings = [], checks = [];
  const validation = VideoProjectEngine.validateProject(project);
  if (!validation.ok) issues.push(...validation.issues);
  checks.push({id:'project',label:'Project structure',status:validation.ok?'pass':'fail',detail:validation.ok?'Project structure is valid.':validation.issues.join(' ')});
  const scenes = Array.isArray(project?.blueprint?.scenes) ? project.blueprint.scenes : [];
  if (!scenes.length) issues.push('The project has no scenes.');
  checks.push({id:'scenes',label:'Scene plan',status:scenes.length?'pass':'fail',detail:`${scenes.length} planned scene(s).`});
  const assets = Array.isArray(project?.assets) ? project.assets : [];
  const assetById = new Map(assets.map(asset=>[String(asset.id),asset]));
  const missingAssets = [];
  let availableAssets = 0;
  for (const asset of assets) {
    const path = cleanPath(asset.path);
    if (path && exists(path)) availableAssets++;
    else missingAssets.push(asset.name || asset.id || 'Unnamed asset');
  }
  if (missingAssets.length) warnings.push(`${missingAssets.length} referenced asset(s) are unavailable: ${missingAssets.slice(0,5).join(', ')}.`);
  checks.push({id:'assets',label:'Referenced media assets',status:missingAssets.length?'warning':'pass',detail:`${availableAssets} available · ${missingAssets.length} missing of ${assets.length} referenced.`});
  const blocks = Array.isArray(project?.timeline?.sceneBlocks) ? project.timeline.sceneBlocks : [];
  const mapped = new Set();
  for (const block of blocks) {
    const asset = assetById.get(String(block.brollAssetId || ''));
    const candidate = cleanPath(asset?.path || block.brollPath || '');
    if (block.sceneId && candidate && exists(candidate)) mapped.add(String(block.sceneId));
  }
  const fallbackScenes = Math.max(0, scenes.length - mapped.size);
  if (fallbackScenes) warnings.push(`${fallbackScenes} scene(s) will use generated backgrounds/placeholders unless footage is attached.`);
  checks.push({id:'coverage',label:'Scene footage coverage',status:fallbackScenes?'warning':'pass',detail:`${mapped.size}/${scenes.length} scene(s) have an available mapped video asset; fallback backgrounds are supported.`});
  for (const key of ['voiceover','music']) {
    const mediaPath = cleanPath(options[key]);
    if (mediaPath && !exists(mediaPath)) issues.push(`${key} file is missing or inaccessible.`);
    checks.push({id:key,label:key==='voiceover'?'Voiceover file':'Background music file',status:!mediaPath?'optional':exists(mediaPath)?'pass':'fail',detail:!mediaPath?'Not selected (optional).':exists(mediaPath)?'File is accessible.':'Selected file cannot be found.'});
  }
  if (options.useWhisperSync && !cleanPath(options.voiceover)) issues.push('Whisper word synchronization requires a selected voiceover file.');
  if (options.ffmpegAvailable === false) issues.push('FFmpeg engine is missing.');
  checks.push({id:'ffmpeg',label:'FFmpeg engine',status:options.ffmpegAvailable===false?'fail':'pass',detail:options.ffmpegAvailable===false?'FFmpeg is unavailable.':'FFmpeg availability will be confirmed by the render service.'});
  const optimization = estimateRenderResources(project, options, deps);
  if (optimization.disk.known && !optimization.disk.ready) {
    issues.push(`Insufficient free disk space for the estimated export. About ${Math.ceil(optimization.disk.requiredBytes/1048576)} MB is recommended.`);
  }
  checks.push({id:'disk-space',label:'Output disk space',status:!optimization.disk.known?'unknown':optimization.disk.ready?'pass':'fail',detail:!optimization.disk.known?'Free space could not be measured; check the destination drive manually.':`${Math.ceil(optimization.disk.freeBytes/1048576)} MB free · approximately ${Math.ceil(optimization.disk.requiredBytes/1048576)} MB recommended including safety margin.`});
  const output = {ready:issues.length===0,issueCount:issues.length,warningCount:warnings.length,sceneCount:scenes.length,availableFootageScenes:mapped.size,fallbackScenes,checks,issues,warnings,optimization,createdAt:new Date().toISOString(),notice:'Preflight checks local project references and settings. Resource estimates are heuristic and do not guarantee render speed, visual quality, or final playback.'};
  return output;
}
module.exports = {runProductionPreflight,estimateRenderResources};
