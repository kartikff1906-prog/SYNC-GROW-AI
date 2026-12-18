'use strict';

const crypto = require('crypto');

const VERSION = 1;
const PLATFORMS = new Set(['instagram-reels','youtube-shorts','youtube-long','tiktok','facebook-reels','custom']);
const RATIOS = new Set(['9:16','16:9','1:1','custom']);
const TRACK_TYPES = ['video','broll','overlay','voice','music','sfx','captions'];
const clean = (v, max=5000) => typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0,max) : '';
const clamp = (n,min,max,fallback) => Number.isFinite(Number(n)) ? Math.max(min,Math.min(max,Number(n))) : fallback;
const slug = value => clean(value,100).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'video-project';

function inferCategory(text) {
  const s = String(text||'').toLowerCase();
  const rules = [
    ['technology', /ai|artificial intelligence|technology|software|robot|computer|tech/],
    ['business', /business|startup|marketing|sales|finance|revenue|company/],
    ['education', /learn|lesson|tutorial|explain|guide|education|how to/],
    ['science', /science|research|space|physics|biology|chemistry|medical|health/],
    ['storytelling', /story|journey|life|memory|emotional|documentary/],
    ['product', /product|review|unboxing|showcase|brand|feature/]
  ];
  return (rules.find(([,rx])=>rx.test(s))||['general',null])[0];
}
function splitNarrative(script, topic) {
  const source = clean(script,30000);
  const pieces = source.split(/(?<=[.!?।])\s+|\n+/).map(x=>x.trim()).filter(Boolean);
  const units = pieces.length ? pieces : [clean(topic,500)||'Opening visual and core message'];
  return units.slice(0,80);
}
function createBlueprint(input={}) {
  const topic=clean(input.topic,500);
  const script=clean(input.script,30000);
  if (!topic && !script) throw new Error('A topic or script is required to create a production blueprint.');
  const platform=PLATFORMS.has(input.platform)?input.platform:'custom';
  const duration=clamp(input.durationSeconds,5,3600,platform==='youtube-long'?600:30);
  const ratio=RATIOS.has(input.aspectRatio)?input.aspectRatio:(platform==='youtube-long'?'16:9':'9:16');
  const narrative=splitNarrative(script,topic);
  const category=inferCategory(`${topic} ${script}`);
  const secondsPerScene=Math.max(2,Math.round((duration/narrative.length)*10)/10);
  const scenes=narrative.map((line,index)=>({
    id:`scene-${String(index+1).padStart(3,'0')}`,
    order:index+1,
    narration:line,
    purpose:index===0?'hook':index===narrative.length-1?'closing':'explain',
    visualDirection:category==='technology'?'Relevant technology footage, interface details or a clear explanatory visualization.':
      category==='business'?'Relevant workplace, product, chart or business-context footage.':
      category==='science'?'Accurate scientific imagery, diagrams or real-world research context.':
      category==='education'?'Step-by-step demonstration, instructional close-up or explanatory graphic.':
      category==='storytelling'?'Emotionally relevant scene, human detail or contextual establishing shot.':
      category==='product'?'Clear product detail, use case or feature demonstration.':
      'Choose a visual that directly illustrates this narration; avoid generic unrelated stock.',
    shotSuggestion:index===0?'Establishing or strong subject close-up': 'Alternate medium, close-up and contextual B-roll',
    cameraMovement:index===0?'Subtle push-in if it supports the hook':'Static or gentle movement; avoid distracting motion',
    motionGraphic:category==='business'?'Use a labeled chart or metric only when supported by source data.':
      category==='science'?'Use a clearly labeled explanatory diagram when it improves understanding.':
      category==='technology'?'Use a concise UI callout or system diagram when relevant.':'Use kinetic emphasis only for key terms.',
    transition:index===0?'cut':'cut',
    startSeconds:Math.round(index*secondsPerScene*100)/100,
    durationSeconds:Math.round((index===narrative.length-1?duration-index*secondsPerScene:secondsPerScene)*100)/100
  }));
  return {
    version:VERSION,
    createdAt:new Date().toISOString(),
    creativeDirection:{
      topic:topic||script.slice(0,120),
      category,
      audience:clean(input.audience,300)||'General audience',
      emotion:clean(input.emotion,120)||'Clear, engaging and trustworthy',
      style:clean(input.style,120)||'Context-led editorial',
      language:clean(input.language,40)||'English',
      platform,aspectRatio:ratio,durationSeconds:duration
    },
    scenes,
    productionNotes:{
      voiceover:'Use the selected authorized voice; keep delivery natural and intelligible.',
      music:'Select appropriately licensed music; keep narration clearly dominant.',
      captions:'Generate from verified transcription and review names, numbers and technical terms.',
      color:'Correct exposure and white balance before applying a restrained look.',
      qualityGate:['Verify all media references','Check voice and caption synchronization','Inspect black/frozen frames','Check audio clipping and final export metadata']
    }
  };
}
function createTimeline(blueprint) {
  if (!blueprint || !Array.isArray(blueprint.scenes)) throw new Error('A valid production blueprint is required.');
  return {
    version:VERSION,
    fps:30,
    durationSeconds:blueprint.creativeDirection.durationSeconds,
    aspectRatio:blueprint.creativeDirection.aspectRatio,
    tracks:TRACK_TYPES.map((type,index)=>({id:`track-${type}`,type,label:type[0].toUpperCase()+type.slice(1),order:index,locked:type==='captions'?false:false,clips:[]})),
    markers:blueprint.scenes.map(scene=>({id:`marker-${scene.id}`,sceneId:scene.id,timeSeconds:scene.startSeconds,label:`Scene ${scene.order}`})),
    sceneBlocks:blueprint.scenes.map(scene=>({id:`block-${scene.id}`,sceneId:scene.id,startSeconds:scene.startSeconds,durationSeconds:scene.durationSeconds,sourceType:'planned',status:'needs-assets'}))
  };
}
function createProject(input={}) {
  const blueprint=createBlueprint(input);
  const now=new Date().toISOString();
  const id=`vg-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
  return {
    id,version:VERSION,title:clean(input.title,160)||blueprint.creativeDirection.topic.slice(0,100)||'Untitled video',
    createdAt:now,updatedAt:now,status:'blueprint-ready',
    assets:[],blueprint,timeline:createTimeline(blueprint),
    history:[{at:now,action:'project-created',detail:'Production blueprint and editable timeline structure created.'}]
  };
}
function validateProject(project) {
  const issues=[];
  if (!project || typeof project!=='object' || Array.isArray(project)) return {ok:false,issues:['Project must be an object.']};
  if (!/^vg-[a-z0-9-]{8,80}$/.test(project.id||'')) issues.push('Invalid project identifier.');
  if (!project.blueprint || !Array.isArray(project.blueprint.scenes)) issues.push('Missing production blueprint scenes.');
  if (!project.timeline || !Array.isArray(project.timeline.tracks)) issues.push('Missing timeline tracks.');
  if (project.timeline && project.timeline.tracks && project.timeline.tracks.some(t=>!TRACK_TYPES.includes(t.type))) issues.push('Timeline contains an unsupported track type.');
  if (Array.isArray(project.assets) && project.assets.some(a=>!a.id||!['video','audio','image'].includes(a.kind))) issues.push('Project contains an invalid asset record.');
  return {ok:issues.length===0,issues};
}
function addAsset(project, asset={}) {
  const check=validateProject(project);
  if (!check.ok) throw new Error(check.issues.join(' '));
  const kind=['video','audio','image'].includes(asset.kind)?asset.kind:null;
  const filePath=clean(asset.path,4096);
  if (!kind || !filePath) throw new Error('A supported asset kind and local file path are required.');
  const existing=project.assets.find(a=>a.path===filePath);
  if (existing) return {project,added:false,asset:existing};
  const record={id:`asset-${crypto.randomBytes(5).toString('hex')}`,kind,path:filePath,name:clean(asset.name,240)||filePath.split(/[\\/]/).pop(),addedAt:new Date().toISOString(),status:'referenced-not-copied'};
  project.assets.push(record);
  project.updatedAt=new Date().toISOString();
  project.history.push({at:project.updatedAt,action:'asset-referenced',detail:`Referenced ${record.name}; original file was not copied or modified.`});
  return {project,added:true,asset:record};
}
function updateProject(project, patch={}) {
  const check=validateProject(project);
  if (!check.ok) throw new Error(check.issues.join(' '));
  if (patch.title!==undefined) project.title=clean(patch.title,160)||project.title;
  if (patch.status!==undefined && ['blueprint-ready','editing','review','rendered','archived'].includes(patch.status)) project.status=patch.status;
  if (patch.timeline && typeof patch.timeline==='object' && Array.isArray(patch.timeline.audioClips)) {
    const AudioTimelineEngine=require('./audio-timeline-engine');
    if (patch.timeline.audioClips.length>32) throw new Error('A maximum of 32 audio clips is supported per project.');
    const clips=patch.timeline.audioClips.map((clip,index)=>AudioTimelineEngine.normalizeClip(clip,index,project.timeline.durationSeconds||3600)).filter(Boolean);
    project.timeline={...project.timeline,audioClips:clips};
  }
  project.updatedAt=new Date().toISOString();
  project.history.push({at:project.updatedAt,action:'project-updated',detail:patch.timeline?.audioClips?'Project metadata and audio timeline updated.':'Project metadata updated.'});
  return project;
}
module.exports={VERSION,TRACK_TYPES,createBlueprint,createTimeline,createProject,validateProject,addAsset,updateProject,inferCategory};
