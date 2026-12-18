'use strict';

const clean = (value, max=1200) => typeof value==='string' ? value.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max) : '';
const clamp = (value,min,max,fallback) => Number.isFinite(Number(value)) ? Math.max(min,Math.min(max,Number(value))) : fallback;
function parseJson(text) {
  const raw=String(text||'').trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
  try { return JSON.parse(raw); } catch {}
  const a=raw.indexOf('{'),b=raw.lastIndexOf('}');
  if(a>=0&&b>a) return JSON.parse(raw.slice(a,b+1));
  throw new Error('AI Director returned invalid JSON. Please retry.');
}
function normalizeScenes(rawScenes, duration) {
  if(!Array.isArray(rawScenes)||rawScenes.length<3) throw new Error('AI Director must return at least three scenes.');
  const source=rawScenes.slice(0,16).map((s,i)=>({
    purpose:clean(s.purpose,100)|| (i===0?'hook':i===rawScenes.length-1?'closing':'explain'),
    narration:clean(s.narration,1200),
    visualConcept:clean(s.visualConcept,600),
    shotType:clean(s.shotType,100)||'Medium shot',
    cameraMovement:clean(s.cameraMovement,180)||'Static or subtle movement',
    brollSearchQuery:clean(s.brollSearchQuery,180),
    onScreenText:clean(s.onScreenText,120),
    motionGraphic:clean(s.motionGraphic,240),
    transition:clean(s.transition,80)||'Cut',
    soundDesign:clean(s.soundDesign,180)||'Keep dialogue clear; use restrained ambience.',
    editPace:clean(s.editPace,80)||'Moderate',
    seconds:clamp(s.seconds,2,20,5)
  }));
  const total=source.reduce((sum,s)=>sum+s.seconds,0);
  let cursor=0;
  return source.map((scene,index)=>{
    const seconds=Math.round((scene.seconds/total*duration)*100)/100;
    const normalized={...scene,id:`scene-${String(index+1).padStart(3,'0')}`,order:index+1,startSeconds:Math.round(cursor*100)/100,durationSeconds:index===source.length-1?Math.max(0.5,Math.round((duration-cursor)*100)/100):seconds};
    cursor+=normalized.durationSeconds;
    return normalized;
  });
}
async function createDirectorPlan({apiKey,model='gpt-4o-mini',brief={},project}) {
  if(!apiKey) throw new Error('Add your OpenAI API key in Settings before using AI Director.');
  const topic=clean(brief.topic||project?.blueprint?.creativeDirection?.topic,400);
  const script=clean(brief.script||project?.blueprint?.scenes?.map(s=>s.narration).join(' '),12000);
  if(!topic&&!script) throw new Error('Enter a topic or script before directing the video.');
  const duration=clamp(brief.durationSeconds||project?.blueprint?.creativeDirection?.durationSeconds,5,600,30);
  const creativeContext={
    topic,script,
    audience:clean(brief.audience,240)||'General audience',
    language:clean(brief.language,50)||'Hinglish',
    platform:clean(brief.platform,80)||'Instagram Reel',
    aspectRatio:clean(brief.aspectRatio,20)||'9:16',
    durationSeconds:duration,
    style:clean(brief.style,160)||'Premium editorial, cinematic but natural',
    emotion:clean(brief.emotion,160)||'Clear, engaging and trustworthy',
    visualConstraints:clean(brief.visualConstraints,600)||'Use visuals that directly explain the narration. Avoid generic unrelated stock, fabricated UI, unsupported charts, and decorative effects without a communication purpose.'
  };
  const prompt=`Act as the lead film director, cinematographer, motion designer, sound designer and editor for SYNC GROW AI. Produce an actionable creative direction plan for this video. Treat the supplied script as the source of truth; do not add unsupported factual claims. Every scene must advance the message and have a visual that illustrates its narration. Avoid repetitive shot patterns and generic stock footage. Suggest searchable B-roll queries (not claims that footage was found), purposeful motion graphics, shot type, camera movement, transition, sound design and edit pace. Preserve the requested language and audience. Make timing add up to the requested total duration. Return JSON only with keys: directorRationale (string), narrativeArc (string), visualStyle (string), colorDirection (string), soundscape (string), scenes (array of 3-16 objects with purpose,narration,visualConcept,shotType,cameraMovement,brollSearchQuery,onScreenText,motionGraphic,transition,soundDesign,editPace,seconds), qualityRisks (array of strings), factualChecks (array of strings), editDecisionNotes (array of strings). Each scene narration should be a relevant excerpt or a carefully shortened adaptation of the supplied script; do not invent facts. B-roll search queries should be concrete visual nouns/actions, no more than 8 words. On-screen text should be concise. Target duration ${duration} seconds. Creative brief: ${JSON.stringify(creativeContext)}.`;
  const response=await fetch('https://api.openai.com/v1/chat/completions',{
    method:'POST',
    headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},
    body:JSON.stringify({model,temperature:0.45,response_format:{type:'json_object'},messages:[
      {role:'system',content:'You are a precise, high-end creative director. Make content-led editing decisions. Do not fabricate footage, research, analytics, or evidence. Output valid JSON only.'},
      {role:'user',content:prompt}
    ]}),
    signal:AbortSignal.timeout(120000)
  });
  const data=await response.json();
  if(!response.ok) throw new Error(data.error?.message||`AI Director request failed (${response.status}).`);
  const raw=parseJson(data.choices?.[0]?.message?.content);
  const scenes=normalizeScenes(raw.scenes,duration);
  const director={
    provider:'OpenAI',
    model,
    generatedAt:new Date().toISOString(),
    rationale:clean(raw.directorRationale,1600),
    narrativeArc:clean(raw.narrativeArc,600),
    visualStyle:clean(raw.visualStyle,500),
    colorDirection:clean(raw.colorDirection,400),
    soundscape:clean(raw.soundscape,500),
    qualityRisks:Array.isArray(raw.qualityRisks)?raw.qualityRisks.slice(0,12).map(x=>clean(x,300)).filter(Boolean):[],
    factualChecks:Array.isArray(raw.factualChecks)?raw.factualChecks.slice(0,12).map(x=>clean(x,300)).filter(Boolean):[],
    editDecisionNotes:Array.isArray(raw.editDecisionNotes)?raw.editDecisionNotes.slice(0,16).map(x=>clean(x,300)).filter(Boolean):[]
  };
  return {director,scenes,creativeContext};
}
module.exports={createDirectorPlan,normalizeScenes,parseJson};
