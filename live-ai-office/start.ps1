param(
  [switch]$NoOpenBrowser,
  [int]$Port = 0
)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js belum terpasang. Silakan pasang Node.js v20+ dari https://nodejs.org/'
  }
  if ($Port -gt 0) {
    $env:PORT = "$Port"
  }
  if ($NoOpenBrowser) {
    $env:NO_OPEN = '1'
  }
  if (-not (Test-Path (Join-Path $PSScriptRoot 'node_modules\express'))) {
    Write-Output '[Live AI Office] Menginstall dependensi Node.js...'
    npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'npm install gagal.' }
  }
  node (Join-Path $PSScriptRoot 'scripts\launch.mjs')
} finally {
  Pop-Location
}
