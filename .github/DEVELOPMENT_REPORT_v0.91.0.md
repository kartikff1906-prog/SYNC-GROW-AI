# SYNC GROW AI v0.91.0 — Development Report

## Milestone
Advanced Timeline Editor & Precision Caption Engine.

## Implemented
- Added a scene-based multi-track timeline overview with jump-to-scene controls.
- Added per-scene editable title, caption text, duration and transition controls.
- Added transition presets including fade, dissolve, wipe, slide, circle and pixelize variants, with configurable transition duration.
- Added phrase, sentence and word-by-word caption cue modes.
- Added caption placement (top, middle, bottom), style and font-size controls.
- Captions are written as ASS subtitle events and burned into the video by FFmpeg/libass. ASS script resolution now matches portrait, landscape or square export dimensions.
- Added deterministic duration-weighted word timing when Whisper synchronization is not enabled.
- Added optional Whisper word-level timestamp alignment. This is off by default; enabling it explicitly uploads the selected voiceover file to OpenAI's audio transcription API. The API key is required and a 24 MB upload cap is enforced.
- Added voice and music gain controls and optional sidechain compression to duck music under voiceover.
- Persisted normalized scene edit settings in the local video project when rendering.
- Added validation and tests for timing modes, word alignment, ASS generation, safe transitions, scene duration overrides, timeline offsets and audio/edit settings.

## Files added
- `src/precision-caption-engine.js`
- `scripts/precision-caption-engine-check.js`

## Files modified
- `src/video-project-renderer.js`
- `src/main.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-project-renderer-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0); full existing regression suite and new tests passed.
- Real FFmpeg integration test: PASS for landscape and portrait output using generated local test footage, synthetic voiceover and music.
- Landscape sample: 1920×1080, 8.3 seconds, 3 scenes, 18 caption cues, 1 B-roll clip, 2 generated background scenes, audio/video streams verified by FFprobe.
- Portrait sample: 1080×1920, 8.3 seconds, 3 scenes, 18 caption cues, 1 B-roll clip, 2 generated background scenes, audio/video streams verified by FFprobe.
- Mixed transition presets and sidechain music ducking were exercised in the FFmpeg render smoke test.
- ZIP integrity: verified after packaging.

## Not tested / limitations
- The Windows packaged Electron application was not launched in this environment.
- A live Whisper API call was not made because it requires the user's OpenAI API key and explicit opt-in. When disabled, word timing is estimated proportionally by text length and scene duration; it is not guaranteed to match actual spoken phonemes.
- Whisper alignment matches the edited caption words sequentially against returned transcript words. If narration differs materially from the voiceover, some words may fall back to estimated timing.
- The timeline overview is scene-based and editable, but it is not yet a freeform drag-and-drop nonlinear editor with arbitrary clip splitting, trimming handles or keyframes.
- The renderer applies the selected transition at scene boundaries; advanced per-layer compositing and motion graphics remain future work.
- Rendering does not publish or upload the video.

## Preservation notes
The v0.90.0 project renderer and v0.89.0 B-roll acquisition flow remain in place. Existing AI Director, content-to-MP4 pipeline, agent systems, publishing/social integrations, analytics and backup/recovery modules were preserved.
