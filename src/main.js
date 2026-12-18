const { app, BrowserWindow, ipcMain, safeStorage, shell, dialog, Notification } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const http = require('http');
const AgentBrain = require('./agent-brain');
const WorkflowEngine = require('./workflow-engine');
const CompetitorEngine = require('./competitor-engine');
const StrategyEngine = require('./strategy-engine');
const ContentEngine = require('./content-engine');
const CreativeProductionEngine = require('./creative-production-engine');
const MediaEngine = require('../video-engine/media-engine');
const VideoProjectEngine = require('./video-project-engine');
const AIVideoDirector = require('./ai-video-director');
const BrollAcquisitionEngine = require('./broll-acquisition-engine');
const VideoProjectRenderer = require('./video-project-renderer');
const VisualIntelligenceEngine = require('./visual-intelligence-engine');
const AIVisionEngine = require('./ai-vision-engine');
const AIDirectorEditEngine = require('./ai-director-edit-engine');
const VideoProductionPreflight = require('./video-production-preflight');
const VideoQualityAssurance = require('./video-quality-assurance');
const AudioIntelligence = require('./audio-intelligence');
const VoiceEnhancement = require('./voice-enhancement');
const PrecisionCaptionEngine = require('./precision-caption-engine');
const PublishingEngine = require('./publishing-engine');
const PerformanceEngine = require('./performance-engine');
const EngineeringEngine = require('./engineering-engine');
const SelfInspectionEngine = require('./self-inspection-engine');
const OperationsEngine = require('./operations-engine');
const SocialConnectors = require('./social-connectors');
const OmegaEngine = require('./omega-engine');
const AgentDebateEngine = require('./agent-debate-engine');
const OmegaGrowthLoop = require('./omega-growth-loop');
const OmegaMarketplace = require('./omega-marketplace');
const CommunityEngine = require('./community-engine');
const ScheduledOperations = require('./scheduled-operations-engine');
const AgentTaskScheduler = require('./agent-task-scheduler');
const ResearchContentPipeline = require('./research-content-pipeline');
const ResearchEvidenceEngine = require('./research-evidence-engine');
const ClaimLedgerEngine = require('./claim-ledger-engine');
const EvidenceGraphEngine = require('./evidence-graph-engine');
const KnowledgeIntelligenceEngine = require('./knowledge-intelligence-engine');
const AdaptiveLearningEngine = require('./adaptive-learning-engine');
const ExperimentIntelligenceEngine = require('./experiment-intelligence-engine');
const ExperimentStrategyLoop = require('./experiment-strategy-loop');
const StrategyExecutionPlanner = require('./strategy-execution-planner');
const ContentCalendarBridge = require('./content-calendar-bridge');
const ProductionAssetManager = require('./production-asset-manager');
const CreativeAssetValidation = require('./creative-asset-validation');
const CreativeAssetOptimizer = require('./creative-asset-optimizer');
const CreativeExportProfiles = require('./creative-export-profiles');
const CreativeBatchExport = require('./creative-batch-export');
const CreativeExportQueue = require('./creative-export-queue');
const CreativeExportReliability = require('./creative-export-reliability');
const CreativeExportAudit = require('./creative-export-audit');
const CreativeExportAnalytics = require('./creative-export-analytics');
const CreativeSmartOptimizer = require('./creative-smart-optimizer');
const CreativeAssetLifecycle = require('./creative-asset-lifecycle');
const WorkspaceBackupManager = require('./workspace-backup-manager');
const WorkspaceBackupScheduler = require('./workspace-backup-scheduler');
const CloudBackupProviders = require('./cloud-backup-provider-foundation');
const GoogleDriveBackup = require('./google-drive-backup');
const DropboxBackup = require('./dropbox-backup');
const OneDriveBackup = require('./onedrive-backup');
const CloudBackupAutomation = require('./cloud-backup-automation');
const CloudReplicationMonitor = require('./cloud-replication-monitor');
const CloudRecoveryPlanner = require('./cloud-recovery-planner');
const CloudRecoveryVerification = require('./cloud-recovery-verification');
const DisasterRecoveryDrill = require('./disaster-recovery-drill');
const BackupReliabilityIntelligence = require('./backup-reliability-intelligence');
const MediaResourceMonitor = require('./media-resource-monitor');
const MediaWorkloadScheduler = require('./media-workload-scheduler');
const AudioPresetRecoveryPersistence = require('./audio-preset-recovery-persistence');

// IPC is accepted only from this application's packaged/local renderer.
function secureHandle(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    const frameUrl = event.senderFrame?.url || '';
    if (!frameUrl.startsWith('file://') || !frameUrl.endsWith('/src/index.html') && !frameUrl.endsWith('/index.html')) {
      throw new Error(`Blocked IPC from an untrusted renderer (${channel}).`);
    }
    return handler(event, ...args);
  });
}
function isPlainObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null); }
function cleanText(value, max = 5000) { return typeof value === 'string' ? value.replace(/\u0000/g, '').slice(0, max) : ''; }
function resolveFfmpegPath(){const override=process.env.SYNC_GROW_FFMPEG;if(override&&fs.existsSync(override))return override;try{const bundled=require('ffmpeg-static');if(bundled&&fs.existsSync(bundled))return bundled;}catch(_){}return null;}
function availableDiskBytes(target) {
  let candidate=target||app.getPath('videos');
  try {
    while(candidate&&!fs.existsSync(candidate)){const parent=path.dirname(candidate);if(parent===candidate)break;candidate=parent;}
    if(candidate&&fs.statfsSync){const stat=fs.statfsSync(candidate);return Number(stat.bavail)*Number(stat.bsize);}
  } catch {}
  return null;
}
function validateMediaFile(file, kind) {
  const value = cleanText(file, 4096);
  if (!value || !path.isAbsolute(value)) return { ok:false, error:'Choose a valid local media file.' };
  let stat; try { stat = fs.statSync(value); } catch { return { ok:false, error:'The selected media file cannot be found.' }; }
  const allowed = kind === 'audio' ? ['.mp3','.wav','.m4a','.aac'] : ['.mp4','.mov','.mkv','.webm','.m4v'];
  if (!stat.isFile() || !allowed.includes(path.extname(value).toLowerCase())) return { ok:false, error:`Unsupported ${kind} file type.` };
  if (stat.size > 2 * 1024 * 1024 * 1024) return { ok:false, error:'Media file exceeds the 2 GB safety limit.' };
  return { ok:true, path:value, stat };
}

