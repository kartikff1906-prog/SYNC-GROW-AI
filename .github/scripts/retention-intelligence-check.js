'use strict';
const assert=require('assert');
const Engine=require('../src/performance-engine');
const db={posts:[],performanceMetrics:[]};
for(let i=0;i<6;i++){const post={id:`p${i}`,title:`AI creator tutorial workflow ${i}`,caption:'AI creator workflow tips',script:'Practical AI creator workflow tutorial'};db.posts.push(post);const checked=Engine.validate({postId:post.id,platform:'youtube',date:`2026-12-${String(10+i).padStart(2,'0')}`,views:1000+i*100,likes:80,comments:8,shares:12,saves:10,avgWatchSeconds:18,videoDurationSeconds:30,completionRate:62});assert.strictEqual(checked.ok,true);db.performanceMetrics.push(checked.record);}
const retention=Engine.retentionAnalysis(db);assert.strictEqual(retention.recordsWithDuration,6);assert.strictEqual(retention.byPlatform.youtube.records,6);assert(retention.byPlatform.youtube.avgWatchSeconds>0);
const prediction=Engine.predictOutcome(db,{platform:'youtube',content:'AI creator tutorial workflow tips'});assert.strictEqual(prediction.status,'historical_comparison');assert.strictEqual(prediction.sampleSize,6);assert.strictEqual(typeof prediction.baselineEngagementRate,'number');assert(prediction.limitations.includes('Not a probability'));
const insufficient=Engine.predictOutcome({posts:[],performanceMetrics:[]},{platform:'instagram',content:'AI creator content'});assert.strictEqual(insufficient.status,'insufficient_evidence');
const invalid=Engine.validate({postId:'p1',platform:'youtube',date:'2026-12-17',videoDurationSeconds:-2});assert.strictEqual(invalid.ok,false);
const invalidRate=Engine.validate({postId:'p1',platform:'youtube',date:'2026-12-17',completionRate:120});assert.strictEqual(invalidRate.ok,false);
console.log('Retention intelligence checks passed.');
