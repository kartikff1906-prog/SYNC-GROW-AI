const fs = require('fs');
const assert = require('assert');
const main = fs.readFileSync('src/main.js','utf8');
const preload = fs.readFileSync('src/preload.js','utf8');
const html = fs.readFileSync('src/index.html','utf8');
const renderer = fs.readFileSync('src/renderer.js','utf8');
const videoRenderer = fs.readFileSync('src/video-project-renderer.js','utf8');
const pkg = require('../package.json');
assert.strictEqual(pkg.version, '1.60.0');
assert(main.includes('video-project:director-proposal') && main.includes('video-project:director-proposal:approve') && preload.includes('buildVideoDirectorEditProposal') && renderer.includes('Build Director 2.0 edit proposal'), 'Director 2.0 proposal and approval workflow must be wired');
assert(main.includes('production-assets:export-audit:list') && preload.includes('listCreativeExportAudit') && renderer.includes('Export audit trail & production history'), 'Creative export audit trail must be wired');
assert(main.includes('production-assets:workload-policy:get') && preload.includes('getMediaWorkloadPolicy') && renderer.includes('saveWorkloadPolicy'), 'Media workload scheduler controls must be wired');
assert(main.includes('activeCreativeExportJobId') && main.includes('Another export batch is already running'), 'Media export concurrency must be limited to one active batch');
assert(main.includes('production-assets:export-profile-preview') && preload.includes('previewProductionExportProfile') && renderer.includes('data-asset-export-profile'), 'Creative export profile preview must be wired');
assert(main.includes('production-assets:attach') && preload.includes('attachProductionAsset') && renderer.includes('OMEGA Production Asset Manager & Optimizer 2.0'), 'Production asset manager must be wired');
assert(main.includes('strategy:execution:create') && preload.includes('createStrategyExecutionPlan') && renderer.includes('OMEGA Strategy-to-Execution Planner 2.0'), 'Strategy execution planner must be wired');
assert(main.includes('strategy:execution:add-to-calendar') && preload.includes('addStrategyExecutionPlanToCalendar') && renderer.includes('Add approved ideas to Content Calendar'), 'Approved strategy plan calendar bridge must be wired');
assert(main.includes('ContentCalendarBridge.addApprovedPlan'), 'Calendar bridge must be handled in main process');
assert(main.includes('experiment:strategy:refresh') && preload.includes('refreshExperimentStrategy') && renderer.includes('OMEGA Experiment-to-Strategy Learning Loop 2.0'), 'Experiment-to-Strategy learning loop must be wired');
assert(main.includes('research:evidence:search') && preload.includes('searchResearchEvidence') && renderer.includes('OMEGA Live Evidence Engine 2.0'), 'Live public RSS evidence engine must be wired');
assert(main.includes('setInterval(dispatchDueReminderNotifications, 30 * 1000)') && main.includes('new Notification({title,body'), 'Background desktop reminder notifications must be wired');
assert(main.includes('agent-scheduler:execute') && main.includes('dispatchDueAgentTasks'), 'Supervised scheduled agent execution queue must be wired');
assert(preload.includes('createAgentTaskSchedule') && preload.includes('executeApprovedAgentTask') && renderer.includes('Supervised Agent Task Scheduler'), 'Supervised agent scheduler UI bridge must be wired');
assert(preload.includes('getScheduledNotificationStatus') && preload.includes('scheduled-ops:open'), 'Scheduled notification status and click bridge must exist');
assert(renderer.includes('syncgrow:open-scheduled-ops') && renderer.includes('background check every'), 'Scheduled reminder UI must describe background notifications');
assert(main.includes('safeStorage.encryptString'), 'OS-backed secret encryption must be present');
assert(!main.includes('Buffer.from(text, \'utf8\')'), 'Plaintext secret fallback must not exist');
assert(main.includes('sandbox: true') && main.includes('contextIsolation: true'), 'Electron renderer isolation must be enabled');
assert(main.includes('media:render') && main.includes('ffmpeg-static'), 'FFmpeg render IPC must exist');
assert(main.includes('api.github.com') && main.includes('registry.npmjs.org') && main.includes('hn.algolia.com') && main.includes('huggingface.co'), 'Four public discovery sources must be configured');
assert(preload.includes('renderMedia') && preload.includes('pickMedia'), 'Video production bridge must exist');
assert(main.includes('const requestedAudioClips=Array.isArray(payload?.audioClips)') && renderer.includes('Professional Audio Timeline') && renderer.includes('audioClips:projectAudioClips') && renderer.includes('persistAudioTimeline'), 'Professional multi-track audio timeline must be wired and persisted');
assert(html.includes('data-page="omega"'), 'OMEGA X navigation must exist');
assert(renderer.includes('function pageOmega()') && preload.includes('addOmegaAudienceSegment'), 'OMEGA X UI must be wired');
assert(html.includes('data-page="video"'), 'Video Production navigation must exist');
assert(renderer.includes('function pageVideo()') && renderer.includes('renderVideo'), 'Video Production UI must exist');

