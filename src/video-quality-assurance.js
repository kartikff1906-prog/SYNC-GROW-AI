'use strict';
function parseProbeData(data={}) {
  const streams=Array.isArray(data.streams)?data.streams:[];
  const format=data.format||{};
  const video=streams.find(s=>s.codec_type==='video')||null;
  const audio=streams.find(s=>s.codec_type==='audio')||null;
  const duration=Number(format.duration||video?.duration||audio?.duration||0);
  const size=Number(format.size||0);
  return {hasVideo:!!video,hasAudio:!!audio,duration:Number.isFinite(duration)?duration:0,size:Number.isFinite(size)?size:0,width:Number(video?.width)||0,height:Number(video?.height)||0,videoCodec:video?.codec_name||'',audioCodec:audio?.codec_name||'',sampleRate:Number(audio?.sample_rate)||0,channels:Number(audio?.channels)||0};
}
function analyzeQuality({probe={},diagnosticLog='',expectedDuration=0,expectedWidth=0,expectedHeight=0}={}) {
  const media=parseProbeData(probe), issues=[],warnings=[],checks=[];
  const add=(id,label,status,detail)=>checks.push({id,label,status,detail});
  if(!media.hasVideo)issues.push('No video stream was detected in the exported file.');
  add('video-stream','Video stream',media.hasVideo?'pass':'fail',media.hasVideo?`${media.width}×${media.height} · ${media.videoCodec||'unknown codec'}`:'Video stream is missing.');
  if(!media.duration||media.duration<=0)issues.push('Exported media duration is missing or invalid.');
  if(expectedDuration>0&&media.duration>0&&Math.abs(media.duration-expectedDuration)>Math.max(2,expectedDuration*.15))warnings.push(`Export duration differs from planned duration by more than tolerance (${media.duration.toFixed(1)}s vs ${expectedDuration.toFixed(1)}s).`);
  add('duration','Duration',media.duration>0?'pass':'fail',`${media.duration.toFixed(2)} seconds${expectedDuration>0?` · planned ${expectedDuration.toFixed(2)}s`:''}`);
  if(media.hasVideo&&expectedWidth&&expectedHeight&&(media.width!==expectedWidth||media.height!==expectedHeight))warnings.push(`Output resolution ${media.width}×${media.height} differs from requested ${expectedWidth}×${expectedHeight}.`);
  add('resolution','Resolution',media.width>0&&media.height>0?'pass':'fail',`${media.width}×${media.height}`);
  if(!media.hasAudio)warnings.push('No audio stream was detected. This may be intentional for a silent video.');
  add('audio-stream','Audio stream',!media.hasAudio?'warning':'pass',media.hasAudio?`${media.audioCodec||'unknown codec'} · ${media.channels} channel(s) · ${media.sampleRate} Hz`:'No audio stream found.');
  const black=[...String(diagnosticLog).matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)].map(m=>({start:Number(m[1]),end:Number(m[2]),duration:Number(m[3])}));
  const silence=[...String(diagnosticLog).matchAll(/silence_start:\s*([\d.]+)(?:\s+silence_duration:\s*([\d.]+))?/g)].map(m=>({start:Number(m[1]),duration:Number(m[2]||0)}));
  const significantBlack=black.filter(x=>x.duration>=1);
  if(significantBlack.length)warnings.push(`${significantBlack.length} black segment(s) of at least 1 second detected. Review whether these are intentional.`);
  if(silence.length)warnings.push(`${silence.length} silence segment(s) detected by the audio scan. Review whether they are intentional.`);
  add('black-frames','Black-frame scan',significantBlack.length?'warning':'pass',significantBlack.length?`${significantBlack.length} significant black segment(s) detected.`:'No black segment of at least 1 second detected.');
  add('silence','Silence scan',silence.length?'warning':'pass',silence.length?`${silence.length} silence segment(s) detected.`:'No silence event detected by the configured threshold.');
  if(media.size<=0)issues.push('Exported file size is zero or unavailable.');
  add('file-size','File integrity',media.size>0?'pass':'fail',`${(media.size/1048576).toFixed(2)} MB`);
  return {status:issues.length?'failed':warnings.length?'review':'passed',passed:issues.length===0,issueCount:issues.length,warningCount:warnings.length,media,checks,issues,warnings,scan:{blackSegments:black,silenceSegments:silence},notice:'Automated technical QA is heuristic. Black frames or silence may be intentional; always review the exported video before publishing.'};
}
module.exports={parseProbeData,analyzeQuality};
