# SYNC GROW AI / OMEGA — v0.99.0 Development Report

## Milestone
**Professional AI Video Director 2.0**

## Implemented
- Added a deterministic scene-by-scene edit-decision engine that combines the existing AI Vision sampled-frame results with local editing heuristics.
- Generates a reviewable proposal for shot framing, camera motion, transition choice, pacing flags, subject-box crop suggestions and scene B-roll brief references.
- Proposal creation is non-destructive. Project settings are not changed until the user explicitly selects **Approve & apply these edit decisions**.
- Approval applies confidence-gated smart crop, supported camera-motion presets and supported transitions.
- Existing scene captions and unrelated scene settings are preserved.
- Approved proposals are stored in project state and an audit entry is appended to project history.
- Added renderer controls, preload bridge methods, main-process IPC handlers and deterministic regression tests.

## Files changed
- `src/ai-director-edit-engine.js` — new proposal and approval engine.
- `src/main.js` — proposal creation and approval IPC handlers.
- `src/preload.js` — safe renderer bridge methods.
- `src/renderer.js` — proposal review and explicit approval UI.
- `scripts/ai-director-edit-engine-check.js` — new regression tests.
- `scripts/smoke-check.js` — version and integration wiring checks.
- `package.json` — version 0.99.0 and test command.
- `CHANGELOG.md` — v0.99.0 release notes.
- `DEVELOPMENT_REPORT_v0.99.0.md` — this report.

## Verification
- `npm run check` — PASS (complete project regression suite).
- `node --check src/main.js` — PASS.
- `node --check src/preload.js` — PASS.
- `node --check src/renderer.js` — PASS.
- `node --check src/ai-director-edit-engine.js` — PASS.
- `node scripts/ai-director-edit-engine-check.js` — PASS.
- Existing AI Vision, smart reframe and video production workflow checks — PASS.
- The new test covers proposal generation, confidence gating, rejection of unapproved proposals, explicit approval, preservation of existing captions, and project audit history.

## Important limitations
- This release does **not** implement continuous object/face tracking. It uses the existing AI Vision output, which analyzes one sampled frame per scene.
- Subject movement inside a scene may not be followed; crop suggestions can be inaccurate when the subject moves.
- Camera movement, shot framing, pacing and transition choices are local heuristic recommendations, not a generative AI edit judgment.
- B-roll is surfaced as a scene brief/reference; this milestone does not automatically download or replace footage.
- No new live OpenAI API request was performed as part of this milestone. The proposal workflow can be tested with deterministic supplied AI Vision results.
- No Windows packaged Electron installer or manual GUI acceptance test was run in this environment.

## User workflow
1. Generate a video project and attach scene footage.
2. Run the existing AI Vision review (requires the configured OpenAI API key and may incur API charges).
3. Select **Build Director 2.0 edit proposal**.
4. Review each scene's proposed framing, motion, transition and pacing notes.
5. Select **Approve & apply these edit decisions** to apply the proposal.
6. Generate a scene preview and inspect it before rendering the final MP4.

## Release
- Version: `0.99.0`
- Existing features retained; no new runtime dependency added.
