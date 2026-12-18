const assert = require('assert');
const Engine = require('../src/self-inspection-engine');
const report = Engine.inspect({ root: process.cwd() });
assert(report.mode === 'read-only-static-inspection');
assert(report.counts.files > 0 && report.counts.handlers > 0);
assert(Array.isArray(report.issues) && report.limitations.length >= 2);
const plan = Engine.buildPatchPlan(report);
assert(plan.status.includes('approval') && plan.steps.every(x => x.status === 'Not started'));
console.log('Self-inspection checks passed.');
