# SYNC GROW AI v1.59.1 — Windows Setup Hotfix Report

## User-reported issue
Windows setup failed during `npm run check` with: `The command line is too long.`

## Root cause
The package `check` script contained a single 10,181-character shell command joined by `&&` across 210 Node commands. Windows `cmd.exe` has a much smaller command-line limit, so it rejected the command before tests could run.

## Fix
- Replaced the monolithic npm script with `node scripts/run-check.js`.
- The runner launches each existing check separately using `child_process.spawnSync(process.execPath, args, { shell: false })`.
- All 210 original checks are retained in their original order.
- Execution stops at the first failing command and returns a non-zero exit code.
- Added a contract test to protect the runner design.
- Updated package version to 1.59.1.

## Verification
- Full configured `npm run check` suite run in the development environment.
- Existing test commands retained; new runner contract check added.
- ZIP archive integrity verified.

## Windows validation boundary
The fix directly removes the oversized shell command that caused the photographed error. A physical Windows PC run is still required to confirm the user's particular installation environment. This is a source-project hotfix ZIP, not a prebuilt Windows installer.
