'use strict';
const crypto = require('crypto');
function clean(v,n=4000){return typeof v==='string'?v.replace(/\u0000/g,'').trim().slice(0,n):'';}
function ensure(db){if(!Array.isArray(db.contentPackages))db.contentPackages=[];return db.contentPackages;}
function qualityReview(pkg){
 const script=clean(pkg.script,12000), hook=clean(pkg.hook,500), caption=clean(pkg.caption,3000);
 const checks=[]; let score=100;
 if(!hook){checks.push({level:'high',label:'Missing opening hook'});score-=18;}
 if(script.length<180){checks.push({level:'medium',label:'Script may be too short for a complete explanation'});score-=10;}
 if(!caption){checks.push({level:'medium',label:'Missing caption'});score-=8;}
 if(!Array.isArray(pkg.scenes)||pkg.scenes.length<2){checks.push({level:'medium',label:'Storyboard needs at least two scenes'});score-=10;}
 const words=(script.match(/\b[A-Z][a-z]+\b/g)||[]).length;
 if(words>8){checks.push({level:'review',label:'Named entities or product references need source verification'});score-=4;}
 if(/guaranteed|100%|secret trick|instant viral|earn \$|earn ₹/i.test(`${hook} ${script} ${caption}`)){checks.push({level:'high',label:'Potentially exaggerated or unverifiable promise'});score-=18;}
 if(!(pkg.factualClaims||[]).length)checks.push({level:'review',label:'No explicit fact-check list supplied; review factual statements manually'});
 const unresolved=(pkg.factualClaims||[]).map((claim,i)=>({id:i+1,claim:clean(claim,500),status:'Needs source verification'}));
 return {score:Math.max(0,score),checks,claims:unresolved,readyForHumanReview:score>=65&&!checks.some(c=>c.level==='high'),disclaimer:'AI quality score is an editorial aid, not a truth guarantee. Claims remain unverified until a human checks reliable sources.'};
}
function buildFallback(input){
 const topic=clean(input.topic,300), language=clean(input.language,40)||'Hinglish', duration=clean(input.duration,30)||'30 seconds';
 const hook=`${topic}: ये बात जानना हर creator के काम आ सकती है।`;
 const script=`[0–3s] HOOK: ${hook}\n\n[3–10s] CONTEXT: आज हम ${topic} को आसान भाषा में समझेंगे।\n\n[10–22s] VALUE: पहले इसका basic concept समझें। फिर इसे अपने workflow में छोटे steps में apply करें। किसी भी tool की features, pricing और availability को इस्तेमाल करने से पहले official source से verify करें।\n\n[22–${duration.includes('60')?'52':'25'}s] TAKEAWAY: सबसे पहले एक छोटा experiment करें, result देखें और फिर अपने process को improve करें।\n\n[FINAL] CTA: ऐसे practical creator-tech guides के लिए follow करें।`;
 const scenes=[{time:'0–3s',visual:'Direct-to-camera opening; bold topic title',voiceover:hook,onScreenText:topic},{time:'3–10s',visual:'Problem/context card with simple icon animation',voiceover:'आज हम इस विषय को आसान भाषा में समझेंगे।',onScreenText:'The context'},{time:'10–22s',visual:'Three-step explainer with clean B-roll placeholders',voiceover:'Basic concept समझें, छोटे steps में apply करें और official details verify करें।',onScreenText:'Learn · Apply · Verify'},{time:'Final',visual:'Creator close-up and follow CTA',voiceover:'ऐसे practical guides के लिए follow करें।',onScreenText:'Follow for practical guides'}];
 return {title:topic,language,platform:clean(input.platform,40)||'Instagram Reel',duration,hook,hookVariants:[hook,`क्या ${topic} आपके creator workflow को बेहतर बना सकता है?`,`इस topic पर शुरुआत करने से पहले ये समझें: ${topic}`],script,caption:`${topic} को समझें, practical तरीके से apply करें और claims को official sources से verify करें.`,cta:'Follow for practical creator-tech guides.',hashtags:['#CreatorTips','#AITools','#ContentCreation','#InstagramTips','#YouTubeShorts'],scenes,factualClaims:[],thumbnail:{concept:`Clean creator-focused thumbnail about ${topic}`,headline:topic.slice(0,55),composition:'Creator on one side, one clear visual metaphor on the other, high contrast, uncluttered background',avoid:'Fake results, fake UI, unsupported numbers, platform logos without permission'},factCheckNotes:['Verify current product features and pricing against official documentation.','Add source URLs for every statistic, date, ranking or performance claim.'],quality:null,generatedMode:'local fallback template'};
}
function prepare(input){const pkg=buildFallback(input||{});pkg.id=crypto.randomUUID();pkg.createdAt=new Date().toISOString();pkg.quality=qualityReview(pkg);return pkg;}
module.exports={ensure,qualityReview,prepare,buildFallback};