let win;
const activeVideoRenders = new Map();
let videoRenderQueue = Promise.resolve();
let queuedVideoRenders = 0;
function enqueueVideoRender(task,onQueued=()=>{}) {
  const position=++queuedVideoRenders;
  onQueued(position);
  const run=videoRenderQueue.then(task,task);
  videoRenderQueue=run.catch(()=>{});
  return run.finally(()=>{queuedVideoRenders=Math.max(0,queuedVideoRenders-1);});
}
const dataDir = () => path.join(app.getPath('userData'), 'data');
const dbFile = () => path.join(dataDir(), 'workspace.json');
const secretFile = () => path.join(dataDir(), 'secrets.bin');
function defaultDb() { return { schemaVersion: 1, posts: [], activity: [], discoveries: [], profile: { handle: 'Sync Kartik', platform: 'Instagram Creator' }, brain: { lastScan: null, learningLog: [] }, omega: {} }; }
function ensureStore() {
  fs.mkdirSync(dataDir(), { recursive: true });
  if (!fs.existsSync(dbFile())) fs.writeFileSync(dbFile(), JSON.stringify(defaultDb(), null, 2), { mode: 0o600 });
}
function readDb() {
  ensureStore();
  try {
    const parsed = JSON.parse(fs.readFileSync(dbFile(), 'utf8'));
    if (!isPlainObject(parsed)) throw new Error('Workspace database root must be an object.');
    parsed.posts = Array.isArray(parsed.posts) ? parsed.posts : [];
    parsed.activity = Array.isArray(parsed.activity) ? parsed.activity : [];
    parsed.discoveries = Array.isArray(parsed.discoveries) ? parsed.discoveries : [];
    PerformanceEngine.ensure(parsed);
    parsed.schemaVersion = Number(parsed.schemaVersion) || 1;
    CompetitorEngine.ensureCompetitors(parsed);
    StrategyEngine.ensure(parsed);
    WorkflowEngine.ensureWorkflowStore(parsed);
    OperationsEngine.ensure(parsed);
    OmegaEngine.ensure(parsed);
    OmegaGrowthLoop.ensure(parsed);
    OmegaMarketplace.ensure(parsed);
    CommunityEngine.ensure(parsed);
    ScheduledOperations.ensure(parsed);
    AgentTaskScheduler.ensure(parsed);
    ResearchContentPipeline.ensure(parsed);
    ProductionAssetManager.ensure(parsed);
    CompetitorEngine.ensureCompetitors(parsed);
    return AgentBrain.ensureBrain(parsed);
  } catch (error) {
    // Recover the newest valid rotating backup before falling back to an empty workspace.
    for (const suffix of ['.bak1', '.bak2', '.bak3']) {
      try { const backup = JSON.parse(fs.readFileSync(dbFile() + suffix, 'utf8')); if (isPlainObject(backup) && Array.isArray(backup.posts)) { AgentBrain.ensureBrain(backup); OmegaEngine.ensure(backup); OmegaGrowthLoop.ensure(backup); OmegaMarketplace.ensure(backup); OperationsEngine.ensure(backup); ScheduledOperations.ensure(backup); AgentTaskScheduler.ensure(backup); return backup; } } catch (_) {}
    }
    const fallback = defaultDb(); WorkflowEngine.ensureWorkflowStore(fallback); OperationsEngine.ensure(fallback); OmegaEngine.ensure(fallback); OmegaGrowthLoop.ensure(fallback); OmegaMarketplace.ensure(fallback); ScheduledOperations.ensure(fallback); AgentTaskScheduler.ensure(fallback); fallback.brain.learningLog = [{ at:new Date().toISOString(), text:`Workspace recovery used an empty safe state after a database parse failure: ${cleanText(error.message, 180)}` }];
    return AgentBrain.ensureBrain(fallback);
  }
}
function writeDb(db) {
  ensureStore();
  if (!isPlainObject(db)) throw new Error('Refusing to write an invalid workspace database.');
  db.schemaVersion = 1;
  const serialized = JSON.stringify(db, null, 2);
  if (Buffer.byteLength(serialized, 'utf8') > 50 * 1024 * 1024) throw new Error('Workspace database exceeds the 50 MB safety limit.');
  const tmp = dbFile() + '.tmp';
  const fd = fs.openSync(tmp, 'w', 0o600);
  try { fs.writeFileSync(fd, serialized, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  // Rotate backups only after the new temp file is safely written.
  try { if (fs.existsSync(dbFile() + '.bak2')) fs.copyFileSync(dbFile() + '.bak2', dbFile() + '.bak3'); if (fs.existsSync(dbFile() + '.bak1')) fs.copyFileSync(dbFile() + '.bak1', dbFile() + '.bak2'); if (fs.existsSync(dbFile())) fs.copyFileSync(dbFile(), dbFile() + '.bak1'); } catch (_) {}
  fs.renameSync(tmp, dbFile());
}
function readSecrets() {
  try { if (!fs.existsSync(secretFile())) return {}; const raw = fs.readFileSync(secretFile()); if (!safeStorage.isEncryptionAvailable()) return {}; const text = safeStorage.decryptString(raw); return JSON.parse(text); } catch { return {}; }
}
function writeSecrets(obj) {
  const text = JSON.stringify(obj);
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows secure credential storage is unavailable. Secrets were not saved.');
  const raw = safeStorage.encryptString(text);
  const tmp = secretFile() + '.tmp'; fs.writeFileSync(tmp, raw, { mode: 0o600 }); fs.renameSync(tmp, secretFile());
}
async function scanLearningSources() {
  const db = readDb();
  const queries = [
    'AI video editing creator tools',
    'remotion video automation',
    'social media content analytics AI',
    'open source text to video generation'
  ];
  const found = [];
  for (const q of queries) {
    try {
      const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=5`;
      const r = await fetch(url, { headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'SYNC-GROW-AI-Learning-Lab' }, signal: AbortSignal.timeout(12000) });
      if (!r.ok) continue;
      const data = await r.json();
      for (const repo of (data.items || [])) found.push({ id: `gh:${repo.full_name}`, source: 'GitHub', name: repo.full_name, description: repo.description || 'No description provided.', url: repo.html_url, stars: repo.stargazers_count || 0, updatedAt: repo.updated_at, language: repo.language || 'Unknown', status: 'Needs review', reason: `Matched research query: ${q}` });
    } catch (_) {}
  }
  try {
    const r = await fetch('https://registry.npmjs.org/-/v1/search?text=keywords:video%20ai%20creator&size=8', { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(12000) });
    if (r.ok) {
      const data = await r.json();
      for (const item of (data.objects || [])) {
        const pkg = item.package || {};
        found.push({ id: `npm:${pkg.name}`, source: 'npm', name: pkg.name, description: pkg.description || 'No description provided.', url: pkg.links?.npm || `https://www.npmjs.com/package/${pkg.name}`, stars: 0, updatedAt: pkg.date || '', language: 'JavaScript', status: 'Needs review', reason: 'Matched creator/video tooling search.' });
      }
    }
  } catch (_) {}
  // Additional independent public discovery sources: Hacker News and Hugging Face.
  try {
    const r = await fetch('https://hn.algolia.com/api/v1/search?tags=story&query=AI%20video%20creator%20tools&hitsPerPage=8', { signal: AbortSignal.timeout(12000) });
    if (r.ok) { const data = await r.json(); for (const hit of (data.hits || [])) { const url = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`; found.push({ id:`hn:${hit.objectID}`, source:'Hacker News', name:hit.title || 'Community discussion', description:(hit.story_text || '').replace(/<[^>]*>/g,'').slice(0,280) || 'Community discussion about AI and creator technology.', url, stars:Number(hit.points)||0, updatedAt:hit.created_at || '', language:'Community', status:'Needs review', reason:'Public community discussion; validate claims independently.' }); } }
  } catch (_) {}
  try {
    const r = await fetch('https://huggingface.co/api/models?pipeline_tag=text-to-video&sort=downloads&direction=-1&limit=8', { signal: AbortSignal.timeout(12000) });
    if (r.ok) { const data = await r.json(); for (const model of (Array.isArray(data)?data:[])) { const id=model.id || model.modelId; if (!id) continue; found.push({ id:`hf:${id}`, source:'Hugging Face', name:id, description:'Public text-to-video model. Check its model card, license, hardware requirements and usage restrictions.', url:`https://huggingface.co/${id}`, stars:Number(model.likes)||0, updatedAt:model.lastModified || '', language:'AI model', status:'Needs review', reason:'Ranked public model discovery; not automatically downloaded.' }); } }
  } catch (_) {}
  const existing = new Set((db.discoveries || []).map(x => x.id));
  const unique = [...new Map(found.map(x => [x.id, x])).values()];
  const fresh = unique.filter(x => !existing.has(x.id)).slice(0, 50);
  db.discoveries = [...fresh, ...(db.discoveries || [])].slice(0, 100);
  db.brain = db.brain || { learningLog: [] };
  db.brain.lastScan = new Date().toISOString();
  db.brain.learningLog = [{ at: db.brain.lastScan, text: `Learning scan completed: ${unique.length} public items checked across GitHub, npm, Hacker News and Hugging Face; ${fresh.length} new suggestions added.` }, ...(db.brain.learningLog || [])].slice(0, 40);
  db.activity.unshift({ at: db.brain.lastScan, text: `Learning Lab scan complete · ${fresh.length} new discoveries from four public sources` });
  writeDb(db);
  return { ok: true, checked: unique.length, added: fresh.length, lastScan: db.brain.lastScan };
}
function createWindow() {
  win = new BrowserWindow({ width: 1440, height: 920, minWidth: 1100, minHeight: 720, backgroundColor: '#090d18', title: 'SYNC GROW AI', icon: path.join(__dirname, '..', 'assets', 'sync-grow-ai.ico'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, allowRunningInsecureContent: false } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith('file://')) event.preventDefault(); });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.setAppUserModelId('com.syncgrowai.desktop');
function dispatchDueAgentTasks() {
  const db=readDb(); if(db.brain?.operations?.emergencyStop)return {queued:0,paused:true};
  const queued=AgentTaskScheduler.queueDue(db); if(!queued.length)return {queued:0}; writeDb(db);
  if(Notification.isSupported()) for(const job of queued){try{const n=new Notification({title:'Agent task ready for approval',body:`${job.title} · ${job.agentId} · Review in Scheduled Operations`});n.on('click',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus();win.webContents.send('scheduled-ops:open');}});n.show();}catch(_){}}
  return {queued:queued.length};
}
function dispatchDueReminderNotifications() {
  if (!Notification.isSupported()) return { supported:false, count:0 };
  const db=readDb(); const claimed=ScheduledOperations.claimDueNotifications(db);
  if(!claimed.length)return { supported:true, count:0 };
  writeDb(db);
  for(const item of claimed){
    const title=item.missed?`Overdue: ${item.title}`:`Reminder: ${item.title}`;
    const body=[item.type.replace(/_/g,' '),item.details].filter(Boolean).join(' · ').slice(0,220);
    try { const notification=new Notification({title,body, silent:false}); notification.on('click',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus();win.webContents.send('scheduled-ops:open');}}); notification.show(); } catch (_) {}
  }
  return { supported:true, count:claimed.length };
}
app.whenReady().then(() => { ensureStore(); runScheduledWorkspaceBackup(); setInterval(runScheduledWorkspaceBackup, 60 * 1000); runScheduledCloudReplication().catch(()=>{}); setInterval(()=>runScheduledCloudReplication().catch(()=>{}),60*1000); CreativeExportQueue.recover(path.join(app.getPath('userData'),'data','creative-export-queue.json'));  createWindow(); dispatchDueReminderNotifications(); dispatchDueAgentTasks(); setInterval(dispatchDueReminderNotifications, 30 * 1000); setInterval(dispatchDueAgentTasks, 30 * 1000); const d = readDb(); if (!d.brain?.lastScan || Date.now() - new Date(d.brain.lastScan).getTime() > 20 * 60 * 60 * 1000) scanLearningSources().catch(() => {}); setInterval(() => scanLearningSources().catch(() => {}), 24 * 60 * 60 * 1000); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); dispatchDueReminderNotifications(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

secureHandle('production-assets:list',()=>ProductionAssetManager.summary(readDb()));
secureHandle('production-assets:attach',async(_,payload)=>{const db=readDb();const post=db.posts.find(p=>p.id===cleanText(payload?.postId,160));if(!post)return {ok:false,error:'Calendar draft was not found.'};const kind=cleanText(payload?.kind,20).toLowerCase();const filters={image:[{name:'Images',extensions:['png','jpg','jpeg','webp','gif']}],thumbnail:[{name:'Thumbnail images',extensions:['png','jpg','jpeg','webp']}],video:[{name:'Videos',extensions:['mp4','mov','mkv','webm','m4v']}],audio:[{name:'Audio',extensions:['mp3','wav','m4a','aac']}]};if(!filters[kind])return {ok:false,error:'Unsupported asset type.'};const picked=await dialog.showOpenDialog(win,{title:`Attach ${kind} asset`,properties:['openFile'],filters:[...filters[kind]]});if(picked.canceled||!picked.filePaths[0])return {canceled:true};const file=picked.filePaths[0];let stat;try{stat=fs.statSync(file)}catch{return {ok:false,error:'Selected file cannot be read.'}};const r=ProductionAssetManager.add(db,{postId:post.id,filePath:file,name:path.basename(file),size:stat.size,kind});if(r.ok){writeDb(db);return {...r,summary:ProductionAssetManager.summary(db)}}return r;});
secureHandle('production-assets:validate',async(_,payload)=>{const db=readDb();const asset=ProductionAssetManager.list(db).find(x=>x.id===cleanText(payload?.id,100));if(!asset)return {ok:false,error:'Asset link was not found.'};const post=db.posts.find(p=>p.id===asset.postId);const report=await CreativeAssetValidation.inspect(asset,cleanText(post?.platform,40));if(report.ok){const stored=db.productionAssets.find(x=>x.id===asset.id);stored.validation=report;writeDb(db);}return report;});
secureHandle('production-assets:export-profile-preview',(_,payload)=>{const db=readDb();const asset=ProductionAssetManager.list(db).find(x=>x.id===cleanText(payload?.id,100));if(!asset||!asset.exists)return {ok:false,error:'Asset file is missing.'};const post=db.posts.find(p=>p.id===asset.postId);return CreativeExportProfiles.preview(asset,cleanText(post?.platform,40),cleanText(payload?.profileId,80)||undefined);});
secureHandle('production-assets:optimize',async(_,payload)=>{const db=readDb();if(db.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Asset optimization is paused.'};const asset=ProductionAssetManager.list(db).find(x=>x.id===cleanText(payload?.id,100));if(!asset||!asset.exists)return {ok:false,error:'Asset file is missing.'};const ffmpegPath=resolveFfmpegPath();const outputDir=path.join(dataDir(),'optimized-assets');const result=await CreativeAssetOptimizer.optimize(asset,{outputDir,ffmpegPath});if(!result.ok)return result;const added=ProductionAssetManager.add(db,{postId:asset.postId,filePath:result.path,name:result.name,size:result.size,kind:asset.kind});if(!added.ok){try{fs.unlinkSync(result.path)}catch{}return added;}added.asset.optimizedFrom=asset.id;added.asset.optimization={originalSize:result.originalSize,savedBytes:result.savedBytes,savedPercent:result.savedPercent,createdAt:result.createdAt};writeDb(db);return {...result,asset:added.asset,summary:ProductionAssetManager.summary(db)};});
const exportQueueFile=()=>path.join(dataDir(),'creative-export-queue.json');
const exportAuditFile=()=>path.join(dataDir(),'creative-export-audit.json');
secureHandle('production-assets:export-audit:list',(_,payload)=>({ok:true,events:CreativeExportAudit.list(exportAuditFile(),{jobId:cleanText(payload?.jobId,120)||undefined,assetId:cleanText(payload?.assetId,120)||undefined,limit:payload?.limit||200})}));
secureHandle('production-assets:export-audit:report',(_,payload)=>({ok:true,report:CreativeExportAudit.report(exportAuditFile(),{jobId:cleanText(payload?.jobId,120)||undefined,assetId:cleanText(payload?.assetId,120)||undefined})}));
secureHandle('production-assets:export-analytics',()=>({ok:true,analytics:CreativeExportAnalytics.analyze(exportAuditFile(),exportQueueFile())}));
secureHandle('production-assets:smart-optimization:inspect',()=>{const db=readDb();return {ok:true,report:CreativeSmartOptimizer.inspect(ProductionAssetManager.list(db))};});
secureHandle('production-assets:lifecycle:inspect',()=>{const db=readDb();return {ok:true,report:CreativeAssetLifecycle.inspect(ProductionAssetManager.list(db),db.posts||[])};});
const workspaceBackupRoot=()=>path.join(app.getPath('userData'),'workspace-backups');
secureHandle('workspace-backup:cloud-providers',()=>{const secrets=readSecrets(),g=secrets.googleDrive||{},d=secrets.dropbox||{},o=secrets.oneDrive||{};return {ok:true,providers:CloudBackupProviders.listProviders().map(p=>p.id==='google_drive'?{...p,configured:!!g.clientId,connected:!!g.refreshToken,authorizationReady:!!g.refreshToken,setupRequired:g.refreshToken?[]:['Google OAuth client ID (Desktop app)','Enable Google Drive API in Google Cloud Console']}:p.id==='dropbox'?{...p,configured:!!d.clientId,connected:!!d.refreshToken,authorizationReady:!!d.refreshToken,setupRequired:d.refreshToken?[]:['Dropbox App key','Enable files.content.write and files.content.read scopes']}:p.id==='onedrive'?{...p,configured:!!o.clientId,connected:!!o.refreshToken,authorizationReady:!!o.refreshToken,setupRequired:o.refreshToken?[]:['Microsoft Entra app client ID','Configure public client flow and Files.ReadWrite.AppFolder permission']}:p),notice:'Google Drive, Dropbox and OneDrive backup providers are available when configured.'};});
secureHandle('workspace-backup:dropbox-connect',async(_,payload)=>{const clientId=cleanText(payload?.clientId,512).trim();if(!clientId)return {ok:false,error:'Enter your Dropbox App key.'};if(!safeStorage.isEncryptionAvailable())return {ok:false,error:'Windows secure credential storage is unavailable; Dropbox credentials were not saved.'};const pkce=CloudBackupProviders.createPkce(),state=crypto.randomBytes(24).toString('hex');let server;try{server=http.createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const address=server.address(),redirectUri=`http://127.0.0.1:${address.port}/oauth2callback`;const request=CloudBackupProviders.buildAuthorizationRequest('dropbox',{clientId,redirectUri,state,codeVerifier:pkce.verifier});const callback=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Dropbox authorization timed out. Please try again.')),5*60*1000);server.on('request',(req,res)=>{const url=new URL(req.url,redirectUri);if(url.pathname!='/oauth2callback'){res.writeHead(404);res.end('Not found');return;}if(url.searchParams.get('error')){res.writeHead(400);res.end('Dropbox authorization was not completed.');clearTimeout(timer);reject(new Error(cleanText(url.searchParams.get('error_description')||url.searchParams.get('error'),300)));return;}const checked=CloudBackupProviders.validateCallback(state,url.searchParams.get('state'),url.searchParams.get('code'));if(!checked.ok){res.writeHead(400);res.end('Authorization response rejected.');clearTimeout(timer);reject(new Error(checked.error));return;}res.writeHead(200,{'content-type':'text/html'});res.end('<h2>SYNC GROW AI connected to Dropbox.</h2><p>You can return to the app.</p>');clearTimeout(timer);resolve(checked.code);});});await shell.openExternal(request.url);const code=await callback;const body=new URLSearchParams({client_id:clientId,code,code_verifier:pkce.verifier,redirect_uri:redirectUri,grant_type:'authorization_code'});const response=await fetch('https://api.dropbox.com/oauth2/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000)});const token=await response.json().catch(()=>({}));if(!response.ok||!token.refresh_token)throw new Error(token.error_description||token.error||'Dropbox did not return a refresh token.');const secrets=readSecrets();secrets.dropbox={clientId,refreshToken:token.refresh_token,accessToken:token.access_token,expiresAt:Date.now()+(Number(token.expires_in)||14400)*1000,folderPath:'/SYNC GROW AI Backups',connectedAt:new Date().toISOString()};writeSecrets(secrets);return {ok:true,connected:true};}catch(error){return {ok:false,error:cleanText(error.message,500)};}finally{if(server)try{server.close()}catch{}}});
secureHandle('workspace-backup:dropbox-disconnect',()=>{const secrets=readSecrets();delete secrets.dropbox;writeSecrets(secrets);return {ok:true,connected:false};});
secureHandle('workspace-backup:dropbox-upload',async(_,payload)=>{const id=cleanText(payload?.id,160),item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Local backup not found.'};const verified=WorkspaceBackupManager.verify(item.path);if(!verified.ok)return {ok:false,error:'Local backup integrity verification failed. Upload blocked.'};const secrets=readSecrets(),d=secrets.dropbox;if(!d?.refreshToken)return {ok:false,error:'Connect Dropbox before uploading.'};try{const fresh=await DropboxBackup.refreshAccessToken(d);const result=await DropboxBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.dropbox={...fresh,folderPath:result.folderPath};writeSecrets(secrets);WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'dropbox_upload',backupId:id,status:'success',fileCount:result.uploaded.length});return {ok:true,...result};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'dropbox_upload',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:dropbox-list',async()=>{const secrets=readSecrets(),d=secrets.dropbox;if(!d?.refreshToken)return {ok:false,error:'Dropbox is not connected.'};try{const fresh=await DropboxBackup.refreshAccessToken(d);const backups=await DropboxBackup.listCloudBackups(fresh);secrets.dropbox=fresh;writeSecrets(secrets);return {ok:true,backups};}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:dropbox-restore',async(_,payload)=>{const id=cleanText(payload?.id,160);if(!id)return {ok:false,error:'Select a Dropbox backup first.'};const secrets=readSecrets(),d=secrets.dropbox;if(!d?.refreshToken)return {ok:false,error:'Dropbox is not connected.'};try{const fresh=await DropboxBackup.refreshAccessToken(d);const downloaded=await DropboxBackup.downloadCloudBackup(fresh,id,path.join(app.getPath('userData'),'dropbox-restore-staging'));const verified=WorkspaceBackupManager.verify(downloaded.path);if(!verified.ok)throw new Error('Downloaded Dropbox backup failed workspace integrity verification. Restore blocked.');const restored=WorkspaceBackupManager.restore(downloaded.path,dataDir(),workspaceBackupRoot());WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'dropbox_restore',backupId:id,status:restored.ok?'success':'failed',fileCount:downloaded.files,error:restored.ok?null:cleanText(restored.error,300)});secrets.dropbox=fresh;writeSecrets(secrets);return {...restored,downloadedFiles:downloaded.files,downloadedBytes:downloaded.totalBytes};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'dropbox_restore',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:google-connect',async(_,payload)=>{const clientId=cleanText(payload?.clientId,512).trim();if(!clientId||!clientId.endsWith('.apps.googleusercontent.com'))return {ok:false,error:'Enter a valid Google OAuth Desktop client ID ending in .apps.googleusercontent.com.'};if(!safeStorage.isEncryptionAvailable())return {ok:false,error:'Windows secure credential storage is unavailable; Google credentials were not saved.'};const pkce=CloudBackupProviders.createPkce(),state=crypto.randomBytes(24).toString('hex');let server;try{server=http.createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const address=server.address(),redirectUri=`http://127.0.0.1:${address.port}/oauth2callback`;const request=CloudBackupProviders.buildAuthorizationRequest('google_drive',{clientId,redirectUri,state,codeVerifier:pkce.verifier});const callback=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Google authorization timed out. Please try again.')),5*60*1000);server.on('request',(req,res)=>{const url=new URL(req.url,redirectUri);if(url.pathname!='/oauth2callback'){res.writeHead(404);res.end('Not found');return;}const checked=CloudBackupProviders.validateCallback(state,url.searchParams.get('state'),url.searchParams.get('code'));if(url.searchParams.get('error')){res.writeHead(400,{'content-type':'text/html'});res.end('<h2>Google Drive authorization was not completed. You can close this window.</h2>');clearTimeout(timer);reject(new Error(cleanText(url.searchParams.get('error_description')||url.searchParams.get('error'),300)));return;}if(!checked.ok){res.writeHead(400);res.end('Authorization response rejected.');clearTimeout(timer);reject(new Error(checked.error));return;}res.writeHead(200,{'content-type':'text/html'});res.end('<h2>SYNC GROW AI connected to Google Drive.</h2><p>You can return to the app.</p>');clearTimeout(timer);resolve(checked.code);});});await shell.openExternal(request.url);const code=await callback;const body=new URLSearchParams({client_id:clientId,code,code_verifier:pkce.verifier,redirect_uri:redirectUri,grant_type:'authorization_code'});const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000)});const token=await response.json().catch(()=>({}));if(!response.ok||!token.refresh_token)throw new Error(token.error_description||token.error||'Google did not return a refresh token. Revoke app access in Google Account and retry consent.');const secrets=readSecrets();secrets.googleDrive={clientId,refreshToken:token.refresh_token,accessToken:token.access_token,expiresAt:Date.now()+(Number(token.expires_in)||3600)*1000,folderId:null,connectedAt:new Date().toISOString()};writeSecrets(secrets);return {ok:true,connected:true};}catch(error){return {ok:false,error:cleanText(error.message,500)};}finally{if(server)try{server.close()}catch{}}});
secureHandle('workspace-backup:google-disconnect',()=>{const secrets=readSecrets();delete secrets.googleDrive;writeSecrets(secrets);return {ok:true,connected:false};});
secureHandle('workspace-backup:google-upload',async(_,payload)=>{const id=cleanText(payload?.id,160),item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Local backup not found.'};const verified=WorkspaceBackupManager.verify(item.path);if(!verified.ok)return {ok:false,error:'Local backup integrity verification failed. Upload blocked.'};const secrets=readSecrets(),g=secrets.googleDrive;if(!g?.refreshToken)return {ok:false,error:'Connect Google Drive before uploading.'};try{const fresh=await GoogleDriveBackup.refreshAccessToken(g);const result=await GoogleDriveBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.googleDrive={...fresh,folderId:result.folderId};writeSecrets(secrets);WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'google_drive_upload',backupId:id,status:'success',fileCount:result.uploaded.length});return {ok:true,...result};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'google_drive_upload',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:google-list',async()=>{const secrets=readSecrets(),g=secrets.googleDrive;if(!g?.refreshToken)return {ok:false,error:'Google Drive is not connected.'};try{const fresh=await GoogleDriveBackup.refreshAccessToken(g);const result=await GoogleDriveBackup.listCloudBackups(fresh);secrets.googleDrive=fresh;writeSecrets(secrets);return {ok:true,backups:result};}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:google-restore',async(_,payload)=>{const id=cleanText(payload?.id,160);if(!id)return {ok:false,error:'Select a cloud backup first.'};const secrets=readSecrets(),g=secrets.googleDrive;if(!g?.refreshToken)return {ok:false,error:'Google Drive is not connected.'};let downloaded;try{const fresh=await GoogleDriveBackup.refreshAccessToken(g);downloaded=await GoogleDriveBackup.downloadCloudBackup(fresh,id,path.join(app.getPath('userData'),'cloud-restore-staging'));const verified=WorkspaceBackupManager.verify(downloaded.path);if(!verified.ok)throw new Error('Downloaded cloud backup failed workspace integrity verification. Restore blocked.');const restored=WorkspaceBackupManager.restore(downloaded.path,dataDir(),workspaceBackupRoot());WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'google_drive_restore',backupId:id,status:restored.ok?'success':'failed',fileCount:downloaded.files,error:restored.ok?null:cleanText(restored.error,300)});secrets.googleDrive=fresh;writeSecrets(secrets);return {...restored,downloadedFiles:downloaded.files,downloadedBytes:downloaded.totalBytes};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'google_drive_restore',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:onedrive-connect',async(_,payload)=>{const clientId=cleanText(payload?.clientId,512).trim();if(!clientId)return {ok:false,error:'Enter your Microsoft Entra application (client) ID.'};if(!safeStorage.isEncryptionAvailable())return {ok:false,error:'Windows secure credential storage is unavailable; OneDrive credentials were not saved.'};const pkce=CloudBackupProviders.createPkce(),state=crypto.randomBytes(24).toString('hex');let server;try{server=http.createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const address=server.address(),redirectUri=`http://127.0.0.1:${address.port}/oauth2callback`;const auth=new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');for(const [k,v] of Object.entries({client_id:clientId,response_type:'code',redirect_uri:redirectUri,response_mode:'query',scope:'offline_access User.Read Files.ReadWrite.AppFolder',state,code_challenge:pkce.challenge,code_challenge_method:'S256',prompt:'select_account'}))auth.searchParams.set(k,v);const callback=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Microsoft authorization timed out. Please try again.')),5*60*1000);server.on('request',(req,res)=>{const url=new URL(req.url,redirectUri);if(url.pathname!='/oauth2callback'){res.writeHead(404);res.end('Not found');return;}if(url.searchParams.get('error')){res.writeHead(400);res.end('OneDrive authorization was not completed.');clearTimeout(timer);reject(new Error(cleanText(url.searchParams.get('error_description')||url.searchParams.get('error'),300)));return;}const checked=CloudBackupProviders.validateCallback(state,url.searchParams.get('state'),url.searchParams.get('code'));if(!checked.ok){res.writeHead(400);res.end('Authorization response rejected.');clearTimeout(timer);reject(new Error(checked.error));return;}res.writeHead(200,{'content-type':'text/html'});res.end('<h2>SYNC GROW AI connected to OneDrive.</h2><p>You can return to the app.</p>');clearTimeout(timer);resolve(checked.code);});});await shell.openExternal(auth.toString());const code=await callback;const body=new URLSearchParams({client_id:clientId,code,code_verifier:pkce.verifier,redirect_uri:redirectUri,grant_type:'authorization_code',scope:'offline_access User.Read Files.ReadWrite.AppFolder'});const response=await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000)});const token=await response.json().catch(()=>({}));if(!response.ok||!token.refresh_token)throw new Error(token.error_description||token.error||'Microsoft did not return a refresh token.');const secrets=readSecrets();secrets.oneDrive={clientId,refreshToken:token.refresh_token,accessToken:token.access_token,expiresAt:Date.now()+(Number(token.expires_in)||3600)*1000,connectedAt:new Date().toISOString()};writeSecrets(secrets);return {ok:true,connected:true};}catch(error){return {ok:false,error:cleanText(error.message,500)};}finally{if(server)try{server.close()}catch{}}});
secureHandle('workspace-backup:onedrive-disconnect',()=>{const secrets=readSecrets();delete secrets.oneDrive;writeSecrets(secrets);return {ok:true,connected:false};});
secureHandle('workspace-backup:onedrive-upload',async(_,payload)=>{const id=cleanText(payload?.id,160),item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Local backup not found.'};const verified=WorkspaceBackupManager.verify(item.path);if(!verified.ok)return {ok:false,error:'Local backup integrity verification failed. Upload blocked.'};const secrets=readSecrets(),o=secrets.oneDrive;if(!o?.refreshToken)return {ok:false,error:'Connect OneDrive before uploading.'};try{const fresh=await OneDriveBackup.refreshAccessToken(o);const result=await OneDriveBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.oneDrive=fresh;writeSecrets(secrets);WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'onedrive_upload',backupId:id,status:'success',fileCount:result.uploaded.length});return {ok:true,...result};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'onedrive_upload',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:onedrive-list',async()=>{const secrets=readSecrets(),o=secrets.oneDrive;if(!o?.refreshToken)return {ok:false,error:'OneDrive is not connected.'};try{const fresh=await OneDriveBackup.refreshAccessToken(o);const backups=await OneDriveBackup.listCloudBackups(fresh);secrets.oneDrive=fresh;writeSecrets(secrets);return {ok:true,backups};}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:onedrive-restore',async(_,payload)=>{const id=cleanText(payload?.id,160);if(!id)return {ok:false,error:'Select a OneDrive backup first.'};const secrets=readSecrets(),o=secrets.oneDrive;if(!o?.refreshToken)return {ok:false,error:'OneDrive is not connected.'};try{const fresh=await OneDriveBackup.refreshAccessToken(o);const downloaded=await OneDriveBackup.downloadCloudBackup(fresh,id,path.join(app.getPath('userData'),'onedrive-restore-staging'));const verified=WorkspaceBackupManager.verify(downloaded.path);if(!verified.ok)throw new Error('Downloaded OneDrive backup failed workspace integrity verification. Restore blocked.');const restored=WorkspaceBackupManager.restore(downloaded.path,dataDir(),workspaceBackupRoot());WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'onedrive_restore',backupId:id,status:restored.ok?'success':'failed',fileCount:downloaded.files,error:restored.ok?null:cleanText(restored.error,300)});secrets.oneDrive=fresh;writeSecrets(secrets);return {...restored,downloadedFiles:downloaded.files,downloadedBytes:downloaded.totalBytes};}catch(error){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'onedrive_restore',backupId:id,status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
const cloudRecoveryProbeFile=()=>path.join(app.getPath('userData'),'cloud-recovery-probes.json');
const cloudRecoveryPlansFile=()=>path.join(app.getPath('userData'),'cloud-recovery-plans.json');
const cloudRecoveryVerificationFile=()=>path.join(app.getPath('userData'),'cloud-recovery-verification.json');
const cloudRecoveryStagingRoot=()=>path.join(app.getPath('userData'),'cloud-recovery-verified-staging');
const cloudReplicationScheduleFile=()=>path.join(app.getPath('userData'),'cloud-backup-replication-schedule.json');
const cloudReplicationHistoryFile=()=>path.join(app.getPath('userData'),'cloud-backup-replication-history.json');
async function uploadCloudBackupTarget(provider,id){
 const item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)throw new Error('Local backup not found.');const verified=WorkspaceBackupManager.verify(item.path);if(!verified.ok)throw new Error('Local backup integrity verification failed.');const secrets=readSecrets();let result;
 if(provider==='google_drive'){const c=secrets.googleDrive;if(!c?.refreshToken)throw new Error('Google Drive is not connected.');const fresh=await GoogleDriveBackup.refreshAccessToken(c);result=await GoogleDriveBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.googleDrive={...fresh,folderId:result.folderId};}
 else if(provider==='dropbox'){const c=secrets.dropbox;if(!c?.refreshToken)throw new Error('Dropbox is not connected.');const fresh=await DropboxBackup.refreshAccessToken(c);result=await DropboxBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.dropbox={...fresh,folderPath:result.folderPath};}
 else if(provider==='onedrive'){const c=secrets.oneDrive;if(!c?.refreshToken)throw new Error('OneDrive is not connected.');const fresh=await OneDriveBackup.refreshAccessToken(c);result=await OneDriveBackup.uploadBackup(item.path,verified.manifest,fresh);secrets.oneDrive=fresh;}
 else throw new Error('Unsupported cloud provider.');writeSecrets(secrets);return {provider,uploadedFiles:result.uploaded?.length||0};
}
async function replicateBackup(id,targets,retryCount=2){const results=[];for(const provider of targets){let ok=false,error='';for(let attempt=0;attempt<=Math.max(0,Math.min(5,Number(retryCount)||0))&&!ok;attempt++){try{const r=await uploadCloudBackupTarget(provider,id);results.push({provider,status:'success',attempt:attempt+1,...r});ok=true;}catch(e){error=cleanText(e.message,300);if(attempt===2)results.push({provider,status:'failed',attempt:attempt+1,error});}}}const succeededTargets=results.filter(x=>x.status==='success').map(x=>x.provider),failedTargets=results.filter(x=>x.status==='failed').map(x=>x.provider);return {ok:failedTargets.length===0,backupId:id,succeededTargets,failedTargets,results,partial:succeededTargets.length>0&&failedTargets.length>0};}
secureHandle('workspace-backup:replication:get',()=>({ok:true,...CloudBackupAutomation.health(cloudReplicationScheduleFile()),history:WorkspaceBackupScheduler.history(cloudReplicationHistoryFile()).slice(0,30)}));
secureHandle('workspace-backup:replication:monitor',async()=>{const settings=CloudBackupAutomation.read(cloudReplicationScheduleFile()),secrets=readSecrets(),history=WorkspaceBackupScheduler.history(cloudReplicationHistoryFile());const probes={};for(const provider of CloudReplicationMonitor.PROVIDERS){const key=provider==='google_drive'?'googleDrive':provider==='dropbox'?'dropbox':'oneDrive',credential=secrets[key];if(!credential?.refreshToken){probes[provider]={connected:false,reachable:false,error:'Not connected'};continue;}try{let fresh,backups;if(provider==='google_drive'){fresh=await GoogleDriveBackup.refreshAccessToken(credential);backups=await GoogleDriveBackup.listCloudBackups(fresh);}else if(provider==='dropbox'){fresh=await DropboxBackup.refreshAccessToken(credential);backups=await DropboxBackup.listCloudBackups(fresh);}else{fresh=await OneDriveBackup.refreshAccessToken(credential);backups=await OneDriveBackup.listCloudBackups(fresh);}secrets[key]=fresh;const last=history.find(e=>(e.succeededTargets||[]).includes(provider));probes[provider]={connected:true,reachable:true,backups,lastSuccessAt:last?.at||last?.timestamp||null};}catch(error){probes[provider]={connected:true,reachable:false,error:cleanText(error.message,240)};}}writeSecrets(secrets);const probesCheckedAt=new Date().toISOString();try{fs.writeFileSync(cloudRecoveryProbeFile(),JSON.stringify({probes,probesCheckedAt},null,2));}catch{}return {ok:true,health:CloudReplicationMonitor.buildHealth({targets:settings.targets,lastRunAt:settings.lastRunAt,lastBackupId:settings.lastBackupId,failedTargets:settings.failedTargets,probes}),probes,probesCheckedAt};});
secureHandle('audio-preset-recovery:load',async()=>{const file=path.join(app.getPath('userData'),'audio-preset-recovery-transactions.json');const cleanup=await AudioPresetRecoveryPersistence.removeInterruptedTempFiles(file);const result=await AudioPresetRecoveryPersistence.load(file);return {...result,cleanup};});
secureHandle('audio-preset-recovery:save',async(_,payload)=>{if(!isPlainObject(payload)||!isPlainObject(payload.transaction))return {ok:false,reason:'invalid-payload'};const file=path.join(app.getPath('userData'),'audio-preset-recovery-transactions.json');return AudioPresetRecoveryPersistence.saveTransaction(file,payload.transaction);});
secureHandle('workspace-backup:recovery:plan',(_,payload)=>{try{const id=cleanText(payload?.backupId,160);if(!id)return {ok:false,error:'Select a local backup first.'};const local=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!local)return {ok:false,error:'Selected local backup was not found.'};const verified=WorkspaceBackupManager.verify(local.path);if(!verified.ok)return {ok:false,error:'Selected local backup failed integrity verification.'};let cached;try{cached=JSON.parse(fs.readFileSync(cloudRecoveryProbeFile(),'utf8'));}catch{return {ok:false,error:'Probe cloud provider health before creating a recovery plan.'};}if(Date.now()-Date.parse(cached.probesCheckedAt)>15*60*1000)return {ok:false,error:'Cloud provider probe is older than 15 minutes. Probe again.'};const settings=CloudBackupAutomation.read(cloudReplicationScheduleFile());const plan=CloudRecoveryPlanner.buildPlan({backupId:id,probes:cached.probes,preferredTargets:Array.isArray(payload?.targets)?payload.targets:settings.targets,localBackupAvailable:true});const all=(()=>{try{return JSON.parse(fs.readFileSync(cloudRecoveryPlansFile(),'utf8'));}catch{return []}})();all.unshift(plan);fs.writeFileSync(cloudRecoveryPlansFile(),JSON.stringify(all.slice(0,30),null,2));return {ok:true,plan,simulation:CloudRecoveryPlanner.simulate(plan)};}catch(error){return {ok:false,error:cleanText(error.message,400)};}});
secureHandle('workspace-backup:recovery:execute',async(_,payload)=>{try{if(payload?.approved!==true)return {ok:false,error:'Explicit approval is required before recovery execution.'};const id=cleanText(payload?.planId,120);let plans=[];try{plans=JSON.parse(fs.readFileSync(cloudRecoveryPlansFile(),'utf8'));}catch{}const plan=plans.find(x=>x.id===id);if(!plan)return {ok:false,error:'Recovery plan was not found or has expired.'};if(Date.now()-Date.parse(plan.createdAt)>30*60*1000)return {ok:false,error:'Recovery plan is older than 30 minutes. Generate a fresh plan.'};const local=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===plan.backupId);if(!local||!WorkspaceBackupManager.verify(local.path).ok)return {ok:false,error:'Verified local backup is no longer available.'};const results=[];for(const action of plan.actions){try{const result=await uploadCloudBackupTarget(action.provider,plan.backupId);results.push({provider:action.provider,status:'success',...result});}catch(error){results.push({provider:action.provider,status:'failed',error:cleanText(error.message,300)});}}const report={ok:results.every(x=>x.status==='success'),planId:id,backupId:plan.backupId,results,succeededTargets:results.filter(x=>x.status==='success').map(x=>x.provider),failedTargets:results.filter(x=>x.status==='failed').map(x=>x.provider),partial:results.some(x=>x.status==='success')&&results.some(x=>x.status==='failed')};WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'approved_recovery_plan',...report});return report;}catch(error){return {ok:false,error:cleanText(error.message,400)};}});
secureHandle('workspace-backup:recovery:verify-source',async(_,payload)=>{let downloaded=null;try{const {provider,backupId}=CloudRecoveryVerification.validateSource(cleanText(payload?.provider,40),cleanText(payload?.backupId,160));const secrets=readSecrets(),key=provider==='google_drive'?'googleDrive':provider==='dropbox'?'dropbox':'oneDrive',credential=secrets[key];if(!credential?.refreshToken)return {ok:false,error:`${provider} is not connected.`};const fresh=provider==='google_drive'?await GoogleDriveBackup.refreshAccessToken(credential):provider==='dropbox'?await DropboxBackup.refreshAccessToken(credential):await OneDriveBackup.refreshAccessToken(credential);downloaded=provider==='google_drive'?await GoogleDriveBackup.downloadCloudBackup(fresh,backupId,cloudRecoveryStagingRoot()):provider==='dropbox'?await DropboxBackup.downloadCloudBackup(fresh,backupId,cloudRecoveryStagingRoot()):await OneDriveBackup.downloadCloudBackup(fresh,backupId,cloudRecoveryStagingRoot());const verification=WorkspaceBackupManager.verify(downloaded.path);if(!verification.ok)throw new Error('Downloaded cloud backup failed full workspace integrity verification.');const record=CloudRecoveryVerification.createVerificationRecord({provider,backupId,stagingPath:downloaded.path,verification});if(!CloudRecoveryVerification.safeStagingPath(record.stagingPath,cloudRecoveryStagingRoot()))throw new Error('Verified staging path is outside the recovery staging directory.');fs.writeFileSync(cloudRecoveryVerificationFile(),JSON.stringify(record,null,2),{mode:0o600});secrets[key]=fresh;writeSecrets(secrets);WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'cloud_restore_source_verified',provider,backupId,status:'success',fileCount:record.fileCount,totalBytes:record.totalBytes});return {ok:true,verification:{provider,backupId,verifiedAt:record.verifiedAt,expiresAt:record.expiresAt,fileCount:record.fileCount,totalBytes:record.totalBytes,files:verification.files}};}catch(error){if(downloaded?.path&&fs.existsSync(downloaded.path))fs.rmSync(downloaded.path,{recursive:true,force:true});WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'cloud_restore_source_verified',provider:cleanText(payload?.provider,40),backupId:cleanText(payload?.backupId,160),status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:recovery:restore-cloud',(_,payload)=>{try{if(payload?.approved!==true)return {ok:false,error:'Explicit approval is required before restoring a cloud backup.'};const provider=cleanText(payload?.provider,40),backupId=cleanText(payload?.backupId,160);CloudRecoveryVerification.validateSource(provider,backupId);let record;try{record=JSON.parse(fs.readFileSync(cloudRecoveryVerificationFile(),'utf8'));}catch{return {ok:false,error:'Verify and stage a cloud backup before restore.'};}if(!CloudRecoveryVerification.isFresh(record,{provider,backupId})||!CloudRecoveryVerification.safeStagingPath(record.stagingPath,cloudRecoveryStagingRoot()))return {ok:false,error:'Cloud restore verification is missing or expired. Verify the source again.'};const verification=WorkspaceBackupManager.verify(record.stagingPath);if(!verification.ok||verification.manifest.id!==backupId)return {ok:false,error:'Staged cloud backup failed re-verification. Restore blocked.'};const result=WorkspaceBackupManager.restore(record.stagingPath,dataDir(),workspaceBackupRoot());WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'approved_cloud_restore',provider,backupId,status:result.ok?'success':'failed',safetyBackup:result.safetyBackup||null,rollbackSucceeded:result.rollbackSucceeded,error:result.ok?null:cleanText(result.error,300)});if(result.ok){try{fs.rmSync(record.stagingPath,{recursive:true,force:true});fs.rmSync(cloudRecoveryVerificationFile(),{force:true});}catch{}}return {...result,provider,backupId,verification:{fileCount:record.fileCount,totalBytes:record.totalBytes}};}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
const disasterRecoveryDrillRoot=()=>path.join(app.getPath('userData'),'disaster-recovery-drills');
secureHandle('workspace-backup:reliability:analyze',()=>{try{return {ok:true,analysis:BackupReliabilityIntelligence.analyze(workspaceBackupRoot(),disasterRecoveryDrillRoot())};}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:reliability:export',async()=>{try{const analysis=BackupReliabilityIntelligence.analyze(workspaceBackupRoot(),disasterRecoveryDrillRoot());const picked=await dialog.showSaveDialog(win,{title:'Export OMEGA recovery certification',defaultPath:`SYNC-GROW-AI-Recovery-Certification-${new Date().toISOString().slice(0,10)}.json`,filters:[{name:'JSON report',extensions:['json']}]});if(picked.canceled||!picked.filePath)return {ok:false,canceled:true};return BackupReliabilityIntelligence.exportCertification(analysis,picked.filePath);}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:recovery:drill',(_,payload)=>{let result;try{const id=cleanText(payload?.backupId,160);if(!id)return {ok:false,error:'Select a local backup ID for the recovery drill.'};const item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Local backup not found.'};const before=fs.existsSync(path.join(dataDir(),'workspace.json'))?crypto.createHash('sha256').update(fs.readFileSync(path.join(dataDir(),'workspace.json'))).digest('hex'):null;result=DisasterRecoveryDrill.runDrill(item.path,disasterRecoveryDrillRoot());const after=fs.existsSync(path.join(dataDir(),'workspace.json'))?crypto.createHash('sha256').update(fs.readFileSync(path.join(dataDir(),'workspace.json'))).digest('hex'):null;if(before!==after)throw new Error('Production workspace changed during isolated drill; investigate immediately.');const report={...result.report,productionWorkspaceModified:false};const historyFile=path.join(app.getPath('userData'),'disaster-recovery-drill-history.json');let history=[];try{history=JSON.parse(fs.readFileSync(historyFile,'utf8'));}catch{}history.unshift(report);fs.writeFileSync(historyFile,JSON.stringify(history.slice(0,50),null,2),{mode:0o600});WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'isolated_recovery_drill',backupId:id,status:report.status,fileCount:report.fileCount,drillId:report.id});return {ok:true,report};}catch(error){WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'isolated_recovery_drill',backupId:cleanText(payload?.backupId,160),status:'failed',error:cleanText(error.message,300)});return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:recovery:drill-history',()=>{try{return {ok:true,reports:JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'disaster-recovery-drill-history.json'),'utf8'))};}catch{return {ok:true,reports:[]};}});
secureHandle('workspace-backup:replication:configure',(_,payload)=>CloudBackupAutomation.configure(cloudReplicationScheduleFile(),payload||{}));
secureHandle('workspace-backup:replication:run',async()=>{const settings=CloudBackupAutomation.read(cloudReplicationScheduleFile());if(!settings.targets.length)return {ok:false,error:'Choose at least one cloud provider.'};const created=WorkspaceBackupManager.create(dataDir(),workspaceBackupRoot(),'cloud-replication');if(!created?.ok)return {ok:false,error:created?.error||'Could not create local backup.'};const result=await replicateBackup(created.backup.id,settings.targets,settings.retryCount);const saved=CloudBackupAutomation.record(cloudReplicationScheduleFile(),result);WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'cloud_replication',...result});return {...result,settings:saved};});
secureHandle('workspace-backup:replication:retry',async()=>{const settings=CloudBackupAutomation.read(cloudReplicationScheduleFile()),id=settings.lastBackupId,targets=CloudBackupAutomation.retryTargets(cloudReplicationScheduleFile());if(!id||!targets.length)return {ok:false,error:'There are no failed provider uploads to retry.'};const result=await replicateBackup(id,targets,settings.retryCount);const saved=CloudBackupAutomation.record(cloudReplicationScheduleFile(),{...result,succeededTargets:[...new Set([...(settings.targets||[]).filter(p=>!targets.includes(p)),...result.succeededTargets])]},new Date());WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'cloud_replication_retry',...result});return {...result,settings:saved};});
async function runScheduledCloudReplication(){const settings=CloudBackupAutomation.read(cloudReplicationScheduleFile());if(!CloudBackupAutomation.isDue(settings))return {ok:true,ran:false};const created=WorkspaceBackupManager.create(dataDir(),workspaceBackupRoot(),'scheduled-cloud-replication');let result;if(!created?.ok)result={ok:false,failedTargets:settings.targets,succeededTargets:[],error:created?.error||'Local backup creation failed.'};else result=await replicateBackup(created.backup.id,settings.targets,settings.retryCount);const saved=CloudBackupAutomation.record(cloudReplicationScheduleFile(),{...result,backupId:created?.backup?.id});WorkspaceBackupScheduler.appendHistory(cloudReplicationHistoryFile(),{action:'scheduled_cloud_replication',...result});if(Notification.isSupported())new Notification({title:'Cloud backup replication',body:result.failedTargets?.length?`Replication needs attention: ${result.failedTargets.join(', ')}`:'Cloud backup replication completed.'}).show();return {...result,settings:saved};}
secureHandle('workspace-backup:create',(_,payload)=>{try{return WorkspaceBackupManager.create(dataDir(),workspaceBackupRoot(),cleanText(payload?.label,40)||'manual');}catch(error){return {ok:false,error:cleanText(error.message,500)};}});
secureHandle('workspace-backup:list',()=>WorkspaceBackupManager.list(workspaceBackupRoot()));
secureHandle('workspace-backup:export-external',async(_,payload)=>{const id=cleanText(payload?.id,160);const item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Local backup not found.'};const picked=await dialog.showOpenDialog(win,{title:'Choose external backup destination',properties:['openDirectory','createDirectory']});if(picked.canceled||!picked.filePaths[0])return {ok:false,canceled:true};const result=WorkspaceBackupManager.exportExternal(item.path,picked.filePaths[0]);WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'external_copy',backupId:id,status:result.ok?'success':'failed',destination:result.ok?result.path:null,error:result.ok?null:result.error});return result;});
secureHandle('workspace-backup:inspect-external',async()=>{const picked=await dialog.showOpenDialog(win,{title:'Select external backup folder',properties:['openDirectory']});if(picked.canceled||!picked.filePaths[0])return {ok:false,canceled:true};const result=WorkspaceBackupManager.inspectExternal(picked.filePaths[0]);if(result.ok){const local=WorkspaceBackupManager.list(workspaceBackupRoot());result.comparison=WorkspaceBackupManager.compareLocations(workspaceBackupRoot(),picked.filePaths[0]);}return result;});
secureHandle('workspace-backup:restore-external',async()=>{const picked=await dialog.showOpenDialog(win,{title:'Select folder containing external workspace backups',properties:['openDirectory']});if(picked.canceled||!picked.filePaths[0])return {ok:false,canceled:true};const found=WorkspaceBackupManager.inspectExternal(picked.filePaths[0]);if(!found.ok)return found;if(!found.backups.length)return {ok:false,error:'No compatible workspace backups found in this folder.'};const chosen=await dialog.showMessageBox(win,{type:'question',buttons:[...found.backups.slice(0,8).map(x=>x.id),'Cancel'],defaultId:0,cancelId:found.backups.slice(0,8).length,title:'Choose external backup',message:'Select a verified external backup to restore.'});if(chosen.response>=Math.min(found.backups.length,8))return {ok:false,canceled:true};const item=found.backups[chosen.response];if(!item.verified)return {ok:false,error:'Selected external backup failed verification. Restore blocked.'};const result=WorkspaceBackupManager.restore(item.path,dataDir(),workspaceBackupRoot());WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'external_restore',backupId:item.id,status:result.ok?'success':'failed',error:result.ok?null:result.error});return result;});
secureHandle('workspace-backup:verify',(_,payload)=>{const id=cleanText(payload?.id,160);const item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Backup not found.'};const result=WorkspaceBackupManager.verify(item.path);WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'verify',backupId:id,status:result.ok?'success':'failed',error:result.ok?null:'Integrity verification failed'});return result;});
secureHandle('workspace-backup:restore',(_,payload)=>{const id=cleanText(payload?.id,160);const item=WorkspaceBackupManager.list(workspaceBackupRoot()).backups.find(x=>x.id===id);if(!item)return {ok:false,error:'Backup not found.'};return WorkspaceBackupManager.restore(item.path,dataDir(),workspaceBackupRoot());});
const backupSchedulerFile=()=>path.join(app.getPath('userData'),'workspace-backup-scheduler.json');
const backupHistoryFile=()=>path.join(app.getPath('userData'),'workspace-backup-health-history.json');
secureHandle('workspace-backup:scheduler:get',()=>WorkspaceBackupScheduler.status(backupSchedulerFile()));
secureHandle('workspace-backup:health',()=>{const settings=WorkspaceBackupScheduler.read(backupSchedulerFile());const rows=WorkspaceBackupScheduler.history(backupHistoryFile());const verified=new Set(rows.filter(x=>x.action==='verify'&&x.status==='success').map(x=>x.backupId));const backups=(WorkspaceBackupManager.list(workspaceBackupRoot()).backups||[]).map(x=>({...x,verified:verified.has(x.id)}));const readiness=WorkspaceBackupScheduler.recoveryReadiness({settings,backups});return {ok:true,readiness,history:rows.slice(0,30)};});
secureHandle('workspace-backup:retry',()=>{const result=WorkspaceBackupManager.create(dataDir(),workspaceBackupRoot(),'manual-retry');WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'manual_retry',status:result?.ok?'success':'failed',backupId:result?.backup?.id||null,error:result?.ok?null:result?.error||'Backup retry failed'});return result;});
secureHandle('workspace-backup:scheduler:configure',(_,payload)=>WorkspaceBackupScheduler.configure(backupSchedulerFile(),payload||{}));
secureHandle('workspace-backup:scheduler:retention-preview',(_,payload)=>({ok:true,preview:WorkspaceBackupScheduler.previewRetention(workspaceBackupRoot(),Math.max(5,Math.min(30,Number(payload?.keep)||10)))}));
function runScheduledWorkspaceBackup(){const result=WorkspaceBackupScheduler.tick({file:backupSchedulerFile(),dataDir:dataDir(),backupRoot:workspaceBackupRoot(),createBackup:WorkspaceBackupManager.create});if(result.ran){WorkspaceBackupScheduler.appendHistory(backupHistoryFile(),{action:'scheduled_backup',status:result.ok?'success':'failed',backupId:result.backup?.id||null,error:result.ok?null:result.error});const title=result.ok?'Workspace backup completed':'Workspace backup failed';const body=result.ok?`Backup ${result.backup.id} created.`:String(result.error||'Unknown backup error');if(Notification.isSupported())new Notification({title,body}).show();if(result.ok)console.info(`[backup-scheduler] Backup created: ${result.backup.id}`);else console.error(`[backup-scheduler] Backup failed: ${result.error}`);}return result;}
secureHandle('production-assets:cleanup:preview',()=>{const db=readDb();return {ok:true,candidates:ProductionAssetManager.previewCleanup(db),trash:ProductionAssetManager.listTrash(db)};});
secureHandle('production-assets:cleanup:unlink',(_,payload)=>{const db=readDb(),id=cleanText(payload?.assetId,100);const r=ProductionAssetManager.unlinkToTrash(db,id);if(r.ok){writeDb(db);CreativeExportAudit.append(exportAuditFile(),{actor:'local-user',action:'asset_link_unlinked_to_trash',assetId:id,status:'reversible',details:`Trash ID ${r.record.trashId}`});}return r;});
secureHandle('production-assets:cleanup:restore',(_,payload)=>{const db=readDb(),trashId=cleanText(payload?.trashId,100);const r=ProductionAssetManager.restoreFromTrash(db,trashId);if(r.ok){writeDb(db);CreativeExportAudit.append(exportAuditFile(),{actor:'local-user',action:'asset_link_restored',assetId:r.assetId,status:'restored',details:`Trash ID ${trashId}`});}return r;});
secureHandle('production-assets:export-queue:list',()=>({ok:true,jobs:CreativeExportQueue.list(exportQueueFile())}));
const workloadPolicyFile=()=>path.join(dataDir(),'media-workload-policy.json');
secureHandle('production-assets:workload-policy:get',()=>({ok:true,policy:MediaWorkloadScheduler.read(workloadPolicyFile())}));
secureHandle('production-assets:workload-policy:save',(_,payload)=>({ok:true,policy:MediaWorkloadScheduler.write(workloadPolicyFile(),payload||{})}));
secureHandle('production-assets:resource-monitor',()=>{const snapshot=MediaResourceMonitor.snapshot({queue:CreativeExportQueue.list(exportQueueFile()),workspacePath:dataDir()});snapshot.workload=MediaWorkloadScheduler.evaluate(snapshot,MediaWorkloadScheduler.read(workloadPolicyFile()));return snapshot;});
secureHandle('production-assets:export-queue:control',(_,payload)=>{const id=cleanText(payload?.id,120),action=cleanText(payload?.action,20);const job=CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===id);const result=CreativeExportQueue.control(exportQueueFile(),id,action);if(result.ok)CreativeExportAudit.append(exportAuditFile(),{actor:'local-user',action:`job_${action}`,jobId:id,parentJobId:job?.parentJobId,assetId:job?.assetId,status:result.job.status});return result;});
let activeCreativeExportJobId=null;
secureHandle('production-assets:batch-export',async(event,payload)=>{const db=readDb();if(db.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Batch export is paused.'};const asset=ProductionAssetManager.list(db).find(x=>x.id===cleanText(payload?.id,100));if(!asset||!asset.exists)return {ok:false,error:'Source asset is missing.'};if(!['image','thumbnail','video'].includes(asset.kind))return {ok:false,error:'Batch export supports image, thumbnail and video assets only.'};const profileIds=Array.isArray(payload?.profileIds)?payload.profileIds.map(x=>cleanText(x,80)):[];const workloadSnapshot=MediaResourceMonitor.snapshot({queue:CreativeExportQueue.list(exportQueueFile()),workspacePath:dataDir()});const workloadDecision=MediaWorkloadScheduler.evaluate(workloadSnapshot,MediaWorkloadScheduler.read(workloadPolicyFile()));if(!workloadDecision.ok)return {ok:false,error:workloadDecision.blockers.map(x=>x.message).join(' '),workload:workloadDecision};if(activeCreativeExportJobId)return {ok:false,error:'Another export batch is already running. This workspace allows one active batch at a time.'};const retrySource=payload?.retryOfJobId?CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===cleanText(payload.retryOfJobId,120)):null;if(payload?.retryOfJobId){if(!retrySource||retrySource.assetId!==asset.id)return {ok:false,error:'Original export job was not found for this asset.'};const failed=new Set((retrySource.profileResults||[]).filter(x=>x.status==='failed').map(x=>x.profileId));if(!profileIds.length||profileIds.some(id=>!failed.has(id)))return {ok:false,error:'Profile-level retry accepts only profiles recorded as failed in the original job.'};}const attempts={};for(const profileId of profileIds)attempts[profileId]=retrySource?CreativeExportReliability.nextAttempt(retrySource,profileId):1;const created=CreativeExportQueue.create(exportQueueFile(),{assetId:asset.id,profileIds,parentJobId:retrySource?.id||null,attempts});if(!created.ok)return created;const jobId=created.job.id;CreativeExportAudit.append(exportAuditFile(),{actor:'local-user',action:retrySource?'profile_retry_created':'job_created',jobId,parentJobId:retrySource?.id,assetId:asset.id,status:'queued',details:`Profiles: ${profileIds.join(', ')}`});activeCreativeExportJobId=jobId;CreativeExportQueue.update(exportQueueFile(),jobId,{status:'running'});const emit=info=>{CreativeExportQueue.update(exportQueueFile(),jobId,{completed:info.completed??0,total:info.total??profileIds.length,currentProfile:info.profileId||null,phase:info.phase||'running'});try{event.sender.send('production-assets:export-queue:progress',{id:jobId,...info})}catch(_){}};let paused=false;const waitWhilePaused=async()=>{for(;;){const current=CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===jobId);if(!current||current.status==='cancel_requested')return;if(current.status==='pause_requested'){paused=true;CreativeExportQueue.update(exportQueueFile(),jobId,{status:'paused'});continue;}else if(current.status==='paused'){await new Promise(r=>setTimeout(r,350));continue;}else if(current.status==='queued'&&paused){paused=false;CreativeExportQueue.update(exportQueueFile(),jobId,{status:'running'});}break;}};const isCancelled=()=>{const j=CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===jobId);return !j||j.status==='cancel_requested'||!!readDb().brain?.operations?.emergencyStop;};const ffmpegPath=resolveFfmpegPath();const outputDir=path.join(dataDir(),'batch-exports');try{const result=await CreativeBatchExport.run({asset,profileIds,attempts,outputDir,ffmpegPath,shouldStop:isCancelled,waitWhilePaused,onProgress:emit,onResult:profileResult=>{const existing=CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===jobId)||{};const checkpoint=CreativeExportReliability.checkpoint(existing,profileResult);CreativeExportQueue.update(exportQueueFile(),jobId,{profileResults:checkpoint.profileResults,completed:checkpoint.completed,checkpointAt:checkpoint.checkpointAt,lastProfileResult:profileResult,attemptHistory:[...(CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===jobId)?.attemptHistory||[]),{...profileResult,recordedAt:new Date().toISOString()}]});const verified=profileResult.ok?CreativeExportReliability.verifyOutput(profileResult.path):null;CreativeExportAudit.append(exportAuditFile(),{action:profileResult.ok?'profile_succeeded':'profile_failed',jobId,parentJobId:existing.parentJobId,assetId:asset.id,profileId:profileResult.profileId,status:profileResult.status|| (profileResult.ok?'succeeded':'failed'),details:profileResult.error||profileResult.diagnostic?.message||'',outputPath:profileResult.path||'',outputSize:verified?.size,outputSha256:verified?.sha256});},exportOne:async(result,job)=>{const latest=readDb();if(latest.brain?.operations?.emergencyStop)throw new Error('Emergency Stop activated.');const linked=ProductionAssetManager.add(latest,{postId:asset.postId,filePath:result.path,name:result.name,size:result.size,kind:asset.kind});if(!linked.ok)throw new Error(linked.error||'Could not link exported asset.');linked.asset.optimizedFrom=asset.id;linked.asset.exportProfileId=job.profileId;linked.asset.exportedAt=new Date().toISOString();writeDb(latest);return linked;}});const current=CreativeExportQueue.list(exportQueueFile()).find(x=>x.id===jobId);const status=result.stopped?(current?.status==='cancel_requested'?'cancelled':'interrupted'):(result.failureCount?'completed_with_errors':'completed');CreativeExportQueue.update(exportQueueFile(),jobId,{status,results:result.results||[],completed:result.completed||0,total:result.total||profileIds.length,failedProfileIds:(result.results||[]).filter(x=>!x.ok).map(x=>x.profileId),retryableProfileIds:(result.results||[]).filter(x=>!x.ok&&x.diagnostic?.retryable).map(x=>x.profileId),finishedAt:new Date().toISOString()});CreativeExportAudit.append(exportAuditFile(),{action:'job_finished',jobId,parentJobId:current?.parentJobId,assetId:asset.id,status});return {...result,queueJobId:jobId};}catch(error){CreativeExportQueue.update(exportQueueFile(),jobId,{status:'failed',error:cleanText(error.message,500)});CreativeExportAudit.append(exportAuditFile(),{action:'job_failed',jobId,parentJobId:retrySource?.id,assetId:asset.id,status:'failed',details:cleanText(error.message,500)});return {ok:false,error:cleanText(error.message,500),queueJobId:jobId};}finally{if(activeCreativeExportJobId===jobId)activeCreativeExportJobId=null;}});
secureHandle('production-assets:remove',(_,id)=>{const db=readDb();const r=ProductionAssetManager.remove(db,cleanText(id,100));if(r.ok)writeDb(db);return r;});
secureHandle('production-assets:reveal',(_,id)=>{const a=ProductionAssetManager.list(readDb()).find(x=>x.id===cleanText(id,100));if(!a||!a.exists)return {ok:false,error:'Asset file is missing.'};shell.showItemInFolder(a.path);return {ok:true};});
secureHandle('db:get', () => readDb());
secureHandle('analytics:get', () => PerformanceEngine.summarize(readDb()));
secureHandle('experiment:intelligence:list',()=>ExperimentIntelligenceEngine.list(readDb()));
secureHandle('experiment:intelligence:create',(_,payload)=>{const d=readDb();const r=ExperimentIntelligenceEngine.create(d,payload||{});if(r.ok)writeDb(d);return r;});
secureHandle('experiment:intelligence:record',(_,payload)=>{const d=readDb();const r=ExperimentIntelligenceEngine.record(d,payload||{});if(r.ok)writeDb(d);return r;});
secureHandle('experiment:intelligence:close',(_,payload)=>{const d=readDb();const r=ExperimentIntelligenceEngine.close(d,cleanText(payload?.id,100));if(r.ok)writeDb(d);return r;});
secureHandle('experiment:intelligence:review',(_,payload)=>{const d=readDb();const r=ExperimentIntelligenceEngine.review(d,{id:cleanText(payload?.id,100),decision:cleanText(payload?.decision,20),note:cleanText(payload?.note,1000)});if(r.ok)writeDb(d);return r;});
secureHandle('experiment:strategy:refresh',()=>{const d=readDb();const r=ExperimentStrategyLoop.refresh(d);if(r.ok)writeDb(d);return r;});
secureHandle('experiment:strategy:list',()=>ExperimentStrategyLoop.list(readDb()));
secureHandle('experiment:strategy:review',(_,payload)=>{const d=readDb();const r=ExperimentStrategyLoop.review(d,cleanText(payload?.id,100),cleanText(payload?.decision,40),cleanText(payload?.note,1000));if(r.ok&&payload?.decision==='accepted'){const x=r.learning;AgentBrain.remember(d,'performance',`Human-approved experiment learning (${x.platform}): ${x.summary} Source experiment ID: ${x.experimentId}. This is descriptive and not causal or statistically conclusive.`);writeDb(d);}else if(r.ok)writeDb(d);return r;});
secureHandle('experiment:strategy:recommendations',(_,payload)=>ExperimentStrategyLoop.recommendations(readDb(),cleanText(payload?.platform,30).toLowerCase()));
secureHandle('strategy:execution:create',(_,payload)=>{const d=readDb();const r=StrategyExecutionPlanner.create(d,{platform:cleanText(payload?.platform,30).toLowerCase(),title:cleanText(payload?.title,160),startDate:cleanText(payload?.startDate,10)});if(r.ok)writeDb(d);return r;});
secureHandle('strategy:execution:list',()=>StrategyExecutionPlanner.list(readDb()));
secureHandle('strategy:execution:review',(_,payload)=>{const d=readDb();const r=StrategyExecutionPlanner.review(d,{id:cleanText(payload?.id,100),decision:cleanText(payload?.decision,20),note:cleanText(payload?.note,1000)});if(r.ok)writeDb(d);return r;});
secureHandle('strategy:execution:add-to-calendar',(_,payload)=>{const d=readDb();const r=ContentCalendarBridge.addApprovedPlan(d,{planId:cleanText(payload?.planId,100)});if(r.ok&&r.created.length)writeDb(d);return r;});
secureHandle('learning:adaptive:list',()=>AdaptiveLearningEngine.list(readDb()));
secureHandle('learning:adaptive:refresh',()=>{const d=readDb();const r=AdaptiveLearningEngine.refresh(d);writeDb(d);return r;});
secureHandle('learning:adaptive:review',(_,payload)=>{const d=readDb();const r=AdaptiveLearningEngine.review(d,cleanText(payload?.id,100),cleanText(payload?.decision,40));if(!r.ok)return r;if(payload.decision==='accepted'){AgentBrain.remember(d,'performance',`Human-approved measured learning (${r.insight.platform}): ${r.insight.summary} Evidence level: ${r.insight.evidenceLevel}. Source post IDs: ${r.insight.sourcePostIds.join(', ')}. This is descriptive, not causal or predictive.`);}writeDb(d);return r;});
secureHandle('analytics:retention', () => PerformanceEngine.retentionAnalysis(readDb()));
secureHandle('analytics:predict', (_, payload) => { const db=readDb(); if(!isPlainObject(payload)||typeof payload.content!=='string'||payload.content.length>12000)return {status:'insufficient_evidence',message:'Provide a valid content draft under 12,000 characters.'}; return PerformanceEngine.predictOutcome(db,payload); });
secureHandle('analytics:record', (_, payload) => { const db=readDb(); const checked=PerformanceEngine.validate(payload); if(!checked.ok)return checked; if(!db.posts.some(p=>p.id===checked.record.postId))return {ok:false,error:'Selected post was not found in this workspace.'}; db.performanceMetrics.unshift(checked.record); db.performanceMetrics=db.performanceMetrics.slice(0,5000); db.brain=db.brain||{learningLog:[]}; db.brain.learningLog=[{at:new Date().toISOString(),text:`Performance metrics recorded for ${db.posts.find(p=>p.id===checked.record.postId)?.title||'content'} on ${checked.record.platform}.`},...(db.brain.learningLog||[])].slice(0,40); db.activity.unshift({at:new Date().toISOString(),text:`Analytics recorded · ${checked.record.platform} · ${db.posts.find(p=>p.id===checked.record.postId)?.title||'content'}`}); writeDb(db); return {ok:true,summary:PerformanceEngine.summarize(db)}; });
secureHandle('db:savePost', (_, post) => { if (!isPlainObject(post) || !cleanText(post.id, 160) || !cleanText(post.title, 300)) throw new Error('Draft must include a valid ID and title.'); if (Buffer.byteLength(JSON.stringify(post)) > 256 * 1024) throw new Error('Draft payload is too large.'); const db = readDb(); db.posts.unshift(post); db.activity.unshift({ at: new Date().toISOString(), text: `New draft created: ${post.title}` }); writeDb(db); return db; });
secureHandle('db:updatePost', (_, post) => { if (!isPlainObject(post) || !cleanText(post.id, 160) || Buffer.byteLength(JSON.stringify(post)) > 256 * 1024) throw new Error('Invalid draft update.'); const db = readDb(); db.posts = db.posts.map(p => p.id === post.id ? post : p); db.activity.unshift({ at: new Date().toISOString(), text: `Draft ${post.status}: ${post.title}` }); writeDb(db); return db; });
secureHandle('db:deletePost', (_, id) => { if (typeof id !== 'string' || id.length > 160) throw new Error('Invalid draft ID.'); const db = readDb(); db.posts = db.posts.filter(p => p.id !== id); writeDb(db); return db; });
secureHandle('settings:get', () => { const s = readSecrets(); let ffmpegAvailable = false; try { ffmpegAvailable = !!require('ffmpeg-static'); } catch {} return { socialAccounts: SocialConnectors.publicStatus(s), googleClientId: s.googleClientId || '', tiktokClientKey: s.tiktokClientKey || '', hasOpenAI: !!s.openaiKey, hasMeta: !!(s.metaToken && s.igUserId), hasMetricool: !!(s.metricoolToken && s.metricoolUserId && s.metricoolBlogId), metricoolBlogId: s.metricoolBlogId || '', metricoolUserId: s.metricoolUserId || '', model: s.model || 'gpt-4o-mini', igUserId: s.igUserId || '', pageName: s.pageName || '', pexelsConnected: !!s.pexelsKey, ffmpegAvailable }; });
secureHandle('settings:save', (_, s) => { try { if (!isPlainObject(s)) return { ok:false, error:'Invalid settings payload.' }; const old = readSecrets(); const allowed = ['openaiKey','model','metricoolToken','metricoolUserId','metricoolBlogId','metaToken','igUserId','pageName','pexelsKey','googleClientId','googleClientSecret','tiktokClientKey','tiktokClientSecret','metaAppId','metaAppSecret','linkedinClientId','linkedinClientSecret']; const clean = Object.fromEntries(Object.entries(s || {}).filter(([k,v]) => allowed.includes(k) && typeof v === 'string' && v.length < 10000)); writeSecrets({ ...old, ...clean }); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } });
secureHandle('social:connect', async (_, provider) => { try { if (typeof provider !== 'string' || !['youtube','tiktok','instagram','facebook','linkedin'].includes(provider)) return {ok:false,error:'Unsupported social provider.'}; const s=readSecrets(); return await SocialConnectors.connect(provider,s,{openExternal:url=>shell.openExternal(url),saveSecrets:writeSecrets}); } catch(e) { return {ok:false,error:e.message}; } });
secureHandle('social:disconnect', (_, provider) => { if(typeof provider!=='string'||!['youtube','tiktok','instagram','facebook','linkedin'].includes(provider))return {ok:false,error:'Unsupported social provider.'};const s=readSecrets();if(s.socialAccounts)delete s.socialAccounts[provider];writeSecrets(s);return {ok:true}; });
secureHandle('social:status', () => SocialConnectors.publicStatus(readSecrets()));
secureHandle('social:analytics-sync', async (_, provider) => { try { if(typeof provider!=='string'||!['youtube','tiktok'].includes(provider))return {ok:false,error:'Native analytics sync is available for YouTube and TikTok only.'}; const secrets=readSecrets(); const data=await SocialConnectors.syncAnalytics(provider,secrets,writeSecrets); return {ok:true,data}; } catch(e) { return {ok:false,error:e.message}; } });
secureHandle('ai:generate', async (_, payload) => {
  const s = readSecrets(); if (!s.openaiKey) return { ok: false, error: 'Add an OpenAI API key in Settings to enable live AI generation. Demo mode remains available.' };
  const prompt = `You are the content strategist for an Instagram page about AI tools, Instagram/YouTube growth, creator technology, and practical tutorials. Write in ${payload.language || 'Hinglish'}. Task: ${payload.task}. Context: ${payload.context || 'Audience: beginner creators in India.'}. Return clear, useful, original content. If asked for a reel script, include a strong first-2-second hook, scene-by-scene voiceover, on-screen text, CTA, caption and 5-8 relevant hashtags. Avoid false claims and fake engagement tactics.`;
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.openaiKey}` }, body: JSON.stringify({ model: s.model || 'gpt-4o-mini', messages: [{ role: 'system', content: 'You are an expert short-form content strategist. Be practical and accurate.' }, { role: 'user', content: prompt }], temperature: 0.8 }), signal: AbortSignal.timeout(60000) });
    const data = await res.json(); if (!res.ok) return { ok: false, error: data.error?.message || `AI request failed (${res.status})` };
    return { ok: true, text: data.choices?.[0]?.message?.content || 'No content returned.' };
  } catch (e) { return { ok: false, error: e.message }; }
});


secureHandle('pipeline:createReel', async (_, payload) => {
  const topic = String(payload?.topic || '').trim().slice(0, 400);
  const secrets = readSecrets();
  if (!secrets.openaiKey) return { ok:false, error:'Add your OpenAI API key in Settings before running the complete AI-to-MP4 workflow.' };
  try {
    const Pipeline = require('./pipeline');
    const outputRoot = path.join(app.getPath('videos'), 'SYNC GROW AI', 'Generated');
    const result = await Pipeline.createContentToMp4({
      topic,
      language: payload?.language || 'Hinglish',
      audience: payload?.audience || 'Beginner creators in India',
      apiKey: secrets.openaiKey,
      model: secrets.model || 'gpt-4o-mini',
      outputRoot,
      voiceover: payload?.voiceover || '',
      music: payload?.music || '',
      pexelsKey: secrets.pexelsKey || '',
      discoveries: readDb().discoveries || [],
      agentMemories: Object.fromEntries(AgentBrain.AGENTS.map(a => [a.id, readDb().brain.agentMemory[a.id]?.notes || []])),
      onStage: stage => { if (win && !win.isDestroyed()) win.webContents.send('pipeline:progress', stage); }
    });
    const plan = result.plan;
    const db = readDb();
    const memories = [
      ['research', `Topic researched for production: ${topic}. AI content plan created; external trend validation was not performed by this pipeline.`],
      ['analyst', `Production brief selected: ${plan.title}. Scenes: ${plan.scenes.length}.`],
      ['script', `Script created: ${(plan.script || '').slice(0, 650)}`],
      ['video', `MP4 rendered: ${result.output}. Duration ${result.duration}s; size ${result.size} bytes.`],
      ['seo', `Caption and hashtags prepared: ${(plan.caption || '').slice(0, 350)} ${Array.isArray(plan.hashtags) ? plan.hashtags.join(' ') : ''}`],
      ['scheduler', 'Created a local approval-queue draft. No post was scheduled or published.'],
      ['performance', 'New content baseline recorded. Performance analysis will be possible after analytics are supplied.']
    ];
    for (const [id, note] of memories) AgentBrain.remember(db, id, note);
    const post = {
      id: crypto.randomUUID(),
      title: result.title || plan.title || topic,
      platform: 'Instagram Reel',
      language: payload?.language || 'Hinglish',
      script: plan.script || '',
      caption: `${plan.caption || ''}\n\n${Array.isArray(plan.hashtags) ? plan.hashtags.join(' ') : ''}`.trim(),
      hashtags: plan.hashtags || [],
      scenes: plan.scenes,
      videoPath: result.output,
      videoSize: result.size,
      duration: result.duration,
      status: 'Pending approval',
      createdAt: new Date().toISOString(),
      scheduledAt: ''
    };
    db.posts.unshift(post);
    db.activity.unshift({ at:new Date().toISOString(), text:`End-to-end workflow complete · MP4 created · awaiting your approval: ${post.title}` });
    writeDb(db);
    return { ok:true, post, output:result.output, duration:result.duration, size:result.size };
  } catch (e) {
    const db = readDb();
    db.activity.unshift({ at:new Date().toISOString(), text:`End-to-end workflow failed: ${String(e.message).slice(0,220)}` });
    writeDb(db);
    return { ok:false, error:e.message };
  }
});


secureHandle('social:inbox', async () => {
  const s=readSecrets();
  if(!s.metaToken||!s.igUserId) return {ok:false,error:'Connect an Instagram Professional account ID and Meta access token in Settings.'};
  if(!s.openaiKey) return {ok:false,error:'Add your OpenAI API key to enable comment understanding and reply suggestions.'};
  try {
    const root='https://graph.facebook.com/v27.0';
    const qs=new URLSearchParams({fields:'id,caption,timestamp,permalink,media_type,comments_count',limit:'8',access_token:s.metaToken});
    const pr=await fetch(`${root}/${encodeURIComponent(s.igUserId)}/media?${qs}`,{signal:AbortSignal.timeout(30000)});
    const pd=await pr.json();
    if(!pr.ok) throw new Error(pd.error?.message||`Meta media request failed (${pr.status})`);
    const posts=[];
    for(const post of (pd.data||[]).slice(0,8)){
      const cq=new URLSearchParams({fields:'id,text,username,timestamp,like_count',limit:'35',access_token:s.metaToken});
      const cr=await fetch(`${root}/${encodeURIComponent(post.id)}/comments?${cq}`,{signal:AbortSignal.timeout(30000)});
      const cd=await cr.json();
      if(!cr.ok) throw new Error(cd.error?.message||`Comment fetch failed (${cr.status})`);
      posts.push({...post,comments:cd.data||[]});
    }
    const flat=posts.flatMap(p=>p.comments.map(c=>({postId:p.id,postCaption:(p.caption||'').slice(0,240),commentId:c.id,username:c.username||'Instagram user',text:c.text||'',timestamp:c.timestamp||''}))).slice(0,100);
    let analysis=[];
    if(flat.length){
      const prompt=`Review these Instagram comments for a creator account. For each comment, classify sentiment (positive/neutral/negative), intent (question/praise/criticism/spam/other), risk (low/medium/high), and draft a short polite reply in natural Hinglish/English matching the comment. Do not invent product facts, ask for private information, argue, or respond to abuse. For high risk or unclear comments, recommend manual review and do not suggest a reply. Return JSON {"items":[{"commentId":"...","sentiment":"...","intent":"...","risk":"...","reply":"...","needsHuman":true}]} with every supplied commentId exactly once. COMMENTS: ${JSON.stringify(flat)}`;
      const ai=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${s.openaiKey}`},body:JSON.stringify({model:s.model||'gpt-4o-mini',response_format:{type:'json_object'},temperature:0.2,messages:[{role:'system',content:'You are a careful community manager. Never fabricate facts. Draft replies only; do not send them.'},{role:'user',content:prompt}]}),signal:AbortSignal.timeout(90000)});
      const ad=await ai.json();
      if(!ai.ok) throw new Error(ad.error?.message||`AI review failed (${ai.status})`);
      try{analysis=JSON.parse(ad.choices?.[0]?.message?.content||'{}').items||[];}catch{analysis=[];}
    }
    const byId=new Map(analysis.map(x=>[String(x.commentId),x]));
    const result=CommunityEngine.enrich(posts.map(p=>({...p,comments:p.comments.map(c=>({...c,review:byId.get(String(c.id))||{sentiment:'unreviewed',intent:'other',risk:'medium',reply:'',needsHuman:true}}))})));
    const db=readDb();
    CommunityEngine.recordReview(db,result);
    db.brain= db.brain || {};
    db.brain.communityMemory=(db.brain.communityMemory||[]);
    db.brain.communityMemory.unshift({at:new Date().toISOString(),posts:posts.length,comments:flat.length,summary:`Reviewed ${flat.length} comments across ${posts.length} recent posts.`});
    db.brain.communityMemory=db.brain.communityMemory.slice(0,50);
    db.activity.unshift({at:new Date().toISOString(),text:`Community Inbox reviewed ${flat.length} comments across ${posts.length} recent posts.`});
    writeDb(db);
    return {ok:true,posts:result,totalComments:flat.length};
  } catch(e){return {ok:false,error:e.message};}
});
secureHandle('social:community:summary',()=>{const db=readDb();return {ok:true,summary:CommunityEngine.summary(db)};});
secureHandle('social:community:save-draft',(_,payload)=>{const db=readDb();const result=CommunityEngine.saveDraft(db,payload);if(result.ok){db.activity.unshift({at:new Date().toISOString(),text:`Community reply draft saved for comment ${result.item.commentId}.`});writeDb(db);}return result;});
secureHandle('social:reply', async (_, payload) => {
  const s=readSecrets();
  const policyDb=readDb(); const permission=OperationsEngine.authorize('public_reply',{userApproved:payload?.approved===true,emergencyStop:policyDb.brain.operations.emergencyStop,autonomyLevel:policyDb.brain.operations.autonomyLevel});
  if(!permission.ok) return permission;
  const id=String(payload?.commentId||'').trim(), message=String(payload?.message||'').trim().slice(0,1000);
  if(!s.metaToken||!id||!message) return {ok:false,error:'Missing Meta token, comment ID or reply text.'};
  try{
    const body=new URLSearchParams({message,access_token:s.metaToken});
    const r=await fetch(`https://graph.facebook.com/v27.0/${encodeURIComponent(id)}/replies`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(30000)});
    const data=await r.json();
    if(!r.ok) return {ok:false,error:data.error?.message||`Meta reply failed (${r.status})`};
    const db=readDb();CommunityEngine.markSent(db,id,data.id||null);db.activity.unshift({at:new Date().toISOString(),text:`Approved reply sent to Instagram comment ${id}.`});writeDb(db);
    return {ok:true,id:data.id||null};
  }catch(e){return {ok:false,error:e.message};}
});

