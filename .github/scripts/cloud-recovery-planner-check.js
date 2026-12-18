'use strict';
const assert=require('assert');const P=require('../src/cloud-recovery-planner');
const probes={google_drive:{connected:true,reachable:true,backups:[{id:'b1',totalBytes:100}]},dropbox:{connected:true,reachable:true,backups:[]},onedrive:{connected:true,reachable:false,backups:[]}};
const ranked=P.rankRestoreSources(probes,'b1');assert.equal(ranked[0].provider,'google_drive');assert.equal(ranked[0].available,true);
const plan=P.buildPlan({backupId:'b1',probes,preferredTargets:['google_drive','dropbox','onedrive'],localBackupAvailable:true,now:1000});assert.deepEqual(plan.actions.map(x=>x.provider),['dropbox']);assert.equal(plan.providerAssessment[0].action,'already_replicated');assert.equal(plan.providerAssessment[2].action,'wait_for_provider');assert.equal(plan.restoreSource.provider,'google_drive');
const sim=P.simulate(plan);assert.equal(sim.sideEffects,false);assert.deepEqual(sim.wouldUpload,['dropbox']);assert.equal(sim.requiresApproval,true);
const blocked=P.buildPlan({backupId:'b1',probes,preferredTargets:['dropbox'],localBackupAvailable:false,now:1000});assert.equal(blocked.actions.length,0);assert(blocked.warnings.length);
console.log('Cloud recovery planner checks passed.');
