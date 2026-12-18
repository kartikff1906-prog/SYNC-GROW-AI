# SYNC GROW AI — OMEGA v1.14.0 Development Report

**Milestone:** Split at Playhead, Source-Aware Scene Trimming & Precision Transition Workflow  
**Date:** 2026-12-17  
**Base:** v1.13.0

## Implemented

1. Added frame-quantized scene splitting at a user-entered scene-relative playhead offset (30 FPS).
2. Both split segments retain scene direction, caption/title metadata and a source-scene reference so downloaded B-roll remains associated with both segments.
3. Added source-aware head/tail trimming. The source in-point advances by the trimmed head frames and the segment duration shrinks by both trim amounts.
4. Updated the render plan to pass each scene's source in-point to FFmpeg before input decoding, so trims and split segments affect exported footage rather than only the UI.
5. Added preload bridge methods and renderer controls for split and trim.
6. Kept the existing scene transition-type selector and global transition-duration workflow intact.
7. Added deterministic tests for valid/invalid split points, trim boundaries, source offsets, frame quantization and source-scene retention.

## Verification

- `npm run check` — PASS (full configured regression suite).
- `node --check src/video-timeline-edit-engine.js` — PASS.
- `node --check src/preload.js` — PASS.
- `node --check src/renderer.js` — PASS.
- `node --check src/video-project-renderer.js` — PASS.
- `node scripts/video-timeline-edit-engine-check.js` — PASS.
- Smoke checks verify the split/trim UI, preload methods and source-aware render wiring.

## Scope and limitations

- Timeline math and export frame rate are currently 30 FPS; edit points quantize to 1/30-second frames.
- Split duplicates the scene's creative metadata. Captions/titles should be reviewed for each resulting segment.
- Source trimming is bounded by the scene's known timeline duration; the app does not probe a source file's full media duration before accepting trim values.
- Transition type selection and the existing global transition duration remain available; this release does not add keyframed transition curves or arbitrary overlapping video layers.
- Automated checks do not replace manual Windows GUI acceptance, listening/viewing acceptance, or a packaged NSIS installer build. Those were not performed for this milestone.

## Changed files

- `src/video-timeline-edit-engine.js`
- `src/video-project-renderer.js`
- `src/preload.js`
- `src/renderer.js`
- `scripts/video-timeline-edit-engine-check.js`
- `scripts/smoke-check.js`
- `package.json`
- `CHANGELOG.md`
