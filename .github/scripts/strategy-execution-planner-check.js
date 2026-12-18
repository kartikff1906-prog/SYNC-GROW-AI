'use strict';
const assert=require('assert');const E=require('../src/strategy-execution-planner');
const db={experimentStrategyLearnings:[{id:'l1',experimentId:'e1',platform:'instagram',status:'accepted',contentTokens:['curiosity','storytelling'],summary:'Human accepted'}]};
let r=E.create(db,{platform:'instagram'});assert(r.ok);assert.equal(r.plan.status,'draft_needs_approval');assert.equal(r.plan.ideas.length,3);assert.equal(r.plan.sourceExperimentId,'e1');
assert.equal(E.create(db,{platform:'youtube'}).ok,false);assert.equal(E.review(db,{id:r.plan.id,decision:'approved',note:'Looks good'}).plan.status,'approved_draft');assert.equal(E.list(db).plans.length,1);assert.equal(E.review(db,{id:r.plan.id,decision:'publish'}).ok,false);console.log('Strategy execution planner checks passed.');