secureHandle('agents:list', () => AgentBrain.AGENTS.map(({id,name,role})=>({id,name,role})));
secureHandle('agents:contracts', () => ({version:1,contracts:AgentBrain.listContracts()}));
secureHandle('scheduled-ops:list',()=>ScheduledOperations.list(readDb()));
secureHandle('scheduled-ops:notification-status',()=>({supported:Notification.isSupported(),running:Notification.isSupported(),intervalSeconds:30,mode:'local-reminders-only'}));
secureHandle('scheduled-ops:create',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. New scheduled operations are blocked.'};const r=ScheduledOperations.create(d,payload);if(r.ok){d.activity.unshift({at:new Date().toISOString(),text:`Local reminder created: ${r.item.title}`});writeDb(d);}return r;});
secureHandle('scheduled-ops:complete',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. Scheduled operations are paused.'};const r=ScheduledOperations.complete(d,cleanText(payload?.id,80));if(r.ok)writeDb(d);return r;});
secureHandle('scheduled-ops:snooze',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. Scheduled operations are paused.'};const r=ScheduledOperations.snooze(d,cleanText(payload?.id,80),payload?.minutes);if(r.ok)writeDb(d);return r;});
secureHandle('scheduled-ops:cancel',(_,payload)=>{const d=readDb();const r=ScheduledOperations.cancel(d,cleanText(payload?.id,80));if(r.ok)writeDb(d);return r;});
secureHandle('agent-scheduler:list',()=>AgentTaskScheduler.list(readDb()));
secureHandle('agent-scheduler:create',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. New agent schedules are blocked.'};const r=AgentTaskScheduler.create(d,payload||{});if(r.ok){d.activity.unshift({at:new Date().toISOString(),text:`Private agent task scheduled: ${r.item.title}`});writeDb(d);}return r;});
secureHandle('agent-scheduler:cancel',(_,payload)=>{const d=readDb();const r=AgentTaskScheduler.cancel(d,cleanText(payload?.id,80));if(r.ok)writeDb(d);return r;});
secureHandle('agent-scheduler:review',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. Agent task review is paused.'};const r=AgentTaskScheduler.approve(d,cleanText(payload?.id,80),payload?.approved===true);if(r.ok)writeDb(d);return r;});
secureHandle('agent-scheduler:execute',async(_,payload)=>{
  const id=cleanText(payload?.id,80), d=readDb(); if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. Agent execution is paused.'};
  const job=d.agentTaskScheduler.queue.find(x=>x.id===id); if(!job)return {ok:false,error:'Scheduled agent task not found.'};
  const agent=AgentBrain.AGENTS.find(x=>x.id===job.agentId); if(!agent)return {ok:false,error:'Scheduled agent is no longer available.'};
  const validation=AgentBrain.validateAgentTask(job.agentId,job.task,d); if(!validation.ok)return validation;
  const started=AgentTaskScheduler.start(d,id); if(!started.ok)return started; writeDb(d);
  const sec=readSecrets(); if(!sec.openaiKey){const failed=readDb();AgentTaskScheduler.finish(failed,id,{ok:false,error:'Connect an OpenAI API key in Settings before executing scheduled agent tasks.'});writeDb(failed);return {ok:false,error:'Connect an OpenAI API key in Settings before executing scheduled agent tasks.'};}
  try{const memory=AgentBrain.agentContext(d,job.agentId,job.task);const prompt=`You are ${agent.name} inside SYNC GROW AI. Specialist mandate: ${agent.role}\n\n${memory}\n\nScheduled task (user-approved):\n${job.task}\n\nRules: private analysis only; do not publish, send replies, schedule posts, contact users, execute code, or install packages. Be factual and state uncertainty. Return useful Hinglish unless task requests otherwise.`;
    const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${sec.openaiKey}`},body:JSON.stringify({model:sec.model||'gpt-4o-mini',messages:[{role:'system',content:`You are a careful specialist agent. ${agent.role}`},{role:'user',content:prompt}],temperature:0.45}),signal:AbortSignal.timeout(90000)});const data=await response.json();if(!response.ok)throw new Error(data.error?.message||`AI request failed (${response.status})`);const output=data.choices?.[0]?.message?.content||'';if(!output)throw new Error('Agent returned an empty result.');
    const done=readDb();AgentTaskScheduler.finish(done,id,{ok:true,text:output});AgentBrain.remember(done,job.agentId,`Scheduled task: ${job.task}\nResult: ${output.slice(0,1000)}`);done.activity.unshift({at:new Date().toISOString(),text:`Approved scheduled private task completed by ${agent.name}.`});writeDb(done);return {ok:true,text:output,job:done.agentTaskScheduler.queue.find(x=>x.id===id)};
  }catch(error){const failed=readDb();AgentTaskScheduler.finish(failed,id,{ok:false,error:error.message});writeDb(failed);return {ok:false,error:error.message};}
});
secureHandle('operations:status',()=>OperationsEngine.status(readDb()));
secureHandle('operations:autonomy:set',(_,payload)=>{const d=readDb();const r=OperationsEngine.setAutonomyLevel(d,cleanText(payload?.level,20));if(r.ok)writeDb(d);return r;});
secureHandle('operations:approval:request',(_,payload)=>{const d=readDb();const r=OperationsEngine.requestApproval(d,{action:cleanText(payload?.action,40),summary:cleanText(payload?.summary,300),resourceId:cleanText(payload?.resourceId,160)});if(r.ok)writeDb(d);return r;});
secureHandle('operations:approval:review',(_,payload)=>{const d=readDb();const r=OperationsEngine.reviewApproval(d,{id:cleanText(payload?.id,80),approved:payload?.approved===true,note:cleanText(payload?.note,300)});if(r.ok)writeDb(d);return r;});
secureHandle('operations:rollback:create',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active.'};const point=OperationsEngine.createRollbackPoint(d,cleanText(payload?.label,120)||'Manual policy checkpoint');writeDb(d);return {ok:true,point};});
secureHandle('operations:rollback:apply',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active.'};const r=OperationsEngine.rollbackPolicy(d,cleanText(payload?.id,80));if(r.ok)writeDb(d);return r;});
secureHandle('operations:emergency-stop',(_,payload)=>{const d=readDb();const result=OperationsEngine.setEmergencyStop(d,true,cleanText(payload?.reason,200)||'Stopped by user');writeDb(d);return {ok:true,...result};});
secureHandle('operations:resume',()=>{const d=readDb();const result=OperationsEngine.setEmergencyStop(d,false);writeDb(d);return {ok:true,...result};});
secureHandle('agents:memory', (_, id) => {
  const db=readDb(); const m=db.brain.agentMemory[id];
  if (!m) return {ok:false,error:'Unknown agent.'};
  return {ok:true,agent:id,memory:m,centralMemory:db.brain.centralMemory.slice(0,20)};
});
secureHandle('agents:run', async (_, payload) => {
  const id=String(payload?.agentId||''); const task=String(payload?.task||'').trim().slice(0,6000);
  const agent=AgentBrain.AGENTS.find(a=>a.id===id);
  if (!agent) return {ok:false,error:'Unknown agent.'};
  const db=readDb(); const validation=AgentBrain.validateAgentTask(id,task,db);
  if (!validation.ok) return validation;
  const memory=AgentBrain.agentContext(db,id,task); const sec=readSecrets();
  let output='';
  if (sec.openaiKey) {
    try {
      const prompt=`You are ${agent.name} inside SYNC GROW AI. Your specialist mandate: ${agent.role}\n\n${memory}\n\nUSER TASK:\n${task}\n\nRules: Be factual, state uncertainty, do not fabricate research/metrics, do not copy protected scripts, do not execute code or publish. Return a useful structured result in Hinglish unless the task requests otherwise.`;
      const res=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${sec.openaiKey}`},body:JSON.stringify({model:sec.model||'gpt-4o-mini',messages:[{role:'system',content:`You are a careful specialist agent. ${agent.role}`},{role:'user',content:prompt}],temperature:0.55}),signal:AbortSignal.timeout(90000)});
      const data=await res.json(); if(!res.ok) return {ok:false,error:data.error?.message||`AI request failed (${res.status})`};
      output=data.choices?.[0]?.message?.content||'';
    } catch(e) { return {ok:false,error:e.message}; }
  } else {
    output=`${agent.name} received your task. Add an OpenAI API key in Settings to enable its live reasoning.\n\nTask: ${task}\n\nNext step: connect the AI provider, then run this task again. This run is recorded in local memory.`;
  }
  AgentBrain.remember(db,id,`Task: ${task}\nResult summary: ${output.slice(0,850)}`);
  db.activity.unshift({at:new Date().toISOString(),text:`${agent.name} completed a task and updated its private memory.`});
  writeDb(db);
  return {ok:true,agent:agent.name,text:output,memoryRuns:db.brain.agentMemory[id].runs};
});
// Competitor intelligence: user-entered public account/content observations only.
secureHandle('competitors:list',()=>{const d=readDb();return {competitors:CompetitorEngine.ensureCompetitors(d).competitors,analysis:CompetitorEngine.analyze(d)};});
secureHandle('competitors:add',(_,payload)=>{try{const d=readDb();const item=CompetitorEngine.addCompetitor(d,payload||{});d.activity.unshift({at:new Date().toISOString(),text:`Added public competitor profile: ${item.name}`});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('competitors:snapshot',(_,payload)=>{try{const d=readDb();const item=CompetitorEngine.addSnapshot(d,payload||{});d.activity.unshift({at:new Date().toISOString(),text:`Recorded public content observation: ${item.topic}`});writeDb(d);return {ok:true,item,analysis:CompetitorEngine.analyze(d)};}catch(e){return {ok:false,error:e.message};}});
secureHandle('competitors:remove',(_,id)=>{const d=readDb();const before=(d.competitors||[]).length;d.competitors=(d.competitors||[]).filter(x=>x.id!==id);if(before===d.competitors.length)return {ok:false,error:'Competitor not found.'};writeDb(d);return {ok:true};});
secureHandle('competitors:analysis',()=>{const d=readDb();return CompetitorEngine.analyze(d);});
secureHandle('competitors:opportunities',(_,payload)=>{try{const d=readDb();return {ok:true,report:CompetitorEngine.researchOpportunities(d,payload||{})};}catch(e){return {ok:false,error:e.message};}});
secureHandle('competitors:originality',(_,payload)=>{try{const d=readDb();return {ok:true,review:CompetitorEngine.originalityReview(d,payload||{})};}catch(e){return {ok:false,error:e.message};}});
secureHandle('strategy:latest',()=>{const d=readDb();StrategyEngine.ensure(d);return {latest:d.strategies[0]||null,history:d.strategies.slice(0,10)};});
secureHandle('content:packages',()=>{const d=readDb();return ContentEngine.ensure(d).slice(0,20);});
secureHandle('research:evidence:list',()=>ResearchEvidenceEngine.list(readDb()));
secureHandle('research:evidence:search',async(_,payload)=>{const d=readDb();if(d.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Live research requests are blocked.'};const result=await ResearchEvidenceEngine.search(d,payload||{});writeDb(d);if(result.ok)d.activity.unshift({at:new Date().toISOString(),text:`Live RSS research retrieved ${result.items.length} feed entries for: ${cleanText(payload?.query,180)}`});writeDb(d);return result;});
secureHandle('research:evidence:review',(_,payload)=>{const d=readDb();if(d.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Evidence review is paused.'};const r=ResearchEvidenceEngine.markReviewed(d,cleanText(payload?.id,80),payload?.decision,cleanText(payload?.note,1000));if(r.ok)writeDb(d);return r;});
secureHandle('research:claims:list',()=>ClaimLedgerEngine.list(readDb()));
secureHandle('research:evidence-graph',()=>({ok:true,graph:EvidenceGraphEngine.build(readDb())}));
secureHandle('research:knowledge:summary',()=>({ok:true,graph:KnowledgeIntelligenceEngine.build(readDb())}));
secureHandle('research:knowledge:search',(_,payload)=>KnowledgeIntelligenceEngine.search(readDb(),cleanText(payload?.query,300),{limit:payload?.limit}));
secureHandle('research:claims:add',(_,payload)=>{const d=readDb();if(d.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Claim ledger edits are paused.'};const r=ClaimLedgerEngine.add(d,payload||{});if(r.ok)writeDb(d);return r;});
secureHandle('research:claims:decide',(_,payload)=>{const d=readDb();if(d.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Claim review is paused.'};const r=ClaimLedgerEngine.decide(d,cleanText(payload?.id,80),payload?.status,cleanText(payload?.note,1500));if(r.ok)writeDb(d);return r;});
secureHandle('research:claims:link-source',(_,payload)=>{const d=readDb();if(d.brain?.operations?.emergencyStop)return {ok:false,error:'Emergency Stop is active. Claim review is paused.'};const r=ClaimLedgerEngine.linkSource(d,cleanText(payload?.id,80),cleanText(payload?.sourceId,80));if(r.ok)writeDb(d);return r;});
secureHandle('content:research-pipeline:list',()=>ResearchContentPipeline.list(readDb()));
secureHandle('content:research-pipeline:create',(_,payload)=>{const d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. New content pipelines are blocked.'};const r=ResearchContentPipeline.create(d,payload||{});if(r.ok){d.activity.unshift({at:new Date().toISOString(),text:`Research-to-content pipeline created: ${r.item.topic}`});writeDb(d);}return r;});
secureHandle('content:research-pipeline:run',async(_,payload)=>{const id=cleanText(payload?.id,80),d=readDb();if(d.brain.operations.emergencyStop)return {ok:false,error:'Emergency Stop is active. Pipeline execution is paused.'};const begun=ResearchContentPipeline.start(d,id);if(!begun.ok)return begun;writeDb(d);const sec=readSecrets();if(!sec.openaiKey){const failed=readDb();ResearchContentPipeline.finish(failed,id,{ok:false,error:'Connect an OpenAI API key before running the research-to-content pipeline.'});writeDb(failed);return {ok:false,error:'Connect an OpenAI API key before running the research-to-content pipeline.'};}
  const agentById=new Map(AgentBrain.AGENTS.map(a=>[a.id,a]));const outputs={};const evidence=ResearchContentPipeline.selectEvidence(d,begun.item.topic,8);const evidenceBlock=ResearchContentPipeline.evidenceContext(evidence);const prompts={research:`Synthesize the supplied research brief for topic: ${begun.item.topic}. User-supplied research: ${begun.item.researchInput||'None supplied'}. Saved public source leads (metadata/snippets only; not independently verified):\n${evidenceBlock}\nSeparate source-supported statements, assumptions, unknowns and conflicting source signals. Cite source IDs inline when relevant. Do not claim the article contents were opened or verified.`,audience:`Assess audience needs, likely questions, relevance and suitable level for ${begun.item.audience}. Base this on the research below; label assumptions.`,script:`Write an original ${begun.item.language} ${begun.item.platform} script about ${begun.item.topic}. Use research and audience context below. Include a strong truthful hook, useful explanation and CTA. Do not invent statistics or claim sources were verified.`,factcheck:`Review the draft script for factual claims, unsupported promises, missing sources and statements needing verification. Compare each claim against these saved source leads: ${evidenceBlock}. Identify agreement, conflicts, stale or undated sources, and claims with no supporting source. Cite source IDs; do not claim any claim is verified from feed metadata alone. Return a claim-by-claim checklist and safer wording.`,creative:`Create a production brief for the script: scene-by-scene visual direction, on-screen text, pacing, shot ideas and editing notes. Keep it feasible and platform appropriate.`,qa:`Perform final editorial QA on the research, audience brief, script, fact-check notes and production brief. Identify blocking issues, improvements and whether it is ready for human review. Never approve publication.`};
  try{for(const stage of ResearchContentPipeline.AGENT_STAGES){const fresh=readDb();if(fresh.brain.operations.emergencyStop)throw new Error('Emergency Stop activated during pipeline. Execution halted.');const agent=agentById.get(stage.agentId);if(!agent)throw new Error(`Required specialist agent unavailable: ${stage.agentId}`);const memory=AgentBrain.agentContext(fresh,stage.agentId,begun.item.topic);const context=Object.entries(outputs).map(([k,v])=>`\n[${k.toUpperCase()} OUTPUT]\n${v}`).join('');const prompt=`You are ${agent.name} inside SYNC GROW AI. Mandate: ${agent.role}\n\n${memory}\n\nTASK: ${prompts[stage.id]}\n\nCONTEXT:${context}\n\nUSER RESEARCH INPUT: ${begun.item.researchInput||'No source material supplied.'}\n\nSAVED SOURCE LEADS (metadata/snippets only; not independently verified):\n${evidenceBlock}\n\nRules: private content development only; do not browse unless a tool explicitly provides sources; do not invent citations, facts or metrics; clearly label uncertainty; do not publish, schedule, send messages or execute code. Respond in ${begun.item.language}.`;const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${sec.openaiKey}`},body:JSON.stringify({model:sec.model||'gpt-4o-mini',messages:[{role:'system',content:'You are a careful specialist in a human-supervised creator workflow.'},{role:'user',content:prompt}],temperature:0.35}),signal:AbortSignal.timeout(90000)});const data=await response.json();if(!response.ok)throw new Error(data.error?.message||`AI request failed (${response.status})`);const output=String(data.choices?.[0]?.message?.content||'').trim();if(!output)throw new Error(`${stage.label} returned an empty result.`);outputs[stage.id]=output;const saved=readDb();ResearchContentPipeline.stage(saved,id,stage.id,output);writeDb(saved);}
    const latest=readDb();const script=outputs.script||'';const hook=(script.split(/\r?\n/).find(x=>x.trim())||begun.item.topic).replace(/^#+\s*/, '').slice(0,500);const pkg=ContentEngine.prepare({topic:begun.item.topic,platform:begun.item.platform,language:begun.item.language,audience:begun.item.audience});Object.assign(pkg,{title:begun.item.topic,hook,script,caption:`${begun.item.topic} — practical insights for ${begun.item.audience}. Verify factual claims before publishing.`,scenes:[],researchSummary:outputs.research,audienceBrief:outputs.audience,factCheckReview:outputs.factcheck,creativeBrief:outputs.creative,editorialQA:outputs.qa,generatedMode:'OMEGA Research-to-Content Pipeline',pipelineId:id,approvalStatus:'Needs human review'});pkg.sourceEvidence=evidence;pkg.evidenceSummary={matchedSources:evidence.length,allSourcesUnverified:evidence.some(x=>x.verificationStatus!=='verified'),notice:'RSS titles/snippets are leads, not proof. Open and inspect original sources before treating claims as supported.'};pkg.factualClaims=[];pkg.factCheckNotes=[outputs.factcheck,'All factual claims remain unverified until a human checks reliable sources.'];pkg.quality=ContentEngine.qualityReview(pkg);latest.contentPackages.unshift(pkg);latest.contentPackages=latest.contentPackages.slice(0,100);ResearchContentPipeline.finish(latest,id,{ok:true,packageId:pkg.id});latest.activity.unshift({at:new Date().toISOString(),text:`Research-to-content package completed and awaits human review: ${pkg.title}.`});writeDb(latest);return {ok:true,package:pkg,pipeline:ResearchContentPipeline.list(latest).items.find(x=>x.id===id)};
  }catch(error){const failed=readDb();ResearchContentPipeline.finish(failed,id,{ok:false,error:error.message});failed.activity.unshift({at:new Date().toISOString(),text:`Research-to-content pipeline failed: ${error.message}`});writeDb(failed);return {ok:false,error:error.message};}});
secureHandle('content:prepare',async(_,payload)=>{try{const d=readDb();const topic=cleanText(payload?.topic,300).trim();if(!topic)return {ok:false,error:'Enter a content topic.'};const pkg=ContentEngine.prepare({...payload,topic});const secrets=readSecrets();if(secrets.openaiKey){const prompt=`Create a complete original short-form creator-tech content package. Return JSON only with keys title,hook,hookVariants (3),script,caption,cta,hashtags (5-8),scenes (3-6 objects with time,visual,voiceover,onScreenText),factualClaims (only concrete factual claims requiring verification),factCheckNotes (source-check instructions),thumbnail (concept,headline,composition,avoid). Language: ${cleanText(payload?.language,40)||'Hinglish'}. Platform: ${cleanText(payload?.platform,40)||'Instagram Reel'}. Duration: ${cleanText(payload?.duration,30)||'30 seconds'}. Audience: ${cleanText(payload?.audience,300)||'Beginner creators in India'}. Topic: ${topic}. Extra instructions: ${cleanText(payload?.instructions,1000)}. Never invent statistics, product capabilities, prices, dates or citations. Mark uncertain claims for verification. Do not copy any creator's content.`;const res=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${secrets.openaiKey}`},body:JSON.stringify({model:secrets.model||'gpt-4o-mini',response_format:{type:'json_object'},temperature:0.45,messages:[{role:'system',content:'You are a careful scriptwriter, creative director and editorial QA specialist. Produce original content. Fact-checking means flagging claims for verification, never pretending they are verified.'},{role:'user',content:prompt}]}),signal:AbortSignal.timeout(90000)});const data=await res.json();if(!res.ok)throw new Error(data.error?.message||`AI request failed (${res.status})`);const raw=JSON.parse(data.choices?.[0]?.message?.content||'{}');Object.assign(pkg,raw);pkg.generatedMode='OpenAI';}pkg.title=cleanText(pkg.title,300)||topic;pkg.hook=cleanText(pkg.hook,500);pkg.script=cleanText(pkg.script,12000);pkg.caption=cleanText(pkg.caption,3000);pkg.scenes=Array.isArray(pkg.scenes)?pkg.scenes.slice(0,10):[];pkg.factualClaims=Array.isArray(pkg.factualClaims)?pkg.factualClaims.slice(0,30):[];pkg.quality=ContentEngine.qualityReview(pkg);d.contentPackages.unshift(pkg);d.contentPackages=d.contentPackages.slice(0,100);d.activity.unshift({at:new Date().toISOString(),text:`Created content production package: ${pkg.title} · quality score ${pkg.quality.score}/100.`});writeDb(d);return {ok:true,package:pkg};}catch(e){return {ok:false,error:e.message};}});
secureHandle('content:production-plan',(_,payload)=>{try{const d=readDb();const id=cleanText(payload?.packageId,100);const pkg=(d.contentPackages||[]).find(x=>x.id===id);if(!pkg)return {ok:false,error:'Content package not found.'};pkg.productionPlan=CreativeProductionEngine.buildProductionPlan(pkg,{duration:payload?.duration});d.activity.unshift({at:new Date().toISOString(),text:`Built video production plan for ${pkg.title}.`});writeDb(d);return {ok:true,package:pkg,plan:pkg.productionPlan};}catch(e){return {ok:false,error:e.message};}});
secureHandle('content:adapt-platforms',(_,payload)=>{try{const d=readDb();const id=cleanText(payload?.packageId,100);const pkg=(d.contentPackages||[]).find(x=>x.id===id);if(!pkg)return {ok:false,error:'Content package not found.'};const adaptation=CreativeProductionEngine.adaptForPlatforms(pkg,payload?.platforms);pkg.platformAdaptations=Array.isArray(pkg.platformAdaptations)?pkg.platformAdaptations:[];pkg.platformAdaptations.unshift(adaptation);pkg.platformAdaptations=pkg.platformAdaptations.slice(0,10);d.activity.unshift({at:new Date().toISOString(),text:`Created ${adaptation.variants.length} platform adaptations for ${pkg.title}.`});writeDb(d);return {ok:true,package:pkg,adaptation};}catch(e){return {ok:false,error:e.message};}});
secureHandle('content:saveDraft',(_,id)=>{const d=readDb();const pkg=(d.contentPackages||[]).find(x=>x.id===id);if(!pkg)return {ok:false,error:'Content package not found.'};const post={id:crypto.randomUUID(),title:pkg.title,platform:pkg.platform||'Instagram Reel',language:pkg.language||'Hinglish',script:pkg.script,caption:pkg.caption,hashtags:pkg.hashtags||[],scenes:pkg.scenes||[],contentPackageId:pkg.id,qualityReview:pkg.quality,status:'Pending approval',createdAt:new Date().toISOString(),scheduledAt:''};d.posts.unshift(post);d.activity.unshift({at:new Date().toISOString(),text:`Content package moved to approval queue: ${post.title}.`});writeDb(d);return {ok:true,post};});
secureHandle('strategy:build',(_,payload)=>{try{const d=readDb();const result=StrategyEngine.buildStrategy(d,payload||{});d.activity.unshift({at:new Date().toISOString(),text:`Generated content strategy with ${result.opportunities.length} evidence-led opportunities.`});if(d.brain?.learningLog){d.brain.learningLog.unshift({at:new Date().toISOString(),text:`Strategy generated: ${result.opportunities.length} opportunities from ${result.sampleCount} supplied observations.`});d.brain.learningLog=d.brain.learningLog.slice(0,100);}writeDb(d);return {ok:true,strategy:result};}catch(e){return {ok:false,error:e.message};}});

// OMEGA X additive intelligence APIs. These operate on local/user-supplied evidence only.
secureHandle('omega:debate:run-agents',async(_,payload)=>{
  try{
    const initial=readDb();
    if(initial.brain?.operations?.emergencyStop) return {ok:false,error:'Emergency Stop is active; live agent debate is paused.'};
    const secrets=readSecrets();
    if(!secrets.openaiKey) return {ok:false,error:'Add your OpenAI API key in Settings to run a live Central Brain debate.'};
    const runPerspective=async({agentId,task})=>{
      const db=readDb();
      const validation=AgentBrain.validateAgentTask(agentId,task,db);
      if(!validation.ok) throw new Error(validation.error);
      const agent=AgentBrain.AGENTS.find(a=>a.id===agentId);
      const memory=AgentBrain.agentContext(db,agentId,task);
      const prompt=`You are ${agent.name} inside SYNC GROW AI. Specialist mandate: ${agent.role}\n\n${memory}\n\nDEBATE ASSIGNMENT:\n${task}\n\nRules: Base your review only on the question and supplied evidence. Do not invent research, facts, metrics or sources. Clearly label uncertainty. Do not publish, send messages, execute code or modify settings. Return Hinglish unless the task requests otherwise.`;
      const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${secrets.openaiKey}`},body:JSON.stringify({model:secrets.model||'gpt-4o-mini',messages:[{role:'system',content:`Careful specialist reviewer. ${agent.role}`},{role:'user',content:prompt}],temperature:0.35}),signal:AbortSignal.timeout(90000)});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error?.message||`AI request failed (${response.status})`);
      const output=data.choices?.[0]?.message?.content||'';
      if(!output.trim()) throw new Error(`${agent.name} returned an empty review.`);
      return output;
    };
    const result=await AgentDebateEngine.run(payload||{},{runPerspective,shouldStop:()=>!!readDb().brain?.operations?.emergencyStop});
    const db=readDb();
    for(const p of result.perspectives) AgentBrain.remember(db,p.agentId,`OMEGA debate ${result.id} · ${result.question}\n${p.output.slice(0,900)}`);
    AgentBrain.remember(db,'analyst',`OMEGA debate synthesis ${result.id} · ${result.question}\n${result.synthesis.slice(0,1200)}`);
    db.omega=db.omega||{};db.omega.decisions=Array.isArray(db.omega.decisions)?db.omega.decisions:[];
    db.omega.decisions.unshift(result);db.omega.decisions=db.omega.decisions.slice(0,100);
    db.activity.unshift({at:new Date().toISOString(),text:`OMEGA live agent debate completed: ${result.question.slice(0,120)} · ${result.perspectives.length} reviewers + synthesis.`});
    writeDb(db);
    return {ok:true,result};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('omega:growth-loop:list',()=>{const d=readDb();return {ok:true,runs:OmegaGrowthLoop.list(d)};});
secureHandle('omega:growth-loop:create',(_,payload)=>{try{const d=readDb();if(OperationsEngine.status(d).emergencyStop)return {ok:false,error:'Emergency Stop is active. Resume operations before creating a growth loop.'};const run=OmegaGrowthLoop.create(d,payload||{});writeDb(d);return {ok:true,run};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:growth-loop:advance',(_,payload)=>{try{const d=readDb();if(OperationsEngine.status(d).emergencyStop)return {ok:false,error:'Emergency Stop is active. No growth-loop stage can advance.'};const run=OmegaGrowthLoop.updateStage(d,payload||{});writeDb(d);return {ok:true,run};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:marketplace:list',()=>{const d=readDb();return {ok:true,...OmegaMarketplace.list(d)};});
secureHandle('omega:marketplace:discover',(_,payload)=>{const d=readDb();return {ok:true,results:OmegaMarketplace.discover(d,payload||{})};});
secureHandle('omega:marketplace:submit',(_,payload)=>{try{const d=readDb();const item=OmegaMarketplace.submit(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:marketplace:review',(_,payload)=>{try{const d=readDb();if(OperationsEngine.status(d).emergencyStop)return {ok:false,error:'Emergency Stop is active. Marketplace changes are paused.'};const item=OmegaMarketplace.review(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:marketplace:attach',(_,payload)=>{try{const d=readDb();if(OperationsEngine.status(d).emergencyStop)return {ok:false,error:'Emergency Stop is active. Workflow attachments are paused.'};const item=OmegaMarketplace.attach(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:summary',()=>{const d=readDb();return {ok:true,summary:OmegaEngine.summary(d),audienceSegments:d.omega.audienceSegments,experiments:d.omega.experiments.slice(0,30),cycleReports:d.omega.cycleReports.slice(0,10),growthRuns:OmegaGrowthLoop.list(d)};});
secureHandle('omega:audience:add',(_,payload)=>{try{const d=readDb();const item=OmegaEngine.addAudienceSegment(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:audience:twin',()=>{const d=readDb();return {ok:true,twin:OmegaEngine.audienceTwin(d)};});
secureHandle('omega:attention:evidence',()=>{const d=readDb();return {ok:true,report:OmegaEngine.attentionEvidence(d)};});
secureHandle('omega:attention:review',(_,payload)=>({ok:true,review:OmegaEngine.attentionReview(payload||{})}));
secureHandle('omega:creative:simulate',(_,payload)=>{try{const d=readDb();const result=OmegaEngine.simulateConcepts(payload||{},d.omega.audienceSegments);d.omega.conceptSets.unshift(result);d.omega.conceptSets=d.omega.conceptSets.slice(0,50);writeDb(d);return {ok:true,result};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:debate',(_,payload)=>{try{const d=readDb();const result=OmegaEngine.debate(payload||{});d.omega.decisions.unshift(result);d.omega.decisions=d.omega.decisions.slice(0,100);writeDb(d);return {ok:true,result};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:experiment:create',(_,payload)=>{try{const d=readDb();const item=OmegaEngine.createExperiment(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:experiment:record',(_,payload)=>{try{const d=readDb();const item=OmegaEngine.recordExperimentResult(d,payload||{});writeDb(d);return {ok:true,item};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:plan:30day',(_,payload)=>{try{const result=OmegaEngine.build30DayPlan(payload||{});const d=readDb();d.omega.growthPlans=d.omega.growthPlans||[];d.omega.growthPlans.unshift(result);d.omega.growthPlans=d.omega.growthPlans.slice(0,20);writeDb(d);return {ok:true,plan:result};}catch(e){return {ok:false,error:e.message};}});
secureHandle('omega:cycle:report',()=>{const d=readDb();const report=OmegaEngine.cycleReport(d);writeDb(d);return {ok:true,report};});

secureHandle('brain:status',()=>{const d=readDb();return {centralEntries:d.brain.centralMemory.length,agents:AgentBrain.AGENTS.map(a=>({id:a.id,name:a.name,runs:d.brain.agentMemory[a.id].runs,lastRun:d.brain.agentMemory[a.id].lastRun,memoryCount:d.brain.agentMemory[a.id].notes.length}))};});
secureHandle('brain:memory:search',(_,payload)=>{const q=cleanText(payload?.query,1000).trim();if(!q)return {ok:false,error:'Enter a search query.'};const d=readDb();return {ok:true,query:q,results:AgentBrain.MemoryEngine.searchMemory(d,q,{limit:payload?.limit,type:payload?.type,agent:payload?.agent}),summary:AgentBrain.MemoryEngine.summarizeLearning(d)};});
secureHandle('brain:memory:summary',()=>{const d=readDb();return {ok:true,...AgentBrain.MemoryEngine.summarizeLearning(d)};});
secureHandle('brain:memory:review',(_,payload)=>{const d=readDb();const result=AgentBrain.MemoryEngine.reviewMemory(d,cleanText(payload?.id,100),cleanText(payload?.decision,30),cleanText(payload?.note,500));if(result.ok)writeDb(d);return result;});
secureHandle('brain:memory:supersede',(_,payload)=>{const d=readDb();const result=AgentBrain.MemoryEngine.markSuperseded(d,cleanText(payload?.id,100),cleanText(payload?.replacementId,100),cleanText(payload?.note,500));if(result.ok)writeDb(d);return result;});
secureHandle('brain:memory:maintenance',()=>{const d=readDb();return {ok:true,...AgentBrain.MemoryEngine.maintenanceReport(d)};});
secureHandle('brain:memory:learn',(_,payload)=>{const text=cleanText(payload?.text,4000).trim();if(!text)return {ok:false,error:'Memory text is required.'};const d=readDb();const item=AgentBrain.MemoryEngine.addMemory(d,{text,type:cleanText(payload?.type,40)||'user_insight',agent:'user',tags:Array.isArray(payload?.tags)?payload.tags.slice(0,12):[],source:cleanText(payload?.source,80)||'user_input',confidence:payload?.confidence??0.8,relevance:payload?.relevance??0.8,expiresAt:payload?.expiresAt||null,reviewAt:payload?.reviewAt||null,scope:payload?.scope||'shared',outcome:payload?.outcome||null});writeDb(d);return {ok:true,item};});

// Graph-based Central Brain workflows. Nodes are restricted to registered agents;
// execution is limited to private AI reasoning and local memory, never publishing.
secureHandle('brain:workflow:list',()=>{
  const d=readDb(); WorkflowEngine.ensureWorkflowStore(d);
  return { workflows:d.brain.workflows.map(WorkflowEngine.workflowSummary), taskMemory:d.brain.taskMemory.slice(0,30) };
});
secureHandle('brain:workflow:create',(_,payload)=>{
  try {
    const nodes=Array.isArray(payload?.nodes)?payload.nodes:[];
    for(const node of nodes) if(!AgentBrain.AGENTS.some(a=>a.id===node.agentId)) throw new Error(`Unknown agent: ${String(node.agentId||'')}`);
    const d=readDb(); const workflow=WorkflowEngine.createWorkflow(d,{name:payload?.name,nodes});
    writeDb(d); return {ok:true,workflow:WorkflowEngine.workflowSummary(workflow)};
  } catch(e) { return {ok:false,error:e.message}; }
});
async function runBrainWorkflow(workflowId) {
  try {
    const sec=readSecrets(); if(!sec.openaiKey) return {ok:false,error:'Add your OpenAI API key in Settings before running a Central Brain workflow.'};
    const runAgent=async ({agentId,task,inputs,shouldStop})=>{
      if(shouldStop?.()) throw new Error('Paused by Emergency Stop.');
      const agent=AgentBrain.AGENTS.find(a=>a.id===agentId); if(!agent) throw new Error('Unknown agent.');
      const d=readDb(); const memory=AgentBrain.agentContext(d,agentId,task);
      const dependencyContext=inputs.map(x=>`UPSTREAM ${x.nodeId}:\n${x.output}`).join('\n\n');
      const prompt=`You are ${agent.name} inside SYNC GROW AI. Mandate: ${agent.role}\n\n${memory}\n\nUPSTREAM RESULTS:\n${dependencyContext||'No upstream results.'}\n\nTASK:\n${task}\n\nRules: state uncertainty, do not invent sources or metrics, do not copy protected content, do not execute code, install software, publish or send replies. Return a useful structured result in Hinglish unless requested otherwise.`;
      const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${sec.openaiKey}`},body:JSON.stringify({model:sec.model||'gpt-4o-mini',messages:[{role:'system',content:`Careful specialist. ${agent.role}`},{role:'user',content:prompt}],temperature:0.4}),signal:AbortSignal.timeout(90000)});
      if(shouldStop?.()) throw new Error('Paused by Emergency Stop.');
      const data=await response.json(); if(!response.ok) throw new Error(data.error?.message||`AI request failed (${response.status})`);
      const output=data.choices?.[0]?.message?.content||''; if(!output) throw new Error('Agent returned an empty result.');
      return output;
    };
    const result=await WorkflowEngine.executeWorkflow(readDb(),workflowId,{runAgent,onNodeSuccess:(d,node,output)=>AgentBrain.remember(d,node.agentId,`Workflow ${workflowId} task: ${node.task}\nResult: ${output.slice(0,850)}`),checkpoint:async d=>writeDb(d),maxAttempts:2,maxConcurrency:readDb().brain.operations?.maxConcurrency||3,shouldStop:()=>!!readDb().brain.operations?.emergencyStop});
    return {ok:result.status==='succeeded',workflow:result};
  } catch(e) { return {ok:false,error:e.message}; }
}
secureHandle('brain:workflow:run',(_,id)=>runBrainWorkflow(String(id||'')));
secureHandle('brain:workflow:resume',(_,id)=>runBrainWorkflow(String(id||'')));



secureHandle('media:analyze', async (_, payload) => {
  const input=String(payload?.input||'');
  const s=readSecrets();
  if(!s.openaiKey) return {ok:false,error:'Add your OpenAI API key in Settings before analyzing videos.'};
  const checkedInput=validateMediaFile(input,'video'); if(!checkedInput.ok) return {ok:false,error:checkedInput.error};
  try{
    const Pipeline=require('./pipeline');
    const result=await Pipeline.analyzeVideo({input,apiKey:s.openaiKey,model:s.model||'gpt-4o-mini',workDir:path.join(dataDir(),'video-analysis',String(Date.now()))});
    const db=readDb();
    AgentBrain.remember(db,'performance',`Analyzed a local video file (${path.basename(input)}). Hook score: ${result.analysis.hook_strength ?? 'not scored'}. Main improvement: ${(result.analysis.editing_improvements||[]).slice(0,2).join('; ')}`);
    db.activity.unshift({at:new Date().toISOString(),text:`AI video analysis completed for ${path.basename(input)}.`});
    writeDb(db);
    return {ok:true,...result};
  }catch(e){return {ok:false,error:e.message};}
});

const videoProjectsDir = () => path.join(dataDir(), 'video-projects');
const videoProjectFile = id => {
  if (!/^vg-[a-z0-9-]{8,80}$/.test(String(id||''))) throw new Error('Invalid video project identifier.');
  return path.join(videoProjectsDir(), `${id}.json`);
};
secureHandle('video-project:list', () => {
  fs.mkdirSync(videoProjectsDir(), {recursive:true});
  return fs.readdirSync(videoProjectsDir()).filter(name=>/^vg-[a-z0-9-]{8,80}\.json$/.test(name)).map(name=>{
    try { const p=JSON.parse(fs.readFileSync(path.join(videoProjectsDir(),name),'utf8')); const v=VideoProjectEngine.validateProject(p); return v.ok?{id:p.id,title:p.title,status:p.status,updatedAt:p.updatedAt,sceneCount:p.blueprint.scenes.length,assetCount:p.assets.length}:null; } catch { return null; }
  }).filter(Boolean).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
});
secureHandle('video-project:create', (_, payload) => {
  try {
    fs.mkdirSync(videoProjectsDir(), {recursive:true});
    const project=VideoProjectEngine.createProject(payload||{});
    fs.writeFileSync(videoProjectFile(project.id),JSON.stringify(project,null,2),{flag:'wx',mode:0o600});
    return {ok:true,project};
  } catch(e) { return {ok:false,error:e.message}; }
});
secureHandle('video-project:get', (_, id) => {
  try {
    const file=videoProjectFile(id);
    if (!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const check=VideoProjectEngine.validateProject(project);
    return check.ok?{ok:true,project}:{ok:false,error:check.issues.join(' ')};
  } catch(e) { return {ok:false,error:e.message}; }
});
secureHandle('video-project:add-asset', (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if (!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const kind=payload?.kind;
    let checked;
    if (kind==='image') {
      const value=cleanText(payload?.path,4096);
      try {
        const stat=fs.statSync(value);
        const allowed=['.png','.jpg','.jpeg','.webp'];
        if (!path.isAbsolute(value) || !stat.isFile() || !allowed.includes(path.extname(value).toLowerCase()) || stat.size>100*1024*1024) return {ok:false,error:'Choose a supported local image under 100 MB.'};
        checked={ok:true,path:value};
      } catch { return {ok:false,error:'The selected image file cannot be found.'}; }
    } else {
      checked=validateMediaFile(payload?.path,kind==='audio'?'audio':'video');
    }
    if (!checked.ok) return {ok:false,error:checked.error};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const result=VideoProjectEngine.addAsset(project,{kind,path:checked.path,name:path.basename(checked.path)});
    fs.writeFileSync(file,JSON.stringify(result.project,null,2),{mode:0o600});
    return {ok:true,project:result.project,asset:result.asset,added:result.added};
  } catch(e) { return {ok:false,error:e.message}; }
});
secureHandle('video-project:update', (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if (!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const patch=payload?.patch||{};
    if(Array.isArray(patch.timeline?.audioClips)){
      if(patch.timeline.audioClips.length>32)return {ok:false,error:'A maximum of 32 audio clips is supported per project.'};
      for(const clip of patch.timeline.audioClips){
        const checked=validateMediaFile(String(clip?.path||''),'audio');
        if(!checked.ok)return {ok:false,error:`Audio timeline clip ${String(clip?.name||'').slice(0,80)}: ${checked.error}`};
        clip.path=checked.path;
      }
    }
    const updated=VideoProjectEngine.updateProject(project,patch);
    fs.writeFileSync(file,JSON.stringify(updated,null,2),{mode:0o600});
    return {ok:true,project:updated};
  } catch(e) { return {ok:false,error:e.message}; }
});

secureHandle('video-project:direct', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if (!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const secrets=readSecrets();
    if (!secrets.openaiKey) return {ok:false,error:'Add your OpenAI API key in Settings before using AI Director.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const renderEditSettings=mergeVideoEditSettings(project.editSettings||{},payload?.editSettings||{});
    const validation=VideoProjectEngine.validateProject(project);
    if (!validation.ok) return {ok:false,error:validation.issues.join(' ')};
    const result=await AIVideoDirector.createDirectorPlan({
      apiKey:secrets.openaiKey,
      model:secrets.model||'gpt-4o-mini',
      brief:payload?.brief||{},
      project
    });
    const blueprint={
      ...project.blueprint,
      createdAt:new Date().toISOString(),
      creativeDirection:{
        ...project.blueprint.creativeDirection,
        topic:result.creativeContext.topic||project.blueprint.creativeDirection.topic,
        category:VideoProjectEngine.inferCategory(`${result.creativeContext.topic} ${result.creativeContext.script||''}`),
        audience:result.creativeContext.audience,
        language:result.creativeContext.language,
        platform:result.creativeContext.platform,
        aspectRatio:result.creativeContext.aspectRatio,
        durationSeconds:result.creativeContext.durationSeconds,
        style:result.creativeContext.style,
        emotion:result.creativeContext.emotion
      },
      scenes:result.scenes,
      director:result.director
    };
    project.blueprint=blueprint;
    project.timeline=VideoProjectEngine.createTimeline(blueprint);
    project.timeline.sceneBlocks=blueprint.scenes.map(scene=>({
      id:`block-${scene.id}`,sceneId:scene.id,startSeconds:scene.startSeconds,
      durationSeconds:scene.durationSeconds,sourceType:'planned',status:'needs-assets',
      visualConcept:scene.visualConcept,shotType:scene.shotType,
      cameraMovement:scene.cameraMovement,brollSearchQuery:scene.brollSearchQuery,
      onScreenText:scene.onScreenText,motionGraphic:scene.motionGraphic,
      transition:scene.transition,soundDesign:scene.soundDesign,editPace:scene.editPace
    }));
    project.timeline.markers=blueprint.scenes.map(scene=>({id:`marker-${scene.id}`,sceneId:scene.id,timeSeconds:scene.startSeconds,label:scene.purpose||`Scene ${scene.order}`}));
    project.status='editing';
    project.updatedAt=new Date().toISOString();
    project.history.push({at:project.updatedAt,action:'ai-director-plan-created',detail:`AI Director generated ${blueprint.scenes.length} scene directions. B-roll queries are suggestions, not downloaded footage.`});
    const temp=`${file}.tmp`;
    fs.writeFileSync(temp,JSON.stringify(project,null,2),{mode:0o600});
    fs.renameSync(temp,file);
    return {ok:true,project,director:result.director,scenes:result.scenes};
  } catch(e) { return {ok:false,error:e.message}; }
});


async function pexelsSearch(apiKey, query, ratio='9:16') {
  const q=String(query||'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,180);
  if(!q) throw new Error('This scene does not have a B-roll search query.');
  if(!apiKey) throw new Error('Add your Pexels API key in Settings before searching for stock footage.');
  const orientation=ratio==='16:9'?'landscape':ratio==='1:1'?'square':'portrait';
  const url=`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=${orientation}&size=medium&per_page=15`;
  const response=await fetch(url,{headers:{Authorization:apiKey,'Accept':'application/json'},signal:AbortSignal.timeout(30000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error||`Pexels search failed (${response.status}).`);
  return BrollAcquisitionEngine.rankCandidates(data.videos||[],q,ratio,10);
}
secureHandle('video-project:broll-search', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const scene=project.blueprint?.scenes?.find(x=>x.id===payload?.sceneId);
    if(!scene) return {ok:false,error:'Scene not found in this project.'};
    const query=String(payload?.query||scene.brollSearchQuery||'').slice(0,180);
    const candidates=await pexelsSearch(readSecrets().pexelsKey,query,project.blueprint?.creativeDirection?.aspectRatio||'9:16');
    project.brollSearches=project.brollSearches||{};
    project.brollSearches[scene.id]={query,provider:'Pexels',searchedAt:new Date().toISOString(),candidateIds:candidates.map(x=>x.id)};
    project.updatedAt=new Date().toISOString();
    const temp=`${file}.tmp`;fs.writeFileSync(temp,JSON.stringify(project,null,2),{mode:0o600});fs.renameSync(temp,file);
    return {ok:true,sceneId:scene.id,query,candidates:candidates.map(({downloadFile,...x})=>x)};
  } catch(e) { return {ok:false,error:e.message}; }
});
secureHandle('video-project:broll-download', async (_, payload) => {
  let tempFile='';
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const scene=project.blueprint?.scenes?.find(x=>x.id===payload?.sceneId);
    if(!scene) return {ok:false,error:'Scene not found in this project.'};
    const query=String(payload?.query||scene.brollSearchQuery||'').slice(0,180);
    const videoId=String(payload?.videoId||'');
    if(!/^\d{1,30}$/.test(videoId)) return {ok:false,error:'Invalid Pexels video selection.'};
    const candidates=await pexelsSearch(readSecrets().pexelsKey,query,project.blueprint?.creativeDirection?.aspectRatio||'9:16');
    const chosen=candidates.find(x=>x.id===videoId);
    if(!chosen || !chosen.downloadFile || !BrollAcquisitionEngine.validateDownloadUrl(chosen.downloadFile.link))
      return {ok:false,error:'Selected footage is no longer available from the verified Pexels results. Search again.'};
    const response=await fetch(chosen.downloadFile.link,{signal:AbortSignal.timeout(90000),redirect:'error'});
    if(!response.ok) throw new Error(`Pexels media download failed (${response.status}).`);
    const declared=Number(response.headers.get('content-length')||0);
    const maxBytes=150*1024*1024;
    if(declared>maxBytes) throw new Error('Selected video exceeds the 150 MB download limit. Choose a smaller resolution.');
    const bytes=Buffer.from(await response.arrayBuffer());
    if(bytes.length<16||bytes.length>maxBytes||bytes.toString('ascii',4,8)!=='ftyp') throw new Error('Downloaded file is not a valid MP4 or exceeds the size limit.');
    const destination=BrollAcquisitionEngine.safeProjectAssetPath(path.join(videoProjectsDir(),'assets'),project.id,videoId);
    fs.mkdirSync(path.dirname(destination),{recursive:true});
    tempFile=`${destination}.tmp-${crypto.randomBytes(4).toString('hex')}`;
    fs.writeFileSync(tempFile,bytes,{flag:'wx',mode:0o600});fs.renameSync(tempFile,destination);tempFile='';
    project.assets=Array.isArray(project.assets)?project.assets:[];
    let asset=project.assets.find(x=>x.provider==='Pexels'&&x.providerVideoId===videoId);
    if(!asset){
      asset={id:`asset-${crypto.randomBytes(5).toString('hex')}`,kind:'video',path:destination,name:`Pexels ${videoId}.mp4`,addedAt:new Date().toISOString(),status:'downloaded',provider:'Pexels',providerVideoId:videoId,creator:chosen.creator,attribution:chosen.attribution,sourceUrl:chosen.pageUrl,licenseNote:'Downloaded from Pexels. Review the current Pexels license and usage restrictions before publishing.',sceneId:scene.id};
      project.assets.push(asset);
    } else {asset.path=destination;asset.sceneId=scene.id;asset.status='downloaded';}
    const track=project.timeline?.tracks?.find(t=>t.type==='broll');
    if(track){
      track.clips=track.clips||[];
      track.clips=track.clips.filter(c=>!(c.sceneId===scene.id&&c.provider==='Pexels'));
      track.clips.push({id:`clip-${crypto.randomBytes(5).toString('hex')}`,sceneId:scene.id,assetId:asset.id,path:destination,startSeconds:scene.startSeconds||0,durationSeconds:scene.durationSeconds||5,sourceType:'pexels-broll',provider:'Pexels',status:'downloaded'});
    }
    const block=project.timeline?.sceneBlocks?.find(x=>x.sceneId===scene.id);
    if(block){block.status='asset-attached';block.brollAssetId=asset.id;block.brollPath=destination;}
    project.updatedAt=new Date().toISOString();
    project.history=project.history||[];
    project.history.push({at:project.updatedAt,action:'pexels-broll-downloaded',detail:`Downloaded and attached ${chosen.title} to ${scene.id}. Attribution: ${chosen.attribution}.`});
    const tmp=`${file}.tmp`;fs.writeFileSync(tmp,JSON.stringify(project,null,2),{mode:0o600});fs.renameSync(tmp,file);
    return {ok:true,asset:{id:asset.id,name:asset.name,path:asset.path,attribution:asset.attribution,sourceUrl:asset.sourceUrl,sceneId:asset.sceneId},projectId:project.id};
  } catch(e) { if(tempFile){try{fs.unlinkSync(tempFile)}catch{}} return {ok:false,error:e.message}; }
});


function mergeVideoEditSettings(stored={},incoming={}){
  const base=stored&&typeof stored==='object'?stored:{},next=incoming&&typeof incoming==='object'?incoming:{};
  const merged={...base,...next,sceneSettings:{...(base.sceneSettings||{}),...(next.sceneSettings||{})}};
  for(const [id,cfg] of Object.entries(base.sceneSettings||{})){
    if(cfg?.smartCrop&&!Object.prototype.hasOwnProperty.call(next.sceneSettings?.[id]||{},'smartCrop'))
      merged.sceneSettings[id]={...(merged.sceneSettings[id]||{}),smartCrop:cfg.smartCrop,titlePlacement:cfg.titlePlacement||'auto'};
  }
  return merged;
}
secureHandle('video-project:apply-ai-edits',async(_,payload)=>{
  try{
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const scenes=Array.isArray(payload?.scenes)?payload.scenes:[];
    if(!scenes.length)return {ok:false,error:'No AI scene suggestions were provided.'};
    project.editSettings=project.editSettings&&typeof project.editSettings==='object'?project.editSettings:{};
    project.editSettings.sceneSettings=project.editSettings.sceneSettings||{};
    let applied=0;
    for(const item of scenes.slice(0,16)){
      const scene=project.blueprint?.scenes?.find(x=>String(x.id)===String(item.sceneId));
      if(!scene||!item.subjectBox||typeof item.subjectBox!=='object')continue;
      const box=item.subjectBox;
      const width=Math.max(.05,Math.min(1,Number(box.width)||.5)),height=Math.max(.05,Math.min(1,Number(box.height)||.6));
      const x=Math.max(0,Math.min(1-width,Number(box.x)||0)),y=Math.max(0,Math.min(1-height,Number(box.y)||0));
      const confidence=Math.max(0,Math.min(1,Number(item.confidence)||0));
      if(confidence<.25)continue;
      const old=project.editSettings.sceneSettings[scene.id]||{};
      project.editSettings.sceneSettings[scene.id]={...old,smartCrop:{enabled:true,subjectBox:{x,y,width,height},confidence,source:'ai-vision'},titlePlacement:'auto'};
      applied++;
    }
    if(!applied)return {ok:false,error:'No sufficiently confident subject-box suggestions could be applied.'};
    fs.writeFileSync(file,JSON.stringify(project,null,2),'utf8');
    return {ok:true,applied,message:`Smart crop and automatic title placement saved for ${applied} scenes. Review the preview before rendering.`};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:generate-ai-cover',async(_,payload)=>{
  try{
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const scene=project.blueprint?.scenes?.find(x=>String(x.id)===String(payload?.sceneId));
    if(!scene)return {ok:false,error:'Selected thumbnail scene was not found.'};
    const block=project.timeline?.sceneBlocks?.find(x=>x.sceneId===scene.id)||{};
    const asset=project.assets?.find(x=>x.id===block.brollAssetId||x.sceneId===scene.id&&x.kind==='video'&&x.status==='downloaded');
    const input=asset?.path||block.brollPath||'';
    if(!input||!fs.existsSync(input))return {ok:false,error:'The selected scene has no available video footage.'};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing.'};
    const fontPath=[path.join(process.env.WINDIR||'C:\\Windows','Fonts','arial.ttf'),'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find(fs.existsSync)||'';
    const dir=path.join(dataDir(),'video-project-covers');fs.mkdirSync(dir,{recursive:true});
    const output=path.join(dir,`${project.id}-${Date.now()}-ai-cover.jpg`);
    const result=await VideoProjectRenderer.createVideoThumbnail({input,outputFile:output,ffmpegPath:ffmpeg,atSeconds:Math.max(0,(Number(scene.durationSeconds)||5)*.5),title:String(payload?.title||scene.onScreenText||scene.title||'').slice(0,100),subtitle:String(payload?.subtitle||'').slice(0,140),fontPath});
    return {ok:true,path:output,dataUrl:`data:image/jpeg;base64,${fs.readFileSync(output).toString('base64')}`,size:result.size,sceneId:scene.id};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:director-proposal',async(_,payload)=>{
 try{
  const file=videoProjectFile(payload?.projectId);if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
  const project=JSON.parse(fs.readFileSync(file,'utf8'));
  const proposal=AIDirectorEditEngine.buildEditProposal(project,payload?.visionReport||{});
  project.directorEditProposal=proposal;project.updatedAt=new Date().toISOString();
  fs.writeFileSync(file,JSON.stringify(project,null,2),'utf8');
  return {ok:true,proposal};
 }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:director-proposal:approve',async(_,payload)=>{
 try{
  const file=videoProjectFile(payload?.projectId);if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
  const project=JSON.parse(fs.readFileSync(file,'utf8'));const proposal=project.directorEditProposal;
  if(!proposal||String(proposal.id)!==String(payload?.proposalId))return {ok:false,error:'The edit proposal is missing or has changed. Build a fresh proposal.'};
  const result=AIDirectorEditEngine.applyApprovedProposal(project,proposal);
  fs.writeFileSync(file,JSON.stringify(project,null,2),'utf8');
  return {ok:true,applied:result.applied,message:`Approved edit proposal applied to ${result.applied} scenes. Generate a preview before rendering.`};
 }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:ai-vision', async (_, payload) => {
  try{
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const secrets=readSecrets();
    if(!secrets.openaiKey)return {ok:false,error:'Add an OpenAI API key in Settings to enable AI Vision review.'};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.'};
    const result=await AIVisionEngine.analyzeProject(project,{ffmpegPath:ffmpeg,apiKey:secrets.openaiKey,model:secrets.model||'gpt-4o-mini',workDir:path.join(dataDir(),'ai-vision-work',`run-${Date.now()}`)});
    const db=readDb();
    db.activity.unshift({at:new Date().toISOString(),text:`AI Vision review completed for ${project.blueprint?.title||project.id}; ${result.framesAnalyzed} scene frames analyzed.`});
    writeDb(db);
    return {ok:true,...result};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:caption-story-optimize', async (_, payload) => {
  try{
    const file=videoProjectFile(payload?.projectId);if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));const secrets=readSecrets();
    if(!secrets.openaiKey)return {ok:false,error:'Add an OpenAI API key in Settings to enable AI caption optimization.'};
    const result=await AIVisionEngine.optimizeCaptionStory(project,{apiKey:secrets.openaiKey,model:secrets.model||'gpt-4o-mini'});
    const db=readDb();db.activity.unshift({at:new Date().toISOString(),text:`AI caption and storytelling review completed for ${project.blueprint?.title||project.id}; ${result.scenes.length} scene suggestions generated.`});writeDb(db);
    return {ok:true,...result};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:export-ai-review', async (_, payload) => {
  try{
    const output=String(payload?.output||'');
    if(!output||!fs.existsSync(output))return {ok:false,error:'Exported video file not found.'};
    const secrets=readSecrets();if(!secrets.openaiKey)return {ok:false,error:'Add an OpenAI API key in Settings to enable AI export review.'};
    const ffmpeg=resolveFfmpegPath();if(!ffmpeg)return {ok:false,error:'FFmpeg engine is missing.'};
    const duration=Math.max(0,Number(payload?.duration)||0);
    const result=await AIVisionEngine.analyzeExport(output,{ffmpegPath:ffmpeg,apiKey:secrets.openaiKey,model:secrets.model||'gpt-4o-mini',durationSeconds:duration,workDir:path.join(dataDir(),'ai-export-review',`run-${Date.now()}`)});
    const db=readDb();db.activity.unshift({at:new Date().toISOString(),text:`AI export review completed; ${result.framesAnalyzed} final-export frames analyzed.`});writeDb(db);
    return {ok:true,...result};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:visual-analysis', async (_, payload) => {
  try{
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.'};
    const result=await VisualIntelligenceEngine.analyzeProject(project,{ffmpegPath:ffmpeg,aspectRatio:project.blueprint?.creativeDirection?.aspectRatio||'9:16'});
    return {ok:true,...result};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:preflight', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const media={voiceover:'',music:''};
    for(const key of ['voiceover','music']){
      const value=String(payload?.[key]||'');
      if(value){const checked=validateMediaFile(value,'audio');media[key]=checked.ok?checked.path:value;}
    }
    let ffmpegAvailable=false;
    try{const ffmpeg=require('ffmpeg-static');ffmpegAvailable=!!(ffmpeg&&fs.existsSync(ffmpeg));}catch{}
    const outputDirectory=path.join(app.getPath('videos'),'SYNC GROW AI','Projects');
    const report=VideoProductionPreflight.runProductionPreflight(project,{...media,useWhisperSync:!!payload?.useWhisperSync,ffmpegAvailable,resolution:payload?.resolution,exportPreset:payload?.exportPreset,outputDirectory},{exists:fs.existsSync,freeBytes:availableDiskBytes});
    return {ok:true,report};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:preview', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const validation=VideoProjectEngine.validateProject(project);
    if(!validation.ok)return {ok:false,error:validation.issues.join(' ')};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.'};
    const editSettings=mergeVideoEditSettings(project.editSettings||{},payload?.editSettings||{});
    const preview=await VideoProjectRenderer.createScenePreviews({project,options:{quality:payload?.quality,exportPreset:payload?.exportPreset,resolution:payload?.resolution,editSettings},ffmpegPath:ffmpeg});
    return {ok:true,...preview};
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:preview-timeline', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const validation=VideoProjectEngine.validateProject(project);
    if(!validation.ok)return {ok:false,error:validation.issues.join(' ')};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.'};
    const editSettings=mergeVideoEditSettings(project.editSettings||{},payload?.editSettings||{});
    return await VideoProjectRenderer.createContinuousTimelinePreview({
      project,options:{quality:payload?.quality,exportPreset:payload?.exportPreset,resolution:payload?.resolution,editSettings},
      ffmpegPath:ffmpeg,maxBytes:payload?.maxBytes,maxDurationSeconds:payload?.maxDurationSeconds
    });
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:preview-scene-video', async (_, payload) => {
  try {
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file))return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const validation=VideoProjectEngine.validateProject(project);
    if(!validation.ok)return {ok:false,error:validation.issues.join(' ')};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.'};
    const editSettings=mergeVideoEditSettings(project.editSettings||{},payload?.editSettings||{});
    return await VideoProjectRenderer.createSceneVideoPreview({
      project,sceneId:payload?.sceneId,
      options:{quality:payload?.quality,exportPreset:payload?.exportPreset,resolution:payload?.resolution,editSettings},
      ffmpegPath:ffmpeg,maxBytes:payload?.maxBytes
    });
  }catch(e){return {ok:false,error:e.message};}
});
secureHandle('video-project:cancel-render', async (_, payload) => {
  const id=String(payload?.projectId||'');
  const job=activeVideoRenders.get(id);
  if(!job)return {ok:false,error:'No active render was found for this project.'};
  job.cancelled=true;
  if(job.child&&!job.child.killed){try{job.child.kill('SIGTERM');}catch{}}
  return {ok:true,message:'Render cancellation requested.'};
});
secureHandle('video-project:render', async (_, payload) => {
  const renderId=String(payload?.projectId||'');
  if(activeVideoRenders.has(renderId))return {ok:false,error:'A render is already running for this project.'};
  const renderJob={child:null,cancelled:false};
  activeVideoRenders.set(renderId,renderJob);
  return enqueueVideoRender(async()=>{
  try {
    if(renderJob.cancelled)return {ok:false,error:'Render cancelled before it started.'};
    const file=videoProjectFile(payload?.projectId);
    if(!fs.existsSync(file)) return {ok:false,error:'Video project not found.'};
    const project=JSON.parse(fs.readFileSync(file,'utf8'));
    const validation=VideoProjectEngine.validateProject(project);
    if(!validation.ok) return {ok:false,error:validation.issues.join(' ')};
    const requestedMedia={voiceover:String(payload?.voiceover||''),music:String(payload?.music||'')};
    const plannedOutputDirectory=path.join(app.getPath('videos'),'SYNC GROW AI','Projects');
    const preflight=VideoProductionPreflight.runProductionPreflight(project,{...requestedMedia,useWhisperSync:!!payload?.useWhisperSync,ffmpegAvailable:true,resolution:payload?.resolution,exportPreset:payload?.exportPreset,outputDirectory:plannedOutputDirectory},{exists:fs.existsSync,freeBytes:availableDiskBytes});
    if(!preflight.ready)return {ok:false,error:`Production preflight failed: ${preflight.issues.join(' ')}`,preflight};
    const audioPaths={};
    for(const key of ['voiceover','music']){
      const value=String(payload?.[key]||'');
      if(value){
        const checked=validateMediaFile(value,'audio');
        if(!checked.ok)return {ok:false,error:`${key}: ${checked.error}`};
        audioPaths[key]=checked.path;
      }else audioPaths[key]='';
    }
    const requestedAudioClips=Array.isArray(payload?.audioClips)?payload.audioClips:[];
    if(requestedAudioClips.length>32)return {ok:false,error:'A maximum of 32 audio clips is supported per render.'};
    const validatedAudioClips=[];
    for(const clip of requestedAudioClips){
      const checked=validateMediaFile(String(clip?.path||''),'audio');
      if(!checked.ok)return {ok:false,error:`Audio timeline clip ${String(clip?.name||'').slice(0,80)}: ${checked.error}`};
      validatedAudioClips.push({...clip,path:checked.path});
    }
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again while connected to the internet.'};
    let ffprobe='';
    try{const p=require('ffprobe-static').path;if(p&&fs.existsSync(p))ffprobe=p;}catch{}
    const outputDir=path.join(app.getPath('videos'),'SYNC GROW AI','Projects');
    fs.mkdirSync(outputDir,{recursive:true});
    const output=path.join(outputDir,`${project.id}-${Date.now()}.mp4`);
    let wordTimings={};
    if(payload?.useWhisperSync){
      if(!audioPaths.voiceover)return {ok:false,error:'Choose a voiceover file before enabling Whisper word synchronization.'};
      const secrets=readSecrets();
      if(!secrets.openaiKey)return {ok:false,error:'Add your OpenAI API key in Settings to use Whisper word synchronization.'};
      const voiceStat=fs.statSync(audioPaths.voiceover);
      if(voiceStat.size>24*1024*1024)return {ok:false,error:'Voiceover exceeds the 24 MB Whisper upload limit. Use a smaller audio file.'};
      const ext=path.extname(audioPaths.voiceover).toLowerCase();
      const mime=({'.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4','.aac':'audio/aac'})[ext]||'application/octet-stream';
      const form=new FormData();
      form.append('file',new Blob([fs.readFileSync(audioPaths.voiceover)],{type:mime}),path.basename(audioPaths.voiceover));
      form.append('model','whisper-1');form.append('response_format','verbose_json');form.append('timestamp_granularities[]','word');
      const transcription=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{Authorization:`Bearer ${secrets.openaiKey}`},body:form,signal:AbortSignal.timeout(120000)});
      const transcript=await transcription.json().catch(()=>({}));
      if(!transcription.ok)return {ok:false,error:transcript.error?.message||`Whisper transcription failed (${transcription.status}).`};
      const timingPlan=VideoProjectRenderer.buildRenderPlan(project,{editSettings:renderEditSettings});
      wordTimings=PrecisionCaptionEngine.alignWordTimings(timingPlan.scenes,transcript.words||[]);
    }
    const result=await VideoProjectRenderer.renderProject({
      project,
      options:{...audioPaths,audioClips:validatedAudioClips,fontPath:payload?.fontPath||undefined,quality:payload?.quality,exportPreset:payload?.exportPreset,resolution:payload?.resolution,editSettings:renderEditSettings,wordTimings,onChild:child=>{renderJob.child=child;},isCancelled:()=>renderJob.cancelled},
      outputFile:output,
      ffmpegPath:ffmpeg,
      ffprobePath:ffprobe,
      onProgress:stage=>{if(win&&!win.isDestroyed())win.webContents.send('video-project:render-progress',{projectId:renderId,...stage});}
    });
    let qualityAssurance=null;
    if(ffprobe){
      const probeResult=await new Promise(resolve=>{
        const child=spawn(ffprobe,['-v','error','-show_entries','format=duration,size:stream=codec_type,codec_name,width,height,duration,sample_rate,channels','-of','json',output],{windowsHide:true});
        let stdout='',stderr='';child.stdout.on('data',d=>stdout+=d.toString());child.stderr.on('data',d=>stderr+=d.toString());
        child.on('error',e=>resolve({ok:false,error:e.message}));child.on('close',code=>{if(code!==0)return resolve({ok:false,error:stderr||`ffprobe exited ${code}`});try{resolve({ok:true,data:JSON.parse(stdout)});}catch(e){resolve({ok:false,error:e.message});}});
      });
      if(probeResult.ok){
        const diagnostic=await new Promise(resolve=>{
          const child=spawn(ffmpeg,['-hide_banner','-i',output,'-vf','blackdetect=d=1:pix_th=0.10','-af','silencedetect=n=-50dB:d=2,volumedetect,astats=metadata=0:reset=0','-f','null','-'],{windowsHide:true});
          let stderr='';child.stderr.on('data',d=>stderr+=d.toString());child.on('error',e=>resolve({ok:false,log:e.message}));child.on('close',()=>resolve({ok:true,log:stderr}));
        });
        qualityAssurance=VideoQualityAssurance.analyzeQuality({probe:probeResult.data,diagnosticLog:diagnostic.log||'',expectedDuration:Number(result.duration||0),expectedWidth:Number(result.width||0),expectedHeight:Number(result.height||0)});
        qualityAssurance.audioIntelligence=AudioIntelligence.analyzeAudio({log:diagnostic.log||'',hasAudio:!!(probeResult.data.streams||[]).some(stream=>stream.codec_type==='audio')});
      }else qualityAssurance={status:'unavailable',passed:false,issueCount:0,warningCount:1,issues:[],warnings:[`ffprobe QA unavailable: ${probeResult.error}`],checks:[],audioIntelligence:AudioIntelligence.analyzeAudio({hasAudio:false}),notice:'Technical QA could not complete.'};
    }else qualityAssurance={status:'unavailable',passed:false,issueCount:0,warningCount:1,issues:[],warnings:['ffprobe executable was not found; export QA could not run.'],checks:[],audioIntelligence:AudioIntelligence.analyzeAudio({log:'',hasAudio:false}),notice:'Technical QA could not complete.'};
    result.qualityAssurance=qualityAssurance;
    const thumbnailPath=output.replace(/\.mp4$/i,'-thumbnail.jpg');
    let thumbnail={thumbnail:'',thumbnailWarning:''};
    try{thumbnail=await VideoProjectRenderer.createVideoThumbnail({input:output,outputFile:thumbnailPath,ffmpegPath:ffmpeg,atSeconds:Math.min(1,Math.max(0,result.duration/4)),title:payload?.coverTitle||'',subtitle:payload?.coverSubtitle||'',fontPath:payload?.fontPath||''});}
    catch(e){thumbnail.thumbnailWarning=e.message;}
    result.thumbnail=thumbnail.thumbnail;
    result.thumbnailDataUrl=thumbnail.thumbnail&&fs.existsSync(thumbnail.thumbnail)?`data:image/jpeg;base64,${fs.readFileSync(thumbnail.thumbnail).toString('base64')}`:'';
    result.thumbnailWarning=thumbnail.thumbnailWarning;
    project.editSettings=VideoProjectRenderer.buildRenderPlan(project,{editSettings:payload?.editSettings||project.editSettings||{} ,resolution:payload?.resolution,exportPreset:payload?.exportPreset}).editSettings;
    project.status='rendered';
    project.renders=Array.isArray(project.renders)?project.renders:[];
    const {thumbnailDataUrl,...savedRender}=result;
    project.renders.push({at:new Date().toISOString(),exportPreset:payload?.exportPreset||'standard',resolution:payload?.resolution||'1080p',...savedRender});
    project.updatedAt=new Date().toISOString();
    project.history=project.history||[];
    project.history.push({at:project.updatedAt,action:'project-rendered',detail:`Rendered ${result.sceneCount} scenes to ${path.basename(output)}; ${result.usedBroll} B-roll clips and ${result.usedPlaceholders} generated background scenes.`});
    const temp=`${file}.tmp`;fs.writeFileSync(temp,JSON.stringify(project,null,2),{mode:0o600});fs.renameSync(temp,file);
    return {ok:true,render:result,projectId:project.id};
  }catch(e){return {ok:false,error:e.message};}
  finally{activeVideoRenders.delete(renderId);}
  },position=>{if(win&&!win.isDestroyed())win.webContents.send('video-project:render-progress',{projectId:renderId,stage:'queued',percent:0,message:position>1?`Render queued · position ${position}`:'Render queue · starting soon'});});
});

secureHandle('video-project:audio-waveform', async (_, payload) => {
  let output='';
  try {
    const checked=validateMediaFile(String(payload?.input||''),'audio');
    if(!checked.ok)return {ok:false,error:checked.error};
    const ffmpeg=require('ffmpeg-static');
    if(!ffmpeg||!fs.existsSync(ffmpeg))return {ok:false,error:'FFmpeg engine is unavailable.'};
    const width=Math.max(320,Math.min(1600,Math.round(Number(payload?.width)||900)));
    const tempDir=path.join(app.getPath('temp'),'sync-grow-waveforms');
    fs.mkdirSync(tempDir,{recursive:true});
    output=path.join(tempDir,`${crypto.randomBytes(12).toString('hex')}.bmp`);
    const args=['-hide_banner','-loglevel','error','-nostdin','-y','-i',checked.path,'-filter_complex',`[0:a:0]aformat=channel_layouts=mono,showwavespic=s=${width}x84:colors=0x7c8cff[wave]`,'-map','[wave]','-frames:v','1','-c:v','bmp',output];
    const result=await new Promise(resolve=>{
      const child=spawn(ffmpeg,args,{windowsHide:true});let stderr='';let settled=false;
      const finish=value=>{if(settled)return;settled=true;clearTimeout(timer);resolve(value);};
      const timer=setTimeout(()=>{try{child.kill();}catch{}finish({ok:false,error:'Waveform generation timed out.'});},20000);
      child.stderr.on('data',chunk=>{stderr=(stderr+chunk.toString()).slice(-3000);});
      child.on('error',error=>finish({ok:false,error:error.message}));
      child.on('close',code=>finish({ok:code===0&&fs.existsSync(output),error:stderr.slice(-900)||`FFmpeg exited ${code}`}));
    });
    if(!result.ok)return {ok:false,error:`Could not generate waveform: ${result.error}`};
    const stat=fs.statSync(output);if(stat.size>2*1024*1024)return {ok:false,error:'Generated waveform exceeded the size limit.'};
    return {ok:true,dataUrl:`data:image/bmp;base64,${fs.readFileSync(output).toString('base64')}`,width};
  }catch(error){return {ok:false,error:error.message};}
  finally{if(output){try{fs.unlinkSync(output);}catch{}}}
});

secureHandle('video-project:audio-preview-data', async (_, payload) => {
  try {
    const checked=validateMediaFile(String(payload?.input||''),'audio');
    if(!checked.ok)return {ok:false,error:checked.error};
    const stat=fs.statSync(checked.path);
    const maxBytes=20*1024*1024;
    if(!stat.isFile()||stat.size<=0)return {ok:false,error:'Audio file is empty or unavailable.'};
    if(stat.size>maxBytes)return {ok:false,error:'Realtime preview supports audio files up to 20 MB each. Use a smaller proxy file.'};
    const ext=path.extname(checked.path).toLowerCase();
    const mime=({'.wav':'audio/wav','.mp3':'audio/mpeg','.m4a':'audio/mp4','.aac':'audio/aac','.ogg':'audio/ogg','.opus':'audio/ogg','.flac':'audio/flac','.aif':'audio/aiff','.aiff':'audio/aiff','.webm':'audio/webm'})[ext]||'application/octet-stream';
    const bytes=fs.readFileSync(checked.path);
    return {ok:true,mime,bytesBase64:bytes.toString('base64'),sizeBytes:bytes.length};
  }catch(error){return {ok:false,error:error.message};}
});

secureHandle('video-project:enhance-voice', async (_, payload) => {
  try {
    const input = String(payload?.input || '');
    const checked = validateMediaFile(input, 'audio');
    if (!checked.ok) return { ok: false, error: checked.error };
    const plan = VoiceEnhancement.buildEnhancementPlan(payload?.preset || 'balanced');
    const ffmpeg = require('ffmpeg-static');
    if (!ffmpeg || !fs.existsSync(ffmpeg)) return { ok: false, error: 'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again.' };
    const outputDir = path.join(app.getPath('videos'), 'SYNC GROW AI', 'Enhanced Audio');
    fs.mkdirSync(outputDir, { recursive: true });
    const output = path.join(outputDir, `${path.basename(input, path.extname(input))}-${plan.preset}-${Date.now()}.m4a`);
    const args = ['-hide_banner', '-nostdin', '-y', '-i', input, '-map', '0:a:0', '-vn', '-af', plan.filters, '-c:a', plan.codec, '-b:a', plan.bitrate, '-ar', String(plan.sampleRate), '-movflags', '+faststart', output];
    const run = await new Promise(resolve => {
      const child = spawn(ffmpeg, args, { windowsHide: true });
      let stderr = '';
      child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-12000); });
      child.on('error', error => resolve({ ok: false, error: error.message }));
      child.on('close', code => resolve({ ok: code === 0 && fs.existsSync(output), error: code === 0 ? '' : (stderr.slice(-1800) || `FFmpeg exited ${code}`) }));
    });
    if (!run.ok) { try { if (fs.existsSync(output)) fs.unlinkSync(output); } catch {} return { ok: false, error: `Voice enhancement failed: ${run.error}` }; }
    const summary = VoiceEnhancement.summarizeResult({ input, output, preset: plan.preset });
    return { ok: true, result: { ...summary, size: fs.statSync(output).size } };
  } catch (error) { return { ok: false, error: error.message }; }
});

secureHandle('media:pick', async (_, kind) => {
  const filtersByKind={
    audio:[{name:'Audio',extensions:['mp3','wav','m4a','aac']}],
    video:[{name:'Video',extensions:['mp4','mov','mkv','webm','m4v']}],
    logo:[{name:'Brand logo',extensions:['png','webp','jpg','jpeg']}],
    font:[{name:'Font file',extensions:['ttf','otf']}]
  };
  if(!filtersByKind[kind])return {ok:false,error:'Unsupported media picker type.'};
  const titles={audio:'Choose background audio',video:'Choose source video',logo:'Choose transparent brand logo',font:'Choose custom font'};
  const result=await dialog.showOpenDialog(win,{title:titles[kind],properties:['openFile'],filters:filtersByKind[kind]});
  if(result.canceled||!result.filePaths[0])return {canceled:true};
  const selected=result.filePaths[0];
  if(!fs.existsSync(selected)||!fs.statSync(selected).isFile())return {ok:false,error:'Selected file cannot be read.'};
  return {path:selected,name:path.basename(selected)};
});
secureHandle('media:render', async (_, payload) => {
  try {
    const ffmpeg = require('ffmpeg-static');
    if (!ffmpeg || !fs.existsSync(ffmpeg)) return { ok: false, error: 'FFmpeg engine is missing. Run SETUP_WINDOWS.bat again while connected to the internet.' };
    const input = String(payload?.input || '');
    const checkedInput = validateMediaFile(input, 'video');
    if (!checkedInput.ok) return { ok:false, error:checkedInput.error };
    const audio = payload?.audio ? String(payload.audio) : '';
    if (audio) { const checkedAudio = validateMediaFile(audio, 'audio'); if (!checkedAudio.ok) return { ok:false, error:checkedAudio.error }; }
    const duration = MediaEngine.validateDuration(payload?.duration);
    const profile = MediaEngine.getRenderProfile({ format:payload?.format, resolution:payload?.resolution, quality:payload?.quality });
    const outDir = path.join(app.getPath('videos'), 'SYNC GROW AI'); fs.mkdirSync(outDir, { recursive: true });
    const base = `sync-grow-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const output = path.join(outDir, `${base}.mp4`);
    const thumbnail = path.join(outDir, `${base}-thumbnail.jpg`);
    const args = ['-y','-i',input];
    if (audio) args.push('-stream_loop','-1','-i',audio);
    args.push('-t',String(duration),'-vf',MediaEngine.buildVideoFilter(profile),'-c:v','libx264','-preset',profile.preset,'-crf',String(profile.crf));
    if (audio) {
      let sourceHasAudio = false;
      try { const probe = require('ffprobe-static').path; if (probe && fs.existsSync(probe)) { const p = await new Promise(resolve => { const c=spawn(probe,['-v','error','-select_streams','a','-show_entries','stream=index','-of','csv=p=0',input],{windowsHide:true}); let out=''; c.stdout.on('data',d=>out+=d.toString()); c.on('close',code=>resolve(code===0 && out.trim().length>0)); c.on('error',()=>resolve(false)); }); sourceHasAudio = p; } } catch {}
      if (sourceHasAudio) args.push('-filter_complex','[0:a:0]volume=1[voice];[1:a:0]volume=0.18[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=2[aout]','-map','0:v:0','-map','[aout]');
      else args.push('-map','0:v:0','-map','1:a:0','-af','volume=0.18');
      args.push('-c:a','aac','-b:a','192k');
    } else args.push('-c:a','aac','-b:a','160k','-map','0:a?');
    args.push('-movflags','+faststart',output);
    const result = await new Promise(resolve => {
      const child = spawn(ffmpeg, args, { windowsHide: true }); let stderr = '';
      child.stderr.on('data', d => { stderr = (stderr + d.toString()).slice(-5000); });
      child.on('error', e => resolve({ ok:false, error:e.message }));
      child.on('close', code => resolve(code === 0 && fs.existsSync(output) ? { ok:true, output, size:fs.statSync(output).size } : { ok:false, error:`FFmpeg exited with code ${code}. ${stderr.slice(-1200)}` }));
    });
    if (!result.ok) return result;
    // Extract a representative frame for a quick local visual preview/thumbnail.
    const thumbArgs=['-y','-ss',String(Math.min(1,Math.max(0,duration/4))),'-i',output,'-frames:v','1','-vf',`scale=${Math.min(profile.width,720)}:-2`,'-q:v','3',thumbnail];
    const thumbResult=await new Promise(resolve=>{const child=spawn(ffmpeg,thumbArgs,{windowsHide:true});let stderr='';child.stderr.on('data',d=>stderr=(stderr+d.toString()).slice(-2000));child.on('error',e=>resolve({ok:false,error:e.message}));child.on('close',code=>resolve({ok:code===0&&fs.existsSync(thumbnail),error:stderr.slice(-500)}));});
    let verified={verified:false,warning:'FFprobe is not available; output file existence and size were checked.'};
    try {
      const probe=require('ffprobe-static').path;
      if(probe&&fs.existsSync(probe)) verified=await new Promise(resolve=>{const child=spawn(probe,['-v','error','-show_entries','format=duration,size,format_name:stream=codec_name,width,height,r_frame_rate,codec_type','-of','json',output],{windowsHide:true});let out='',err='';child.stdout.on('data',d=>out+=d.toString());child.stderr.on('data',d=>err=(err+d.toString()).slice(-1000));child.on('error',e=>resolve({verified:false,warning:e.message}));child.on('close',code=>{try{const data=JSON.parse(out);const v=(data.streams||[]).find(x=>x.codec_type==='video');const a=(data.streams||[]).find(x=>x.codec_type==='audio');resolve({verified:code===0&&!!v&&v.codec_name==='h264'&&v.width===profile.width&&v.height===profile.height&&Number(data.format?.duration)>0,video:v||null,audio:a||null,duration:Number(data.format?.duration)||0,format:data.format?.format_name||'',warning:code===0?'':'FFprobe validation failed: '+err.slice(-300)});}catch(e){resolve({verified:false,warning:'Could not parse FFprobe output.'});}});});
    } catch(e) { verified={verified:false,warning:'FFprobe unavailable: '+e.message}; }
    if(!verified.verified) return {ok:false,error:`Rendered file did not pass output verification. ${verified.warning||''}`};
    const db=readDb(); db.activity.unshift({at:new Date().toISOString(),text:`Video rendered and verified · ${profile.format} ${profile.width}x${profile.height} · ${path.basename(output)}`}); writeDb(db);
    return {ok:true,output,thumbnail:thumbResult.ok?thumbnail:'',size:result.size,duration:verified.duration||duration,profile,verification:verified};
  } catch (e) { return { ok:false, error:e.message }; }
});
secureHandle('media:reveal', async (_, file) => { const target=cleanText(file,4096); const root=path.resolve(app.getPath('videos'),'SYNC GROW AI')+path.sep; const resolved=path.resolve(target); if (!target || !resolved.startsWith(root) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return {ok:false,error:'Only generated SYNC GROW AI media can be revealed.'}; shell.showItemInFolder(resolved); return {ok:true}; });

secureHandle('external:open', (_, url) => { try { const u = new URL(String(url)); if (u.protocol !== 'https:') return { ok: false, error: 'Only HTTPS links can be opened.' }; return shell.openExternal(u.toString()); } catch { return { ok: false, error: 'Invalid link.' }; } });


secureHandle('learning:get', () => { const d = readDb(); return { discoveries: d.discoveries || [], brain: d.brain || {} }; });
secureHandle('learning:scan', async () => scanLearningSources());
secureHandle('learning:review', (_, id, decision) => { const d = readDb(); const item = (d.discoveries || []).find(x => x.id === id); if (!item) return { ok: false, error: 'Suggestion not found.' }; item.status = decision === 'save' ? 'Saved for evaluation' : 'Dismissed'; d.brain = d.brain || { learningLog: [] }; d.brain.learningLog = [{ at: new Date().toISOString(), text: `${item.name}: ${item.status}` }, ...(d.brain.learningLog || [])].slice(0, 40); writeDb(d); return { ok: true, item }; });

secureHandle('engineering:self-inspect', () => { const report = SelfInspectionEngine.inspect({ root: app.getAppPath() }); const d = readDb(); d.engineering = d.engineering || {}; d.engineering.selfInspection = d.engineering.selfInspection || []; d.engineering.selfInspection.unshift(report); d.engineering.selfInspection = d.engineering.selfInspection.slice(0, 20); writeDb(d); return { ok:true, report }; });
secureHandle('engineering:patch-plan', (_, auditId) => { if (typeof auditId !== 'string' || auditId.length > 120) return { ok:false, error:'Invalid audit reference.' }; const d = readDb(); const report = (d.engineering?.selfInspection || []).find(x => x.id === auditId); if (!report) return { ok:false, error:'Audit report not found.' }; const plan = SelfInspectionEngine.buildPatchPlan(report); d.engineering.patchPlans = [plan, ...(d.engineering.patchPlans || [])].slice(0, 20); writeDb(d); return { ok:true, plan }; });
secureHandle('engineering:health', () => { const report = EngineeringEngine.collectHealth({ root: app.getAppPath(), dataDir: dataDir(), appVersion: app.getVersion(), nodeVersion: process.versions.node, platform: process.platform, arch: process.arch }); const d = readDb(); d.engineering = d.engineering || {}; d.engineering.lastHealth = report; writeDb(d); return report; });
secureHandle('engineering:benchmark', () => { const result = EngineeringEngine.benchmark(5000); const d = readDb(); d.engineering = d.engineering || {}; d.engineering.lastBenchmark = result; writeDb(d); return result; });
secureHandle('engineering:scan', async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(app.getAppPath(), 'package.json'), 'utf8'));
  const deps = { ...(manifest.dependencies || {}), ...(manifest.devDependencies || {}) };
  const results = [];
  for (const [name, current] of Object.entries(deps).slice(0, 30)) {
    try { const r = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`, { headers: { Accept: 'application/vnd.npm.install-v1+json' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) { results.push(EngineeringEngine.evaluateDependency(name, current, {})); continue; } const meta = await r.json(); results.push(EngineeringEngine.evaluateDependency(name, current, meta)); }
    catch (_) { results.push(EngineeringEngine.evaluateDependency(name, current, {})); }
  }
  const d = readDb(); d.engineering = d.engineering || { proposals: [] }; d.engineering.dependencies = results; d.engineering.lastDependencyScan = new Date().toISOString();
  const proposals = results.filter(x => x.latest !== 'Unknown' && x.latest !== x.current && x.reasons.length === 0).map(x => ({ id: `upgrade:${x.name}:${x.latest}`, type: 'dependency-upgrade', name: x.name, current: x.current, proposed: x.latest, license: x.license, status: 'Needs explicit approval', createdAt: new Date().toISOString(), note: 'Review compatibility, changelog, security advisories and tests before any installation.' }));
  d.engineering.proposals = [...proposals, ...(d.engineering.proposals || []).filter(x => !proposals.some(p => p.id === x.id))].slice(0, 100);
  d.brain = d.brain || { learningLog: [] }; d.brain.learningLog = [{ at: new Date().toISOString(), text: `Dependency intelligence scan reviewed ${results.length} declared packages. No package was installed or changed.` }, ...(d.brain.learningLog || [])].slice(0, 100); writeDb(d); return { ok: true, checked: results.length, proposals: proposals.length, dependencies: results, lastScan: d.engineering.lastDependencyScan };
});
secureHandle('engineering:review', (_, id, decision) => { if (typeof id !== 'string' || id.length > 300 || !['approve-for-planning', 'reject'].includes(decision)) return { ok:false, error:'Invalid review request.' }; const d = readDb(); const item = (d.engineering?.proposals || []).find(x => x.id === id); if (!item) return { ok:false, error:'Upgrade proposal not found.' }; item.status = decision === 'reject' ? 'Rejected' : 'Approved for planning only'; item.reviewedAt = new Date().toISOString(); item.reviewNote = decision === 'approve-for-planning' ? 'Approval permits a separate implementation plan only. It does not install packages or modify production files.' : 'Rejected by workspace owner.'; d.activity.unshift({ at:item.reviewedAt, text:`Engineering proposal ${item.name}: ${item.status}. No production changes were made.` }); writeDb(d); return { ok:true, item }; });

// Metricool integration: credentials stay in Electron's encrypted local secret store.
secureHandle('metricool:test', async () => {
  const s = readSecrets();
  if (!s.metricoolToken || !s.metricoolUserId) return { ok: false, error: 'Enter your Metricool API token and user ID first.' };
  try {
    const url = `https://app.metricool.com/api/admin/simpleProfiles?userId=${encodeURIComponent(s.metricoolUserId)}`;
    const r = await fetch(url, { headers: { 'X-Mc-Auth': s.metricoolToken, 'Accept': 'application/json' }, signal: AbortSignal.timeout(15000) });
    const body = await r.text();
    if (!r.ok) return { ok: false, error: `Metricool returned ${r.status}: ${body.slice(0, 350)}` };
    let data; try { data = JSON.parse(body); } catch { data = body; }
    const brands = Array.isArray(data) ? data : (data?.data || data?.profiles || data?.items || []);
    return { ok: true, brands: brands.map(b => ({ blogId: String(b.blogId ?? b.id ?? ''), name: b.name || b.label || b.blogName || 'Metricool brand' })).filter(b => b.blogId), rawCount: brands.length };
  } catch (e) { return { ok: false, error: e.message }; }
});
secureHandle('metricool:schedule', async (_, payload) => {
  const s = readSecrets();
  if (!s.metricoolToken || !s.metricoolUserId || !s.metricoolBlogId) return { ok: false, error: 'Metricool is not configured. Connect it in Settings first.' };
  const policyDb = readDb(); const permission = OperationsEngine.authorize('schedule_public',{userApproved:payload?.approved===true,emergencyStop:policyDb.brain.operations.emergencyStop,autonomyLevel:policyDb.brain.operations.autonomyLevel});
  if (!permission.ok) return permission;
  const checked = PublishingEngine.validateSchedule(payload);
  if (!checked.ok) return checked;
  const db = readDb();
  const post = db.posts.find(p => p.id === payload.postId);
  if (!post) return { ok: false, error: 'Draft not found.' };
  if (!['Pending approval', 'Approved'].includes(post.status)) return { ok: false, error: `This draft cannot be scheduled from status: ${post.status}.` };
  if (post.scheduling?.state === 'scheduled' || post.status === 'Scheduled via Metricool') return { ok: false, error: 'This draft is already scheduled. Duplicate scheduling is blocked.' };
  const info = {
    publicationDate: { dateTime: checked.dateTimeLocal, timezone: 'Asia/Kolkata' },
    text: checked.caption || String(post.caption || post.script || post.title || '').slice(0, 5000),
    providers: [{ network: checked.config.provider }],
    media: [checked.mediaUrl], saveExternalMediaFiles: true, autoPublish: true, draft: false
  };
  if (checked.network === 'instagram') info.instagramData = { type: 'REEL' };
  if (checked.network === 'youtube') info.youtubeData = { type: checked.mediaType === 'short' ? 'SHORT' : 'VIDEO' };
  try {
    const url = `https://app.metricool.com/api/v2/scheduler/posts?blogId=${encodeURIComponent(s.metricoolBlogId)}&userId=${encodeURIComponent(s.metricoolUserId)}`;
    const r = await fetch(url, { method: 'POST', headers: { 'X-Mc-Auth': s.metricoolToken, 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(info), signal: AbortSignal.timeout(30000) });
    const body = await r.text();
    if (!r.ok) return { ok: false, error: `Metricool scheduling failed (${r.status}): ${body.slice(0, 500)}` };
    let remote = null; try { remote = JSON.parse(body); } catch (_) {}
    post.status = 'Scheduled via Metricool';
    post.scheduledAt = checked.when.toISOString();
    post.scheduling = { state: 'scheduled', network: checked.network, mediaType: checked.mediaType, scheduledAt: checked.when.toISOString(), provider: 'Metricool', remoteId: remote?.id || remote?.postId || null, response: body.slice(0, 2000) };
    db.activity.unshift({ at: new Date().toISOString(), text: `User-approved ${checked.network} content scheduled via Metricool: ${post.title}` });
    writeDb(db);
    return { ok: true, network: checked.network, scheduledAt: post.scheduledAt, result: body };
  } catch (e) { return { ok: false, error: e.message }; }
});
