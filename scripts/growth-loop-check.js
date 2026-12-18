'use strict';
const assert=require('assert');const E=require('../src/omega-growth-loop');
const db={omega:{}};let r=E.create(db,{topic:'Useful creator education'});assert.equal(r.currentStage,'research');
assert.throws(()=>E.updateStage(db,{id:r.id}),/note/);
for(const [stage,note] of [['research','Sources reviewed'],['strategy','Objective and audience defined'],['creation','Draft package prepared'],['qa','Claims checked; open questions listed']]){r=E.updateStage(db,{id:r.id,note});}
assert.equal(r.currentStage,'approval');assert.throws(()=>E.updateStage(db,{id:r.id,note:'approve'}),/approval/);
r=E.updateStage(db,{id:r.id,approved:true});assert.equal(r.currentStage,'publish_ready');
r=E.updateStage(db,{id:r.id,approved:true});assert.equal(r.currentStage,'analytics');assert.equal(r.publishing.automatic,false);assert.equal(r.publishing.externalActionPerformed,false);
r=E.updateStage(db,{id:r.id,note:'Metrics manually reviewed'});r=E.updateStage(db,{id:r.id,note:'Learning recorded'});assert.equal(r.status,'completed');assert.equal(E.list(db).length,1);console.log('Growth loop checks passed');
