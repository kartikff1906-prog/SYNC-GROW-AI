const assert=require('assert');
const AgentBrain=require('../src/agent-brain');
const Memory=require('../src/memory-engine');
const Operations=require('../src/operations-engine');
const db={brain:{}};
AgentBrain.ensureBrain(db);
const contracts=AgentBrain.listContracts();
assert.strictEqual(contracts.length,17);
for(const c of contracts){
  assert(c.id&&c.role);
  assert(c.capabilities.includes('private_reasoning'));
  assert.strictEqual(c.timeoutMs,90000);
  assert(c.inputSchema.properties.task.maxLength===6000);
}
assert(AgentBrain.validateAgentTask('research','Find useful topics',db).ok);
assert(!AgentBrain.validateAgentTask('missing','task',db).ok);
assert(!AgentBrain.validateAgentTask('research','',db).ok);
Operations.ensure(db); Operations.setEmergencyStop(db,true,'test');
assert(!AgentBrain.validateAgentTask('research','task',db).ok);
const mem=Memory.addMemory(db,{text:'Verified audience retention insight',source:'analytics_export',confidence:0.95,relevance:0.9,expiresAt:'2099-01-01T00:00:00Z'});
assert.strictEqual(mem.source,'analytics_export');
assert.strictEqual(mem.confidence,0.95);
assert(Memory.searchMemory(db,'audience retention').some(x=>x.id===mem.id));
const expired=Memory.addMemory(db,{text:'Expired audience retention insight',expiresAt:'2000-01-01T00:00:00Z'});
assert(!Memory.searchMemory(db,'expired audience retention').some(x=>x.id===expired.id));
console.log('Agent contract and memory taxonomy checks passed.');
