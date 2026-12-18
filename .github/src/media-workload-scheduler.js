'use strict';
const fs = require('fs');
const path = require('path');
const DEFAULTS = Object.freeze({ enabled: true, minimumFreeDiskBytes: 1024 ** 3, maximumSystemMemoryPercent: 90, maximumQueuedJobs: 10, requestedConcurrency: 1 });
function normalize(input = {}) {
  return {
    enabled: input.enabled !== false,
    minimumFreeDiskBytes: Math.max(256 * 1024 ** 2, Math.min(20 * 1024 ** 3, Number.isFinite(Number(input.minimumFreeDiskBytes)) ? Number(input.minimumFreeDiskBytes) : DEFAULTS.minimumFreeDiskBytes)),
    maximumSystemMemoryPercent: Math.max(70, Math.min(98, Number.isFinite(Number(input.maximumSystemMemoryPercent)) ? Number(input.maximumSystemMemoryPercent) : DEFAULTS.maximumSystemMemoryPercent)),
    maximumQueuedJobs: Math.max(1, Math.min(50, Math.floor(Number.isFinite(Number(input.maximumQueuedJobs)) ? Number(input.maximumQueuedJobs) : DEFAULTS.maximumQueuedJobs))),
    requestedConcurrency: 1
  };
}
function evaluate(snapshot, policyInput = DEFAULTS) {
  const policy = normalize(policyInput), warnings = [], blockers = [];
  const free = snapshot?.disk?.freeBytes;
  const memory = snapshot?.memory?.systemUsedPercent;
  const queued = Number(snapshot?.exports?.queued || 0);
  if (!policy.enabled) warnings.push({ code: 'SCHEDULER_DISABLED', message: 'Resource guard is disabled; review available disk and memory before exporting.' });
  else {
    if (Number.isFinite(free) && free < policy.minimumFreeDiskBytes) blockers.push({ code: 'DISK_BELOW_THRESHOLD', message: `Export blocked: free disk is below ${Math.round(policy.minimumFreeDiskBytes / 1024 ** 2)} MB.` });
    if (Number.isFinite(memory) && memory >= policy.maximumSystemMemoryPercent) blockers.push({ code: 'MEMORY_ABOVE_THRESHOLD', message: `Export blocked: system memory usage is ${memory}%, at or above the ${policy.maximumSystemMemoryPercent}% limit.` });
    if (!Number.isFinite(free)) warnings.push({ code: 'DISK_UNKNOWN', message: 'Disk availability could not be measured; resource guard cannot confirm free space.' });
    if (!Number.isFinite(memory)) warnings.push({ code: 'MEMORY_UNKNOWN', message: 'System memory usage could not be measured.' });
    if (queued >= policy.maximumQueuedJobs) blockers.push({ code: 'QUEUE_LIMIT', message: `Export blocked: queued job limit (${policy.maximumQueuedJobs}) reached.` });
  }
  const active = Number(snapshot?.exports?.running || 0);
  return { ok: blockers.length === 0, policy, blockers, warnings, activeJobs: active, queuedJobs: queued, effectiveConcurrency: 1, requestedConcurrency: 1, concurrencyNote: 'Exports remain sequential (one active batch) until parallel FFmpeg safety and resource benchmarks are validated.' };
}
function read(file) { try { return normalize(JSON.parse(fs.readFileSync(file, 'utf8'))); } catch { return normalize(DEFAULTS); } }
function write(file, input) { const value = normalize(input); fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = `${file}.tmp`; fs.writeFileSync(tmp, JSON.stringify(value, null, 2)); fs.renameSync(tmp, file); return value; }
module.exports = { DEFAULTS, normalize, evaluate, read, write };
