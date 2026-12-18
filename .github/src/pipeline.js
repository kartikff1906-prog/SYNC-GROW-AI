// End-to-end topic -> script -> scene plan -> MP4 pipeline.
// The AI proposes original content; the renderer creates a stylized text-led video.
// No account is published to. Every result enters the local approval queue.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

function cleanText(value, max=500) {
  return String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0,max);
}
function parseJson(text) {
  const raw = String(text || '').trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
  try { return JSON.parse(raw); } catch {}
  const a=raw.indexOf('{'), b=raw.lastIndexOf('}');
  if (a>=0 && b>a) return JSON.parse(raw.slice(a,b+1));
  throw new Error('AI response was not valid JSON. Please retry.');
}
async function aiCall(apiKey, model, prompt) {
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method:'POST',
    headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},
    body:JSON.stringify({model:model||'gpt-4o-mini',temperature:0.65,response_format:{type:'json_object'},
      messages:[
        {role:'system',content:'You are the Central Brain of SYNC GROW AI, coordinating seven specialist agents for an Indian Hinglish creator-tech channel. Be accurate, original, useful and concrete. Never claim guaranteed virality or invent live trend evidence. Output valid JSON only.'},
        {role:'user',content:prompt}
      ]}),
    signal:AbortSignal.timeout(120000)
  });
  const data=await r.json();
  if(!r.ok) throw new Error(data.error?.message || `AI provider returned ${r.status}`);
  return parseJson(data.choices?.[0]?.message?.content);
}
function runProcess(exe,args,opts={}) {
  return new Promise(resolve=>{
    const child=spawn(exe,args,{windowsHide:true,...opts});
    let stderr='';
    child.stderr?.on('data',d=>stderr=(stderr+d.toString()).slice(-9000));
    child.on('error',e=>resolve({ok:false,error:e.message}));
    child.on('close',code=>resolve(code===0?{ok:true}:{ok:false,error:`Process exited with code ${code}. ${stderr.slice(-1800)}`}));
  });
}
function ffmpegPath() {
  const override=process.env.SYNC_GROW_FFMPEG;
  if(override && fs.existsSync(override)) return override;
  try { const p=require('ffmpeg-static'); if(p && fs.existsSync(p)) return p; } catch {}
  return null;
}
function fontPath() {
  const candidates=[
    path.join(process.env.WINDIR||'C:\\Windows','Fonts','arial.ttf'),
    path.join(process.env.WINDIR||'C:\\Windows','Fonts','segoeui.ttf'),
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
  ];
  return candidates.find(fs.existsSync) || null;
}
function ffEscape(p) { return p.replace(/\\/g,'/').replace(/:/g,'\\:').replace(/'/g,"\\'"); }

async function createVoiceover(apiKey, text, outputFile, voice='nova') {
  const clean=String(text||'').trim();
  if(!clean) throw new Error('Voiceover script is empty.');
  const r=await fetch('https://api.openai.com/v1/audio/speech',{
    method:'POST',headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},
    body:JSON.stringify({model:'gpt-4o-mini-tts',voice,instructions:'Speak clearly and naturally for an Indian creator tutorial. Keep a confident, friendly pace.',input:clean.slice(0,4000),response_format:'mp3'}),
    signal:AbortSignal.timeout(120000)
  });
  if(!r.ok){const e=await r.text();throw new Error(`AI voice generation failed (${r.status}): ${e.slice(0,500)}`);}
  fs.writeFileSync(outputFile,Buffer.from(await r.arrayBuffer()));
  return outputFile;
}
async function transcribeAudio(apiKey, audioFile) {
  const bytes=fs.readFileSync(audioFile);
  const form=new FormData();
  form.append('file',new Blob([bytes],{type:'audio/mpeg'}),path.basename(audioFile));
  form.append('model','whisper-1');
  form.append('response_format','verbose_json');
  form.append('timestamp_granularities[]','segment');
  const r=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{'Authorization':`Bearer ${apiKey}`},body:form,signal:AbortSignal.timeout(180000)});
  const data=await r.json();
  if(!r.ok) throw new Error(data.error?.message || `Subtitle transcription failed (${r.status})`);
  return data;
}
function srtTime(sec) {
  const ms=Math.max(0,Math.round(Number(sec||0)*1000));
  const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000),z=ms%1000;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(z).padStart(3,'0')}`;
}
function makeSrt(segments) {
  return (segments||[]).filter(x=>x.text&&Number.isFinite(Number(x.start))&&Number.isFinite(Number(x.end))).map((x,i)=>`${i+1}\n${srtTime(x.start)} --> ${srtTime(x.end)}\n${String(x.text).replace(/[\r\n]+/g,' ').trim()}\n`).join('\n');
}
async function getPexelsBroll(apiKey, query, destination) {
  if(!apiKey) return null;
  try {
    const url=`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=portrait&size=medium&per_page=8`;
    const r=await fetch(url,{headers:{Authorization:apiKey},signal:AbortSignal.timeout(25000)});
    if(!r.ok) return null;
    const data=await r.json();
    const videos=data.videos||[];
    const ranked=videos.map(v=>({v,file:(v.video_files||[]).filter(f=>f.file_type==='video/mp4').sort((a,b)=>Math.abs((a.width||0)-1080)-Math.abs((b.width||0)-1080))[0]})).filter(x=>x.file?.link).sort((a,b)=>(b.file.width||0)-(a.file.width||0));
    if(!ranked.length) return null;
    const chosen=ranked[0];
    const clip=await fetch(chosen.file.link,{signal:AbortSignal.timeout(60000)});
    if(!clip.ok) return null;
    fs.writeFileSync(destination,Buffer.from(await clip.arrayBuffer()));
    return {path:destination,credit:`Pexels video by ${chosen.v.user?.name||'Pexels contributor'}`,url:chosen.v.url||''};
  } catch { return null; }
}
async function renderTextReel({scenes, outputFile, voiceover, music, brollFiles=[], subtitleFile=''}) {
  const ffmpeg=ffmpegPath();
  if(!ffmpeg) throw new Error('FFmpeg is not installed. Run SETUP_WINDOWS.bat and check the installation report.');
  const font=fontPath();
  if(!font) throw new Error('A supported font could not be found.');
  const outputDir=path.dirname(outputFile);
  fs.mkdirSync(outputDir,{recursive:true});
  const workDir=path.join(outputDir,`.syncgrow-render-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(workDir,{recursive:true});
  const durations=scenes.map(s=>Math.max(3,Math.min(9,Number(s.seconds)||5)));
  const duration=durations.reduce((a,b)=>a+b,0);
  const args=['-y'];
  const inputIndexes=[];
  for(let i=0;i<scenes.length;i++){
    const clip=brollFiles[i]?.path;
    if(clip && fs.existsSync(clip)){args.push('-stream_loop','-1','-i',clip);inputIndexes.push(args.length?inputIndexes.length:0);}
    else {args.push('-f','lavfi','-i',`color=c=#10172b:s=1080x1920:r=30:d=${durations[i]}`);inputIndexes.push(inputIndexes.length);}
  }
  let voiceIndex=-1,musicIndex=-1;
  if(voiceover && fs.existsSync(voiceover)){voiceIndex=inputIndexes.length;args.push('-i',voiceover);}
  if(music && fs.existsSync(music)){musicIndex=inputIndexes.length+(voiceIndex>=0?1:0);args.push('-stream_loop','-1','-i',music);}
  const graph=[];
  for(let i=0;i<scenes.length;i++){
    const sec=durations[i], ix=inputIndexes[i];
    graph.push(`[${ix}:v]trim=duration=${sec},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,eq=saturation=1.12:contrast=1.06,drawbox=x=0:y=0:w=iw:h=ih:color=0x080d1d55:t=fill[v${i}]`);
  }
  graph.push(`${scenes.map((_,i)=>`[v${i}]`).join('')}concat=n=${scenes.length}:v=1:a=0[base]`);
  let cursor=0;
  const overlays=[];
  scenes.forEach((scene,i)=>{
    const sec=durations[i], headline=cleanText(scene.headline,90), body=cleanText(scene.body,190);
    const hf=path.join(workDir,`headline-${i}.txt`), bf=path.join(workDir,`body-${i}.txt`);
    fs.writeFileSync(hf,headline,'utf8');fs.writeFileSync(bf,body,'utf8');
    const start=cursor,end=cursor+sec;
    overlays.push(`drawbox=x=70:y=650:w=940:h=610:color=0x0b1228CC:t=fill:enable='between(t,${start},${end})'`);
    overlays.push(`drawtext=fontfile='${ffEscape(font)}':textfile='${ffEscape(hf)}':expansion=none:fontcolor=white:fontsize=64:line_spacing=18:x=(w-text_w)/2:y=820:alpha='if(lt(t,${start}+0.45),(t-${start})/0.45,if(gt(t,${end}-0.35),(${end}-t)/0.35,1))':enable='between(t,${start},${end})'`);
    overlays.push(`drawtext=fontfile='${ffEscape(font)}':textfile='${ffEscape(bf)}':expansion=none:fontcolor=0xD9E7FF:fontsize=38:line_spacing=14:x=(w-text_w)/2:y=1020:alpha='if(lt(t,${start}+0.55),(t-${start})/0.55,if(gt(t,${end}-0.35),(${end}-t)/0.35,1))':enable='between(t,${start},${end})'`);
    overlays.push(`drawbox=x=80:y=700:w=8:h=500:color=0x8E7CFF:t=fill:enable='between(t,${start},${end})'`);
    cursor=end;
  });
  const brand=path.join(workDir,'brand.txt');fs.writeFileSync(brand,'SYNC GROW AI  •  CREATOR TECH','utf8');
  overlays.push(`drawtext=fontfile='${ffEscape(font)}':textfile='${ffEscape(brand)}':expansion=none:fontcolor=0x8DEBFF:fontsize=26:x=(w-text_w)/2:y=h-110:box=1:boxcolor=0x080C18AA:boxborderw=18`);
  let current='base';
  graph.push(`[base]${overlays.join(',')}[motion]`);
  current='motion';
  if(subtitleFile && fs.existsSync(subtitleFile)){
    const escaped=ffEscape(subtitleFile);
    graph.push(`[${current}]subtitles='${escaped}':force_style='FontName=Arial,FontSize=17,PrimaryColour=&H00FFFFFF,OutlineColour=&H00101828,BorderStyle=1,Outline=3,Shadow=1,Alignment=2,MarginV=190'[captioned]`);
    current='captioned';
  }
  if(voiceIndex>=0 && musicIndex>=0){
    graph.push(`[${voiceIndex}:a]volume=1[voice];[${musicIndex}:a]volume=0.16[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=2[aout]`);
  } else if(voiceIndex>=0) graph.push(`[${voiceIndex}:a]volume=1[aout]`);
  else if(musicIndex>=0) graph.push(`[${musicIndex}:a]volume=0.22[aout]`);
  args.push('-filter_complex',graph.join(';'),'-map',`[${current}]`,'-t',String(duration),'-r','30','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p');
  if(voiceIndex>=0||musicIndex>=0) args.push('-map','[aout]','-c:a','aac','-b:a','192k'); else args.push('-an');
  args.push('-movflags','+faststart',outputFile);
  const result=await runProcess(ffmpeg,args);
  try{fs.rmSync(workDir,{recursive:true,force:true});}catch{}
  if(!result.ok) throw new Error(`MP4 render failed: ${result.error}`);
  if(!fs.existsSync(outputFile)||fs.statSync(outputFile).size<30000) throw new Error('MP4 render returned without a valid output file.');
  return {output:outputFile,duration,size:fs.statSync(outputFile).size};
}

