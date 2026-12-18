# SYNC GROW AI v0.95.0 — Development Report

## Milestone
Creative Asset Studio & Branded Templates.

## Implemented
- Added local file picker support for transparent brand logos (PNG, WebP and JPEG) and custom fonts (TTF/OTF).
- Added image-logo overlays to final FFmpeg renders with four-corner placement and relative logo sizing. The existing text watermark remains available independently.
- Added custom font selection for export typography and cover thumbnail text, with extension/existence validation in the render engine.
- Added three reusable brand template presets: Creator Bold, Minimal Clean and Studio Blue. Selecting a preset applies its accent and watermark defaults.
- Added cover/thumbnail headline and subtitle controls. The post-render thumbnail can now include a branded title/subtitle overlay.
- Preserved the existing brand kit, lower thirds, captions, transitions, camera motion, intro/outro, audio mixing and export profile pipeline.
- Added regression checks for templates, logo settings, custom asset picker wiring and cover renderer integration.

## Files added
- `scripts/creative-asset-studio-check.js`

## Files modified
- `src/brand-design-engine.js`
- `src/video-project-renderer.js`
- `src/main.js`
- `src/renderer.js`
- `package.json`
- `scripts/smoke-check.js`
- `scripts/video-production-workflow-check.js`
- `CHANGELOG.md`

## Verification
- `npm run check`: PASS (exit code 0), including the full existing regression suite and new creative asset checks.
- JavaScript syntax checks for modified runtime modules: PASS.
- Real FFmpeg integration render: PASS; one-scene 720p landscape MP4 with PNG logo overlay, text watermark, captions and B-roll.
- FFprobe verified MP4 container, H.264 video, 1280×720 output and 30 FPS.
- Branded cover thumbnail generation: PASS; headline/subtitle cover JPEG created.
- ZIP integrity: verified after packaging.

## Not tested / limitations
- Windows packaged Electron runtime and manual visual UX review were not performed in this environment.
- Logo overlay supports raster PNG, WebP and JPEG; SVG and vector editing are not supported.
- Custom fonts support TTF/OTF paths; font installation into Windows is not performed. The selected font is used for this export only.
- Brand templates are deterministic style presets, not AI-generated design systems.
- Cover design uses a frame from the finished video plus text overlay. It is not a generative AI image/thumbnail model.
- Image logo is applied to final render, not to the still-scene preview cards before export.
- The sample integration render used 720p landscape; portrait, square and 4K with custom logo assets were not separately integration-tested.
- No social platform publishing or cloud upload is triggered by export.

## Preservation notes
The v0.94.0 brand identity, text watermark, lower thirds and composition suggestions remain available. The v0.93.0 motion graphics and v0.92.0 scene previews, export profiles, render queue, cancellation, progress, thumbnails and output validation remain in the pipeline. Caption timing, Whisper opt-in, transitions, B-roll acquisition, audio ducking, AI Director, local project persistence and wider OMEGA systems were not intentionally removed or replaced.
