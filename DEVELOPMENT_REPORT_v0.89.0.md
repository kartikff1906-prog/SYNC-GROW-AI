# SYNC GROW AI v0.89.0 — Development Report

## Milestone
Intelligent B-roll & Media Acquisition Engine.

## Implemented
- Added a dedicated B-roll acquisition module with candidate normalization and ranking.
- Searches Pexels video results per AI Director scene using the scene's own B-roll query.
- Candidate ranking considers query-token relevance, requested aspect ratio, and clip duration.
- Scene result cards show preview image when available, title, creator, dimensions, duration, relevance score, attribution, and Pexels source page.
- Added explicit user action to download and attach a selected clip to its matching scene.
- The main process re-runs the provider search before download and resolves the selected video ID from fresh results; renderer-supplied arbitrary media URLs are not trusted.
- Download URLs are restricted to HTTPS Pexels video CDN hosts. Downloads have a 150 MB limit and a basic MP4 `ftyp` signature check.
- Downloaded clips are stored inside the local video project's asset directory. The original source files elsewhere in the workspace are not modified.
- The selected clip is registered in the project's asset list, linked to the matching scene block and B-roll timeline track, and stored with creator/source attribution and a reminder to review the current Pexels license.
- Added unit tests for ranking, normalization, attribution, URL validation and project-path safety.
- Updated app version, smoke-check expectations, changelog and development check command.

## Files added
- `src/broll-acquisition-engine.js`
- `scripts/broll-acquisition-engine-check.js`

## Files modified
- `src/main.js`
- `src/preload.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0).
- Existing full regression suite: PASS.
- New B-roll acquisition unit checks: PASS.
- JavaScript syntax checks for main, preload, renderer and the new engine: PASS as part of the full check suite.
- ZIP integrity: verified after packaging.

## Not tested / limitations
- A live Pexels API search/download was not run because it requires the user's configured Pexels API key and network access.
- Windows packaged Electron runtime was not launched in this environment.
- This milestone retrieves and attaches footage to the local project timeline; it does not yet perform a complete multi-scene final render or publish the video.
- Pexels attribution is recorded, but users must review the current Pexels license and applicable usage restrictions before publishing.
- Candidate relevance is a heuristic ranking, not a semantic guarantee; preview the selected footage before use.

## Preservation notes
Existing agent systems, publishing/social integrations, analytics, backup/recovery modules, AI Director and the prior video-project foundation were left in place. Changes are limited to the B-roll acquisition feature and version/test documentation.
