# SYNC GROW AI v0.92.0 — Development Report

## Milestone
Professional Video Preview, Export Presets & Render Optimization.

## Implemented
- Added pre-render scene preview generation using local FFmpeg. Each scene produces a compact JPEG preview frame, returned as a data URL for display in the production UI.
- Added aspect-ratio-aware export resolutions: 720p, 1080p and 4K for landscape, portrait and square projects.
- Added export profiles: Standard, Social, High-quality and Compact. Social uses a faster encoder preset; High-quality and Compact apply their respective CRF/preset combinations.
- Added FFmpeg progress reporting through the `-progress` output channel, with percentage and stage updates surfaced in the UI.
- Added a serialized render queue so only one project render runs at a time. Queued jobs show their queue position.
- Added render cancellation. Active FFmpeg work is terminated; queued jobs can also be cancelled before they start. Partial output files are removed after a cancelled or failed render.
- Added automatic export thumbnail generation and preview display after successful MP4 rendering.
- Strengthened FFprobe validation for video stream, requested audio stream, selected dimensions, codec/container metadata and frame rate.
- Added output profile and resolution metadata to the saved render record.
- Added UI/IPC and planning tests for preview, render queue, cancellation, progress, export profiles, resolutions and thumbnail generation.

## Files added
- `scripts/video-production-workflow-check.js`

## Files modified
- `src/video-project-renderer.js`
- `src/main.js`
- `src/preload.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-project-renderer-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0); existing regression suite and new tests passed.
- Real FFmpeg preview test: PASS; 3 scene previews generated as JPEG data URLs.
- Real FFmpeg render test: PASS; social profile, 720p landscape output, 3 scenes, B-roll and generated-background scenes, captions, transitions and mixed voice/music.
- FFprobe verified H.264 video, AAC audio, MP4 container, 1280×720 resolution and 30 FPS.
- Progress reporting test: PASS; progress events received through completion.
- Thumbnail generation test: PASS; JPEG thumbnail created.
- Cancellation test: PASS; FFmpeg process terminated, cancellation returned, partial MP4 removed.
- ZIP integrity: verified after packaging.

## Not tested / limitations
- Windows packaged Electron runtime was not launched in this environment.
- No visual/manual UX review was performed inside the Windows app.
- Preview frames are representative stills, not real-time playback or a full-resolution scene preview.
- Render queue is serialized and reports queue position; it is not yet a persistent queue with pause/resume, priorities or background retry.
- Cancellation terminates FFmpeg rendering; optional Whisper transcription happens before FFmpeg starts and is not yet cancellable from the render cancel button.
- 4K profiles are available but were not used in the sample render; 4K may be slower and require substantial memory/storage.
- Thumbnail generation is best-effort. If it fails, the MP4 remains available and the warning is returned.
- No social platform publishing or cloud upload is triggered by export.

## Preservation notes
The v0.91.0 caption engine, scene editing, transitions, Whisper opt-in, audio ducking, AI Director, B-roll search/download, local project persistence, existing content pipeline, agent systems, publishing/social integrations, analytics and backup/recovery modules remain in place.
