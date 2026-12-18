'use strict';
const assert = require('assert');
const Center = require('../src/audio-preset-recovery-center');
const Tx = require('../src/audio-preset-recovery-transaction');
const fs = require('fs');
const path = require('path');
const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
const preload = fs.readFileSync(path.join(__dirname, '../src/preload.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8');

const a = Tx.create({ id: 'tx-a', planId: 'plan-a', presetId: 'preset-a', action: 'restore-snapshot' }).transaction;
const b = Tx.create({ id: 'tx-b', planId: 'plan-b', presetId: 'preset-b', action: 'prune-snapshots' }).transaction;
const preflighted = Tx.recordPreflight(a, { planId: 'plan-a', ready: true, checks: [], status: 'ready' }).transaction;
const confirmed = Tx.recordConfirmation(
  Tx.recordCheckpoint(preflighted, { verified: true, reference: 'checkpoint-a' }).transaction,
  'CONFIRM RECOVERY'
).transaction;
const dashboard = Center.buildDashboard([a, b, confirmed]);
assert.strictEqual(dashboard.counts.total, 3);
assert.strictEqual(dashboard.counts.needsReview, 2);
assert.strictEqual(dashboard.counts.confirmedNotExecuted, 1);
assert.strictEqual(dashboard.rows.find(row => row.id === 'tx-a').integrity.ok, true);
assert.strictEqual(Center.buildDashboard([a, b], { query: 'preset-b' }).rows.length, 1);
assert.strictEqual(Center.buildDashboard([a, b], { state: 'draft' }).rows.length, 2);
assert.strictEqual(Center.classifyTransaction(confirmed), 'confirmed-not-executed');
const exported = Center.buildExport({ transactions: [a, confirmed] });
assert.strictEqual(exported.format, 'sync-grow-audio-recovery-center-export');
assert.strictEqual(exported.summary.transactionCount, 2);
assert.strictEqual(exported.summary.integrityFailures, 0);
assert.ok(exported.limitations.some(line => line.includes('execution adapter remains disabled')));
const tampered = { ...a, events: [{ ...a.events[0], detail: 'tampered' }] };
assert.strictEqual(Center.buildDashboard([tampered]).counts.integrityFailures, 1);
assert.ok(renderer.includes('data-recovery-transactions'));
assert.ok(renderer.includes('data-recovery-export'));
assert.ok(renderer.includes('saveAudioPresetRecoveryTransaction'));
assert.ok(preload.includes('loadAudioPresetRecoveryTransactions'));
assert.ok(html.includes('audio-preset-recovery-center.js'));
console.log('Recovery transaction center and renderer integration checks passed.');
