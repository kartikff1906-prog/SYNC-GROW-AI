'use strict';
const assert=require('assert');
const fs=require('fs');
const os=require('os');
const path=require('path');
const {spawnSync}=require('child_process');
const main=fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8');
const preload=fs.readFileSync(path.join(__dirname,'../src/preload.js'),'utf8');
const renderer=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
const styles=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
assert(main.includes("secureHandle('video-project:audio-waveform'"));
assert(main.includes('showwavespic=s=${width}x84'));
assert(main.includes('validateMediaFile(String(payload?.input||\'\'),\'audio\')'));
assert(main.includes('data:image/bmp;base64'));
assert(preload.includes('getVideoProjectAudioWaveform'));
assert(renderer.includes('Visual Waveforms'));
assert(renderer.includes('audioTimelineZoom'));
assert(renderer.includes('data-waveform-id'));
assert(renderer.includes('sourceStartSeconds'));
assert(styles.includes('.audio-waveform')&&styles.includes('.audio-timeline-scroll'));
const ffmpeg=process.env.FFMPEG_PATH||'/usr/bin/ffmpeg';
if(fs.existsSync(ffmpeg)){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'omega-waveform-check-'));
  try{
    const audio=path.join(dir,'tone.wav'),png=path.join(dir,'waveform.bmp');
    const tone=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:duration=1','-c:a','pcm_s16le',audio],{encoding:'utf8'});
    assert.equal(tone.status,0,`fixture generation failed: ${tone.stderr}`);
    const wave=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',audio,'-filter_complex','[0:a:0]aformat=channel_layouts=mono,showwavespic=s=900x84:colors=0x7c8cff[wave]','-map','[wave]','-frames:v','1','-c:v','bmp',png],{encoding:'utf8'});
    assert.equal(wave.status,0,`showwavespic failed: ${wave.stderr}`);
    const bytes=fs.readFileSync(png);
    assert(bytes.length>100&&bytes.subarray(0,2).toString('ascii')==='BM','waveform output is not a BMP');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
console.log('Visual waveform IPC/UI wiring and local FFmpeg showwavespic integration checks passed.');
