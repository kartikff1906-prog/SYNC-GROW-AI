# SYNC GROW AI v1.59.2 — Windows Path Compatibility Hotfix

## User-reported issue
After the v1.59.1 command-line-length fix, the Windows check suite progressed and failed in `scripts/broll-acquisition-engine-check.js` with an assertion on `safeProjectAssetPath(...).endsWith('/vg-abc12345/broll/101.mp4')`.

## Root cause
The test hard-coded POSIX forward slashes. On Windows, Node.js `path.join()` correctly returns a path containing backslashes, so the POSIX-specific suffix assertion fails even though the path builder is platform-native.

## Fix
- Updated the B-roll acquisition test to compare `path.normalize(actual)` with `path.normalize(path.join(expected segments))`.
- Added the platform-native `path` import to the test.
- Kept the production path builder unchanged; it already uses Node.js `path.join`.
- Retained the v1.59.1 sequential test runner, which avoids Windows command-line length limits.
- Bumped version to 1.59.2.

## Verification
- Focused B-roll acquisition check.
- Full configured `npm run check` suite.
- ZIP integrity check.

## Windows validation boundary
The assertion is now platform-neutral by construction, but a physical run on the user's Windows machine is still required for final confirmation. This is a source-project ZIP hotfix, not a prebuilt `.exe` installer.
