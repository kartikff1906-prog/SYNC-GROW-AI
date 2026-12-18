'use strict';
const assert=require('assert');const E=require('../src/adaptive-learning-engine');
const db={posts:[],performanceMetrics:[]};
for(let i=0;i<4;i++){const id='p'+i;db.posts.push({id,title:`AI creator tutorial ${i}`,caption:'AI creator workflow tips',contentPackageId:'pkg'+i});db.performanceMetrics.push({postId:id,platform:'instagram',reach:1000,views:800,likes:40+i*5,comments:5,shares:4,saves:3,followersGained:2});}
const r=E.build(db);assert.equal(r.insights.length,1);assert.equal(r.insights[0].status,'pending_review');assert.equal(r.insights[0].sampleSize,4);E.ensure(db);db.adaptiveLearningInsights=r.insights;assert.equal(E.review(db,r.insights[0].id,'accepted').insight.status,'accepted');assert.equal(E.review(db,'missing','accepted').ok,false);assert.equal(E.build({posts:[],performanceMetrics:[]}).insights.length,0);console.log('Adaptive learning engine checks passed.');
