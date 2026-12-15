param(
  [switch]$NoOpenBrowser,
  [int]$Port = 0
)

$ErrorActionPreference = 'Stop'
$officeDir = Join-Path $PSScriptRoot 'live-ai-office'
if (-not (Test-Path (Join-Path $officeDir 'package.json'))) {
  throw "Folder live-ai-office tidak ditemukan di: $officeDir"
}

$argsList = @()
if ($NoOpenBrowser) { $argsList += '-NoOpenBrowser' }
if ($Port -gt 0) { $argsList += '-Port'; $argsList += "$Port" }

& (Join-Path $officeDir 'start.ps1') @argsList
