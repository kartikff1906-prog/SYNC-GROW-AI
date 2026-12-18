# SYNC GROW AI v1.59.0 — Windows Setup & Release Notes

## What's new
- Recovery transaction store now detects and safely recovers abandoned local lock files when the recorded process is no longer running and the lock is older than the safety threshold.
- Live or recently-created locks remain protected.
- The 500-record transaction limit no longer silently discards old transactions. New records are rejected explicitly at capacity while existing records remain unchanged; updates to existing records are still allowed.
- Added regression coverage for stale locks, active lock contention, and capacity preservation.

## Windows setup
1. Extract the ZIP to a writable folder.
2. Install a supported patched Node.js LTS release.
3. Run `SETUP_WINDOWS.bat`, or run `npm install` followed by `npm start`.
4. Run `npm run check` to execute the configured regression suite.

## Optional installer
Run `BUILD_INSTALLER.bat` on Windows after dependencies are installed. The current environment did not have Electron or electron-builder installed, so this ZIP does not contain a prebuilt `.exe` installer.

## Safety boundaries
- The recovery subsystem continues to store and inspect transaction metadata only.
- It does not execute physical restore, import, prune, delete, or rollback operations.
- Hash-chain verification remains FNV-1a tamper-evidence, not cryptographic signing.
- Lock recovery is best-effort local filesystem coordination and is not certified for network filesystems.

## Verification
`npm run check` passed in the release workspace. Physical Windows GUI acceptance and NSIS installer generation remain unverified.
