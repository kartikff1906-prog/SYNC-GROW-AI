$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Runtime = Join-Path $Root 'runtime'
$LogDir = Join-Path $Runtime 'logs'
New-Item -ItemType Directory -Force -Path $Runtime,$LogDir | Out-Null
$Log = Join-Path $LogDir 'media-install.log'
Start-Transcript -Path $Log -Append | Out-Null
function Stage($Text) { Write-Host "`n[SYNC GROW AI] $Text" -ForegroundColor Cyan }
try {
  Stage 'Checking Git, Node.js and Python prerequisites'
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    if (Get-Command winget -ErrorAction SilentlyContinue) { winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements | Out-Host; $env:PATH += ';C:\Program Files\Git\cmd' }
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git for Windows could not be installed automatically. Install it from https://git-scm.com/download/win and rerun.' }
  }
  $node = (node --version 2>$null).Trim()
  if ($node -notmatch '^v(22|24|26)\.') { throw "OpenMontage requires a supported patched Node 22/24/26 release. Detected $node. Install the current patched Node 22 LTS from https://nodejs.org/ and rerun." }
  $PythonExe = (Get-Command py -ErrorAction SilentlyContinue).Source
  if (-not $PythonExe -and (Get-Command winget -ErrorAction SilentlyContinue)) {
    winget install --id Python.Python.3.11 -e --silent --accept-package-agreements --accept-source-agreements | Out-Host
    $env:PATH += ";$env:LOCALAPPDATA\Programs\Python\Python311;$env:LOCALAPPDATA\Programs\Python\Launcher"
    $PythonExe = (Get-Command py -ErrorAction SilentlyContinue).Source
  }
  if (-not $PythonExe) { throw 'Python 3.11 could not be installed automatically. Install it from https://www.python.org/downloads/windows/.' }
  & py -3.11 --version
  if ($LASTEXITCODE -ne 0) { throw 'Python 3.11 was not found. Install Python 3.11 and rerun.' }

  Stage 'Installing app-local Node video packages (HyperFrames + Remotion toolchain)'
  Push-Location $Root
  try {
    npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install failed for SYNC GROW AI.' }
  } finally { Pop-Location }

  Stage 'Preparing isolated yt-dlp / WhisperX Python environment'
  $Venv = Join-Path $Runtime 'media-venv'
  if (-not (Test-Path (Join-Path $Venv 'Scripts\python.exe'))) { & py -3.11 -m venv $Venv }
  $Py = Join-Path $Venv 'Scripts\python.exe'
  & $Py -m pip install --upgrade pip wheel
  if ($LASTEXITCODE -ne 0) { throw 'pip bootstrap failed.' }
  & $Py -m pip install 'yt-dlp[default]'
  if ($LASTEXITCODE -ne 0) { throw 'yt-dlp install failed.' }
  Stage 'Attempting WhisperX installation (large dependencies; GPU/CUDA optional)'
  & $Py -m pip install whisperx
  $WhisperExit = $LASTEXITCODE
  if ($WhisperExit -ne 0) { Write-Warning 'WhisperX did not install cleanly on this Windows environment. yt-dlp and the desktop app remain available. See the log.' }

  Stage 'Installing OpenMontage as a separate, unmodified AGPL-3.0 project'
  $Open = Join-Path $Runtime 'OpenMontage'
  if (-not (Test-Path (Join-Path $Open '.git'))) {
    if (Test-Path $Open) { Remove-Item -Recurse -Force $Open }
    git clone --depth 1 https://github.com/OpenMontageInc/OpenMontage.git $Open
    if ($LASTEXITCODE -ne 0) { throw 'OpenMontage clone failed. Check GitHub access and rerun.' }
  } else {
    Write-Host 'OpenMontage source already exists; keeping local changes and skipping reclone.'
  }
  $License = Join-Path $Open 'LICENSE'
  if (-not (Test-Path $License)) { $License = Join-Path $Open 'LICENSE.md' }
  if (-not (Test-Path $License)) { throw 'OpenMontage license file was not found; refusing to install without license verification.' }
  $LicenseText = Get-Content $License -Raw
  if ($LicenseText -notmatch 'GNU AFFERO GENERAL PUBLIC LICENSE|AGPL') { throw 'OpenMontage license did not match the expected AGPL license. Review upstream before continuing.' }
  $OpenVenv = Join-Path $Open '.venv'
  if (-not (Test-Path (Join-Path $OpenVenv 'Scripts\python.exe'))) { & py -3.11 -m venv $OpenVenv }
  $OpenPy = Join-Path $OpenVenv 'Scripts\python.exe'
  & $OpenPy -m pip install --upgrade 'pip>=26.2.2' 'certifi>=2026.10.19'
  if ($LASTEXITCODE -ne 0) { throw 'OpenMontage Python bootstrap failed.' }
  if (Test-Path (Join-Path $Open 'requirements.txt')) {
    & $OpenPy -m pip install -r (Join-Path $Open 'requirements.txt')
    if ($LASTEXITCODE -ne 0) { throw 'OpenMontage Python requirements failed.' }
  }
  $Composer = Join-Path $Open 'remotion-composer'
  if (Test-Path (Join-Path $Composer 'package.json')) {
    Push-Location $Composer
    try { npm install; if ($LASTEXITCODE -ne 0) { throw 'OpenMontage Remotion composer npm install failed.' } }
    finally { Pop-Location }
  }
  & $OpenPy -m pip install piper-tts
  if ($LASTEXITCODE -ne 0) { Write-Warning 'Piper TTS optional install failed; OpenMontage setup remains partially available.' }

  $Report = [ordered]@{
    installedAt=(Get-Date).ToString('o'); node=$node; python=(& $Py --version 2>&1 | Out-String).Trim();
    ytDlp=(& $Py -m yt_dlp --version 2>&1 | Out-String).Trim();
    whisperX=(& $Py -c "import importlib.util; print('installed' if importlib.util.find_spec('whisperx') else 'not-installed')" 2>&1 | Out-String).Trim();
    openMontagePath=$Open; openMontageLicense='AGPL-3.0 verified from checked-out LICENSE';
    hyperFrames='npm dependency installed in app package'; remotion='npm dependency installed in app package';
    ffmpeg='ffmpeg-static package in app'; whisperExitCode=$WhisperExit; log=$Log
  }
  $Report | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $Runtime 'media-toolchain-report.json')
  Stage 'Toolchain installation finished. Review runtime\media-toolchain-report.json and the install log.'
} catch {
  Write-Error $_
  exit 1
} finally { Stop-Transcript | Out-Null }
