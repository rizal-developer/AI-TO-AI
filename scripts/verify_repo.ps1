<#
.SYNOPSIS
Automated validator for the Antigravity Agent-to-Agent repository.
Checks: UTF-8 without BOM, zero personal/secret leaks, PowerShell 5.1 AST syntax
(0 errors, 0 '&&'), JSON validity, and Python syntax compilation.
#>
param(
  [switch]$StripBom
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$utf8NoBom = New-Object System.Text.UTF8Encoding $false

$textFiles = Get-ChildItem -Path $repoRoot -Recurse -File | Where-Object {
  $_.FullName -notmatch '\\\.git\\' -and
  $_.FullName -notmatch '\\__pycache__\\' -and
  $_.FullName -notmatch '\\node_modules\\' -and
  $_.FullName -notmatch '\\dist\\' -and
  $_.FullName -notmatch '\\\.playwright-mcp\\' -and
  $_.Name -ne 'AUDIT_LOG.md' -and
  $_.Name -ne 'package-lock.json' -and
  ($_.Extension -in @('.md', '.json', '.ps1', '.py', '.js', '.mjs', '.ts', '.tsx', '.css', '.html', '.sh', '.bat', '.jsonl', '.example', '.gitignore') -or $_.Name -in @('LICENSE', '.gitignore', '.env.example'))
}

$errors = New-Object System.Collections.Generic.List[string]
$bomCount = 0
$psBlocksChecked = 0
$jsonBlocksChecked = 0
$pyChecked = 0

# Patterns for personal/secret leak scan
$leakPatterns = @(
  @{ Name = 'Gemini key AQ.Ab8'; Regex = 'AQ\.Ab8' },
  @{ Name = 'Google API key AIza'; Regex = 'AIza[0-9A-Za-z_\-]{10,}' },
  @{ Name = 'Personal email handle'; Regex = 'kunnaruto' },
  @{ Name = 'Gmail address'; Regex = 'gmail\.com' },
  @{ Name = 'Personal Windows username'; Regex = '\\RIZAL\\' },
  @{ Name = 'Personal workspace path'; Regex = 'gabung AI' },
  @{ Name = 'Personal local git email'; Regex = 'rizal@' }
)

foreach ($file in $textFiles) {
  $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
  $hasBom = ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF)
  if ($hasBom) {
    if ($StripBom) {
      $txt = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
      [System.IO.File]::WriteAllText($file.FullName, $txt, $utf8NoBom)
    } else {
      $bomCount++
      $errors.Add("UTF-8 BOM detected: $($file.FullName)")
    }
  }

  $content = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)

  # Privacy scan (skip verify_repo.ps1 itself because it holds the regex patterns)
  if ($file.FullName -ne $PSCommandPath) {
    foreach ($pat in $leakPatterns) {
      if ($content -imatch $pat.Regex) {
        $errors.Add("Privacy leak [$($pat.Name)] in $($file.FullName)")
      }
    }
  }

  # Validate .ps1 files directly
  if ($file.Extension -eq '.ps1') {
    $tokens = $null
    $parseErrs = $null
    [System.Management.Automation.Language.Parser]::ParseInput($content, [ref]$tokens, [ref]$parseErrs) | Out-Null
    $psBlocksChecked++
    if ($parseErrs.Count -gt 0) {
      foreach ($pe in $parseErrs) {
        $errors.Add("PS1 parse error in $($file.Name) line $($pe.Extent.StartLineNumber): $($pe.Message)")
      }
    }
    if ($tokens | Where-Object { $_.Text -eq '&&' -and $_.Kind -notin @('StringLiteral', 'StringExpandable', 'HereStringLiteral', 'HereStringExpandable', 'Comment') }) {
      $errors.Add("Forbidden '&&' operator found in $($file.Name)")
    }
  }

  # Validate .json files directly
  if ($file.Extension -eq '.json') {
    $jsonBlocksChecked++
    try {
      $content | ConvertFrom-Json | Out-Null
    } catch {
      $errors.Add("JSON parse error in $($file.FullName): $($_.Exception.Message)")
    }
  }

  # Validate .py files via py_compile
  if ($file.Extension -eq '.py') {
    $pyChecked++
    $pyExe = (Get-Command python -ErrorAction SilentlyContinue).Source
    if (-not $pyExe) { $pyExe = "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe" }
    if (Test-Path $pyExe) {
      & $pyExe -m py_compile $file.FullName 2>&1 | Out-Null
      if ($LASTEXITCODE -ne 0) {
        $errors.Add("Python syntax error in $($file.FullName)")
      }
    }
  }

  # Extract fenced powershell and json blocks from markdown files
  if ($file.Extension -eq '.md') {
    $lines = $content -split "\r?\n"
    $inBlock = $false
    $blockLang = ''
    $fenceLen = 0
    $buf = New-Object System.Collections.Generic.List[string]
    $startLine = 0

    for ($i = 0; $i -lt $lines.Count; $i++) {
      $ln = $lines[$i]
      if (-not $inBlock) {
        if ($ln -match '^(`{3,})\s*(powershell|json)\s*$') {
          $inBlock = $true
          $fenceLen = $Matches[1].Length
          $blockLang = $Matches[2]
          $buf.Clear()
          $startLine = $i + 2
        }
      } else {
        $closeRegex = '^`{' + $fenceLen + ',}\s*$'
        if ($ln -match $closeRegex) {
          $blockText = $buf -join "`n"
          if ($blockLang -eq 'powershell') {
            $psBlocksChecked++
            $tokens = $null
            $parseErrs = $null
            [System.Management.Automation.Language.Parser]::ParseInput($blockText, [ref]$tokens, [ref]$parseErrs) | Out-Null
            if ($parseErrs.Count -gt 0) {
              foreach ($pe in $parseErrs) {
                $errors.Add("MD PowerShell parse error in $($file.Name):$($startLine + $pe.Extent.StartLineNumber - 1) -> $($pe.Message)")
              }
            }
            if ($tokens | Where-Object { $_.Text -eq '&&' -and $_.Kind -notin @('StringLiteral', 'StringExpandable', 'HereStringLiteral', 'HereStringExpandable', 'Comment') }) {
              $errors.Add("Forbidden '&&' operator in MD PowerShell block $($file.Name):$startLine")
            }
          } elseif ($blockLang -eq 'json') {
            $jsonBlocksChecked++
            try {
              $blockText | ConvertFrom-Json | Out-Null
            } catch {
              $errors.Add("MD JSON error in $($file.Name):$startLine -> $($_.Exception.Message)")
            }
          }
          $inBlock = $false
        } else {
          $buf.Add($ln)
        }
      }
    }
  }
}

"Files scanned       : $($textFiles.Count)"
"BOM files remaining : $bomCount"
"PowerShell checked  : $psBlocksChecked"
"JSON checked        : $jsonBlocksChecked"
"Python checked      : $pyChecked"
"Total errors        : $($errors.Count)"

if ($errors.Count -gt 0) {
  foreach ($e in $errors) { Write-Output "FAIL: $e" }
  exit 1
}

Write-Output "VERIFY_REPO_PASS: 0 errors, 0 leaks, 0 BOM."
exit 0
