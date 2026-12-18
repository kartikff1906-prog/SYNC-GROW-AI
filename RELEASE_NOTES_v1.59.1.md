# SYNC GROW AI v1.59.1 — Windows Setup Hotfix

## Fix for the installation error in your screenshot
The error `The command line is too long` came from the previous `npm run check` script being a single 10 KB command chain. Windows Command Prompt rejects commands beyond its supported length.

This hotfix replaces that chain with a Node.js runner that starts each test as a separate process. All 210 previous checks are preserved in order, plus one runner-contract check (211 total).

## Install this hotfix
1. Download and extract this ZIP to a new folder (do not overwrite an actively running app folder).
2. Run `SETUP_WINDOWS.bat` again.
3. The setup script will run `npm install`, then the new Windows-safe `npm run check`, and finally launch the app.
4. If dependencies are already installed, open Command Prompt in the extracted folder and run:
   `npm run check`
   then:
   `npm start`

## What changed
- `package.json` check command now runs `node scripts/run-check.js`.
- Added sequential process runner using `spawnSync(process.execPath, ..., shell:false)`.
- Stops on first failing test and reports its command.
- Added regression contract test for the Windows-safe runner.
- Version updated to 1.59.1.

## Verification
`npm run check` passed: all 211 commands.

## Note
This is a source-project ZIP hotfix, not a prebuilt `.exe` installer. Physical testing on your specific Windows PC is still needed after extraction.
