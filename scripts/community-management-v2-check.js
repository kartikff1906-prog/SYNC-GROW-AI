'use strict';
const assert=require('node:assert/strict');
const E=require('../src/community-engine');
const db={};
const posts=E.enrich([{id:'p1',comments:[
 {id:'c1',review:{risk:'high',intent:'criticism',sentiment:'negative',needsHuman:true}},
 {id:'c2',review:{risk:'low',intent:'question',sentiment:'neutral',needsHuman:false}},
 {id:'c3',review:{risk:'low',intent:'spam',sentiment:'neutral',needsHuman:true}}
]}]);
assert.equal(posts[0].comments[0].community.priority,'urgent');
assert.equal(posts[0].comments[0].community.requiresHuman,true);
assert.equal(posts[0].comments[1].community.priority,'priority');
assert.equal(posts[0].comments[2].community.queueStatus,'needs_review');
const review=E.recordReview(db,posts);assert.equal(review.comments,3);assert.equal(review.urgent,1);assert.equal(review.needsReview,2);
assert.equal(E.saveDraft(db,{commentId:'c2',message:'Thanks for asking!'}).ok,true);
assert.equal(E.saveDraft(db,{commentId:'c2',message:'Updated answer'}).item.message,'Updated answer');
assert.equal(E.saveDraft(db,{commentId:'c2',message:'x'.repeat(1001)}).ok,false);
assert.equal(E.summary(db).pending,1);
E.markSent(db,'c2','provider-1');assert.equal(E.summary(db).sent,1);assert.equal(E.summary(db).pending,0);
console.log('Community management v2 checks passed.');
