@echo off
setlocal
cd /d "%~dp0"
title SYNC GROW AI - Creator Edition 0.9.1
where node >nul 2>nul
if errorlevel 1 (echo Install Node.js 20 or newer from https://nodejs.org/ first.&pause&exit /b 1)
if not exist node_modules (echo Dependencies are missing. Run SETUP_WINDOWS.bat first.&pause&exit /b 1)
call npm run check
if errorlevel 1 (echo A code check failed. Please repair the installation.&pause&exit /b 1)
call npm start
endlocal
