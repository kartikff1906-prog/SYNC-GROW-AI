'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const PLATFORM_GUIDANCE = {
  instagram: { image: [{ label: 'Portrait feed', ratio: 4/5, tolerance: .08 }, { label: 'Square feed', ratio: 1, tolerance: .08 }, { label: 'Story/Reel cover', ratio: 9/16, tolerance: .08 }], video: [{ label: 'Reel/Story', ratio: 9/16, tolerance: .12 }, { label: 'Landscape video', ratio: 16/9, tolerance: .12 }] },
  facebook: { image: [{ label: 'Square post', ratio: 1, tolerance: .1 }, { label: 'Portrait post', ratio: 4/5, tolerance: .1 }], video: [{ label: 'Vertical video', ratio: 9/16, tolerance: .12 }, { label: 'Landscape video', ratio: 16/9, tolerance: .12 }] },
  tiktok: { image: [{ label: 'Vertical creative', ratio: 9/16, tolerance: .1 }], video: [{ label: 'Vertical video', ratio: 9/16, tolerance: .1 }] },
  youtube: { image: [{ label: 'Thumbnail', ratio: 16/9, tolerance: .04 }], video: [{ label: 'Standard video', ratio: 16/9, tolerance: .12 }, { label: 'Shorts', ratio: 9/16, tolerance: .12 }] },
  linkedin: { image: [{ label: 'Square/landscape post', ratio: 1.91, tolerance: .15 }, { label: 'Square post', ratio: 1, tolerance: .1 }], video: [{ label: 'Landscape video', ratio: 16/9, tolerance: .12 }, { label: 'Vertical video', ratio: 9/16, tolerance: .12 }] }
};
function imageDimensions(buffer, ext) {
  if (ext === '.png' && buffer.length >= 24 && buffer.toString('hex',0,8)==='89504e470d0a1a0a') return { width:buffer.readUInt32BE(16), height:buffer.readUInt32BE(20), format:'PNG' };
  if ((ext === '.jpg' || ext === '.jpeg') && buffer.length > 4 && buffer[0]===0xff && buffer[1]===0xd8) {
    let i=2; while(i+9<buffer.length){ if(buffer[i]!==0xff){i++;continue;} const marker=buffer[i+1]; const len=buffer.readUInt16BE(i+2); if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) return {width:buffer.readUInt16BE(i+7),height:buffer.readUInt16BE(i+5),format:'JPEG'}; if(len<2)break; i+=2+len; }
  }
  if (ext === '.gif' && buffer.length >= 10 && (buffer.toString('ascii',0,6)==='GIF87a'||buffer.toString('ascii',0,6)==='GIF89a')) return {width:buffer.readUInt16LE(6),height:buffer.readUInt16LE(8),format:'GIF'};
  if (ext === '.webp' && buffer.length >= 30 && buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WEBP') {
    const chunk=buffer.toString('ascii',12,16);
    if(chunk==='VP8X') return {width:1+buffer.readUIntLE(24,3),height:1+buffer.readUIntLE(27,3),format:'WEBP'};
    if(chunk==='VP8 ' && buffer.length>=30) return {width:buffer.readUInt16LE(26)&0x3fff,height:buffer.readUInt16LE(28)&0x3fff,format:'WEBP'};
    if(chunk==='VP8L' && buffer.length>=25){const b1=buffer[21],b2=buffer[22],b3=buffer[23],b4=buffer[24];return {width:1+(((b2&0x3f)<<8)|b1),height:1+(((b4&0x0f)<<10)|(b3<<2)|((b2&0xc0)>>6)),format:'WEBP'};}
  }
  return null;
}
function guidance(platform, kind, ratio) {
  const key=String(platform||'').toLowerCase().replace(/[^a-z]/g,''); const options=PLATFORM_GUIDANCE[key]?.[kind]||[];
  if(!options.length||!ratio)return {status:'not_assessed',message:'No aspect-ratio guidance available for this platform and asset type.'};
  const match=options.find(x=>Math.abs(ratio-x.ratio)/x.ratio<=x.tolerance);
  return match?{status:'match',message:`Aspect ratio is close to ${match.label}.`,recommended:match.label}:{status:'review',message:`Aspect ratio does not match the common ${options.map(x=>x.label).join(' or ')} guidance. Review the platform placement before use.`};
}
function runProbe(file) { return new Promise(resolve=>{let probe;try{probe=require('ffprobe-static').path;}catch{} if(!probe||!fs.existsSync(probe))return resolve({available:false});let stdout='';const child=spawn(probe,['-v','error','-show_entries','format=duration:stream=codec_type,width,height,duration','-of','json',file],{windowsHide:true});const timer=setTimeout(()=>{child.kill();resolve({available:false,timeout:true});},7000);child.stdout.on('data',d=>{stdout+=d.toString();if(stdout.length>65536)child.kill();});child.on('error',()=>{clearTimeout(timer);resolve({available:false});});child.on('close',code=>{clearTimeout(timer);if(code!==0)return resolve({available:false});try{const data=JSON.parse(stdout);const stream=(data.streams||[]).find(s=>s.width&&s.height);const duration=Number(data.format?.duration||(data.streams||[]).find(s=>s.duration)?.duration);resolve({available:true,width:stream?.width||null,height:stream?.height||null,durationSeconds:Number.isFinite(duration)?duration:null,format:'media'});}catch{resolve({available:false});}});}); }
async function inspect(asset, platform) {
  if(!asset||typeof asset.path!=='string')return {ok:false,error:'Invalid asset record.'};
  let stat;try{stat=fs.statSync(asset.path);}catch{return {ok:false,error:'Asset file is missing.'};}
  if(!stat.isFile())return {ok:false,error:'Asset path is not a file.'};
  const ext=path.extname(asset.path).toLowerCase();let metadata=null;
  if(['.png','.jpg','.jpeg','.webp','.gif'].includes(ext)){const fd=fs.openSync(asset.path,'r');try{const buf=Buffer.alloc(Math.min(stat.size,256*1024));fs.readSync(fd,buf,0,buf.length,0);metadata=imageDimensions(buf,ext);}finally{fs.closeSync(fd);}if(!metadata)return {ok:true,assetId:asset.id,kind:asset.kind,exists:true,metadataAvailable:false,checks:[{status:'unknown',message:'Image header could not be parsed; dimensions are unavailable.'}],platformGuidance:{status:'not_assessed',message:'Cannot assess aspect ratio without dimensions.'}};}
  else if(['.mp4','.mov','.mkv','.webm','.m4v','.mp3','.wav','.m4a','.aac'].includes(ext)){metadata=await runProbe(asset.path);if(!metadata.available)return {ok:true,assetId:asset.id,kind:asset.kind,exists:true,metadataAvailable:false,checks:[{status:'unknown',message:'FFprobe is unavailable or could not read this media file; duration and resolution were not assessed.'}],platformGuidance:{status:'not_assessed',message:'Install/use the packaged media probe to assess technical metadata.'}};}
  else return {ok:false,error:'Unsupported media extension.'};
  const checks=[];if(metadata.width&&metadata.height){checks.push({status:metadata.width>=720&&metadata.height>=720?'pass':'review',message:`Resolution ${metadata.width} × ${metadata.height}${metadata.width>=720&&metadata.height>=720?'':' is below the 720 px minimum guideline on one side'}.`});}
  if(metadata.durationSeconds!=null)checks.push({status:metadata.durationSeconds>0?'pass':'review',message:`Duration ${metadata.durationSeconds.toFixed(1)} seconds.`});
  const ratio=metadata.width&&metadata.height?metadata.width/metadata.height:null;const platformGuidance=guidance(platform,asset.kind==='thumbnail'?'image':asset.kind,ratio);
  if(platformGuidance.status==='match')checks.push({status:'pass',message:platformGuidance.message});else if(platformGuidance.status==='review')checks.push({status:'review',message:platformGuidance.message});
  return {ok:true,assetId:asset.id,kind:asset.kind,exists:true,metadataAvailable:true,metadata,aspectRatio:ratio?Number(ratio.toFixed(4)):null,platform:platform||null,platformGuidance,checks,inspectedAt:new Date().toISOString()};
}
module.exports={inspect,imageDimensions,guidance,PLATFORM_GUIDANCE};
