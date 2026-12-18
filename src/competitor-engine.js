// Competitor intelligence built around user-supplied public account/content data.
// No scraping, credential collection, or automated platform access is performed.
const crypto = require('crypto');
function ensureCompetitors(db) { db.competitors = Array.isArray(db.competitors) ? db.competitors : []; for (const c of db.competitors) { c.snapshots = Array.isArray(c.snapshots) ? c.snapshots.slice(-100) : []; } return db; }
function clean(v,n=500) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n) : ''; }
function addCompetitor(db,p={}) {
  ensureCompetitors(db); const name=clean(p.name,80); if(!name) throw new Error('Competitor name is required.');
  let url=''; try { const u=new URL(clean(p.url,500)); if(!['http:','https:'].includes(u.protocol)) throw 0; url=u.toString(); } catch { if(p.url) throw new Error('Enter a valid public http(s) profile URL.'); }
  const item={id:crypto.randomUUID(),name,url,platform:clean(p.platform,30)||'Other',notes:clean(p.notes,1000),createdAt:new Date().toISOString(),snapshots:[]}; db.competitors.unshift(item); db.competitors=db.competitors.slice(0,100); return item;
}
function addSnapshot(db,p={}) {
  ensureCompetitors(db); const c=db.competitors.find(x=>x.id===p.competitorId); if(!c) throw new Error('Competitor not found.');
  const topic=clean(p.topic,160); if(!topic) throw new Error('Content topic is required.');
  const num=(v,k)=>{const n=Number(v);if(!Number.isFinite(n)||n<0||n>1e12)throw new Error(`Invalid ${k}.`);return Math.floor(n);};
  const s={id:crypto.randomUUID(),topic,format:clean(p.format,40)||'Unknown',publishedAt:clean(p.publishedAt,40)||new Date().toISOString(),views:num(p.views||0,'views'),likes:num(p.likes||0,'likes'),comments:num(p.comments||0,'comments'),shares:num(p.shares||0,'shares'),sourceUrl:'',notes:clean(p.notes,1000),recordedAt:new Date().toISOString()};
  if(p.sourceUrl){try{const u=new URL(clean(p.sourceUrl,500));if(!['http:','https:'].includes(u.protocol))throw 0;s.sourceUrl=u.toString()}catch{throw new Error('Source must be a valid public http(s) URL.')}}
  s.engagementRate=s.views?Number(((s.likes+s.comments+s.shares)/s.views*100).toFixed(2)):null; c.snapshots.unshift(s); c.snapshots=c.snapshots.slice(0,100); return s;
}
function analyze(db) {
  ensureCompetitors(db); const rows=db.competitors.flatMap(c=>c.snapshots.map(s=>({...s,competitor:c.name,platform:c.platform,competitorId:c.id}))); const topics={};
  for(const r of rows){const key=r.topic.toLowerCase();const t=topics[key]||(topics[key]={topic:r.topic,posts:0,views:0,engagements:0,competitors:new Set(),formats:{}});t.posts++;t.views+=r.views;t.engagements+=r.likes+r.comments+r.shares;t.competitors.add(r.competitor);t.formats[r.format]=(t.formats[r.format]||0)+1;}
  const patterns=Object.values(topics).map(t=>({topic:t.topic,posts:t.posts,competitors:[...t.competitors],views:t.views,engagements:t.engagements,engagementRate:t.views?Number((t.engagements/t.views*100).toFixed(2)):null,formats:t.formats})).sort((a,b)=>(b.engagementRate??-1)-(a.engagementRate??-1)||b.views-a.views);
  const formatCounts={};rows.forEach(r=>formatCounts[r.format]=(formatCounts[r.format]||0)+1);
  return {competitorCount:db.competitors.length,contentSamples:rows.length,trackedViews:rows.reduce((n,r)=>n+r.views,0),patterns,formatCounts,limitations:'Based only on public data manually entered or imported by the user. Small samples are descriptive, not predictive; metrics are not normalized across platforms.'};
}

function tokenize(text) { return [...new Set(clean(text,4000).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])]; }
function researchOpportunities(db, brief={}) {
  const base=analyze(db), niche=clean(brief.niche,240), audience=clean(brief.audience,240);
  const samples=db.competitors.flatMap(c=>(c.snapshots||[]).map(s=>({...s,competitor:c.name,platform:c.platform})));
  const tokens=new Map();
  for(const s of samples){ for(const t of tokenize(s.topic)){ const x=tokens.get(t)||{term:t,mentions:0,views:0,engagements:0,competitors:new Set(),topics:new Set()};x.mentions++;x.views+=s.views||0;x.engagements+=(s.likes||0)+(s.comments||0)+(s.shares||0);x.competitors.add(s.competitor);x.topics.add(s.topic);tokens.set(t,x); } }
  const crowded=[...tokens.values()].filter(x=>x.mentions>=2).sort((a,b)=>b.mentions-a.mentions).slice(0,8);
  const unique=[...tokens.values()].filter(x=>x.mentions===1).sort((a,b)=>b.engagements-a.engagements).slice(0,8);
  const recommendations=unique.slice(0,5).map((x,i)=>({id:`opp-${i+1}`,angle:`Explore an original ${x.term} angle`,signal:x.term,reason:`Observed in ${x.topics.size} supplied topic(s) and ${x.competitors.size} competitor account(s).`,evidence:{mentions:x.mentions,views:x.views,engagements:x.engagements},confidence:samples.length>=12?'limited':'low',nextStep:`Develop a distinct ${x.term} explainer for ${audience||'your intended audience'}; verify claims and validate audience demand before publishing.`}));
  return {niche,audience,sampleCount:samples.length,competitorCount:base.competitorCount,crowdedTopics:crowded.map(x=>({term:x.term,mentions:x.mentions,competitors:x.competitors.size,views:x.views})),underexploredSignals:unique.map(x=>({term:x.term,mentions:x.mentions,competitors:x.competitors.size,views:x.views})),opportunities:recommendations,limitations:'Uses only manually supplied public observations. A low mention count is not proof of an unmet audience need. No live scraping, trend feed, or future-performance prediction is performed.'};
}
function originalityReview(db, p={}) {
  const draft=clean(p.draft,8000); if(!draft) throw new Error('Enter a content idea or draft.');
  const words=tokenize(draft); const prior=db.competitors.flatMap(c=>(c.snapshots||[]).map(s=>({topic:s.topic,competitor:c.name})));
  const scored=prior.map(x=>{const t=tokenize(x.topic);const overlap=words.filter(w=>t.includes(w));const union=new Set([...words,...t]);return {...x,overlap:overlap.length,similarity:union.size?Math.round(overlap.length/union.size*100):0};}).sort((a,b)=>b.similarity-a.similarity).slice(0,5);
  const max=scored[0]?.similarity||0; return {similaritySignal:max,assessment:max>=45?'High topic overlap — differentiate the angle and execution.':max>=20?'Some topic overlap — add a distinct perspective.':'Low lexical overlap in supplied sample — originality is not proven.',comparisons:scored,method:'Transparent keyword Jaccard overlap against supplied competitor titles only; this is not plagiarism detection and does not compare full scripts or visuals.',limitations:'A low score does not prove originality. A high score may reflect common niche terminology.'};
}

module.exports={ensureCompetitors,addCompetitor,addSnapshot,analyze,researchOpportunities,originalityReview};
