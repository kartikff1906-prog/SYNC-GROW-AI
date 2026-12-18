'use strict';
const assert=require('assert');const fs=require('fs');const os=require('os');const path=require('path');const V=require('../src/creative-asset-validation');
const png=Buffer.alloc(24);Buffer.from('89504e470d0a1a0a','hex').copy(png,0);png.writeUInt32BE(1080,16);png.writeUInt32BE(1920,20);
const dims=V.imageDimensions(png,'.png');assert.deepStrictEqual(dims,{width:1080,height:1920,format:'PNG'});
assert.equal(V.guidance('tiktok','image',9/16).status,'match');assert.equal(V.guidance('youtube','image',1).status,'review');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'syncgrow-asset-'));try{const file=path.join(dir,'vertical.png');fs.writeFileSync(file,png);const r=await V.inspect({id:'a1',path:file,kind:'image'},'tiktok');assert(r.ok&&r.metadataAvailable);assert.equal(r.metadata.width,1080);assert.equal(r.platformGuidance.status,'match');const missing=await V.inspect({id:'x',path:path.join(dir,'missing.png'),kind:'image'},'instagram');assert.equal(missing.ok,false);console.log('Creative Asset Validation checks passed.');}finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exit(1)});
