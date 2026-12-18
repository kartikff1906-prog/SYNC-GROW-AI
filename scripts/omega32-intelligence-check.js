'use strict';
const assert=require('assert');
const O=require('../src/omega-engine');
const db={omega:{audienceSegments:[
 {id:'a',name:'New creators',sampleCount:100,interests:['Video editing','AI tools'],questions:['How to edit Reels?'],formats:['Tutorial','Reels'],language:'Hindi',source:'Aggregate survey'},
 {id:'b',name:'Small businesses',sampleCount:50,interests:['AI tools','Marketing'],questions:['How to make ads?'],formats:['Carousel'],language:'English',source:'Aggregate survey'}
]},performanceMetrics:[
 {platform:'YouTube',views:1000,videoDurationSeconds:30,avgWatchSeconds:15,completionRate:50},
 {platform:'YouTube',views:500,videoDurationSeconds:30,avgWatchSeconds:18,completionRate:60},
 {platform:'Instagram',views:200,videoDurationSeconds:60,avgWatchSeconds:20}
]};
const twin=O.audienceTwin(db);assert.equal(twin.segmentCount,2);assert.equal(twin.suppliedSamples,150);assert(twin.topSignals.some(x=>x.label==='ai tools'));assert(twin.formatPreferences.length>0);
const attention=O.attentionEvidence(db);assert.equal(attention.recordsAnalyzed,3);assert(attention.groups.some(x=>x.platform==='YouTube'));assert(attention.groups.find(x=>x.platform==='YouTube').avgWatchSeconds>15);
const empty=O.attentionEvidence({performanceMetrics:[]});assert.equal(empty.recordsAnalyzed,0);assert.match(empty.limitations,/No usable records/);
console.log('OMEGA Audience Twin 2.0 and measured Attention Intelligence checks passed');
