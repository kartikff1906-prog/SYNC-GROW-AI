# SYNC GROW AI v1.59.2 — Windows Path Compatibility Hotfix

This release fixes the second setup error shown in your screenshot.

## What failed
The B-roll acquisition test expected Linux-style `/` separators. Windows correctly uses `\\` separators for filesystem paths, causing the test assertion to fail.

## What is fixed
- The test now compares normalized platform-native paths.
- The actual path builder remains unchanged and continues using Node.js `path.join`.
- The v1.59.1 Windows-safe test runner remains included.

## Install
1. Download and extract this v1.59.2 ZIP into a fresh folder.
2. Run `SETUP_WINDOWS.bat`.
3. If setup stops again, send a clear photo of the first `FAILED` test and its error.

## Verification
Full `npm run check` suite is run before packaging. This ZIP is source code, not a prebuilt `.exe` installer.
