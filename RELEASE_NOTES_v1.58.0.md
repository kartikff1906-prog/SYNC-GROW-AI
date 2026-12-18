# SYNC GROW AI v1.58.0 — Windows Setup & Release Notes

## What is included
This ZIP is the complete source project for the current SYNC GROW AI desktop application, including Electron main/preload/renderer code, video/audio production engines, OMEGA growth and operations systems, recovery governance, persistent transaction storage, and the Recovery Transaction Center.

## Windows setup
1. Install a current 64-bit Node.js LTS release.
2. Extract this ZIP to a writable folder (avoid `Program Files` for the first run).
3. Double-click `SETUP_WINDOWS.bat` or open a terminal in the extracted folder and run:
   `npm install`
4. Start the desktop application with:
   `npm start`
5. Run the full configured verification suite with:
   `npm run check`

## Optional Windows installer
To build the NSIS installer on a Windows machine after dependencies are installed, run:
`BUILD_INSTALLER.bat`
This step was not run in the current build environment because Electron and electron-builder are not installed here. No prebuilt `.exe` installer is included in this ZIP.

## Media tooling
The app can use the declared `ffmpeg-static` and `ffprobe-static` dependencies after `npm install`. Optional external integrations, API credentials, social platform permissions, and cloud provider connections must be configured by the user before those connected services can operate.

## Recovery safety
- Transaction records persist in the Electron app's user-data folder.
- The Recovery Transaction Center supports search, filtering, inspection, cancellation of eligible metadata records, and JSON export.
- "Confirmed" means confirmation was recorded for audit only.
- Physical checkpoint creation and actual restore/import/prune/delete/rollback execution are not implemented in this release.
- The transaction event hash chain is FNV-1a tamper-evidence, not cryptographic signing.

## Verification completed
`npm run check` passed in the release workspace, including the configured regression checks and the new Recovery Transaction Center test.

Electron GUI acceptance, Windows installer build, and end-to-end testing on a physical Windows machine remain unverified in this environment.
