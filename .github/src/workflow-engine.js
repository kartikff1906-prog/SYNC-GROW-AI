// Dependency-free DAG orchestration for SYNC GROW AI.
// Persists checkpoints through the host application's workspace store; never performs public actions.
const crypto = require('crypto');

function validateGraph(nodes) {
  if (!Array.isArray(nodes) || nodes.length < 1 || nodes.length > 32) throw new Error('A workflow must contain 1–32 nodes.');
  const ids = new Set();
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !/^[a-z0-9_-]{1,48}$/i.test(node.id)) throw new Error('Invalid workflow node id.');
    if (ids.has(node.id)) throw new Error(`Duplicate workflow node: ${node.id}`);
    ids.add(node.id);
    if (typeof node.agentId !== 'string' || !node.agentId) throw new Error(`Missing agent for node ${node.id}.`);
    if (typeof node.task !== 'string' || !node.task.trim() || node.task.length > 6000) throw new Error(`Invalid task for node ${node.id}.`);
    if (node.dependsOn != null && (!Array.isArray(node.dependsOn) || node.dependsOn.length > 32)) throw new Error(`Invalid dependencies for node ${node.id}.`);
  }
  for (const node of nodes) for (const dep of node.dependsOn || []) if (!ids.has(dep) || dep === node.id) throw new Error(`Unknown or self dependency in ${node.id}: ${dep}`);
  const indegree = new Map(nodes.map(n => [n.id, (n.dependsOn || []).length]));
  const queue = nodes.filter(n => indegree.get(n.id) === 0).map(n => n.id);
  const ordered = [];
  while (queue.length) {
    const id = queue.shift(); ordered.push(id);
    for (const n of nodes) if ((n.dependsOn || []).includes(id)) { indegree.set(n.id, indegree.get(n.id) - 1); if (indegree.get(n.id) === 0) queue.push(n.id); }
  }
  if (ordered.length !== nodes.length) throw new Error('Workflow graph contains a dependency cycle.');
  return ordered;
}

function ensureWorkflowStore(db) {
  db.brain = db.brain || {};
  db.brain.workflows = Array.isArray(db.brain.workflows) ? db.brain.workflows : [];
  db.brain.taskMemory = Array.isArray(db.brain.taskMemory) ? db.brain.taskMemory : [];
  return db;
}

function createWorkflow(db, { name, nodes }) {
  ensureWorkflowStore(db);
  const order = validateGraph(nodes);
  const workflow = {
    id: crypto.randomUUID(), name: String(name || 'AI workflow').slice(0, 100),
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    status: 'queued', order,
    nodes: nodes.map(n => ({ id:n.id, agentId:n.agentId, task:n.task.trim(), dependsOn:[...(n.dependsOn || [])], status:'pending', attempts:0, output:null, error:null, startedAt:null, completedAt:null }))
  };
  db.brain.workflows.unshift(workflow);
  db.brain.workflows = db.brain.workflows.slice(0, 40);
  return workflow;
}

function workflowSummary(w) {
  return { id:w.id, name:w.name, status:w.status, createdAt:w.createdAt, updatedAt:w.updatedAt, nodes:w.nodes.map(n=>({id:n.id,agentId:n.agentId,status:n.status,attempts:n.attempts,error:n.error,completedAt:n.completedAt})) };
}

async function executeWorkflow(db, workflowId, { runAgent, checkpoint, onNodeSuccess, maxAttempts = 2, maxConcurrency = 3, shouldStop = () => false }) {
  ensureWorkflowStore(db);
  const workflow = db.brain.workflows.find(w => w.id === workflowId);
  if (!workflow) throw new Error('Workflow not found.');
  if (workflow.status === 'running') throw new Error('Workflow is already running.');
  // Resume retries only unfinished nodes; successful checkpoints remain immutable.
  for (const node of workflow.nodes) if (['failed','blocked','paused'].includes(node.status)) { node.status='pending'; node.error=null; }
  workflow.status = 'running'; workflow.updatedAt = new Date().toISOString();
  await checkpoint(db);
  const byId = new Map(workflow.nodes.map(n=>[n.id,n]));
  const concurrency = Math.max(1, Math.min(6, Number(maxConcurrency)||3));
  while (workflow.nodes.some(n => n.status === 'pending' || n.status === 'running')) {
    if (shouldStop()) {
      for (const n of workflow.nodes) if (n.status === 'pending') { n.status='paused'; n.error='Paused by Emergency Stop.'; }
      workflow.status='paused'; workflow.updatedAt=new Date().toISOString(); await checkpoint(db); return workflowSummary(workflow);
    }
    const ready = workflow.order.map(id=>byId.get(id)).filter(n=>n.status==='pending' && (n.dependsOn||[]).every(dep=>byId.get(dep).status==='succeeded')).slice(0,concurrency);
    const blocked = workflow.nodes.filter(n=>n.status==='pending' && (n.dependsOn||[]).some(dep=>['failed','blocked'].includes(byId.get(dep).status)));
    for (const n of blocked) { n.status='blocked'; n.error='A prerequisite node did not complete.'; }
    if (!ready.length) {
      if (workflow.nodes.some(n=>n.status==='failed'||n.status==='blocked')) break;
      if (workflow.nodes.some(n=>n.status==='paused')) { workflow.status='paused'; break; }
      break;
    }
    for (const node of ready) { node.status='running'; node.startedAt=new Date().toISOString(); node.error=null; }
    workflow.updatedAt=new Date().toISOString(); await checkpoint(db);
    await Promise.all(ready.map(async node => {
      const inputs=(node.dependsOn||[]).map(dep=>({nodeId:dep,output:byId.get(dep).output}));
      let lastError=null;
      for(let attempt=1;attempt<=maxAttempts;attempt++) {
        if (shouldStop()) { lastError='Paused by Emergency Stop.'; break; }
        node.attempts++; await checkpoint(db);
        try {
          const output=await runAgent({agentId:node.agentId,task:node.task,inputs,workflowId,nodeId:node.id,shouldStop});
          if (shouldStop()) { lastError='Paused by Emergency Stop.'; break; }
          node.output=String(output||'').slice(0,12000); node.status='succeeded'; node.completedAt=new Date().toISOString();
          if(onNodeSuccess) onNodeSuccess(db,node,node.output);
          db.brain.taskMemory.unshift({at:node.completedAt,workflowId,nodeId:node.id,agentId:node.agentId,summary:node.output.slice(0,900)});
          db.brain.taskMemory=db.brain.taskMemory.slice(0,150); lastError=null; break;
        } catch(error) { lastError=String(error?.message||error).slice(0,500); node.error=lastError; }
      }
      if(lastError) { node.status=shouldStop()?'paused':'failed'; node.error=lastError; }
    }));
    workflow.updatedAt=new Date().toISOString(); await checkpoint(db);
    if(workflow.nodes.some(n=>n.status==='failed')) break;
  }
  if (shouldStop() || workflow.nodes.some(n=>n.status==='paused')) workflow.status='paused';
  else workflow.status=workflow.nodes.every(n=>n.status==='succeeded')?'succeeded':'failed';
  workflow.updatedAt=new Date().toISOString(); await checkpoint(db);
  return workflowSummary(workflow);
}

module.exports = { validateGraph, ensureWorkflowStore, createWorkflow, executeWorkflow, workflowSummary };
