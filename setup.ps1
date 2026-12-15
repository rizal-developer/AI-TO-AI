<#
.SYNOPSIS
Installer 1x-Run untuk Arsitektur Agent-to-Agent (Antigravity IDE + BMAD + PAL + Context7 + Playwright) di Windows PowerShell 5.1.
.PARAMETER DryRun
Menjalankan pemeriksaan dan simulasi tanpa mengubah file atau konfigurasi di PC.
.PARAMETER SkipPlaywright
Melewati pengunduhan browser Chromium Playwright.
.PARAMETER SkipPing
Melewati uji ping live ke MCP PAL dan Context7.
.PARAMETER SkipOffice
Melewati instalasi dan peluncuran otomatis dashboard web Live AI Office 3D.
.PARAMETER NoOpenBrowser
Menyalakan server Live AI Office 3D tanpa membuka browser otomatis.
#>
param(
  [switch]$DryRun,
  [switch]$SkipPlaywright,
  [switch]$SkipPing,
  [switch]$SkipOffice,
  [switch]$NoOpenBrowser
)

$ErrorActionPreference = 'Stop'
$repoRoot = $PSScriptRoot
$utf8NoBom = New-Object System.Text.UTF8Encoding $false

function Write-Step([string]$title) {
  Write-Output ""
  Write-Output "=== $title ==="
}

function Refresh-SessionPath {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

function Add-UserPathEntry([string]$dir) {
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if ([string]::IsNullOrWhiteSpace($userPath)) { $userPath = '' }
  $entries = $userPath -split ';' | Where-Object { $_ -ne '' }
  if ($entries -notcontains $dir) {
    $newPath = (($entries + $dir) -join ';')
    [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
    Refresh-SessionPath
  }
}

function Find-PythonExe {
  $py = Get-Command python -ErrorAction SilentlyContinue
  if ($py) { return $py.Source }
  $candidates = @(
    "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python310\python.exe"
  )
  foreach ($c in $candidates) {
    if (Test-Path $c) { return $c }
  }
  return $null
}

Write-Step "TAHAP 0: Cek GEMINI_API_KEY di Windows Environment Variable"
$geminiKey = [Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')
if ([string]::IsNullOrWhiteSpace($geminiKey)) {
  $geminiKey = $env:GEMINI_API_KEY
}
if ([string]::IsNullOrWhiteSpace($geminiKey)) {
  Write-Output "GEMINI_API_KEY belum terpasang."
  Write-Output "1. Buka https://aistudio.google.com/apikey dan buat API Key."
  Write-Output '2. Jalankan di PowerShell: setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"'
  Write-Output "3. Tutup & buka PowerShell baru, lalu jalankan .\setup.ps1 kembali."
  if (-not $DryRun) { exit 1 }
} else {
  Write-Output ("GEMINI_API_KEY terdeteksi (panjang: " + $geminiKey.Length + " karakter).")
}

Write-Step "TAHAP 1: Audit Prasyarat Windows (git, node v22+, npm, uv, uvx, agy, Chrome)"
Refresh-SessionPath
foreach ($tool in @('git', 'node', 'npm', 'npx', 'uv', 'uvx', 'agy')) {
  $cmd = Get-Command $tool -ErrorAction SilentlyContinue
  if ($cmd) {
    $ver = (& $tool --version 2>&1 | Select-Object -First 1)
    Write-Output ("  {0,-4} | OK      | {1} | {2}" -f $tool, $ver, $cmd.Source)
  } else {
    Write-Output ("  {0,-4} | MISSING |" -f $tool)
  }
}

$chromeFound = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ }
Write-Output ("  Chrome: " + $(if ($chromeFound) { $chromeFound -join ', ' } else { 'TIDAK DITEMUKAN' }))

if ($DryRun) {
  Write-Step "DRY RUN: Memeriksa kelengkapan file repo sumber"
  $required = @(
    'config\pal_gemini_models.json',
    'config\mcp_config.template.json',
    'skills\goal-to-spec-mandor\SKILL.md',
    'skills\gemini-auditor-loop\SKILL.md',
    'skills\modern-web-builder\SKILL.md',
    'skills\smooth-cozy-canvas-art\SKILL.md',
    'live-ai-office\package.json',
    'start-office.ps1',
    'templates\AGENTS.md',
    'templates\PROMPT_HARIAN.md',
    'scripts\test_pal_ping.py',
    'scripts\test_context7_ping.py',
    'scripts\verify_repo.ps1'
  )
  foreach ($rel in $required) {
    $full = Join-Path $repoRoot $rel
    if (-not (Test-Path $full)) {
      throw "File repo hilang: $full"
    }
    Write-Output "  OK: $rel"
  }
  Write-Output "DRY RUN SELESAI: Tidak ada perubahan yang ditulis ke PC."
  exit 0
}

# Set git SSL backend ke openssl untuk menghindari error schannel di balik proxy
git config --global http.sslBackend openssl
Write-Output ("git http.sslBackend: " + (git config --global --get http.sslBackend))

# Pasang uv/uvx jika belum ada
if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) {
  Write-Output "Memasang uv/uvx..."
  try {
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
  } catch {
    Write-Output "Installer Astral gagal, mencoba fallback pip..."
  }
  Refresh-SessionPath
  if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) {
    $pyExe = Find-PythonExe
    if (-not $pyExe) { throw "Python 3.11+ tidak ditemukan untuk fallback instalasi uv." }
    & $pyExe -m pip install --user --timeout 120 --retries 5 uv
    $scriptsDir = & $pyExe -c "import sysconfig; print(sysconfig.get_path('scripts', 'nt_user'))"
    $localBin = "$env:USERPROFILE\.local\bin"
    New-Item -ItemType Directory -Force -Path $localBin | Out-Null
    Copy-Item "$scriptsDir\uv.exe", "$scriptsDir\uvx.exe" -Destination $localBin -Force
    Add-UserPathEntry $localBin
  }
}

