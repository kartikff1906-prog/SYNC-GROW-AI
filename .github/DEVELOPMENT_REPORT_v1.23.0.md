# SYNC GROW AI v1.23.0 — Development Report

## Milestone
Professional Pan Automation Engine

## Delivered
- Added a per-clip stereo pan control, normalized to −1.0 (left), 0.0 (center), and +1.0 (right).
- Added clip-relative pan automation with up to 100 keyframes per clip.
- Pan keyframes are clamped to the clip duration and pan range, sorted by time, and normalized to unique timestamps.
- Added controls to add a pan keyframe at the current preview playhead, edit keyframe time/value, and remove keyframes.
- Pan edits use the existing project edit-history and persistence workflow.
- Synchronized real-time preview with Web Audio `StereoPannerNode` and linear pan ramps.
- Added final-export pan processing with FFmpeg `aformat` and `aeval`; centered clips without pan automation keep the previous simpler filter path.
- Added a regression test that runs a synthetic stereo FFmpeg render when FFmpeg is available.

## Validation
| Check | Result |
|---|---|
| `node --check src/audio-timeline-engine.js` | PASS |
| `node --check src/renderer.js` | PASS |
| `node scripts/audio-pan-automation-check.js` | PASS — includes actual FFmpeg stereo render |
| `npm run check` | PASS — full configured regression suite |
| `node scripts/audio-automation-export-check.js` | PASS |
| `node scripts/video-project-renderer-check.js` | PASS |

The synthetic test confirmed that the generated pan automation filter is accepted by the available FFmpeg runtime and renders a stereo output path.

## Scope and limitations
- This release adds stereo panning only. EQ, compression, reverb, and other effect automation are not included.
- The preview uses StereoPannerNode where supported by the Web Audio implementation.
- Manual drag/GUI acceptance in a packaged Windows build was not performed.
- Windows NSIS installer build was not performed.

## Package
Version: 1.23.0
