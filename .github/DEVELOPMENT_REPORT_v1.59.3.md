# SYNC GROW AI v1.59.3 — Windows FFmpeg Detection Hotfix

## User-reported issue
The Windows check suite reached `scripts/visual-intelligence-check.js` and failed with an FFmpeg-related error during project analysis.

## Root cause
The regression test supplied the Linux-only executable path `/usr/bin/ffmpeg`. That path does not exist on Windows. In addition, the tested project intentionally contained no downloaded footage, so FFmpeg was not needed for the no-footage recommendation path.

## Fix
- Visual analysis now checks whether FFmpeg is available but does not require it for projects with no downloaded footage.
- If actual local footage exists and FFmpeg is unavailable, the engine reports a clear FFmpeg-required error.
- Updated the test to use the configured `FFMPEG_PATH` only, with no hard-coded Linux path.
- Retained the v1.59.1 Windows-safe runner and v1.59.2 native-path compatibility fix.
- Bumped version to 1.59.3.

## Verification
Full `npm run check` suite is run before packaging.

## Windows validation boundary
This addresses the platform-specific FFmpeg assumption shown by the test failure. A physical Windows run is still required to verify the full installation environment. This is a source-project ZIP, not a prebuilt `.exe` installer.