assert(fs.existsSync('src/audio-timeline-sync.js'), 'Frame-accurate audio/video sync engine must exist');
assert(preload.includes('audioTimelineSync') && renderer.includes('audioSceneMarkers') && renderer.includes('audioAlignScenes') && renderer.includes('audioValidateSync'), 'Frame snapping, scene markers, alignment and sync validation UI must be wired');
console.log('Professional timeline playback regression integration verified.');
console.log('SYNC GROW AI smoke checks passed.');

assert.ok(fs.existsSync('assets/sync-grow-ai.ico'), 'Windows app icon must exist');
assert.ok(fs.existsSync('assets/sync-grow-ai-logo.png'), 'Brand logo must exist');
assert.ok(fs.existsSync('scripts/install-media-stack.ps1'), 'Media stack installer must exist');
assert(main.includes('omega:growth-loop:create') && main.includes('omega:growth-loop:advance'), 'Supervised growth-loop IPC must exist');
assert(preload.includes('createOmegaGrowthRun') && renderer.includes('Autonomous Growth Loop 2.0'), 'Supervised growth-loop UI must be wired');
console.log('Brand, toolchain and growth-loop assets verified.');

assert(pkg.build.win.icon === 'assets/sync-grow-ai.ico', 'Installer must use the supplied brand icon');
assert(pkg.build.nsis.createDesktopShortcut === true, 'Desktop shortcut must be enabled');
assert(pkg.dependencies.remotion && pkg.dependencies['@remotion/cli'], 'Remotion runtime and CLI must be dependencies');
assert(pkg.dependencies.hyperframes, 'HyperFrames CLI package must be a dependency');
assert(fs.existsSync('OPENMONTAGE_AGPL_NOTICE.md'), 'OpenMontage AGPL notice must be included');
assert(fs.existsSync('AGENT_MEMORY_DESIGN.md'), 'Agent memory contract must be included');
assert(preload.includes('runAgent') && main.includes('agents:run'), 'Agent execution IPC must be wired');
assert(preload.includes('prepareContentPackage') && main.includes('content:prepare'), 'Phase 6 content package IPC must be wired');
assert(renderer.includes('function pageContentLab()') && html.includes('data-page="contentlab"'), 'Content QA Studio must be available');
assert(main.includes('brain:workflow:create') && main.includes('brain:workflow:run') && main.includes('brain:workflow:resume'), 'Central Brain graph workflow IPC must be wired');
assert(preload.includes('createBrainWorkflow') && preload.includes('runBrainWorkflow'), 'Central Brain workflow bridge must be wired');
assert(renderer.includes('runBrainWorkflow') && renderer.includes('Graph Workflow Runner'), 'Central Brain workflow UI must be present');
console.log('Windows installer branding and video toolchain configuration verified.');

const brain = require('../src/agent-brain');
const testDb = brain.ensureBrain({});
if (brain.AGENTS.length !== 17) throw new Error('Expected seventeen specialist agents');
brain.remember(testDb, 'research', 'smoke test memory');
if (testDb.brain.agentMemory.research.runs !== 1) throw new Error('Agent memory persistence contract failed');
if (!brain.agentContext(testDb, 'research').includes('smoke test memory')) throw new Error('Agent memory retrieval failed');
console.log('Agent brain smoke checks passed.');

