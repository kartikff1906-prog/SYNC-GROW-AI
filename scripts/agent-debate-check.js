const assert=require('node:assert/strict');
const Engine=require('../src/agent-debate-engine');
(async()=>{
  assert.throws(()=>Engine.prepare({claim:''}),/Decision question/);
  const input=Engine.prepare({claim:'Should we test a new tutorial series?',evidence:[{detail:'Audience asked for beginner tutorials',quality:'user_supplied'}]});
  assert.equal(input.evidence.length,1);
  const calls=[];
  const result=await Engine.run({claim:'Should we test a new tutorial series?',evidence:[{detail:'Audience asked for beginner tutorials',quality:'user_supplied'}]},{runPerspective:async p=>{calls.push(p.agentId);return `Review by ${p.agentId}: bounded test recommended.`}});
  assert.deepEqual(calls,['analyst','factcheck','audience','analyst']);
  assert.equal(result.status,'completed');assert.equal(result.perspectives.length,3);assert.ok(result.synthesis.includes('Review by analyst'));
  assert.equal(result.audit.externalActionsTaken,false);assert.equal(result.audit.confidenceScore,null);
  let n=0;await assert.rejects(()=>Engine.run({claim:'stop test'},{runPerspective:async()=>{n++;return 'ok'},shouldStop:()=>n>0}),/Emergency Stop/);
  console.log('Agent debate engine checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