async function analyzeVideo({input,apiKey,model,workDir}) {
  if(!input||!fs.existsSync(input)) throw new Error('Choose a video file that exists on this device.');
  if(!apiKey) throw new Error('Add an OpenAI API key to enable AI video analysis.');
  const ffmpeg=ffmpegPath();
  if(!ffmpeg) throw new Error('FFmpeg is required for local video analysis.');
  fs.mkdirSync(workDir,{recursive:true});
  const probe=require('ffprobe-static').path;
  let metadata={duration:0,width:0,height:0};
  if(probe&&fs.existsSync(probe)){
    const raw=await new Promise(resolve=>{const c=spawn(probe,['-v','error','-show_entries','format=duration:stream=width,height,codec_name','-of','json',input],{windowsHide:true});let out='';c.stdout.on('data',d=>out+=d.toString());c.on('close',()=>{try{resolve(JSON.parse(out))}catch{resolve({})}});c.on('error',()=>resolve({}));});
    metadata.duration=Number(raw.format?.duration)||0;
    const vs=(raw.streams||[]).find(x=>x.width&&x.height)||{};
    metadata.width=vs.width||0;metadata.height=vs.height||0;metadata.codec=vs.codec_name||'unknown';
  }
  const audioFile=path.join(workDir,'analysis-audio.mp3');
  const audioResult=await runProcess(ffmpeg,['-y','-i',input,'-vn','-ac','1','-ar','16000','-b:a','64k','-t','600',audioFile]);
  let transcript='';
  if(audioResult.ok&&fs.existsSync(audioFile)&&fs.statSync(audioFile).size>1000){
    try{const trans=await transcribeAudio(apiKey,audioFile);transcript=String(trans.text||'').slice(0,12000);}catch(e){transcript=`[Audio transcription unavailable: ${e.message}]`;}
  }
  const frames=[];
  for(const [i,at] of [0.15,0.5,0.85].entries()){
    const file=path.join(workDir,`frame-${i}.jpg`);
    const sec=Math.max(0,metadata.duration*at);
    const fr=await runProcess(ffmpeg,['-y','-ss',String(sec),'-i',input,'-frames:v','1','-vf','scale=768:-2','-q:v','4',file]);
    if(fr.ok&&fs.existsSync(file))frames.push(file);
  }
  const content=[{type:'text',text:`Analyze this creator video for practical improvements. Metadata: ${JSON.stringify(metadata)}. Audio transcript: ${transcript||'No transcript available'}. Return JSON with: summary, likely audience, hook_strength (0-100), pacing_feedback, visual_feedback, audio_feedback, subtitle_feedback, factual_claims_to_verify (array), editing_improvements (array), suggested_hook, suggested_caption, repurpose_ideas (array). Be specific and do not infer facts that are not visible or spoken.`}];
  for(const file of frames){
    const b64=fs.readFileSync(file).toString('base64');
    content.push({type:'image_url',image_url:{url:`data:image/jpeg;base64,${b64}`,detail:'low'}});
  }
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},body:JSON.stringify({model:model||'gpt-4o-mini',response_format:{type:'json_object'},temperature:0.25,messages:[{role:'system',content:'You are an expert short-form video editor and creator performance analyst. Evaluate only what the supplied sampled frames and transcript support. Never invent engagement metrics.'},{role:'user',content}]}),signal:AbortSignal.timeout(120000)});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error?.message||`Video analysis failed (${response.status})`);
  let analysis;try{analysis=JSON.parse(data.choices?.[0]?.message?.content||'{}')}catch{throw new Error('AI returned an unreadable video analysis.');}
  try{fs.rmSync(workDir,{recursive:true,force:true})}catch{}
  return {metadata,transcript,framesAnalyzed:frames.length,analysis};
}

