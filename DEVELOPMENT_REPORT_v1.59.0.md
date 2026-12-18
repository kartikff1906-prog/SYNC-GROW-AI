# SYNC GROW AI v1.59.0 — Development Report

## Milestone
Recovery Store Reliability & No-Silent-Data-Loss.

## Implemented
- Added stale lock owner inspection to the local recovery transaction persistence adapter.
- Dead-process locks are eligible for recovery only after a safety age threshold; live or recently-created/malformed locks remain protected.
- Removed silent oldest-record eviction at the 500 transaction limit.
- New transaction creation at capacity now fails explicitly with `store-capacity-reached` and leaves existing records unchanged.
- Existing transaction updates remain permitted at capacity.
- Added tests for stale lock recovery, live/unknown lock contention, and full-store preservation.

## Safety boundaries
- No restore/import/prune/delete/rollback operation is executed.
- Stale-lock recovery applies only to the local metadata store lock, not user data.
- Lock recovery is best-effort local filesystem coordination; network filesystems and unusual process/container semantics may differ.
- The transaction journal digest remains FNV-1a tamper-evidence, not cryptographic signing.

## Verification
- `npm run check` includes the new persistence regression cases.
- Electron GUI acceptance, Windows installer build, and physical Windows runtime validation are not claimed.
