@echo off
setlocal
cd /d "%~dp0"
title SYNC GROW AI - Windows 11 Setup
color 0B
echo ======================================================
echo       SYNC GROW AI  ^|  CREATOR EDITION 0.16.0
echo ======================================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Attempting automatic installation with Windows Package Manager...
  where winget >nul 2>nul
  if errorlevel 1 (echo winget is unavailable. Install Node.js from https://nodejs.org/ and rerun.&pause&exit /b 1)
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%PATH%;C:\Program Files\nodejs"
)
where node >nul 2>nul
if errorlevel 1 (echo Node.js installation did not become available. Restart Windows and rerun.&pause&exit /b 1)
node -e "const [a,b,c]=process.versions.node.split('.').map(Number); const ok=(a===22&&(b>23||(b===23&&c>=4)))||(a===24&&(b>22||(b===22&&c>=1)))||(a===26&&(b>12||(b===12&&c>=1))); process.exit(ok?0:1)"
if errorlevel 1 (
  echo Please install a patched Node.js 22.23.4+, 24.22.1+ or 26.12.1+ release from https://nodejs.org/.
  pause
  exit /b 1
)
echo Installing desktop runtime, FFmpeg, Remotion and app dependencies.
echo This may take several minutes and needs a stable internet connection.
call npm install
if errorlevel 1 (echo Core dependency installation failed.&pause&exit /b 1)
call npm run check
if errorlevel 1 (echo Code validation failed. Do not continue.&pause&exit /b 1)
echo.
echo Installing creator media stack (Python, yt-dlp, WhisperX, HyperFrames and separate OpenMontage project).
echo This can take a long time and several GB of disk space. WhisperX may fail on unsupported Windows/GPU combinations.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-media-stack.ps1"
if errorlevel 1 echo Optional media stack had an issue. Core SYNC GROW AI can still start; see logs folder.
echo.
echo Starting SYNC GROW AI...
call npm start
endlocal
