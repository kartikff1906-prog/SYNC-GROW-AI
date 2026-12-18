# SYNC GROW AI v1.60.0 — Professional Windows Installer Foundation

This release changes the intended customer delivery from a developer ZIP workflow to a standard Windows desktop installer workflow.

## Customer experience target
- One branded Windows x64 `.exe` installer.
- Guided install wizard with branded icon.
- Desktop and Start Menu shortcuts.
- Launch after installation.
- Uninstall from Windows Installed Apps.
- No Node.js, npm, terminal, or batch-file steps for customers.

## Build automation
A GitHub Actions Windows runner workflow now:
1. Installs dependencies.
2. Runs all regression checks.
3. Builds the NSIS installer.
4. Verifies and hashes the `.exe`.
5. Uploads the installer artifact.

## Release gate
This source environment is Linux and cannot execute Windows setup or produce a certified Windows binary. The source must be connected to GitHub and the Windows workflow must complete before the `.exe` can be delivered. Commercial release should also use code signing.

## Additional automated guard
A dedicated regression check validates the NSIS x64 target, branded shortcuts, launch-after-install, data-preserving uninstall setting, and Windows CI artifact workflow.
