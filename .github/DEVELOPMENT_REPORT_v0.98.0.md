# SYNC GROW AI v0.98.0 — Development Report

## Milestone
Intelligent Auto Editing & Smart Reframing.

## Implemented
- Extended per-scene edit settings with normalized `smartCrop` subject-box data and automatic title placement.
- Added FFmpeg crop offsets derived from the AI Vision subject-box center. The crop is clamped to the available scaled frame so it cannot request an out-of-frame crop origin.
- Smart crop is applied only when explicitly enabled through the Apply AI crop & title suggestions action. Projects without smart crop retain the prior centered crop behavior.
- Added automatic title placement: when smart crop is active, titles are placed at the top or bottom based on the subject-box vertical center to reduce overlap risk.
- Updated scene preview generation to use the same smart crop calculation as final rendering.
- Added a user-triggered apply action that validates scene IDs, bounds, and confidence, then persists suggestions into the local video project. Low-confidence suggestions below 0.25 are skipped.
- Added an AI-selected cover generation action. It extracts a representative frame from the selected scene's local source footage and overlays the scene title and AI-provided reason/subtitle using the existing FFmpeg thumbnail pipeline.
- Added a merge path so normal render/preview edit settings do not accidentally discard previously applied smart-crop settings.
- Preserved existing manual edit controls, motion graphics, title animations, lower thirds, branding, captions, audio and export settings.

## Files modified
- `src/precision-caption-engine.js`
- `src/video-project-renderer.js`
- `src/main.js`
- `src/preload.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-production-workflow-check.js`
- `CHANGELOG.md`

## Files added
- `scripts/smart-reframe-check.js`

## Verification
- `npm run check`: PASS (exit code 0), including the complete prior regression suite and smart-reframe tests.
- `node --check` on modified runtime JavaScript files: PASS.
- Real FFmpeg smart-crop render: PASS; synthetic landscape input rendered as 720×1280 portrait MP4 with subject-aware crop enabled.
- Crop-aware scene preview generation: PASS.
- Thumbnail generation with headline and subtitle: PASS.
- ZIP integrity: verified after packaging.

## Not tested / limitations
- Windows packaged Electron runtime and manual UX review were not performed in this environment.
- Live OpenAI vision analysis and live model response quality were not tested in this milestone. AI Vision remains an explicit API-key-dependent feature from v0.97.0.
- Smart crop uses the normalized subject box suggested by the AI Vision model. It is not a segmentation mask, face tracker or continuous subject tracker.
- One subject-box estimate is used for the whole scene. If the subject moves substantially, the crop may not follow it and may cut off important content.
- Crop coordinate mapping is approximate when source aspect ratio differs substantially from the sampled AI frame; preview before final export.
- Automatic title placement uses a simple subject vertical-position rule, not semantic collision detection. Manually adjust if needed.
- The generated AI-selected cover uses the selected scene's midpoint frame plus title/subtitle text. It is not a generative AI image.
- The cover is saved locally in the app data directory; it is not automatically published or uploaded to social platforms.
- Portrait smart crop and preview/export were integration-tested; landscape/square smart-crop combinations were not separately tested.

## Preservation notes
The v0.97.0 AI Vision review and v0.96.0 local visual-metric review remain available. Existing AI Director, B-roll acquisition, timeline, FFmpeg assembly, captions and optional Whisper alignment, transitions, audio ducking, motion presets, animated titles, intro/outro, brand kit, logo overlays, custom fonts, lower thirds, manual cover settings, render queue, cancellation, progress and output validation remain in the project.