assert(preload.includes('createReel') && preload.includes('onPipelineProgress') && main.includes('pipeline:createReel'), 'End-to-end Reel pipeline IPC must be wired');
assert(renderer.includes('function pageAutopilot()') && renderer.includes('Generate Script + Render MP4') && renderer.includes('onPipelineProgress'), 'Autopilot Studio UI must exist');
assert(fs.existsSync('src/pipeline.js'), 'Content-to-MP4 pipeline module must exist');
const pipeline = require('../src/pipeline');
assert(typeof pipeline.createContentToMp4 === 'function', 'Pipeline export must be callable');
assert(html.includes('data-page="autopilot"'), 'Autopilot navigation must exist');
console.log('End-to-end content-to-MP4 workflow checks passed.');

assert(main.includes("social:inbox") && main.includes("social:reply") && main.includes("media:analyze"), 'Instagram community review and approved-reply IPC must be wired');
assert(preload.includes('loadSocialInbox') && preload.includes('replyToComment') && preload.includes('analyzeVideo'), 'Community inbox bridge must exist');
assert(renderer.includes('function pageInbox()') && renderer.includes('Approve & send reply') && renderer.includes('AI-analyze this video'), 'Community inbox UI must exist');
const pipelineSource = fs.readFileSync('src/pipeline.js','utf8');
assert(pipelineSource.includes('createVoiceover') && pipelineSource.includes('transcribeAudio') && pipelineSource.includes('getPexelsBroll') && pipelineSource.includes('analyzeVideo'), 'AI voice, timed subtitles and stock B-roll pipeline must exist');
console.log('AI voice, subtitles, stock B-roll and community inbox checks passed.');


