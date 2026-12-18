@echo off
setlocal
cd /d "%~dp0"
title SYNC GROW AI - Install Creator Toolchain
echo Installing yt-dlp, WhisperX, HyperFrames and OpenMontage in isolated environments.
echo This may take a long time and download several GB.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-media-stack.ps1"
if errorlevel 1 (echo Installation reported an error. See runtime\logs\media-install.log) else (echo Toolchain setup completed. See runtime\media-toolchain-report.json)
pause
endlocal
