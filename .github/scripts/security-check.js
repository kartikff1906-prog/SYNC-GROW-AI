const fs = require('fs');
const assert = require('assert');
const main = fs.readFileSync('src/main.js', 'utf8');
const preload = fs.readFileSync('src/preload.js', 'utf8');
assert(main.includes('function secureHandle(channel, handler)'), 'All IPC must use the trusted-renderer wrapper');
assert(!/ipcMain\.handle\(/g.test(main.replace('ipcMain.handle(channel, (event, ...args) => {', '')),
  'No IPC handler may bypass secureHandle');
assert(main.includes("frameUrl.startsWith('file://')"), 'IPC sender origin must be constrained to local file renderer');
assert(main.includes("'.bak1'") && main.includes("'.bak2'") && main.includes("'.bak3'"), 'Three rotating workspace backups must be maintained');
assert(main.includes('fs.fsyncSync(fd)'), 'Workspace writes must be flushed before replacement');
assert(main.includes('50 * 1024 * 1024'), 'Workspace size limit must be enforced');
assert(main.includes('2 * 1024 * 1024 * 1024'), 'Media file size limit must be enforced');
assert(main.includes('Only generated SYNC GROW AI media can be revealed'), 'Reveal path must be restricted to generated output directory');
assert(main.includes('safeStorage.encryptString') && main.includes('{ mode: 0o600 }'), 'Secrets must remain OS-encrypted and files owner-only');
assert(preload.includes('contextBridge.exposeInMainWorld') && !preload.includes("exposeInMainWorld('ipcRenderer'") && !preload.includes("exposeInMainWorld('require'"), 'Preload must expose only the named application bridge, not raw Node or IPC globals');
console.log('Foundation hardening security checks passed.');
