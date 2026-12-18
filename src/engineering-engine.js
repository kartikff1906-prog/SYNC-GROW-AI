'use strict';
const fs = require('fs');
const path = require('path');

function collectHealth({ root, dataDir, appVersion, nodeVersion, platform, arch, dependencies = {} }) {
  const checks = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });
  let packageJson = {};
  try { packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); add('package', 'Package manifest', 'ok', `${packageJson.name || 'Application'} · ${packageJson.version || appVersion}`); }
  catch (e) { add('package', 'Package manifest', 'error', e.message); }
  const depCount = Object.keys({ ...(packageJson.dependencies || {}), ...(packageJson.devDependencies || {}) }).length;
  add('dependencies', 'Declared dependencies', depCount ? 'info' : 'warning', `${depCount} packages declared; no packages are installed or changed by this diagnostic.`);
  const missing = Object.keys({ ...(packageJson.dependencies || {}), ...(packageJson.devDependencies || {}) }).filter(name => !fs.existsSync(path.join(root, 'node_modules', name, 'package.json')));
  add('installed', 'Dependency installation', missing.length ? 'warning' : 'ok', missing.length ? `${missing.length} declared packages are not present in node_modules. Installer/runtime setup may still be required.` : 'All declared top-level packages are present.');
  try { const stat = fs.statSync(dataDir); add('data-dir', 'Workspace data directory', stat.isDirectory() ? 'ok' : 'error', stat.isDirectory() ? 'Workspace directory exists.' : 'Workspace data path is not a directory.'); }
  catch { add('data-dir', 'Workspace data directory', 'warning', 'Workspace data directory has not been created yet.'); }
  const workspace = path.join(dataDir, 'workspace.json');
  try { const raw = fs.readFileSync(workspace, 'utf8'); JSON.parse(raw); add('workspace', 'Workspace database', 'ok', `Valid JSON · ${(Buffer.byteLength(raw) / 1024).toFixed(1)} KB.`); }
  catch (e) { add('workspace', 'Workspace database', fs.existsSync(workspace) ? 'error' : 'info', fs.existsSync(workspace) ? `Workspace could not be parsed: ${e.message}` : 'Workspace will be created on first use.'); }
  const backups = ['.bak1', '.bak2', '.bak3'].filter(s => fs.existsSync(workspace + s));
  add('backups', 'Rotating backups', backups.length ? 'ok' : 'warning', `${backups.length}/3 backup snapshots found.`);
  add('runtime', 'Runtime environment', 'info', `Node ${nodeVersion} · ${platform} ${arch} · app ${appVersion}.`);
  add('secrets', 'Secret handling', 'info', 'Application stores configured API secrets through Electron safeStorage; this diagnostic never reads or displays secret values.');
  add('autoupdate', 'Automatic production changes', 'ok', 'Disabled. No dependency installation, code modification or architecture migration is performed by this lab.');
  const score = Math.max(0, Math.round(100 - checks.reduce((n, c) => n + (c.status === 'error' ? 25 : c.status === 'warning' ? 9 : 0), 0)));
  return { createdAt: new Date().toISOString(), score, checks, summary: { total: checks.length, errors: checks.filter(x => x.status === 'error').length, warnings: checks.filter(x => x.status === 'warning').length } };
}

function benchmark(iterations = 5000) {
  const n = Math.max(100, Math.min(20000, Number(iterations) || 5000));
  const start = process.hrtime.bigint();
  let checksum = 0;
  for (let i = 0; i < n; i++) checksum += JSON.parse(JSON.stringify({ id: i, title: `SYNC GROW ${i}`, metrics: [i, i * 2, i * 3] })).metrics[2];
  const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
  return { createdAt: new Date().toISOString(), iterations: n, elapsedMs: Number(elapsedMs.toFixed(2)), operationsPerSecond: Math.round(n / Math.max(elapsedMs / 1000, 0.0001)), checksum, note: 'Local JSON serialization micro-benchmark only; not a full application or hardware benchmark.' };
}

function evaluateDependency(name, current, metadata = {}) {
  const latest = metadata.version || '';
  const license = typeof metadata.license === 'string' ? metadata.license : metadata.license?.type || 'Unknown';
  const published = metadata.time?.[latest] || '';
  const ageDays = published ? Math.floor((Date.now() - new Date(published).getTime()) / 86400000) : null;
  const prerelease = /-(alpha|beta|rc|next)/i.test(latest);
  const reasons = [];
  if (!latest) reasons.push('Latest registry version unavailable.');
  if (license === 'Unknown') reasons.push('License metadata needs manual verification.');
  if (ageDays !== null && ageDays > 730) reasons.push('Latest version metadata is older than two years; verify maintenance activity.');
  if (prerelease) reasons.push('Latest version appears to be a prerelease.');
  return { id: `dep:${name}`, name, current, latest: latest || 'Unknown', license, latestPublishedAt: published || null, ageDays, status: reasons.length ? 'Needs review' : 'Candidate for review', reasons, approved: false, action: 'No package was installed or changed.' };
}
module.exports = { collectHealth, benchmark, evaluateDependency };
