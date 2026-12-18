'use strict';

const clean=(v,max=240)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
function tokens(value){return clean(value,500).toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);}
function scoreCandidate(video,query,ratio='9:16'){
  const q=new Set(tokens(query));
  const hay=new Set(tokens(`${video.url||''} ${video.user?.name||''} ${video.alt||''}`));
  const overlap=[...q].filter(x=>hay.has(x)).length;
  const relevance=q.size?overlap/q.size:0;
  const w=Number(video.width)||0,h=Number(video.height)||0;
  const target=ratio==='16:9'?16/9:ratio==='1:1'?1:9/16;
  const actual=w&&h?w/h:target;
  const aspectFit=Math.max(0,1-Math.abs(Math.log(actual/target)));
  const duration=clamp(video.duration,0,3600,0);
  const durationFit=duration?Math.max(0,1-Math.abs(duration-8)/30):0.35;
  return Math.round((relevance*.65+aspectFit*.25+durationFit*.10)*1000)/1000;
}
function normalizeVideo(video,query,ratio='9:16'){
  const files=(Array.isArray(video.video_files)?video.video_files:[])
    .filter(f=>f&&f.file_type==='video/mp4'&&typeof f.link==='string'&&Number(f.width)>0&&Number(f.height)>0)
    .map(f=>({id:f.id||null,quality:clean(f.quality,40),width:Number(f.width),height:Number(f.height),fileType:f.file_type,link:f.link}))
    .sort((a,b)=>((b.width*b.height)-(a.width*a.height)));
  if(!files.length)return null;
  const best=files.slice().sort((a,b)=>{
    const target=ratio==='16:9'?16/9:ratio==='1:1'?1:9/16;
    const da=Math.abs(Math.log((a.width/a.height)/target)),db=Math.abs(Math.log((b.width/b.height)/target));
    return da-db || (b.width-a.width);
  })[0];
  return {
    id:String(video.id),provider:'Pexels',title:clean(video.alt,160)||'Pexels stock video',
    creator:clean(video.user?.name,120)||'Pexels contributor',
    durationSeconds:clamp(video.duration,0,3600,0),
    width:Number(video.width)||best.width,height:Number(video.height)||best.height,
    previewUrl:typeof video.image==='string'?video.image:'',
    pageUrl:typeof video.url==='string'?video.url:'',
    selectedFile:best,
    score:scoreCandidate(video,query,ratio),
    attribution:`Video by ${clean(video.user?.name,120)||'Pexels contributor'} on Pexels`
  };
}
function rankCandidates(videos,query,ratio='9:16',limit=8){
  return (Array.isArray(videos)?videos:[]).map(v=>normalizeVideo(v,query,ratio)).filter(Boolean)
    .sort((a,b)=>b.score-a.score || (b.width-a.width))
    .slice(0,clamp(limit,1,20,8))
    .map(({selectedFile,...v})=>({...v,downloadFile:selectedFile}));
}
function validateDownloadUrl(value){
  try{
    const u=new URL(value);
    return u.protocol==='https:' && (u.hostname==='videos.pexels.com'||u.hostname.endsWith('.videos.pexels.com'));
  }catch{return false;}
}
function safeProjectAssetPath(root,projectId,videoId){
  if(!/^vg-[a-z0-9-]{8,80}$/.test(String(projectId||'')))throw new Error('Invalid video project identifier.');
  if(!/^\d{1,30}$/.test(String(videoId||'')))throw new Error('Invalid Pexels video identifier.');
  const path=require('path');
  return path.join(root,projectId,'broll',`${videoId}.mp4`);
}
module.exports={rankCandidates,validateDownloadUrl,safeProjectAssetPath,scoreCandidate};
