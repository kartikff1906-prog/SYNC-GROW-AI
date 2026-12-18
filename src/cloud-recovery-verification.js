'use strict';
const path = require('path');
const PROVIDERS = Object.freeze(['google_drive', 'dropbox', 'onedrive']);
const MAX_AGE_MS = 20 * 60 * 1000;
function validateSource(provider, backupId) {
  if (!PROVIDERS.includes(provider)) throw new Error('Unsupported cloud restore provider.');
  if (!/^[a-zA-Z0-9_-]{1,160}$/.test(String(backupId || ''))) throw new Error('Invalid cloud backup ID.');
  return { provider, backupId };
}
function createVerificationRecord({ provider, backupId, stagingPath, verification, now = Date.now() }) {
  validateSource(provider, backupId);
  if (!verification?.ok || !verification.manifest || verification.manifest.id !== backupId) throw new Error('Cloud backup has not passed full workspace integrity verification.');
  if (!stagingPath || !path.isAbsolute(stagingPath)) throw new Error('Verified staging path must be absolute.');
  return { provider, backupId, stagingPath, verifiedAt: new Date(now).toISOString(), expiresAt: new Date(now + MAX_AGE_MS).toISOString(), fileCount: verification.manifest.files.length, totalBytes: verification.manifest.files.reduce((n, x) => n + (Number(x.size) || 0), 0), hashes: verification.manifest.files.map(x => ({ name: x.name, size: x.size, sha256: x.sha256 })) };
}
function isFresh(record, { provider, backupId, now = Date.now() } = {}) {
  if (!record || record.provider !== provider || record.backupId !== backupId || !record.stagingPath) return false;
  const expires = Date.parse(record.expiresAt);
  return Number.isFinite(expires) && now <= expires && now >= Date.parse(record.verifiedAt);
}
function safeStagingPath(stagingPath, stagingRoot) {
  const root = path.resolve(stagingRoot), candidate = path.resolve(stagingPath);
  return candidate.startsWith(root + path.sep) && candidate !== root;
}
module.exports = { PROVIDERS, MAX_AGE_MS, validateSource, createVerificationRecord, isFresh, safeStagingPath };
