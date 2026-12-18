const assert=require('assert');
const E=require('../src/research-content-pipeline');
const db={};
const created=E.create(db,{topic:'AI tools for beginner creators',platform:'Instagram Reel',language:'Hinglish',research:'Official docs URL: https://example.com'});
assert(created.ok);assert.equal(created.item.stages.length,6);
assert.equal(E.start(db,created.item.id).ok,true);
assert.equal(E.stage(db,created.item.id,'research','Research synthesis with unknowns.').ok,true);
assert.equal(E.stage(db,created.item.id,'audience','Audience wants practical tutorials.').ok,true);
assert.equal(E.finish(db,created.item.id,{ok:true,packageId:'pkg-1'}).ok,true);
const listed=E.list(db);assert.equal(listed.summary.awaitingReview,1);assert.equal(listed.items[0].approvalRequired,true);assert.equal(listed.items[0].externalActionsPerformed,false);
assert.equal(E.create({},{}).ok,false);
console.log('Research-to-content pipeline checks passed.');

const evidenceDb={researchEvidence:{items:[{id:'s1',title:'AI tools for creators',url:'https://example.com/a',source:'Example',snippet:'AI video tools',verificationStatus:'unverified'}]}};
const matched=E.selectEvidence(evidenceDb,'AI creator tools');assert.equal(matched.length,1);assert.equal(matched[0].verificationStatus,'unverified');assert.ok(E.evidenceContext(matched).includes('SOURCE 1'));assert.equal(E.selectEvidence(evidenceDb,'mining safety').length,0);
