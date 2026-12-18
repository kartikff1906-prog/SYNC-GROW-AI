const assert=require('assert'); const E=require('../src/agent-task-scheduler');
const db={}; const now=new Date('2026-12-17T10:00:00Z');
assert.equal(E.create(db,{agentId:'unknown',title:'x',task:'y',dueAt:'2026-12-18T10:00:00Z'},now).ok,false);
const made=E.create(db,{agentId:'research',title:'Weekly topic research',task:'Review public creator-tech trends; separate facts from hypotheses.',dueAt:'2026-12-17T10:01:00Z',cadence:'weekly'},now); assert(made.ok);
assert.equal(E.queueDue(db,now).length,0); const jobs=E.queueDue(db,new Date('2026-12-17T10:02:00Z')); assert.equal(jobs.length,1); assert.equal(jobs[0].status,'pending_approval');
assert.equal(E.queueDue(db,new Date('2026-12-17T10:03:00Z')).length,0,'same due timestamp must not duplicate');
assert.equal(E.start(db,jobs[0].id).ok,false,'must not run before approval'); assert(E.approve(db,jobs[0].id,true).ok); assert(E.start(db,jobs[0].id).ok); assert(E.finish(db,jobs[0].id,{ok:true,text:'Three research leads; two need verification.'}).ok);
assert.equal(E.list(db).summary.completed,1);
const overdueDb={}; const recurring=E.create(overdueDb,{agentId:'analyst',title:'Old monthly review',task:'Review prior analytics.',dueAt:'2026-01-01T00:00:00Z',cadence:'monthly'},new Date('2025-12-31T00:00:00Z')); assert(recurring.ok); E.queueDue(overdueDb,new Date('2026-12-17T00:00:00Z')); assert(new Date(overdueDb.agentTaskScheduler.schedules[0].nextDueAt)>new Date('2026-12-17T00:00:00Z'),'missed recurring periods should be skipped forward'); console.log('Agent task scheduler checks passed');
