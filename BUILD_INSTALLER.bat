@echo off
setlocal
cd /d "%~dp0"
title SYNC GROW AI - Build Windows Installer
where node >nul 2>nul
if errorlevel 1 (echo Install Node.js LTS first.&pause&exit /b 1)
if not exist node_modules call npm install
if errorlevel 1 (echo Dependency installation failed.&pause&exit /b 1)
call npm run check
if errorlevel 1 (echo Code validation failed.&pause&exit /b 1)
echo Building branded Windows NSIS installer with official app icon...
call npm run dist
if errorlevel 1 (echo Installer build failed. Review the error output.&pause&exit /b 1)
echo Installer created in the release folder.
pause
endlocal
