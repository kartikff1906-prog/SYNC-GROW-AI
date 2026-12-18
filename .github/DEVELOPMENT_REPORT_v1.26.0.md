# SYNC GROW AI v1.26.0 — Development Report

## Milestone
Advanced Audio Effects Automation

## Delivered
- Added per-clip `effectAutomation` keyframes for:
  - Reverb wet amount (0–1)
  - Delay time (0–1000 ms)
  - Delay feedback (0–0.85)
  - Compressor threshold (−60 to 0 dB)
  - Compressor ratio (1–20)
- Added an “Effects keyframe at playhead” action for each clip.
- Added numeric keyframe editing for time and all five effect parameters, plus keyframe removal.
- Keyframes are clamped to valid ranges, sorted by clip-relative time, and duplicate timestamps are collapsed.
- Effects keyframes use the existing project edit-history and persistence workflow.
- Web Audio preview schedules smooth parameter ramps for reverb wet level, delay time/feedback, and compressor threshold/ratio, including when preview starts after the beginning of a clip.
- Final export now emits FFmpeg `asendcmd` updates for compressor threshold and ratio. Compressor thresholds are converted from dB to the linear amplitude expected by FFmpeg.
- Existing static reverb and delay settings continue to be applied during final export.

## Export limitation
The current FFmpeg `aecho` filter does not expose runtime commands for changing its delay/decay parameters. Therefore Reverb wet and Delay time/feedback keyframes currently affect real-time preview, while final export retains the clip's static Reverb/Delay settings. Compressor threshold and ratio automation are applied in both preview and final export. This limitation is explicit rather than silently claiming full export automation.

## Validation
| Check | Result |
|---|---|
| `node --check src/audio-timeline-engine.js` | PASS |
| `node --check src/renderer.js` | PASS |
| `node scripts/audio-effects-automation-check.js` | PASS — includes synthetic FFmpeg compressor automation render |
| `node scripts/audio-effects-rack-check.js` | PASS — includes synthetic FFmpeg effects render |
| `node scripts/audio-eq-automation-check.js` | PASS |
| `node scripts/audio-pan-automation-check.js` | PASS |
| `node scripts/audio-automation-export-check.js` | PASS |
| `node scripts/video-project-renderer-check.js` | PASS |
| `npm run check` | PASS — full configured regression suite |

## Scope and limitations
- Effect automation is clip-relative and numeric-keyframe based; a draggable visual effects curve editor is not part of this milestone.
- Reverb and Delay automation is preview-only in this release due to FFmpeg `aecho` runtime-command limitations described above.
- Manual GUI acceptance in a packaged Windows build and NSIS installer creation were not performed.

## Package
Version: 1.26.0
