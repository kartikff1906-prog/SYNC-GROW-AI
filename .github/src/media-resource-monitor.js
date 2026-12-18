'use strict';
const os = require('os');
const fs = require('fs');
const path = require('path');
function bytes(value) { return Number.isFinite(value) && value >= 0 ? Math.round(value) : null; }
function percent(used, total) { return Number.isFinite(used) && Number.isFinite(total) && total > 0 ? Math.round(used / total * 100) : null; }
function snapshot({ queue = [], workspacePath = '', memory = process.memoryUsage(), cpuLoad = os.loadavg(), totalMemory = os.totalmem(), freeMemory = os.freemem(), platform = process.platform, now = new Date().toISOString(), diskInfo } = {}) {
  const rss = bytes(memory.rss), heapUsed = bytes(memory.heapUsed), heapTotal = bytes(memory.heapTotal);
  let disk = diskInfo || null;
  if (!disk && workspacePath && typeof fs.statfsSync === 'function') {
    try { const s = fs.statfsSync(path.resolve(workspacePath)); const block = Number(s.bsize); const total = Number(s.blocks) * block; const free = Number(s.bavail) * block; disk = { totalBytes: bytes(total), freeBytes: bytes(free), usedBytes: bytes(total - free) }; } catch (_) { disk = null; }
  }
  const counts = { queued: 0, running: 0, paused: 0, failed: 0, completed: 0, other: 0 };
  for (const job of Array.isArray(queue) ? queue : []) { const status = String(job.status || 'other'); if (status === 'queued') counts.queued++; else if (['running','pause_requested','cancel_requested'].includes(status)) counts.running++; else if (status === 'paused') counts.paused++; else if (status === 'failed') counts.failed++; else if (['completed','completed_with_errors'].includes(status)) counts.completed++; else counts.other++; }
  const memoryPercent = percent(totalMemory - freeMemory, totalMemory);
  const warnings = [];
  if (memoryPercent !== null && memoryPercent >= 90) warnings.push({ code: 'SYSTEM_MEMORY_HIGH', severity: 'warning', message: 'System memory usage is at or above 90%.' });
  if (disk?.freeBytes !== null && disk?.freeBytes !== undefined && disk.freeBytes < 1024 ** 3) warnings.push({ code: 'DISK_SPACE_LOW', severity: 'warning', message: 'Workspace volume has less than 1 GB free.' });
  if (counts.failed) warnings.push({ code: 'EXPORT_FAILURES', severity: 'warning', message: `${counts.failed} export job(s) have failed.` });
  if (counts.running > 1) warnings.push({ code: 'MULTIPLE_EXPORTS', severity: 'info', message: 'More than one export job is marked active; review workload before starting more.' });
  const recentFailures = (Array.isArray(queue) ? queue : []).filter(j => j.status === 'failed' || j.status === 'completed_with_errors').slice(0, 5).map(j => ({ id: String(j.id || ''), status: String(j.status), updatedAt: j.updatedAt || null, error: String(j.error || j.failureReason || 'See job result details.').slice(0, 240), failedProfiles: (j.results || []).filter(r => !r.ok).slice(0, 8).map(r => ({ profileId: String(r.profileId || ''), error: String(r.error || 'Export failed.').slice(0, 180) })) }));
  return { ok: true, capturedAt: now, platform, cpu: { logicalCores: os.cpus().length, loadAverage: Array.isArray(cpuLoad) ? cpuLoad.slice(0, 3).map(x => Number(x.toFixed(2))) : [] }, memory: { systemTotalBytes: bytes(totalMemory), systemFreeBytes: bytes(freeMemory), systemUsedPercent: memoryPercent, processRssBytes: rss, processHeapUsedBytes: heapUsed, processHeapTotalBytes: heapTotal, processHeapPercent: percent(heapUsed, heapTotal) }, disk: disk ? { ...disk, usedPercent: percent(disk.usedBytes, disk.totalBytes) } : null, exports: counts, concurrencyLimit: 1, warnings, recentFailures, diagnostics: { diskUsageAvailable: !!disk, liveFfmpegByteProgress: false, automaticResourceThrottling: false } };
}
module.exports = { snapshot, percent };
