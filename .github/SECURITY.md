# Security policy

- Never request or store Instagram passwords.
- Keep API tokens in Electron safeStorage; do not paste them into logs, screenshots or issue reports.
- Unknown external repositories and packages are discovery-only. Do not execute downloaded scripts or install dependencies without review.
- Keep Windows Defender and Windows updates enabled.
- Report security issues privately to the software maintainer rather than publishing credentials or exploit details.

## Foundation hardening (0.9.1)
- IPC handlers reject calls from non-local renderer frames; the renderer continues to use the existing narrow preload bridge.
- Workspace JSON writes are bounded, flushed before replacement, and keep up to three rotating backups. A corrupt workspace attempts backup recovery before safe fallback.
- Media inputs are restricted to supported video/audio extensions and a 2 GB maximum. The reveal action is limited to generated output files.
- Local secret blobs remain encrypted with Electron safeStorage and are written with owner-only file permissions where supported by the platform.

## Self-improvement engineering lab (0.18.0)
- System diagnostics read application metadata and workspace health; they do not inspect or display secret values.
- Dependency intelligence queries public npm package metadata only. It is not a vulnerability audit and does not install, update, remove or execute packages.
- Upgrade proposal approval means approval to prepare a separate implementation plan only. Production changes require a distinct explicit approval.
- GitHub discoveries remain metadata-only. Repositories, archives and install scripts are never executed by the learning lab.
- The local benchmark measures a bounded JSON serialization task and must not be interpreted as a general hardware or production performance score.

## Multi-agent operations (0.20.0)
Agent tasks are restricted to private reasoning, local memory, local analysis/rendering and authorized public-data review. Public publishing, public replies, account permission changes, dependency installation, production modifications and destructive actions require explicit owner approval. Emergency Stop pauses orchestration at safe checkpoints; it cannot recall requests already sent to external services.

## Social OAuth connectors (0.21.0)

YouTube and TikTok desktop authorization uses a loopback callback, one-time state validation and PKCE. Tokens are written to the encrypted Electron `safeStorage` vault; public renderer status never returns token values. Users must register the redirect URI/pattern and scopes with each provider and pass provider app review where applicable. A desktop application is not a confidential client: the TikTok client secret is supplied by the user and stored locally, so production deployment should move token exchange to a confidential broker. Instagram, Facebook Pages and LinkedIn are intentionally broker-required and are not enabled by this desktop-only OAuth implementation. Account linking does not grant publishing permission automatically.


## OMEGA X data boundaries
Audience segments are aggregate, user-supplied profiles. Do not enter names, contact details, sensitive traits or inferred private attributes. Creative simulation and attention scores are heuristics, not measured audience behavior. Experiment results are descriptive and do not imply statistical significance. OMEGA X reports do not enable public publishing or unattended production-code changes.


## Memory governance
Semantic memories remain in the local workspace database. Memory v2 migration is additive and preserves legacy records. Review/archive/supersede operations require explicit local IPC calls; expiry only excludes records from retrieval and does not delete them. Agent retrieval uses local keyword-vector matching, not an external embedding service.


## Operations governance
Autonomy levels do not grant silent permission for public actions. Publishing/scheduling and public replies require an explicit per-action approval flag, and these operations are denied while Emergency Stop is active. Approval records are governance/audit records; reviewing a request does not itself execute the external action. Rollback checkpoints restore only local operations policy metadata and cannot reverse a post, reply, or remote platform change.


### Scheduled agent tasks (v0.41.0)
- Due schedules create approval-queue entries only; no agent starts automatically.
- Execution is a separate user-initiated action after explicit approval.
- Emergency Stop is checked at approval and execution time.
- Scheduled task execution is restricted to private specialist analysis and does not expose publishing, scheduling, messaging, shell or code execution capabilities.
- Agent task history and outputs are stored in the local workspace database.
