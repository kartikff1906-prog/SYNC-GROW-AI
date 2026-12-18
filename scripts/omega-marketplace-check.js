'use strict';
const assert=require('assert');const M=require('../src/omega-marketplace');
const db={omega:{}};assert.equal(M.list(db).catalog.length,5);assert.equal(M.discover(db,{query:'analytics'}).length,1);
const candidate=M.submit(db,{name:'Example Research Tool',category:'research',description:'Collects public topic research for editorial review.'});assert.equal(candidate.status,'pending_review');assert.throws(()=>M.attach(db,{toolId:candidate.id,workflowId:'wf-1'}),/Only reviewed/);
const reviewed=M.review(db,{id:candidate.id,decision:'approve_catalog',note:'Description reviewed; integration still requires engineering.'});assert.equal(reviewed.executionEnabled,false);assert.throws(()=>M.attach(db,{toolId:candidate.id,workflowId:'wf-1'}),/cannot be attached/);
const attached=M.attach(db,{toolId:'analytics.read',workflowId:'wf-1'});assert.equal(attached.executionEnabled,false);assert.equal(M.list(db).attachments.length,1);assert.throws(()=>M.review(db,{id:'analytics.read',decision:'reject',note:'Not appropriate'}),/cannot be changed/);console.log('OMEGA marketplace checks passed');
