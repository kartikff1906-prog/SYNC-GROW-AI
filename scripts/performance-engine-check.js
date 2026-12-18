'use strict';
const assert=require('assert');const Engine=require('../src/performance-engine');
const db={posts:[{id:'p1',title:'AI tutorial'}]};Engine.ensure(db);assert.deepStrictEqual(db.performanceMetrics,[]);
const valid=Engine.validate({postId:'p1',platform:'instagram',date:'2026-12-17',reach:1000,views:1500,likes:80,comments:10,shares:20,saves:30,followersGained:5,avgWatchSeconds:12});assert.strictEqual(valid.ok,true);db.performanceMetrics.push(valid.record);
const summary=Engine.summarize(db);assert.strictEqual(summary.records,1);assert.strictEqual(summary.interactions,140);assert.strictEqual(summary.engagementRate,14);assert.strictEqual(summary.topPosts[0].title,'AI tutorial');
assert.strictEqual(Engine.validate({postId:'p1',platform:'myspace',date:'2026-12-17'}).ok,false);assert.strictEqual(Engine.validate({postId:'p1',platform:'instagram',date:'bad'}).ok,false);assert.strictEqual(Engine.validate({postId:'p1',platform:'instagram',date:'2026-12-17',reach:-1}).ok,false);assert.strictEqual(Engine.validate({postId:'p1',platform:'instagram',date:'2026-12-17',reach:1,likes:1000}).ok,false);
console.log('Performance intelligence checks passed.');
