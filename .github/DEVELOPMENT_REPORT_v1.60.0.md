# SYNC GROW AI v1.60.0 — Product Packaging Foundation

## Goal
Move the product distribution model from a developer-oriented ZIP + batch-file workflow toward a normal Windows desktop software installation.

## Changes made
- Configured Electron Builder to produce a Windows x64 NSIS installer named `SYNC-GROW-AI-Setup-<version>-x64.exe`.
- Configured a branded installer/uninstaller icon, Start Menu shortcut, Desktop shortcut, selectable install directory, per-user installation, and launch-after-install.
- Preserved user application data on uninstall by setting `deleteAppDataOnUninstall` to false.
- Added `.github/workflows/windows-installer.yml` running on `windows-latest`.
- The workflow installs dependencies, runs `npm run check`, builds the Windows installer, verifies the `.exe`, computes its SHA-256, and uploads it as a CI artifact.
- Updated README to distinguish the customer installer from developer-only batch files.
- Version bumped to 1.60.0.

## Important distribution boundary
This environment is Linux and has no Windows VM, `cmd.exe`, PowerShell, or Wine. Therefore a Windows `.exe` was not built or tested in this session. The workflow must be run in the connected GitHub repository on a Windows runner before a customer-ready installer can be claimed.

## Remaining release gates
1. Connect this source to a GitHub repository.
2. Run the Windows installer workflow.
3. Verify installation and first launch on a clean Windows 11 machine.
4. Test core video import, preview, export, and uninstall.
5. For commercial public distribution, sign the installer with an Authenticode certificate and publish a privacy policy, license notices, and update policy.

## Additional automated guard
A dedicated regression check validates the NSIS x64 target, branded shortcuts, launch-after-install, data-preserving uninstall setting, and Windows CI artifact workflow.
