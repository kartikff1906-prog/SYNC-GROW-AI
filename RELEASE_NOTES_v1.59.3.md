# SYNC GROW AI v1.59.3 — Windows FFmpeg Detection Hotfix

Fixes the FFmpeg-related validation failure shown in the latest screenshot.

- Projects without downloaded footage can now be analyzed for scene structure and B-roll recommendations without FFmpeg.
- Projects containing local footage still require FFmpeg for frame sampling; a clear error is shown if it is unavailable.
- Removed the hard-coded Linux `/usr/bin/ffmpeg` test assumption.
- Includes earlier Windows-safe command runner and path compatibility fixes.

## Install
1. Download and extract this ZIP into a fresh folder.
2. Run `SETUP_WINDOWS.bat`.
3. If another error appears, photograph the first failing check and its error text.

All configured regression checks are run before packaging. This is a source-project ZIP, not a prebuilt `.exe` installer.
