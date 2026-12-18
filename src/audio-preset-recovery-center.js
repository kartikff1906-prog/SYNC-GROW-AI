(function(root){
'use strict';

const FINAL_STATES = new Set(['confirmed', 'cancelled']);
const INTERRUPTED_STATES = new Set(['draft', 'preflighted', 'checkpointed', 'blocked']);

function normalizeFilter(value) {
  return String(value || 'all').trim().toLowerCase();
}
function classifyTransaction(transaction) {
  if (!transaction || !transaction.state) return 'invalid';
  if (transaction.state === 'confirmed') return 'confirmed-not-executed';
  if (transaction.state === 'cancelled') return 'cancelled';
  if (transaction.state === 'blocked') return 'blocked';
  if (INTERRUPTED_STATES.has(transaction.state)) return 'needs-review';
  return 'unknown';
}
function buildDashboard(transactions, filters = {}) {
  const rows = Array.isArray(transactions) ? transactions.slice(0, 500) : [];
  const query = String(filters.query || '').trim().toLowerCase();
  const state = normalizeFilter(filters.state);
  const mapped = rows.map(transaction => ({
    id: String(transaction.id || ''),
    planId: String(transaction.planId || ''),
    presetId: String(transaction.presetId || ''),
    revisionId: transaction.revisionId || null,
    action: String(transaction.action || 'unknown'),
    state: String(transaction.state || 'invalid'),
    classification: classifyTransaction(transaction),
    createdAt: transaction.createdAt || null,
    updatedAt: transaction.updatedAt || null,
    eventCount: Array.isArray(transaction.events) ? transaction.events.length : 0,
    executionPerformed: transaction.executionPerformed === true,
    integrity: root.AudioPresetRecoveryTransaction.verify(transaction)
  }));
  const filtered = mapped.filter(row => {
    const matchesQuery = !query || [row.id, row.planId, row.presetId, row.revisionId, row.action].join(' ').toLowerCase().includes(query);
    return matchesQuery && (state === 'all' || row.state.toLowerCase() === state || row.classification === state);
  });
  const counts = {
    total: mapped.length,
    needsReview: mapped.filter(row => row.classification === 'needs-review').length,
    blocked: mapped.filter(row => row.classification === 'blocked').length,
    confirmedNotExecuted: mapped.filter(row => row.classification === 'confirmed-not-executed').length,
    cancelled: mapped.filter(row => row.classification === 'cancelled').length,
    integrityFailures: mapped.filter(row => !row.integrity.ok).length
  };
  return { rows: filtered, totalFiltered: filtered.length, counts };
}
function buildExport(store) {
  const transactions = Array.isArray(store?.transactions) ? store.transactions.slice(0, 500) : [];
  const Transaction = root.AudioPresetRecoveryTransaction;
  const checks = transactions.map(transaction => ({ id: transaction.id, ...Transaction.verify(transaction) }));
  return {
    format: 'sync-grow-audio-recovery-center-export',
    version: 1,
    exportedAt: new Date().toISOString(),
    summary: { transactionCount: transactions.length, integrityFailures: checks.filter(check => !check.ok).length },
    integrity: checks,
    transactions,
    limitations: [
      'This export contains transaction metadata and audit events only.',
      'Confirmed transactions do not mean a restore or other recovery action was executed.',
      'The recovery execution adapter remains disabled.'
    ]
  };
}
const api = { FINAL_STATES: [...FINAL_STATES], classifyTransaction, buildDashboard, buildExport };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (root) root.AudioPresetRecoveryCenter = api;
})(typeof window !== 'undefined' ? window : globalThis);
