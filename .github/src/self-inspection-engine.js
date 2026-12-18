'use strict';
const fs = require('fs');
const path = require('path');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { if (!['node_modules', '.git', 'release', 'dist'].includes(ent.name)) walk(full, out); }
    else if (/\.(js|html|json)$/.test(ent.name)) out.push(full);
  }
  return out;
}
function inspect({ root }) {
  const src = path.join(root, 'src');
  const files = walk(src);
  const read = rel => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return ''; } };
  const main = read('src/main.js'), preload = read('src/preload.js'), renderer = read('src/renderer.js'), index = read('src/index.html');
  const handlers = [...main.matchAll(/secureHandle\(['"]([^'"]+)['"]/g)].map(m => m[1]);
  const invokes = [...preload.matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)].map(m => m[1]);
  const issues = [];
  const unique = a => [...new Set(a)];
  for (const channel of unique(invokes)) if (!handlers.includes(channel)) issues.push({ id:`ipc:${channel}`, severity:'warning', title:`Preload channel has no matching secure handler: ${channel}`, detail:'Static name comparison only; verify dynamic registrations and intentional aliases manually.', recommendation:'Review the channel contract before changing either side.' });
  for (const channel of unique(handlers)) if (!invokes.includes(channel)) issues.push({ id:`api:${channel}`, severity:'info', title:`Main-process handler has no direct preload invoke: ${channel}`, detail:'May be intentionally internal or invoked through another abstraction.', recommendation:'Confirm whether the handler is intentionally private.' });
  if (!index.includes('data-page="engineering"') || !renderer.includes("engineering:pageEngineering")) issues.push({ id:'ui:engineering-route', severity:'warning', title:'Engineering page navigation wiring may be incomplete', detail:'Expected navigation and renderer page mapping were not both found.', recommendation:'Review the engineering route before changing navigation.' });
  const missing = ['src/main.js','src/preload.js','src/renderer.js','src/index.html'].filter(f => !fs.existsSync(path.join(root,f)));
  for (const f of missing) issues.push({ id:`file:${f}`, severity:'error', title:`Expected application file missing: ${f}`, detail:'Required core file was not found.', recommendation:'Restore from a verified project backup before continuing.' });
  const manifest = JSON.parse(read('package.json') || '{}');
  const inventory = files.map(f => path.relative(root,f).replace(/\\/g,'/')).sort();
  const counts = { files: inventory.length, handlers: unique(handlers).length, preloadInvokes: unique(invokes).length, dependencies: Object.keys({...manifest.dependencies,...manifest.devDependencies}).length };
  const severity = { error: issues.filter(x=>x.severity==='error').length, warning: issues.filter(x=>x.severity==='warning').length, info: issues.filter(x=>x.severity==='info').length };
  return { id:`audit-${Date.now()}`, createdAt:new Date().toISOString(), mode:'read-only-static-inspection', score:Math.max(0,100-severity.error*30-severity.warning*10), counts, severity, inventory, issues, limitations:['Static inspection only; does not execute the application or prove runtime correctness.','IPC comparisons can report intentional internal handlers or dynamic routing as informational findings.','No source files, dependencies, settings, credentials or user data were modified.'], changePolicy:'No automatic code edits. A separate reviewed patch plan and explicit owner approval are required for changes.' };
}
function buildPatchPlan(report) {
  return { id:`plan-${Date.now()}`, createdAt:new Date().toISOString(), sourceAuditId:report.id, status:'Draft · approval required', steps:report.issues.filter(x=>x.severity!=='info').map(x=>({ issueId:x.id, action:x.recommendation, status:'Not started' })), note:'Planning only. No files changed and no commands executed.' };
}
module.exports = { inspect, buildPatchPlan };
