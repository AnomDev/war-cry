$ErrorActionPreference = 'Stop'
$nodeDir = Join-Path $env:LOCALAPPDATA 'Programs/job-companion-node/node-v26.13.1-win-x64'
if (-not (Test-Path (Join-Path $nodeDir 'node.exe'))) {
    Write-Host "No se encuentra Node portatil en $nodeDir" -ForegroundColor Red
    exit 1
}
$env:PATH = "$nodeDir;$env:PATH"
Set-Location $PSScriptRoot
if (-not (Test-Path 'node_modules')) { npm install }
npm run dev -- --open