const workflows = require('../src/workflow-engine');
const workflowDb = workflows.ensureWorkflowStore({});
const graphNodes = [
  {id:'research',agentId:'research',task:'Research topic',dependsOn:[]},
  {id:'analysis',agentId:'analyst',task:'Analyze topic',dependsOn:['research']},
  {id:'script',agentId:'script',task:'Write script',dependsOn:['analysis']}
];
assert.deepStrictEqual(workflows.validateGraph(graphNodes), ['research','analysis','script']);
assert.throws(()=>workflows.validateGraph([{id:'a',agentId:'research',task:'A',dependsOn:['b']},{id:'b',agentId:'script',task:'B',dependsOn:['a']}]), /cycle/i);
assert.throws(()=>workflows.validateGraph([{id:'a',agentId:'research',task:'A',dependsOn:['missing']}]), /Unknown/);
const savedWorkflow=workflows.createWorkflow(workflowDb,{name:'Smoke workflow',nodes:graphNodes});
(async()=>{
  const executed=await workflows.executeWorkflow(workflowDb,savedWorkflow.id,{runAgent:async ({agentId,inputs})=>`${agentId} done ${inputs.length}`,checkpoint:async()=>{},maxAttempts:2});
  assert.strictEqual(executed.status,'succeeded');
  assert(executed.nodes.every(n=>n.status==='succeeded'));
  const resumable=workflows.createWorkflow(workflowDb,{name:'Retry test',nodes:[{id:'one',agentId:'research',task:'Retry me',dependsOn:[]}]});
  const failed=await workflows.executeWorkflow(workflowDb,resumable.id,{runAgent:async()=>{throw new Error('expected failure');},checkpoint:async()=>{},maxAttempts:2});
  assert.strictEqual(failed.status,'failed');
  const recovered=await workflows.executeWorkflow(workflowDb,resumable.id,{runAgent:async()=> 'recovered',checkpoint:async()=>{},maxAttempts:2});
  assert.strictEqual(recovered.status,'succeeded');
  console.log('Graph orchestration, checkpoint, retry and resume checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});

const memoryEngine = require('../src/memory-engine');
const memoryDb = memoryEngine.ensureMemory({});
memoryEngine.addMemory(memoryDb,{text:'Audience prefers practical tutorial videos with clear subtitles',type:'audience_insight',agent:'performance',tags:['tutorial','audience']});
memoryEngine.addMemory(memoryDb,{text:'Competitor posts short product demos twice weekly',type:'competitor_pattern',agent:'research'});
const memoryHits = memoryEngine.searchMemory(memoryDb,'tutorial audience subtitles',{limit:5});
assert.strictEqual(memoryHits.length,1,'Semantic memory should retrieve relevant local knowledge');
assert.strictEqual(memoryHits[0].type,'audience_insight');
assert.strictEqual(memoryEngine.summarizeLearning(memoryDb).total,2);
const agentIndexedDb = require('../src/agent-brain').ensureBrain({});
require('../src/agent-brain').remember(agentIndexedDb,'research','Found a useful audience tutorial pattern');
assert(agentIndexedDb.brain.semanticMemories.some(m=>m.agent==='research'),'Agent observations must enter semantic memory index');
assert(main.includes("brain:memory:search") && main.includes("brain:memory:learn"), 'Semantic memory IPC must be registered');
assert(preload.includes('searchBrainMemory') && preload.includes('saveBrainMemory'), 'Semantic memory preload bridge must exist');
assert(renderer.includes('Semantic Memory Search') && renderer.includes('searchBrainMemory'), 'Semantic memory UI must be present');
console.log('Phase 3 semantic memory, retrieval, learning summary and UI checks passed.');

const CompetitorEngine = require('../src/competitor-engine');
const competitorDb = CompetitorEngine.ensureCompetitors({});
const competitor = CompetitorEngine.addCompetitor(competitorDb,{name:'Public Creator',url:'https://www.instagram.com/example/',platform:'Instagram'});
CompetitorEngine.addSnapshot(competitorDb,{competitorId:competitor.id,topic:'AI tutorial tips',format:'Reel / Short',views:1000,likes:100,comments:10,shares:5,sourceUrl:'https://www.instagram.com/p/example/'});
CompetitorEngine.addSnapshot(competitorDb,{competitorId:competitor.id,topic:'AI tutorial tips',format:'Carousel',views:500,likes:40,comments:5,shares:2});
const competitorAnalysis=CompetitorEngine.analyze(competitorDb);
assert.strictEqual(competitorAnalysis.competitorCount,1);
assert.strictEqual(competitorAnalysis.contentSamples,2);
assert.strictEqual(competitorAnalysis.patterns[0].topic,'AI tutorial tips');
assert.throws(()=>CompetitorEngine.addCompetitor(competitorDb,{name:'Bad URL',url:'javascript:alert(1)'}),/valid public/);
assert.throws(()=>CompetitorEngine.addSnapshot(competitorDb,{competitorId:competitor.id,topic:'Bad metrics',views:-1}),/Invalid views/);
assert(main.includes("competitors:add") && main.includes("competitors:snapshot") && main.includes("competitors:analysis"),'Competitor intelligence IPC must be registered');
assert(preload.includes('addCompetitorSnapshot') && preload.includes('listCompetitors'),'Competitor intelligence preload bridge must exist');
assert(html.includes('data-page="competitors"') && renderer.includes('function pageCompetitors()'),'Competitor Intelligence UI must be present');
console.log('Phase 4 competitor profiles, public observations, metrics and UI checks passed.');


const StrategyEngine = require('../src/strategy-engine');
const strategyDb = {competitors:[],posts:[{title:'Existing AI tools explained'}],brain:{semanticMemories:[{type:'audience_insight',text:'Audience prefers practical beginner tutorials'}]}};
const tracked = CompetitorEngine.addCompetitor(strategyDb,{name:'Strategy Test Creator',platform:'YouTube'});
CompetitorEngine.addSnapshot(strategyDb,{competitorId:tracked.id,topic:'AI editing workflow',format:'Reel / Short',views:2000,likes:180,comments:20,shares:15});
const strategy = StrategyEngine.buildStrategy(strategyDb,{goal:'Grow creator-tech audience'});
assert.strictEqual(strategy.weeklyCalendar.length,7,'Strategy must create a seven-day calendar');
assert(strategy.opportunities.length>=1,'Recorded competitor patterns should produce opportunities');
assert(strategy.guardrails.some(x=>x.includes('not predictions')),'Strategy must disclose predictive limitations');
assert(strategyDb.strategies[0].id===strategy.id,'Strategy must persist in workspace state');
assert(main.includes("strategy:build") && main.includes("strategy:latest"),'Strategy IPC must be registered');
assert(preload.includes('buildContentStrategy') && preload.includes('getLatestStrategy'),'Strategy preload bridge must exist');
assert(html.includes('data-page="strategy"') && renderer.includes('function pageStrategy()') && renderer.includes('renderStrategy'),'Strategy Lab UI must exist');
console.log('Phase 5 content opportunity scoring, seven-day calendar, persistence and UI checks passed.');

const MediaEngine = require('../video-engine/media-engine');
assert(main.includes('MediaEngine.getRenderProfile') && main.includes('ffprobe-static'), 'Multi-format export and output verification must be wired');
assert(renderer.includes('renderFormat') && renderer.includes('renderResolution') && renderer.includes('renderQuality'), 'Video export controls must be available');
assert(fs.existsSync('scripts/media-engine-check.js'), 'Media engine checks must exist');
console.log('Phase 7 multi-format production and export verification checks passed.');

const PublishingEngine = require('../src/publishing-engine');
assert(main.includes("metricool:schedule") && main.includes('PublishingEngine.validateSchedule'), 'Approval-gated multi-platform scheduler must be wired');
assert(preload.includes('scheduleMetricool'), 'Publishing bridge must be exposed');
assert(renderer.includes('Choose platform: instagram, facebook, tiktok, youtube, linkedin'), 'Approval queue must expose platform selection');
assert(fs.existsSync('scripts/publishing-engine-check.js'), 'Publishing engine validation tests must exist');
assert(main.includes('Duplicate scheduling is blocked'), 'Duplicate remote scheduling must be prevented');
console.log('Phase 8 publishing integration, approval gate and duplicate protection checks passed.');

const perf = require('../src/performance-engine');
assert(main.includes('analytics:record') && main.includes('analytics:get'), 'Performance analytics IPC must be registered');
assert(preload.includes('recordAnalytics') && preload.includes('getAnalytics'), 'Performance analytics bridge must exist');
assert(renderer.includes('function pageAnalytics()') && renderer.includes('saveMetrics'), 'Performance intelligence UI must be present');
assert(fs.existsSync('scripts/performance-engine-check.js'), 'Performance engine checks must be included');
console.log('Phase 9 performance analytics integration verified.');
assert(preload.includes('getEngineeringHealth') && preload.includes('scanEngineeringDependencies'), 'Engineering lab bridge must be exposed');
assert(html.includes('data-page="engineering"'), 'System Health Center navigation must exist');
assert(renderer.includes('function pageEngineering()'), 'System Health Center UI must exist');
assert(main.includes('engineering:scan') && main.includes('engineering:review'), 'Engineering review IPC must be wired');
console.log('System engineering lab wiring verified.');

assert(html.includes('data-page="marketplace"') && renderer.includes('function pageMarketplace()'), 'OMEGA Tool Marketplace UI must exist');
assert(preload.includes('listOmegaMarketplace') && main.includes('omega:marketplace:review'), 'OMEGA Marketplace IPC must be wired');
console.log('OMEGA Tool Discovery & Marketplace wiring verified.');

assert(html.includes('data-page=\"command\"'), 'OMEGA Command Center navigation must exist');
assert(renderer.includes('function pageCommandCenter()') && renderer.includes('UNIFIED COMMAND CENTER'), 'OMEGA Command Center UI must be wired');
console.log('OMEGA Command Center checks passed.');

assert(main.includes('content:production-plan') && preload.includes('buildContentProductionPlan'), 'Creative Production 2.0 IPC must be wired');
assert(renderer.includes('Build production-ready video plan') && renderer.includes('Production timeline'), 'Creative Production 2.0 UI must be wired');
assert(fs.existsSync('src/creative-production-engine.js'), 'Creative Production 2.0 engine must exist');
console.log('Creative Production 2.0 integration verified.');

assert(main.includes('operations:autonomy:set') && main.includes('operations:rollback:apply'), 'Operations governance IPC must exist');
assert(preload.includes('setAutonomyLevel') && renderer.includes('Autonomy & permission governance'), 'Operations governance UI must be wired');

assert(main.includes("video-project:broll-search") && main.includes("video-project:broll-download"), 'B-roll search and download IPC must be wired');
assert(preload.includes('searchVideoProjectBroll') && preload.includes('downloadVideoProjectBroll'), 'B-roll bridge methods must be exposed');
assert(renderer.includes('Find B-roll footage') && renderer.includes('Download & attach to this scene'), 'Scene-level B-roll acquisition UI must be present');

assert(main.includes("video-project:render") && preload.includes('renderVideoProject') && renderer.includes('Render final MP4'), 'Professional multi-scene render IPC and UI must be wired');

assert(main.includes('audio/transcriptions') && main.includes('timestamp_granularities[]'), 'Optional Whisper word-level caption timing must be integrated');
assert(renderer.includes('projectWhisperSync') && renderer.includes('data-scene-transition') && renderer.includes('projectCaptionMode') && renderer.includes('Multi-track timeline overview'), 'Advanced timeline and caption controls must be wired');
assert(preload.includes('renderVideoProject'), 'Project rendering bridge must remain available');

assert(preload.includes('preflightVideoProject') && main.includes("video-project:preflight"), 'Production preflight IPC must be wired');
assert(renderer.includes('Run production preflight') && renderer.includes('productionPreflightResult'), 'Production preflight review UI must exist');
assert(fs.existsSync('src/video-production-preflight.js'), 'Production preflight engine must exist');
console.log('v1.00.0 production preflight integration verified.');

assert(main.includes('availableDiskBytes') && main.includes('freeBytes:availableDiskBytes'), 'Disk-space inspection must be wired into production preflight');
assert(renderer.includes('Smart Render Optimization') && renderer.includes('estimatedRenderMinutes'), 'Smart render optimization UI must be present');
console.log('v1.01.0 smart render optimization integration verified.');

assert(main.includes('VideoQualityAssurance.analyzeQuality') && main.includes('blackdetect') && main.includes('silencedetect'), 'Rendered video QA must be wired');
assert(renderer.includes('qualityAssurance') || renderer.includes('quality-assurance'), 'Render result UI must expose QA details');
console.log('v1.02.0 video quality assurance integration verified.');

assert(fs.existsSync('src/video-timeline-edit-engine.js'), 'Advanced video timeline edit engine must exist');
assert(preload.includes('videoTimelineEdit') && renderer.includes('data-scene-move') && renderer.includes('30 FPS frame step'), 'Frame-precise scene timeline editing UI and preload bridge must be wired');
assert(renderer.includes('moveScene(scenes') && renderer.includes('setSceneDuration(scenes'), 'Scene reorder and duration changes must update the export project blueprint');
assert(renderer.includes('data-scene-split') && renderer.includes('data-scene-trim') && renderer.includes('splitSceneAtPlayhead'), 'Split-at-playhead and source trim controls must be wired');
assert(videoRenderer.includes('sourceStartSeconds') && videoRenderer.includes('sourceSceneId'), 'Source-aware trim and split segments must retain source footage through export');
assert(preload.includes('splitSceneAtPlayhead') && preload.includes('trimSceneEdges') && fs.existsSync('scripts/video-timeline-edit-engine-check.js'), 'Split and trim engine bridge/tests must exist');
console.log('v1.17.0 split-at-playhead and precision source trimming integration verified.');

assert(renderer.includes('data-scene-transition-duration'), 'Per-scene transition duration control must be wired');