async function createContentToMp4({topic, language='Hinglish', audience='Beginner creators in India', apiKey, model, outputRoot, voiceover, music, discoveries=[], agentMemories={}, onStage=()=>{}, pexelsKey='', voice='nova'}) {
  if(!apiKey) throw new Error('Add your OpenAI API key in Settings before running the complete AI-to-MP4 workflow.');
  const subject=cleanText(topic,400);
  if(!subject) throw new Error('Enter a topic or choose a researched topic.');
  const memoryFor=id=>(agentMemories[id]||[]).slice(-6).map(x=>cleanText(x.text,400)).join('\n') || 'No previous specialist memory.';
  const stage=async(id,label,prompt)=>{
    onStage({agent:id,label});
    return aiCall(apiKey,model,`${prompt}\n\nSPECIALIST MEMORY:\n${memoryFor(id)}\n\nShared operating rules: Be truthful, original, useful to Indian beginner creators. Do not claim guaranteed virality. If evidence is missing, say so. Return valid JSON only.`);
  };
  const research=await stage('research','Trend Research Agent',`Research the creator-tech content angle for topic: "${subject}". Audience: ${audience}. Language: ${language}. Use these locally cached public discovery signals only as leads, not proof of current trends: ${JSON.stringify(discoveries.slice(0,12).map(x=>({name:x.name,source:x.source,description:x.description,url:x.url,updatedAt:x.updatedAt}))) }. Return JSON: {"topic":string,"research_summary":string,"audience_problem":string,"verified_context":[string],"things_to_verify_before_publish":[string],"possible_angles":[string]}. Do not pretend you browsed Instagram or Google in this request.`);
  const analysis=await stage('analyst','Content Analyst Agent',`Evaluate this research for a short educational Reel. Research: ${JSON.stringify(research)}. Return JSON: {"opportunity_score":number 0-100 (not a virality probability),"score_reason":string,"selected_angle":string,"viewer_takeaway":string,"risks":[string],"recommended_length_seconds":number}.`);
  const script=await stage('script','Script Writer Agent',`Write a complete original ${language} short-form Reel script using research ${JSON.stringify(research)} and analysis ${JSON.stringify(analysis)}. Audience: ${audience}. Return JSON: {"title":string,"hook":string,"script":string,"cta":string,"voiceover":string}. Hook must earn attention without false claims. Aim 25-35 seconds.`);
  const video=await stage('video','Video Production Agent',`Create a render-ready scene plan from this script: ${JSON.stringify(script)}. Research context: ${JSON.stringify(research)}. Return JSON: {"scenes":[{"headline":string,"body":string,"seconds":number}],"visual_direction":string,"editing_notes":[string]}. Need 5-7 scenes, each headline <=7 words, body <=18 words, 3-9 seconds. Text must fit a vertical 1080x1920 video. No unsupported claims.`);
  const seo=await stage('seo','SEO & Caption Agent',`Create publishing metadata for this content. Topic: ${subject}. Script: ${JSON.stringify(script)}. Audience: ${audience}. Return JSON: {"caption":string,"hashtags":[string],"keywords":[string],"youtube_title":string,"youtube_description":string}. Use 5-8 relevant hashtags only. Do not label them viral.`);
  const scheduler=await stage('scheduler','Publishing Agent',`Prepare a safe publishing readiness proposal for this generated Reel. Script title: ${script.title}. Caption: ${seo.caption}. Return JSON: {"platform":"Instagram Reel","approval_required":true,"publish_status":"Pending approval","checklist":[string],"recommended_next_step":"Review MP4 and approve manually"}. Do not schedule or publish.`);
  const performance=await stage('performance','Performance Analyst Agent',`Create a measurement plan for this new content before results exist. Topic: ${subject}. Selected angle: ${analysis.selected_angle}. Return JSON: {"baseline_status":"Awaiting post-publication analytics","metrics_to_review":["reach","watch time","shares","saves","follows"],"hypotheses":[string],"next_experiment":string}. Do not invent results.`);
  const rawScenes=Array.isArray(video.scenes)?video.scenes:[];
  if(rawScenes.length<3) throw new Error('Video Production Agent returned fewer than three scenes. Please retry.');
  const scenes=rawScenes.slice(0,8).map(s=>({headline:cleanText(s.headline,90),body:cleanText(s.body,190),seconds:Math.max(3,Math.min(9,Number(s.seconds)||5))}));
  const plan={title:cleanText(script.title||subject,70),hook:cleanText(script.hook,180),script:String(script.voiceover||script.script||''),cta:cleanText(script.cta,200),caption:String(seo.caption||''),hashtags:Array.isArray(seo.hashtags)?seo.hashtags.slice(0,10).map(x=>cleanText(x,45)):[],keywords:seo.keywords||[],scenes,research,analysis,visualDirection:video.visual_direction||'',editingNotes:video.editing_notes||[],scheduler,performance,youtubeTitle:seo.youtube_title||'',youtubeDescription:seo.youtube_description||''};
  const safeTitle=plan.title.replace(/[<>:"/\\|?*]/g,'-');
  const outDir=path.join(outputRoot,`${Date.now()}-${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(outDir,{recursive:true});
  fs.writeFileSync(path.join(outDir,'content-plan.json'),JSON.stringify(plan,null,2),'utf8');
  fs.writeFileSync(path.join(outDir,'voiceover-script.txt'),plan.script,'utf8');
  let generatedVoice=voiceover;
  if(!generatedVoice){onStage({agent:'voice',label:'Generating AI voiceover'});generatedVoice=path.join(outDir,'ai-voiceover.mp3');await createVoiceover(apiKey,plan.script,generatedVoice,voice);}
  let subtitleFile='';
  try{onStage({agent:'subtitles',label:'Transcribing voiceover for timed subtitles'});const transcript=await transcribeAudio(apiKey,generatedVoice);const srt=makeSrt(transcript.segments||[]);if(srt){subtitleFile=path.join(outDir,'captions.srt');fs.writeFileSync(subtitleFile,srt,'utf8');}}catch(e){fs.writeFileSync(path.join(outDir,'subtitle-warning.txt'),`Automatic subtitle transcription unavailable: ${e.message}`,'utf8');}
  const brollFiles=[];
  for(let i=0;i<scenes.length;i++){onStage({agent:'broll',label:`Finding B-roll ${i+1}/${scenes.length}`});const file=path.join(outDir,`broll-${i}.mp4`);const query=cleanText(`${subject} ${scenes[i].body}`,100);const found=await getPexelsBroll(pexelsKey,query,file);brollFiles.push(found||null);}
  const credits=brollFiles.filter(Boolean).map(x=>x.credit);
  if(credits.length)fs.writeFileSync(path.join(outDir,'broll-credits.txt'),[...new Set(credits)].join('\n'),'utf8');
  const rendered=await renderTextReel({scenes,outputFile:path.join(outDir,'sync-grow-reel.mp4'),voiceover:generatedVoice,music,brollFiles,subtitleFile});
  onStage({agent:'complete',label:'MP4 render complete'});
  return {plan,output:rendered.output,outputDir:outDir,duration:rendered.duration,size:rendered.size,title:safeTitle,hasVoiceover:!!generatedVoice,hasSubtitles:!!subtitleFile,brollCount:brollFiles.filter(Boolean).length};
}
module.exports={createContentToMp4,renderTextReel,analyzeVideo};
