'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Transaction = require('./audio-preset-recovery-transaction');

const FORMAT = 'sync-grow-audio-recovery-store';
const VERSION = 1;
const MAX_TRANSACTIONS = 500;

function emptyStore() {
  return { format: FORMAT, version: VERSION, updatedAt: new Date().toISOString(), transactions: [] };
}
function validateStore(value) {
  if (!value || value.format !== FORMAT || value.version !== VERSION || !Array.isArray(value.transactions)) {
    return { ok: false, reason: 'store-schema-invalid' };
  }
  if (value.transactions.length > MAX_TRANSACTIONS) return { ok: false, reason: 'store-limit-exceeded' };
  const ids = new Set();
  for (const tx of value.transactions) {
    if (!tx || !tx.id || ids.has(tx.id)) return { ok: false, reason: 'duplicate-or-missing-transaction-id' };
    ids.add(tx.id);
    const checked = Transaction.parse(tx);
    if (!checked.ok) return { ok: false, reason: 'transaction-integrity-failed', transactionId: tx.id };
  }
  return { ok: true };
}
async function syncDirectory(dir) {
  let handle;
  try { handle = await fs.promises.open(dir, 'r'); await handle.sync(); }
  catch (_) { /* Directory fsync is not supported on every platform. */ }
  finally { if (handle) await handle.close().catch(() => {}); }
}
async function atomicWrite(filePath, content) {
  const dir = path.dirname(filePath);
  await fs.promises.mkdir(dir, { recursive: true });
  const temp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  let handle;
  try {
    handle = await fs.promises.open(temp, 'wx', 0o600);
    await handle.writeFile(content, 'utf8');
    await handle.sync();
    await handle.close(); handle = null;
    await fs.promises.rename(temp, filePath);
    await syncDirectory(dir);
    return { ok: true };
  } catch (error) {
    if (handle) await handle.close().catch(() => {});
    await fs.promises.unlink(temp).catch(() => {});
    return { ok: false, reason: 'atomic-write-failed', message: String(error.message || error).slice(0, 240) };
  }
}
async function lockOwnerIsAlive(lockPath) {
  try {
    const raw = await fs.promises.readFile(lockPath, 'utf8');
    const owner = JSON.parse(raw);
    const pid = Number(owner.pid);
    if (!Number.isInteger(pid) || pid <= 0) {
      const stat = await fs.promises.stat(lockPath);
      return Date.now() - stat.mtimeMs < 60000;
    }
    try { process.kill(pid, 0); return true; }
    catch (error) { return error.code !== 'ESRCH'; }
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    try {
      const stat = await fs.promises.stat(lockPath);
      return Date.now() - stat.mtimeMs < 60000;
    } catch (_) { return false; }
  }
}
async function withLock(filePath, fn) {
  const lockPath = `${filePath}.lock`;
  let lock;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      lock = await fs.promises.open(lockPath, 'wx', 0o600);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') return { ok: false, reason: 'lock-acquire-failed', message: String(error.message || error).slice(0, 200) };
      if (attempt > 0 || await lockOwnerIsAlive(lockPath)) return { ok: false, reason: 'store-locked' };
      try { await fs.promises.unlink(lockPath); }
      catch (unlinkError) { return { ok: false, reason: 'store-locked', message: String(unlinkError.message || unlinkError).slice(0, 160) }; }
    }
  }
  if (!lock) return { ok: false, reason: 'store-locked' };
  try {
    await lock.writeFile(JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
    await lock.sync();
    return await fn();
  } finally {
    await lock.close().catch(() => {});
    await fs.promises.unlink(lockPath).catch(() => {});
  }
}
async function quarantine(filePath) {
  const target = `${filePath}.corrupt-${Date.now()}`;
  try { await fs.promises.rename(filePath, target); await syncDirectory(path.dirname(filePath)); return { ok: true, path: target }; }
  catch (error) { return { ok: false, reason: 'quarantine-failed', message: String(error.message || error).slice(0, 200) }; }
}
async function load(filePath) {
  try {
    const raw = await fs.promises.readFile(filePath, 'utf8');
    let store;
    try { store = JSON.parse(raw); } catch (_) {
      const q = await quarantine(filePath);
      return { ok: false, reason: 'store-json-invalid', quarantine: q };
    }
    const check = validateStore(store);
    if (!check.ok) {
      const q = await quarantine(filePath);
      return { ok: false, reason: check.reason, quarantine: q };
    }
    return { ok: true, store };
  } catch (error) {
    if (error.code === 'ENOENT') return { ok: true, store: emptyStore(), created: true };
    return { ok: false, reason: 'store-read-failed', message: String(error.message || error).slice(0, 200) };
  }
}
async function saveTransaction(filePath, transaction) {
  const parsed = Transaction.parse(transaction);
  if (!parsed.ok) return { ok: false, reason: 'transaction-integrity-failed' };
  return withLock(filePath, async () => {
    const loaded = await load(filePath);
    if (!loaded.ok) return { ok: false, reason: 'existing-store-invalid', detail: loaded.reason, quarantine: loaded.quarantine };
    const rows = loaded.store.transactions.slice();
    const index = rows.findIndex(row => row.id === transaction.id);
    if (index >= 0) rows[index] = transaction;
    else {
      if (rows.length >= MAX_TRANSACTIONS) return { ok: false, reason: 'store-capacity-reached', limit: MAX_TRANSACTIONS, message: 'No records were removed. Export or explicitly archive records before adding another transaction.' };
      rows.unshift(transaction);
    }
    const next = { format: FORMAT, version: VERSION, updatedAt: new Date().toISOString(), transactions: rows };
    const check = validateStore(next);
    if (!check.ok) return check;
    const written = await atomicWrite(filePath, JSON.stringify(next, null, 2));
    return written.ok ? { ok: true, store: next, transactionId: transaction.id } : written;
  });
}
async function removeInterruptedTempFiles(filePath, olderThanMs = 24 * 60 * 60 * 1000) {
  const dir = path.dirname(filePath), prefix = `.${path.basename(filePath)}.`;
  let names;
  try { names = await fs.promises.readdir(dir); } catch (error) { if (error.code === 'ENOENT') return { ok: true, removed: [] }; throw error; }
  const removed = [], cutoff = Date.now() - Math.max(60000, Number(olderThanMs) || 86400000);
  for (const name of names) {
    if (!name.startsWith(prefix) || !name.endsWith('.tmp')) continue;
    const candidate = path.join(dir, name);
    try { const stat = await fs.promises.stat(candidate); if (stat.mtimeMs < cutoff) { await fs.promises.unlink(candidate); removed.push(name); } } catch (_) {}
  }
  return { ok: true, removed };
}
module.exports = { FORMAT, VERSION, MAX_TRANSACTIONS, emptyStore, validateStore, atomicWrite, load, saveTransaction, quarantine, removeInterruptedTempFiles };
