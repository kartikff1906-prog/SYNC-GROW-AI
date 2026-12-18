# SYNC GROW AI v0.97.0 — Development Report

## Milestone
Advanced AI Vision & Intelligent Editing.

## Implemented
- Added optional OpenAI vision analysis for AI Video Director projects.
- Extracts one midpoint frame from each scene with downloaded B-roll using local FFmpeg; maximum 16 scenes per request.
- Sends extracted frames and scene labels to the configured OpenAI model using the existing encrypted application API-key settings.
- Produces per-scene visual summaries, visible-subject descriptions, visible action/setting notes, composition observations, normalized subject-box suggestions, crop recommendations, continuity notes and confidence/uncertainty.
- Produces an overall visual-consistency score and suggests a thumbnail-winning scene with an explanation.
- Added a dedicated AI Vision Review button and structured result panel alongside the existing local Visual Quality Analysis panel.
- Added a dedicated IPC handler and preload bridge. The existing local-only analysis remains separate and unchanged.
- Added response parsing and coordinate normalization to constrain subject boxes within the frame.
- Temporary extracted frames are removed after analysis.
- AI Vision is optional and requires an OpenAI API key. The UI warns that selected frames are sent to OpenAI and API usage may incur charges.

## Files added
- `src/ai-vision-engine.js`
- `scripts/ai-vision-check.js`

## Files modified
- `src/main.js`
- `src/preload.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-production-workflow-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0), including all prior regression checks and the new AI Vision tests.
- `node --check` on all modified runtime JavaScript modules: PASS.
- FFmpeg frame-extraction integration with a generated H.264 sample clip: PASS.
- Mocked OpenAI-compatible response integration: PASS; verifies image payload construction, scene result normalization, subject-box bounds, thumbnail winner selection and response handling.
- UI/IPC/preload wiring regression checks: PASS.
- No real OpenAI request was made during verification.

## Not tested / limitations
- Windows packaged Electron runtime and manual UX review were not performed in this environment.
- Live OpenAI API authentication, billing, model availability and actual vision response quality were not tested.
- AI analyzes one sampled midpoint frame per scene, not the full moving video. It cannot reliably infer motion, temporal continuity, scene changes or action sequences from a single frame.
- Subject boxes and crop recommendations are model-generated suggestions, not guaranteed object detection or segmentation masks. They are not automatically applied to the render.
- The model may miss small, obscured or multiple subjects; confidence and uncertainty fields are included for human review.
- Thumbnail winner is a model recommendation, not an engagement prediction.
- Frames are sent to OpenAI when the user explicitly starts AI Vision review; this is not local-only processing. API charges may apply.
- Automatic reframing, face recognition, identity inference, object tracking, automatic timeline changes and AI-generated thumbnails are not implemented.
- The previous local frame-metric analysis remains available and does not upload footage.

## Preservation notes
The v0.96.0 local visual-metric analysis remains available. Earlier AI Video Director, B-roll search/download, timeline, FFmpeg rendering, captions, optional Whisper alignment, transitions, audio ducking, motion graphics, animated titles, intro/outro cards, brand kit, logo overlays, custom fonts, lower thirds, thumbnail cover overlays, export profiles, queue, cancellation, progress and output validation remain in the project.
