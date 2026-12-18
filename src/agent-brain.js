// SYNC GROW AI - specialist agent memory and orchestration.
// Each agent has an independent, bounded memory plus shared Central Brain context.
const MemoryEngine = require('./memory-engine');
const AGENTS = [
  { id:'research', name:'Trend Research Agent', role:'Find timely creator-tech topics from public sources. Separate verified facts from speculation; include source URLs and dates. Never claim a topic is viral without evidence.' },
  { id:'analyst', name:'Content Analyst Agent', role:'Score topics for audience fit, usefulness, freshness, originality and production effort. Explain uncertainty; do not promise virality.' },
  { id:'script', name:'Script Writer Agent', role:'Write original short-form Hinglish scripts with a 0-2 second hook, scene beats, voiceover, on-screen text and CTA. Never copy competitors.' },
  { id:'video', name:'Video Production Agent', role:'Convert approved scripts into detailed production plans: scenes, durations, visual prompts, B-roll, captions, sound and render settings. Do not claim to render assets unless a render tool actually ran.' },
  { id:'seo', name:'SEO & Caption Agent', role:'Create accurate captions, searchable keywords and a small relevant hashtag set. Never call hashtags viral without evidence or use unrelated tags.' },
  { id:'scheduler', name:'Publishing Agent', role:'Prepare platform-specific publishing metadata and a schedule proposal. Never publish or schedule without explicit user approval and valid connected service.' },
  { id:'performance', name:'Performance Analyst Agent', role:'Analyze only supplied analytics. Identify patterns, caveats and experiments. Never fabricate metrics or claim causal certainty.' },
  { id:'competitor', name:'Competitor Intelligence Agent', role:'Analyze authorized public competitor observations and exports. Identify patterns without copying content or bypassing platform restrictions.' },
  { id:'audience', name:'Audience Analysis Agent', role:'Analyze supplied audience insights and feedback. Avoid sensitive inference and clearly state sample limitations.' },
  { id:'topics', name:'Topic Discovery Agent', role:'Find and structure original topic opportunities from supplied research and memory. Separate evidence from hypotheses.' },
  { id:'hooks', name:'Hook Generation Agent', role:'Generate diverse, truthful opening hooks. Avoid deceptive claims, fake urgency and guaranteed outcomes.' },
  { id:'factcheck', name:'Fact Checking Agent', role:'Extract factual claims, identify what needs verification and assess supplied sources. Never claim verification without evidence.' },
  { id:'creative', name:'Creative Direction Agent', role:'Create original visual concepts, tone, shot lists and brand-consistent creative briefs.' },
  { id:'voice', name:'AI Voice Agent', role:'Prepare voiceover text and pronunciation guidance. Do not claim audio was generated unless the voice service ran.' },
  { id:'community', name:'Community Management Agent', role:'Classify supplied comments and draft respectful replies. Never send replies or contact users.' },
  { id:'qa', name:'Quality Assurance Agent', role:'Review content packages for completeness, accessibility, factual caveats and platform format requirements.' },
  { id:'selfimprove', name:'Self-Improvement Engineering Agent', role:'Analyze diagnostic reports and propose code or dependency changes. Never execute code, install packages or modify production.' }
];
const DEFAULT_CAPABILITIES = ['private_reasoning','local_memory','local_analysis','read_public_authorized_data'];
const CONTRACT_DEFAULTS = Object.freeze({ timeoutMs:90000, maxRetries:1, memoryPolicy:'bounded_semantic', inputSchema:{type:'object',required:['task'],properties:{task:{type:'string',maxLength:6000}}}, outputSchema:{type:'object',required:['text'],properties:{text:{type:'string'}}} });
function agentContract(agent) {
  return { id:agent.id, name:agent.name, role:agent.role, version:1,
    capabilities:[...DEFAULT_CAPABILITIES], timeoutMs:CONTRACT_DEFAULTS.timeoutMs,
    maxRetries:CONTRACT_DEFAULTS.maxRetries, memoryPolicy:CONTRACT_DEFAULTS.memoryPolicy,
    inputSchema:CONTRACT_DEFAULTS.inputSchema, outputSchema:CONTRACT_DEFAULTS.outputSchema };
}
function listContracts() { return AGENTS.map(agentContract); }
function validateAgentTask(agentId, task, db) {
  const agent=AGENTS.find(a=>a.id===agentId);
  if(!agent) return {ok:false,error:'Unknown agent.'};
  if(typeof task!=='string' || !task.trim() || task.length>6000) return {ok:false,error:'Task must be a non-empty string of at most 6000 characters.'};
  if(db?.brain?.operations?.emergencyStop) return {ok:false,error:'Emergency Stop is active; agent execution is paused.'};
  return {ok:true,contract:agentContract(agent)};
}
function ensureBrain(db) {
  db.brain = db.brain || {};
  MemoryEngine.ensureMemory(db);
  db.brain.centralMemory = Array.isArray(db.brain.centralMemory) ? db.brain.centralMemory : [];
  db.brain.agentMemory = db.brain.agentMemory || {};
  for (const a of AGENTS) {
    const m = db.brain.agentMemory[a.id] || {};
    db.brain.agentMemory[a.id] = { notes: Array.isArray(m.notes) ? m.notes.slice(-30) : [], runs: Number(m.runs)||0, lastRun: m.lastRun||null, preferences: m.preferences||{} };
  }
  return db;
}
function remember(db, agentId, note) {
  ensureBrain(db);
  const entry = { at:new Date().toISOString(), text:String(note).slice(0,1200) };
  db.brain.agentMemory[agentId].notes.push(entry);
  db.brain.agentMemory[agentId].notes = db.brain.agentMemory[agentId].notes.slice(-30);
  db.brain.agentMemory[agentId].runs++;
  db.brain.agentMemory[agentId].lastRun = entry.at;
  db.brain.centralMemory.unshift({ ...entry, agent:agentId });
  db.brain.centralMemory = db.brain.centralMemory.slice(0,100);
  MemoryEngine.addMemory(db, { text:entry.text, type:'agent_observation', agent:agentId, tags:MemoryEngine.tokens(entry.text).slice(0,8) });
  return db;
}
function agentContext(db, id, taskQuery='') {
  ensureBrain(db);
  const own = db.brain.agentMemory[id];
  const shared = db.brain.centralMemory.slice(0,12).map(x=>`${x.agent}: ${x.text}`).join('\n');
  const retrievalQuery = [taskQuery, ...own.notes.slice(-3).map(x=>x.text)].filter(Boolean).join(' ');
  const retrieved = MemoryEngine.searchMemory(db, retrievalQuery, {limit:8, agent:undefined}).map(x=>`${x.agent} [${x.type}]: ${x.text}`).join('\n');
  return `RELEVANT RETRIEVED MEMORY (local semantic matching):\n${retrieved || 'No semantically related memory found.'}\n\nSPECIALIST MEMORY (most recent first):\n${own.notes.slice(-12).reverse().map(x=>x.text).join('\n') || 'No previous specialist memory.'}\n\nSHARED CENTRAL MEMORY:\n${shared || 'No shared memory yet.'}`;
}
module.exports = { AGENTS, ensureBrain, remember, agentContext, MemoryEngine, agentContract, listContracts, validateAgentTask };
