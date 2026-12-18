'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Store = require('../src/audio-preset-recovery-persistence');
const Tx = require('../src/audio-preset-recovery-transaction');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-grow-recovery-store-'));
  const file = path.join(dir, 'transactions.json');
  try {
    let loaded = await Store.load(file);
    assert.strictEqual(loaded.ok, true);
    assert.strictEqual(loaded.created, true);
    const created = Tx.create({ planId: 'plan-1', presetId: 'preset-1', action: 'restore-snapshot' });
    assert.strictEqual(created.ok, true);
    let saved = await Store.saveTransaction(file, created.transaction);
    assert.strictEqual(saved.ok, true);
    loaded = await Store.load(file);
    assert.strictEqual(loaded.ok, true);
    assert.strictEqual(loaded.store.transactions.length, 1);
    assert.strictEqual(loaded.store.transactions[0].id, created.transaction.id);

    const updated = Tx.append(created.transaction, { type: 'blocked', detail: 'test event' });
    assert.strictEqual(updated.ok, true);
    saved = await Store.saveTransaction(file, updated.transaction);
    assert.strictEqual(saved.ok, true);
    loaded = await Store.load(file);
    assert.strictEqual(loaded.store.transactions[0].events.length, 2);

    const tampered = JSON.parse(fs.readFileSync(file, 'utf8'));
    tampered.transactions[0].events[0].detail = 'tampered';
    fs.writeFileSync(file, JSON.stringify(tampered));
    loaded = await Store.load(file);
    assert.strictEqual(loaded.ok, false);
    assert.strictEqual(loaded.reason, 'transaction-integrity-failed');
    assert.ok(loaded.quarantine && loaded.quarantine.ok);
    assert.ok(fs.existsSync(loaded.quarantine.path));
    assert.strictEqual(fs.existsSync(file), false);

    const locked = path.join(dir, 'locked.json');
    fs.writeFileSync(`${locked}.lock`, 'held');
    const lockResult = await Store.saveTransaction(locked, created.transaction);
    assert.strictEqual(lockResult.ok, false);
    assert.strictEqual(lockResult.reason, 'store-locked');


    const stale = path.join(dir, 'stale-lock.json');
    fs.writeFileSync(`${stale}.lock`, JSON.stringify({ pid: 2147483647, at: '2000-01-01T00:00:00.000Z' }));
    const old = new Date(Date.now() - 120000);
    fs.utimesSync(`${stale}.lock`, old, old);
    const staleRecovered = await Store.saveTransaction(stale, created.transaction);
    assert.strictEqual(staleRecovered.ok, true, 'dead stale lock should be recovered safely');
    assert.strictEqual(fs.existsSync(`${stale}.lock`), false);

    const full = path.join(dir, 'full.json');
    const fullStore = Store.emptyStore();
    fullStore.transactions = Array.from({ length: Store.MAX_TRANSACTIONS }, (_, index) =>
      Tx.create({ id: `full-${index}`, planId: `plan-${index}`, presetId: `preset-${index}`, action: 'restore-snapshot' }).transaction
    );
    fs.writeFileSync(full, JSON.stringify(fullStore));
    const capacity = await Store.saveTransaction(full, Tx.create({ id: 'overflow', planId: 'overflow', presetId: 'overflow', action: 'restore-snapshot' }).transaction);
    assert.strictEqual(capacity.ok, false);
    assert.strictEqual(capacity.reason, 'store-capacity-reached');
    assert.strictEqual(JSON.parse(fs.readFileSync(full, 'utf8')).transactions.length, Store.MAX_TRANSACTIONS, 'capacity rejection must preserve all existing records');

    const invalid = { ...created.transaction, id: 'bad', events: [{ type: 'x', hash: 'bad' }] };
    assert.strictEqual(Store.validateStore({ format: Store.FORMAT, version: Store.VERSION, transactions: [invalid] }).ok, false);
    console.log('Recovery persistence checks passed.');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