# Pasang agy jika belum ada
if (-not (Get-Command agy -ErrorAction SilentlyContinue)) {
  Write-Output "Memasang Antigravity CLI (agy)..."
  try {
    $ProgressPreference = 'SilentlyContinue'
    irm https://antigravity.google/cli/install.ps1 | iex
  } catch {
    Write-Output "Installer agy gagal, mencoba fallback winget..."
    cmd /c "winget install -e --id Google.AntigravityCLI --accept-source-agreements --accept-package-agreements 2>&1"
  }
  $agyBin = "$env:LOCALAPPDATA\agy\bin"
  if (Test-Path "$agyBin\agy.exe") { Add-UserPathEntry $agyBin }
  Refresh-SessionPath
  if (-not (Get-Command agy -ErrorAction SilentlyContinue)) {
    throw "agy CLI masih tidak terdeteksi. Pasang manual lalu jalankan setup.ps1 lagi."
  }
}

Write-Step "TAHAP 2: Backup & Optimasi Settings Antigravity IDE"
$backupDir = "$env:USERPROFILE\antigravity-setup-backup"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$settingsPath = "$env:APPDATA\Antigravity IDE\User\settings.json"
if (Test-Path $settingsPath) {
  Copy-Item $settingsPath "$backupDir\settings.json.bak" -Force
  $rawSettings = [System.IO.File]::ReadAllText($settingsPath, [System.Text.Encoding]::UTF8)
  $settingsObj = $rawSettings | ConvertFrom-Json
  $settingsObj | Add-Member -NotePropertyName "editor.defaultFormatter" -NotePropertyValue "esbenp.prettier-vscode" -Force
  $settingsOut = $settingsObj | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText($settingsPath, $settingsOut, $utf8NoBom)
  Write-Output "settings.json diperbarui (editor.defaultFormatter = esbenp.prettier-vscode)."
} else {
  Write-Output "settings.json belum ditemukan (dilewati)."
}

Write-Step "TAHAP 3: Instalasi Plugin BMAD-METHOD via agy plugin install"
$bmadTemp = "$env:TEMP\bmad-plugins"
if (Test-Path $bmadTemp) { Remove-Item -Recurse -Force $bmadTemp }
git -c http.sslBackend=openssl clone --depth 1 https://github.com/bmad-code-org/bmad-plugins.git $bmadTemp
if ($LASTEXITCODE -ne 0) { throw "Gagal clone bmad-plugins." }
$bmadBundle = "$bmadTemp\plugins\bmad"
cmd /c "agy plugin validate `"$bmadBundle`" 2>&1"
cmd /c "agy plugin install `"$bmadBundle`" 2>&1"
if ($LASTEXITCODE -ne 0) { throw "agy plugin install bmad gagal." }

Write-Step "TAHAP 4: Konfigurasi MCP (pal, context7, playwright) & Chromium"
$geminiCfgDir = "$env:USERPROFILE\.gemini\config"
New-Item -ItemType Directory -Force -Path $geminiCfgDir | Out-Null
$modelsDest = Join-Path $geminiCfgDir "pal_gemini_models.json"
$mcpDest = Join-Path $geminiCfgDir "mcp_config.json"

if (Test-Path $mcpDest) { Copy-Item $mcpDest "$backupDir\mcp_config.json.bak" -Force }

$modelsRaw = [System.IO.File]::ReadAllText((Join-Path $repoRoot "config\pal_gemini_models.json"), [System.Text.Encoding]::UTF8)
[System.IO.File]::WriteAllText($modelsDest, $modelsRaw, $utf8NoBom)

