'use strict';
const crypto = require('crypto');
const dns = require('dns').promises;
const net = require('net');

function clean(value, max=2000) { return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0,max) : ''; }
function isPrivateAddress(address) {
  const v = String(address || '').toLowerCase();
  if (net.isIPv4(v)) { const p=v.split('.').map(Number); return p[0]===0 || p[0]===10 || p[0]===127 || p[0]>=224 || (p[0]===169&&p[1]===254) || (p[0]===172&&p[1]>=16&&p[1]<=31) || (p[0]===192&&p[1]===168) || (p[0]===100&&p[1]>=64&&p[1]<=127); }
  if (net.isIPv6(v)) return v==='::1' || v==='::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb') || v.startsWith('::ffff:127.') || v.startsWith('::ffff:10.') || v.startsWith('::ffff:192.168.');
  return true;
}
async function validatePublicHttpsUrl(raw) {
  let u; try { u=new URL(raw); } catch { throw new Error('Enter a valid HTTPS RSS feed URL.'); }
  if (u.protocol!=='https:' || u.username || u.password || (u.port && u.port!=='443')) throw new Error('Only public HTTPS URLs on the standard port are allowed.');
  const host=u.hostname.toLowerCase();
  if (!host || host==='localhost' || host.endsWith('.localhost') || host.endsWith('.local') || net.isIP(host)) throw new Error('Local and IP-literal feed hosts are blocked.');
  const records=await dns.lookup(host,{all:true,verbatim:true});
  if (!records.length || records.some(x=>isPrivateAddress(x.address))) throw new Error('Feed host resolves to a private or non-public address and was blocked.');
  return u;
}
function decodeXml(s='') { return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); }
function tag(block,name) { const re=new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,'i'); const m=block.match(re); return m?decodeXml(m[1]):''; }
function parseRss(xml, sourceUrl, limit=20) {
  const blocks=[...String(xml).matchAll(/<(?:item|entry)\b[^>]*>[\s\S]*?<\/(?:item|entry)>/gi)].slice(0,limit);
  return blocks.map(m=>{const b=m[0];let link=tag(b,'link');if(!link){const lm=b.match(/<link\b[^>]*href=["']([^"']+)/i);link=lm?lm[1]:'';}const title=tag(b,'title');const description=tag(b,'description')||tag(b,'summary')||tag(b,'content:encoded');const published=tag(b,'pubDate')||tag(b,'published')||tag(b,'updated')||tag(b,'dc:date');const source=tag(b,'source')||new URL(sourceUrl).hostname;let safeLink='',publishedAt='';try{const u=new URL(link);if(u.protocol==='https:')safeLink=u.toString();}catch{}try{const d=new Date(published);if(published&&!Number.isNaN(d.getTime()))publishedAt=d.toISOString();}catch{}return {id:crypto.createHash('sha256').update(`${title}|${safeLink}|${published}`).digest('hex').slice(0,24),title:clean(title,500),url:safeLink,publishedAt,source:clean(source,160),snippet:clean(description,1200),evidenceType:'RSS feed metadata',verificationStatus:'unverified',retrievedAt:new Date().toISOString(),feedUrl:sourceUrl};}).filter(x=>x.title);
}
function ensure(db) { if(!db.researchEvidence||typeof db.researchEvidence!=='object')db.researchEvidence={items:[],runs:[]};for(const k of ['items','runs'])if(!Array.isArray(db.researchEvidence[k]))db.researchEvidence[k]=[];return db.researchEvidence; }
async function fetchFeed(url) {
  const parsed=await validatePublicHttpsUrl(url);
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try {
    const response=await fetch(parsed.toString(),{method:'GET',redirect:'error',signal:controller.signal,headers:{'User-Agent':'SYNC-GROW-AI-Research/0.43 (+RSS reader)','Accept':'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9'}});
    if(!response.ok)throw new Error(`Feed returned HTTP ${response.status}.`);
    const type=(response.headers.get('content-type')||'').toLowerCase();if(type.includes('text/html'))throw new Error('HTML pages are not accepted as feeds. Use an RSS or Atom feed URL.');
    const reader=response.body.getReader();let bytes=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1024*1024){controller.abort();throw new Error('Feed exceeds the 1 MB size limit.');}chunks.push(Buffer.from(value));}
    const xml=Buffer.concat(chunks).toString('utf8');if(!/<(?:rss|feed|rdf:RDF)\b/i.test(xml))throw new Error('The URL did not return a recognized RSS or Atom feed.');
    return parseRss(xml,parsed.toString());
  } finally { clearTimeout(timer); }
}
function googleNewsFeed(query,language='en-IN',region='IN') { const q=clean(query,180);if(!q)throw new Error('Enter a research query.');return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${encodeURIComponent(language)}&gl=${encodeURIComponent(region)}&ceid=${encodeURIComponent(`${region}:${language.split('-')[0]}`)}`; }
async function search(db,input={}) {
  const query=clean(input.query,180);if(!query) return {ok:false,error:'Enter a research query.'};
  const feedUrl=input.feedUrl?clean(input.feedUrl,1000):googleNewsFeed(query,input.language||'en-IN',input.region||'IN');
  try {
    const entries=await fetchFeed(feedUrl);const store=ensure(db);const known=new Set(store.items.map(x=>x.id));const added=entries.filter(x=>!known.has(x.id));store.items.unshift(...added);store.items=store.items.slice(0,300);const run={id:crypto.randomUUID(),query,feedUrl,retrievedAt:new Date().toISOString(),resultCount:entries.length,newCount:added.length,status:'success',notice:'Feed metadata only. Article claims have not been opened or independently verified.'};store.runs.unshift(run);store.runs=store.runs.slice(0,100);return {ok:true,run,items:entries,summary:{totalStored:store.items.length,newCount:added.length}};
  } catch(error) { const store=ensure(db);const run={id:crypto.randomUUID(),query,feedUrl,retrievedAt:new Date().toISOString(),resultCount:0,newCount:0,status:'failed',error:clean(error.message,500)};store.runs.unshift(run);store.runs=store.runs.slice(0,100);return {ok:false,error:run.error,run}; }
}
function list(db) { const s=ensure(db);return {items:s.items.slice(0,100),runs:s.runs.slice(0,30),summary:{stored:s.items.length,runs:s.runs.length,unverified:s.items.filter(x=>x.verificationStatus==='unverified'&&x.reviewStatus!=='reviewed'&&x.reviewStatus!=='rejected').length}}; }
function markReviewed(db,id,decision,note='') { const s=ensure(db),item=s.items.find(x=>x.id===id);if(!item)return {ok:false,error:'Evidence item not found.'};if(!['reviewed','rejected'].includes(decision))return {ok:false,error:'Invalid evidence review decision.'};item.reviewStatus=decision;item.reviewNote=clean(note,1000);item.reviewedAt=new Date().toISOString();return {ok:true,item}; }
module.exports={ensure,fetchFeed,googleNewsFeed,parseRss,search,list,markReviewed,validatePublicHttpsUrl,isPrivateAddress};
