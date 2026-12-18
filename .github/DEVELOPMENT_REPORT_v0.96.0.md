# SYNC GROW AI v0.96.0 — Development Report

## Milestone
Visual Intelligence & Professional Creative Automation.

## Implemented
- Added `src/visual-intelligence-engine.js`, a local scene-frame analysis module.
- Samples one representative frame per scene from available downloaded B-roll using the bundled FFmpeg executable.
- Calculates measurable frame signals: average brightness, luminance contrast, average saturation, near-black pixel percentage, near-white pixel percentage and a simple edge/detail density metric.
- Produces a deterministic 0–100 heuristic score and per-scene review notes.
- Adds scene-specific recommendations for missing footage, dense narration, short scene duration, aspect-ratio safe framing and thumbnail frame suitability.
- Added a Visual Quality Analysis control and report panel to the AI Video Director production workflow.
- Added a secure IPC route and preload bridge. Analysis is performed locally; source footage is not uploaded by this feature.
- Capability disclosure is explicit: this is local frame-metric analysis, not semantic AI. It does not recognize people, faces, objects, actions or scene meaning.
- Preserved v0.95.0 logo overlays, custom fonts, brand templates and cover headline/subtitle controls, plus all earlier video production functionality.

## Files added
- `src/visual-intelligence-engine.js`
- `scripts/visual-intelligence-check.js`

## Files modified
- `src/main.js`
- `src/preload.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-production-workflow-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0), including all existing regression checks and the new visual-intelligence tests.
- `node --check` on all modified runtime JavaScript files: PASS.
- Real FFmpeg sampling integration: PASS; a generated 640×360 H.264 clip was sampled and measured successfully.
- Example measured signals: brightness 127, contrast 80, saturation 97%, near-black 1%, highlight 0%, edge density 12; deterministic score 100/100 for the synthetic test pattern.
- Missing-footage branch and aspect-ratio guidance regression: PASS.
- No cloud upload or external vision API is used by this feature.

## Not tested / limitations
- Windows packaged Electron runtime and manual UX review were not performed in this environment.
- Metrics are simple image statistics and can be fooled by test patterns, animation, intentional darkness, or visually meaningful but low-detail footage. Scores are guidance, not objective artistic quality.
- No semantic understanding, object/person/face detection, OCR, subject tracking or true subject-aware automatic reframing is implemented.
- Frame sampling currently uses one midpoint sample per scene; it is not temporal action detection or shot-boundary detection.
- The current panel reports measurements and recommendations; it does not automatically alter the user's crop, titles or timeline.
- Portrait, square and 4K workflows were not separately integration-tested in this milestone.
- AI-generated thumbnails are not included; cover generation remains a frame-plus-text overlay pipeline.

## Preservation notes
Existing AI Video Director planning, B-roll search/download, project timeline, local FFmpeg assembly, captions and optional Whisper alignment, transitions, audio ducking, motion presets, animated titles, intro/outro cards, brand kit, logo overlays, custom fonts, lower thirds, cover thumbnails, export profiles, progress, queue, cancellation and validation remain in the project.