$uvxExe = (Get-Command uvx).Source
$existingServers = [ordered]@{}
if (Test-Path $mcpDest) {
  try {
    $oldCfg = [System.IO.File]::ReadAllText($mcpDest, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    if ($oldCfg.mcpServers) {
      foreach ($p in $oldCfg.mcpServers.PSObject.Properties) {
        if ($p.Name -notin @('notebooks', 'visualization', 'data-agent-kit', 'datacloud_gcs_remote', 'pal', 'context7', 'playwright')) {
          $existingServers[$p.Name] = $p.Value
        }
      }
    }
  } catch {
    Write-Output "Peringatan: mcp_config lama tidak valid JSON, menulis ulang konfigurasi bersih."
  }
}

$servers = [ordered]@{
  pal = [ordered]@{
    command = $uvxExe
    args = @("--native-tls", "--with", "mcp<2", "--from", "git+https://github.com/BeehiveInnovations/pal-mcp-server.git", "pal-mcp-server")
    env = [ordered]@{
      DEFAULT_MODEL = "gemini-3.5-flash-lite"
      GEMINI_MODELS_CONFIG_PATH = $modelsDest
    }
  }
  context7 = [ordered]@{
    command = "npx"
    args = @("-y", "@upstash/context7-mcp@latest")
  }
  playwright = [ordered]@{
    command = "npx"
    args = @("-y", "@playwright/mcp@latest")
  }
}
foreach ($k in $existingServers.Keys) { $servers[$k] = $existingServers[$k] }

$mcpOut = ([ordered]@{ mcpServers = $servers }) | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($mcpDest, $mcpOut, $utf8NoBom)
cmd /c "agy mcp list 2>&1"

if (-not $SkipPlaywright) {
  cmd /c "npx -y playwright install chromium 2>&1"
}

Write-Step "TAHAP 5: Instalasi Vercel Agent Skills & 3 Custom Skills (UTF-8 Tanpa BOM)"
$skillsDest = "$env:USERPROFILE\.agents\skills"
New-Item -ItemType Directory -Force -Path $skillsDest | Out-Null
$vercelTemp = "$env:TEMP\vercel-skills"
if (Test-Path $vercelTemp) { Remove-Item -Recurse -Force $vercelTemp }
git -c http.sslBackend=openssl clone --depth 1 https://github.com/vercel-labs/agent-skills.git $vercelTemp
if ($LASTEXITCODE -ne 0) { throw "Gagal clone vercel-labs/agent-skills." }
Copy-Item -Path "$vercelTemp\skills\*" -Destination "$skillsDest\" -Recurse -Force

foreach ($skillName in @('goal-to-spec-mandor', 'gemini-auditor-loop', 'modern-web-builder', 'smooth-cozy-canvas-art')) {
  $srcSkill = Join-Path $repoRoot "skills\$skillName\SKILL.md"
  $dstDir = Join-Path $skillsDest $skillName
  New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
  $skillText = [System.IO.File]::ReadAllText($srcSkill, [System.Text.Encoding]::UTF8)
  [System.IO.File]::WriteAllText((Join-Path $dstDir "SKILL.md"), $skillText, $utf8NoBom)
}

Write-Step "TAHAP 6A: Inisialisasi Proyek Tes & AGENTS.md"
$smokeDir = "$env:USERPROFILE\antigravity-smoke-test"
New-Item -ItemType Directory -Force -Path $smokeDir | Out-Null
Push-Location $smokeDir
try {
  if (-not (Test-Path "$smokeDir\.git")) { git init | Out-Null }
  if (-not (git config user.name)) { git config user.name "Developer" }
  if (-not (git config user.email)) { git config user.email "dev@local.invalid" }

  $agentsText = [System.IO.File]::ReadAllText((Join-Path $repoRoot "templates\AGENTS.md"), [System.Text.Encoding]::UTF8)
  [System.IO.File]::WriteAllText((Join-Path $smokeDir "AGENTS.md"), $agentsText, $utf8NoBom)

  $specText = @"
# SPEC.md - Katalog Jasa Videografi (Smoke Test)
Mini-web statis 1 halaman responsif (mobile-first) dengan 2 paket layanan dan tombol pesan WhatsApp aman (encodeURIComponent).
"@
  [System.IO.File]::WriteAllText((Join-Path $smokeDir "SPEC.md"), $specText, $utf8NoBom)

  $tasksText = @"
# TASKS.md - Daftar Tugas Smoke Test
- [ ] **Tugas 1:** Bangun index.html, styles.css, app.js, audit lewat pal:codereview ke AUDIT_LOG.md, dan verifikasi 0 console error via playwright.
"@
  [System.IO.File]::WriteAllText((Join-Path $smokeDir "TASKS.md"), $tasksText, $utf8NoBom)

  git add .; if ($?) { git commit -m "checkpoint sebelum tugas 1" | Out-Null }
} finally {
  Pop-Location
}

if (-not $SkipPing) {
  Write-Step "UJI PING LIVE: PAL (Gemini) & Context7"
  $pyExe = Find-PythonExe
  if ($pyExe) {
    $env:GEMINI_API_KEY = $geminiKey
    & $pyExe -u (Join-Path $repoRoot "scripts\test_pal_ping.py")
    & $pyExe -u (Join-Path $repoRoot "scripts\test_context7_ping.py")
  } else {
    Write-Output "Python tidak ditemukan, melewati uji ping skrip."
  }
}

if (-not $SkipOffice) {
  Write-Step "TAHAP 6B: Instalasi, Build & Peluncuran Otomatis Live AI Office 3D"
  $officeDir = Join-Path $repoRoot "live-ai-office"
  if (Test-Path (Join-Path $officeDir "package.json")) {
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
      Write-Output "Node.js belum ditemukan, instalasi Live AI Office 3D dilewati. Pasang Node.js v20+ lalu jalankan .\start-office.ps1."
    } else {
      Push-Location $officeDir
      try {
        if (-not (Test-Path (Join-Path $officeDir "node_modules\express"))) {
          Write-Output "Memasang dependensi Live AI Office 3D & membangun frontend (npm install)..."
          cmd /c "npm install --no-audit --no-fund 2>&1"
          if ($LASTEXITCODE -ne 0) { throw "npm install pada live-ai-office gagal." }
        } elseif (-not (Test-Path (Join-Path $officeDir "dist\index.html"))) {
          Write-Output "Membangun frontend Live AI Office 3D..."
          cmd /c "npm run build 2>&1"
          if ($LASTEXITCODE -ne 0) { throw "npm run build pada live-ai-office gagal." }
        } else {
          Write-Output "Dependensi dan build Live AI Office 3D sudah siap."
        }
      } finally {
        Pop-Location
      }

      $officeUrl = $null
      for ($p = 3030; $p -le 3035; $p++) {
        try {
          $hc = Invoke-RestMethod -Uri ("http://127.0.0.1:{0}/api/health" -f $p) -TimeoutSec 2 -ErrorAction Stop
          if ($hc.ok -and $hc.service -eq 'live-ai-office') {
            $officeUrl = "http://127.0.0.1:$p"
            Write-Output "Server Live AI Office 3D sudah aktif di $officeUrl"
            break
          }
        } catch {
          # port belum aktif
        }
      }

      if (-not $officeUrl) {
        Write-Output "Menyalakan server lokal Live AI Office 3D di background..."
        $logOut = Join-Path $officeDir "office-server.log"
        Start-Process -FilePath "node" -ArgumentList @("server/index.js") -WorkingDirectory $officeDir -WindowStyle Hidden -RedirectStandardOutput $logOut -RedirectStandardError (Join-Path $officeDir "office-server.err.log") | Out-Null

        for ($try = 0; $try -lt 15; $try++) {
          Start-Sleep -Seconds 1
          for ($p = 3030; $p -le 3045; $p++) {
            try {
              $hc = Invoke-RestMethod -Uri ("http://127.0.0.1:{0}/api/health" -f $p) -TimeoutSec 2 -ErrorAction Stop
              if ($hc.ok -and $hc.service -eq 'live-ai-office') {
                $officeUrl = "http://127.0.0.1:$p"
                break
              }
            } catch {
              # tunggu server siap
            }
          }
          if ($officeUrl) { break }
        }
      }

      if ($officeUrl) {
        Write-Output "Live AI Office 3D aktif dan sehat di: $officeUrl"
        if (-not $NoOpenBrowser) {
          Write-Output "Membuka Live AI Office 3D di browser default..."
          Start-Process $officeUrl | Out-Null
        }
      } else {
        Write-Output "Peringatan: Server belum merespons dalam 15 detik. Anda bisa jalankan manual lewat .\start-office.ps1"
      }
    }
  }
}

Write-Step "SETUP TAHAP 0-6B SELESAI"
Write-Output "Langkah terakhir untuk Anda:"
Write-Output "1. Jika ingin menjalankan dashboard 3D Live AI Office kapan saja, jalankan .\start-office.ps1 (atau klik start-office.bat)."
Write-Output "2. Tutup penuh dan buka ulang Antigravity IDE (1x Restart)."
Write-Output "3. Pastikan di Manage MCP Servers: pal, context7, dan playwright aktif."
Write-Output "4. Buka folder $smokeDir di New Chat, lalu ketik: Lanjutkan Tahap 6B Smoke Test"
