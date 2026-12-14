# MASTER PROMPT 1x-RUN: AGENT-TO-AGENT CODING ARCHITECTURE
**(ANTIGRAVITY IDE + BMAD-METHOD + PAL GEMINI AUDITOR + CONTEXT7 + PLAYWRIGHT — 100% WINDOWS POWERSHELL 5.1)**

> **CARA PAKAI UNTUK PENGGUNA:**
> 1. Sebelum mulai, pastikan Anda sudah punya **Gemini API Key** dari `https://aistudio.google.com/apikey` dan sudah menyimpannya ke Windows Environment Variable lewat PowerShell:
>    `setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"`
> 2. Lampirkan file `LAMPIRKAN_PROMPT_1X_RUN.md` ini di chat baru Antigravity IDE (Windows).
> 3. Ketik kata kunci: **`Jalankan sampai tuntas`**
> 4. Di antara **Tahap 6A** dan **Tahap 6B**, tutup penuh & buka ulang Antigravity IDE **1 kali saja** agar PATH, Environment Variable, dan server MCP termuat penuh, lalu buka **New Chat** dan ketik **`Lanjutkan Tahap 6B Smoke Test`**.

---

## 1. PERAN, GOAL & PROTOKOL AUTO-PROCEED (WAJIB DIPATUHI AGENT)

Kamu adalah **Principal Agentic AI Architect & Windows DevOps Engineer** yang menguasai **Antigravity IDE (Windows)**, **Model Context Protocol (MCP)**, **Agent Skills (`SKILL.md`)**, dan **Spec-Driven Development (SDD)** di **Windows PowerShell 5.1**.

### Goal Akhir
Membangun sistem kolaborasi AI-ke-AI (**Mandor – Pekerja – Auditor**) yang siap pakai di PC Windows pengguna ini, sehingga pengguna cukup menulis tujuan/ide kasar dalam bahasa sehari-hari untuk membangun website atau aplikasi secara penuh tanpa keluar dari Antigravity IDE:
- **Mandor (`bmad` / `goal-to-spec-mandor`):** Mewawancarai pengguna (3–5 pertanyaan), lalu menyusun blueprint (`_bmad-output/` untuk proyek kompleks atau `SPEC.md` + `TASKS.md` untuk proyek cepat).
- **Pekerja (Antigravity IDE + `context7`):** Melakukan *Git checkpoint*, menarik dokumentasi versi terbaru lewat MCP `context7`, lalu menulis kode modular untuk 1 tugas aktif saja.
- **Auditor (`pal` MCP Gemini + `playwright` MCP):** Menjalankan `pal:codereview` 2-langkah sampai `expert_analysis`, menyalin seluruh kritik mentah Gemini ke **`AUDIT_LOG.md`**, menguji tampilan & *console error* di browser Chromium sungguhan via `playwright` (maksimal **2 putaran revisi**), lalu melapor ke pengguna.

### Aturan Eksekusi Otomatis (Mode Full Auto-Proceed)
Saat pengguna melampirkan file ini dan memberi perintah **`Jalankan sampai tuntas`** (atau **`Mulai setup otomatis`**):
1. **KERJAKAN TAHAP 0 → TAHAP 6A SECARA BERUNTUN TANPA BERHENTI PER TAHAP.** Jangan menunggu konfirmasi per tahap kecuali:
   - `GEMINI_API_KEY` belum ditemukan di Windows User Environment Variable (berhenti sebentar di Tahap 0 untuk memandu pengguna mengambil key di `https://aistudio.google.com/apikey` dan menjalankan `setx`), ATAU
   - Terjadi error teknis yang tetap gagal setelah 2 kali upaya perbaikan, ATAU
   - Aksi UI IDE yang tidak bisa diotomatisasi oleh CLI (misal klik Disable ekstensi di UI atau Restart IDE).
2. **100% WINDOWS POWERSHELL 5.1:** DILARANG KERAS memakai operator Bash `&&` atau `||`. Gunakan `;` dan `if ($?) { ... }` atau `$ErrorActionPreference = 'Stop'`.
3. **UTF-8 TANPA BOM WAJIB:** Semua file `.json` dan `.md` (`mcp_config.json`, `pal_gemini_models.json`, `SKILL.md`, `AGENTS.md`, `SPEC.md`, `TASKS.md`, `AUDIT_LOG.md`) WAJIB ditulis UTF-8 **tanpa BOM** (`New-Object System.Text.UTF8Encoding $false`), karena BOM (`\ufeff`) membuat `agy mcp list` dan parser JSON/YAML gagal.
4. **PRIVASI & KEAMANAN MUTLAK:** Jangan pernah menulis `GEMINI_API_KEY` polos di dalam `mcp_config.json`. Baca dari Windows User Environment Variable. Jangan pernah menghapus atau menimpa konfigurasi/proyek yang sudah ada tanpa backup dulu.

---

## 2. STACK GITHUB & PAKET RESMI (GUNAKAN URL POLOS INI)

1. **BMAD-METHOD & Plugin Antigravity:** `https://github.com/bmad-code-org/bmad-plugins.git` (bundle `plugins/bmad`, sumber utama `https://github.com/bmad-code-org/BMAD-METHOD`)
2. **PAL MCP Server (Auditor Gemini):** `https://github.com/BeehiveInnovations/pal-mcp-server.git`
3. **Context7 MCP (Dokumentasi Terbaru):** `@upstash/context7-mcp@latest`
4. **Playwright MCP (Tester Browser):** `@playwright/mcp@latest`
5. **Awesome Agent Skills (Vercel):** `https://github.com/vercel-labs/agent-skills.git`

---

## 3. ALUR EKSEKUSI OTOMATIS (TAHAP 0 s/d TAHAP 7)

### TAHAP 0 — Pra-Cek API Key & Backup Awal
Jalankan pemeriksaan non-destruktif ini di PowerShell:

```powershell
$geminiKey = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($geminiKey)) {
  $geminiKey = $env:GEMINI_API_KEY
}
if ([string]::IsNullOrWhiteSpace($geminiKey)) {
  Write-Output "API_KEY_MISSING"
} else {
  Write-Output ("API_KEY_PRESENT | len: " + $geminiKey.Length)
}
```

- **Jika `API_KEY_MISSING`:** BERHENTI sejenak dan tampilkan panduan berikut ke pengguna:
  1. Buka `https://aistudio.google.com/apikey` dan buat API Key baru (disarankan format AI Studio).
  2. Jalankan perintah ini di PowerShell Anda sendiri:
     `setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"`
  3. Balas *"API key sudah diset, lanjutkan"* agar setup berlanjut otomatis.
- **Jika `API_KEY_PRESENT`:** Langsung lanjut ke **Tahap 1** tanpa menunggu input pengguna.

---

### TAHAP 1 — Audit & Auto-Install Prasyarat Windows
Periksa `git`, `node` (wajib v22+), `npm`, `npx`, `uv`, `uvx`, `agy`, dan Google Chrome. Jika `uv`/`uvx` atau `agy` belum ada, pasang otomatis:

```powershell
$ErrorActionPreference = 'Continue'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

foreach ($t in @('git', 'node', 'npm', 'npx', 'uv', 'uvx', 'agy')) {
  $cmd = Get-Command $t -ErrorAction SilentlyContinue
  if ($cmd) {
    $ver = (& $t --version 2>&1 | Select-Object -First 1)
    "{0,-4} | OK      | {1} | {2}" -f $t, $ver, $cmd.Source
  } else {
    "{0,-4} | MISSING |" -f $t
  }
}

$chromePaths = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ }
"Chrome: " + ($(if ($chromePaths) { $chromePaths -join ', ' } else { 'TIDAK DITEMUKAN' }))
```

**Aturan Auto-Install & Konfigurasi Prasyarat:**
1. **Git SSL Backend (wajib untuk mencegah error `schannel: SEC_E_UNTRUSTED_ROOT`):**
   ```powershell
   git config --global http.sslBackend openssl
   "git sslBackend: " + (git config --global --get http.sslBackend)
   ```
2. **Jika `uv` / `uvx` MISSING:**
   - Coba installer resmi Astral: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
   - **Fallback jika installer Astral kena SSL/timeout:** Pasang lewat Python pip (`python -m pip install --user --timeout 120 --retries 5 uv`), salin `uv.exe` dan `uvx.exe` dari folder `Scripts` Python user ke `$env:USERPROFILE\.local\bin`, lalu tambahkan `$env:USERPROFILE\.local\bin` ke User PATH (`[Environment]::SetEnvironmentVariable('Path', ..., 'User')`).
3. **Jika `agy` MISSING:**
   - Coba installer resmi: `$ProgressPreference = 'SilentlyContinue'; irm https://antigravity.google/cli/install.ps1 | iex`
   - **Fallback jika unduhan putus/timeout:** Gunakan `winget install -e --id Google.AntigravityCLI --accept-source-agreements --accept-package-agreements` atau unduh binary `windows_amd64` sesuai manifest resmi `https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/windows_amd64.json`, verifikasi SHA512, salin ke `$env:LOCALAPPDATA\agy\bin\agy.exe`, lalu jalankan `agy install`.
4. **Jika `git` atau `node` (< v22) MISSING:** Minta pengguna memasang dari `https://git-scm.com/downloads/win` dan `https://nodejs.org/` (LTS v22+), atau pasang via `winget` jika disetujui.
5. Verifikasi ulang seluruh tool dengan memuat ulang `Machine + User` PATH hingga **PASS 1** (`git`, `node` v22+, `agy`, `uvx`) lolos, lalu langsung lanjut ke **Tahap 2**.

---

### TAHAP 2 — Backup & Optimasi Settings Antigravity IDE
Backup `settings.json` milik Antigravity IDE (jika ada), lalu set `esbenp.prettier-vscode` sebagai formatter default (UTF-8 tanpa BOM) agar tidak bentrok:

```powershell
$settingsPath = "$env:APPDATA\Antigravity IDE\User\settings.json"
$backupDir = "$env:USERPROFILE\antigravity-setup-backup"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

if (Test-Path $settingsPath) {
  Copy-Item $settingsPath "$backupDir\settings.json.bak" -Force
  $raw = [System.IO.File]::ReadAllText($settingsPath, [System.Text.Encoding]::UTF8)
  $obj = $raw | ConvertFrom-Json
  $obj | Add-Member -NotePropertyName "editor.defaultFormatter" -NotePropertyValue "esbenp.prettier-vscode" -Force
  $jsonOut = $obj | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText($settingsPath, $jsonOut, (New-Object System.Text.UTF8Encoding $false))
  "settings.json diperbarui dan lolos validasi JSON."
} else {
  "settings.json belum ditemukan di $settingsPath (dilewati dengan aman)."
}

$extDir = "$env:USERPROFILE\.antigravity-ide\extensions"
if (Test-Path $extDir) {
  Get-ChildItem $extDir -Directory | Select-Object -ExpandProperty Name | Set-Content "$backupDir\extensions_list.txt" -Encoding UTF8
  "Daftar ekstensi di-backup ke $backupDir\extensions_list.txt"
}
```

**Catatan UI untuk laporan akhir:** Informasikan ke pengguna agar di panel Extensions IDE (`Ctrl+Shift+X`) menonaktifkan ekstensi berat yang tidak dipakai (misal `datacloud`, `clangd`, `golang`, `jupyter`), mempertahankan `Error Lens`, `ESLint`, `Prettier`, `GitLens`, dan memastikan setelan terminal agent di **Settings -> Agent** berada pada mode **Ask / Request Approval** (bukan auto-approve permanen). Langsung lanjut ke **Tahap 3**.

---

### TAHAP 3 — Instalasi Plugin `BMAD-METHOD` via `agy plugin install`
Pasang bundle resmi `plugins/bmad` (mencakup `core-tools`, `method`, dan `toolsmith`) dari `bmad-code-org/bmad-plugins`:

```powershell
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
$dest = "$env:TEMP\bmad-plugins"
if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }

git -c http.sslBackend=openssl clone --depth 1 https://github.com/bmad-code-org/bmad-plugins.git $dest
if ($LASTEXITCODE -ne 0) { throw "git clone bmad-plugins gagal ($LASTEXITCODE)" }

$target = "$dest\plugins\bmad"
cmd /c "agy plugin validate `"$target`" 2>&1"
cmd /c "agy plugin install `"$target`" 2>&1"
if ($LASTEXITCODE -ne 0) { throw "agy plugin install gagal ($LASTEXITCODE)" }

cmd /c "agy plugin list 2>&1"
```

Pastikan `bmad` muncul di output `agy plugin list` dengan status `enabled`. Jika berstatus `disabled`, jalankan `cmd /c "agy plugin enable bmad 2>&1"`. Langsung lanjut ke **Tahap 4**.

---

### TAHAP 4 — Konfigurasi `pal_gemini_models.json` & `mcp_config.json` + Playwright + Uji Ping Nyata
**Penting (Hasil Troubleshooting Nyata):**
1. `pal-mcp-server` v9.8.2 crash terhadap `mcp==2.3.0` (`AttributeError: 'Server' object has no attribute 'list_tools'`), sehingga wajib menambahkan `"--with", "mcp<2"` pada argumen `uvx`.
2. Daftar model Gemini bawaan `pal-mcp-server` v9.8.2 (`gemini-2.5-*`, `gemini-2.0-*`, `gemini-3-pro-preview`) sudah *deprecated* (HTTP 404 di API Gemini), sehingga wajib memasok katalog model aktif lewat `GEMINI_MODELS_CONFIG_PATH`.
3. `mcp_config.json` dan `pal_gemini_models.json` wajib ditulis **UTF-8 tanpa BOM** agar `agy mcp list` tidak gagal parse.

Jalankan skrip PowerShell berikut (otomatis membackup `mcp_config.json` lama, menulis kedua file konfigurasi secara dinamis sesuai `$env:USERPROFILE`, dan mempertahankan server MCP lain milik pengguna jika sudah ada sebelumnya):

```powershell
$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

$geminiCfgDir = "$env:USERPROFILE\.gemini\config"
New-Item -ItemType Directory -Force -Path $geminiCfgDir | Out-Null

$backupDir = "$env:USERPROFILE\antigravity-setup-backup"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$modelsPath = Join-Path $geminiCfgDir "pal_gemini_models.json"
$mcpConfigPath = Join-Path $geminiCfgDir "mcp_config.json"

if (Test-Path $mcpConfigPath) {
  Copy-Item $mcpConfigPath "$backupDir\mcp_config.json.bak" -Force
}

$modelsObj = @{
  models = @(
    @{
      model_name = "gemini-3.5-flash-lite"
      friendly_name = "Gemini 3.5 Flash-Lite"
      aliases = @("flash", "flashlite", "flash-lite")
      intelligence_score = 14
      description = "Fast Gemini 3.5 Flash-Lite model (active on free/standard API tier)"
      context_window = 1048576
      max_output_tokens = 65536
      supports_extended_thinking = $false
      supports_system_prompts = $true
      supports_streaming = $true
      supports_function_calling = $true
      supports_json_mode = $true
      supports_images = $true
      supports_temperature = $true
      allow_code_generation = $true
      max_image_size_mb = 32.0
    },
    @{
      model_name = "gemini-3.8-flash"
      friendly_name = "Gemini 3.8 Flash"
      aliases = @("flash38")
      intelligence_score = 16
      description = "Balanced Gemini 3.8 Flash model for code review and reasoning"
      context_window = 1048576
      max_output_tokens = 65536
      max_thinking_tokens = 24576
      supports_extended_thinking = $true
      supports_system_prompts = $true
      supports_streaming = $true
      supports_function_calling = $true
      supports_json_mode = $true
      supports_images = $true
      supports_temperature = $true
      allow_code_generation = $true
      max_image_size_mb = 32.0
    },
    @{
      model_name = "gemini-3.1-pro-preview"
      friendly_name = "Gemini 3.1 Pro Preview"
      aliases = @("pro", "gemini-pro", "gemini3")
      intelligence_score = 18
      description = "Deep reasoning Pro model (requires Pro tier quota / billing)"
      context_window = 1048576
      max_output_tokens = 65536
      max_thinking_tokens = 32768
      supports_extended_thinking = $true
      supports_system_prompts = $true
      supports_streaming = $true
      supports_function_calling = $true
      supports_json_mode = $true
      supports_images = $true
      supports_temperature = $true
      allow_code_generation = $true
      max_image_size_mb = 32.0
    }
  )
}

$modelsJson = $modelsObj | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($modelsPath, $modelsJson, (New-Object System.Text.UTF8Encoding $false))

$uvxCmd = (Get-Command uvx -ErrorAction SilentlyContinue).Source
if (-not $uvxCmd) { $uvxCmd = "$env:USERPROFILE\.local\bin\uvx.exe" }

$existingServers = [ordered]@{}
if (Test-Path $mcpConfigPath) {
  try {
    $oldCfg = [System.IO.File]::ReadAllText($mcpConfigPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    if ($oldCfg.mcpServers) {
      foreach ($prop in $oldCfg.mcpServers.PSObject.Properties) {
        if ($prop.Name -notin @('notebooks', 'visualization', 'data-agent-kit', 'datacloud_gcs_remote', 'pal', 'context7', 'playwright')) {
          $existingServers[$prop.Name] = $prop.Value
        }
      }
    }
  } catch {
    "Peringatan: gagal membaca mcp_config lama, membuat config bersih baru."
  }
}

$servers = [ordered]@{
  pal = [ordered]@{
    command = $uvxCmd
    args = @(
      "--native-tls",
      "--with",
      "mcp<2",
      "--from",
      "git+https://github.com/BeehiveInnovations/pal-mcp-server.git",
      "pal-mcp-server"
    )
    env = [ordered]@{
      DEFAULT_MODEL = "gemini-3.5-flash-lite"
      GEMINI_MODELS_CONFIG_PATH = $modelsPath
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

foreach ($k in $existingServers.Keys) {
  $servers[$k] = $existingServers[$k]
}

$mcpRoot = [ordered]@{ mcpServers = $servers }
$mcpJson = $mcpRoot | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($mcpConfigPath, $mcpJson, (New-Object System.Text.UTF8Encoding $false))

foreach ($p in @($modelsPath, $mcpConfigPath)) {
  $b = [System.IO.File]::ReadAllBytes($p)[0..2]
  "$p -> first 3 bytes: " + (($b | ForEach-Object { $_.ToString('X2') }) -join ' ')
}

cmd /c "agy mcp list 2>&1"
```

*(Fallback Windows: Jika `context7` atau `playwright` gagal start dengan `"command": "npx"`, ubah `"command"` menjadi `"cmd"` dan awali `args` dengan `"/c", "npx"`.)*

Selanjutnya pasang Chromium Playwright dan lakukan uji ping nyata:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
cmd /c "npx -y playwright install chromium 2>&1"
"exit playwright: $LASTEXITCODE"
```

Kemudian jalankan uji handshake & ping nyata ke `pal` (menggunakan `GEMINI_API_KEY` dari `[Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")` + `GEMINI_MODELS_CONFIG_PATH`) dan ke `context7` via skrip Python di folder temporary:
- Verifikasi `pal` mengembalikan balasan teks nyata (misal `PAL_PING_OK`, bukan `API_KEY_INVALID`). Jika `API_KEY_INVALID`, hentikan dan minta pengguna membuat key baru di `https://aistudio.google.com/apikey` lalu `setx GEMINI_API_KEY "..."`.
- Jika `pal` & `context7` lolos uji ping nyata, langsung lanjut ke **Tahap 5**.

---

### TAHAP 5 — Instalasi Awesome Skills (Vercel) + 3 Custom Skills (UTF-8 Tanpa BOM)
Jalankan skrip PowerShell 5.1 berikut:

```powershell
$ErrorActionPreference = 'Stop'
$baseSkillDir = "$env:USERPROFILE\.agents\skills"
New-Item -ItemType Directory -Force -Path $baseSkillDir | Out-Null

$vercelTemp = "$env:TEMP\vercel-skills"
if (Test-Path $vercelTemp) { Remove-Item -Recurse -Force $vercelTemp }
git -c http.sslBackend=openssl clone --depth 1 https://github.com/vercel-labs/agent-skills.git $vercelTemp
if ($LASTEXITCODE -ne 0) { throw "git clone vercel-skills gagal ($LASTEXITCODE)" }
Copy-Item -Path "$vercelTemp\skills\*" -Destination "$baseSkillDir\" -Recurse -Force

$utf8NoBom = New-Object System.Text.UTF8Encoding $false

New-Item -ItemType Directory -Force -Path "$baseSkillDir\goal-to-spec-mandor" | Out-Null
$mandorSkill = @'
---
name: goal-to-spec-mandor
description: Mengubah ide kasar atau goal sederhana pengguna menjadi dokumen spesifikasi teknis (SPEC.md dan TASKS.md) melalui wawancara terstruktur sebelum mulai coding.
---
# Mandor Spesifikasi (Goal-to-Spec)
1. **Jangan Langsung Coding:** Jika pengguna hanya memberi goal kasar, ajukan 3-5 pertanyaan klarifikasi singkat (target pengguna, fitur utama, gaya desain, dan integrasi).
2. **Satu Sumber Kebenaran:** Gunakan skill ini HANYA untuk proyek cepat tanpa BMAD. Jika proyek memakai `/bmad setup`, jadikan `_bmad-output/` sebagai satu-satunya acuan.
3. **Susun Blueprint:** Setelah pengguna menjawab, buat file `SPEC.md` dan `TASKS.md` di root proyek berisi rincian fitur, struktur file, dan checklist tugas bernomor urut.
4. **Minta Persetujuan:** Tampilkan ringkasan `TASKS.md` dan minta pengguna mengetik "Lanjut kerjakan Tugas 1" sebelum mulai menulis kode.
'@
[System.IO.File]::WriteAllText("$baseSkillDir\goal-to-spec-mandor\SKILL.md", $mandorSkill, $utf8NoBom)

New-Item -ItemType Directory -Force -Path "$baseSkillDir\gemini-auditor-loop" | Out-Null
$auditorSkill = @'
---
name: gemini-auditor-loop
description: Mewajibkan pemeriksaan kode dan tampilan menggunakan Gemini melalui PAL MCP Server serta Playwright, lalu mencatat seluruh feedback mentah ke AUDIT_LOG.md.
---
# Protokol Audit Gemini & Pencatatan Feedback
1. **Model Aktif (`pal`):** Gunakan `DEFAULT_MODEL` aktif (`gemini-3.5-flash-lite`) atau model lain yang terdaftar di `$env:USERPROFILE\.gemini\config\pal_gemini_models.json` (`gemini-3.8-flash` / `gemini-3.1-pro-preview` bila kuota/billing tersedia). Jangan memanggil model legacy yang sudah 404 (`gemini-2.5-*`, `gemini-2.0-*`, `gemini-3-pro-preview`).
2. **Audit Kode Wajib (Alur Multi-Step `pal:codereview`):**
   Setiap selesai mengerjakan 1 tugas dari `TASKS.md` / `_bmad-output/`, jalankan tool `codereview` dari MCP `pal` sampai tuntas (bukan berhenti di langkah 1):
   - **Langkah 1 (`step_number: 1`, `total_steps: 2`, `next_step_required: true`):** Kirim `step` (strategi review + kriteria tugas), `relevant_files` (path absolut lengkap seluruh file yang diubah), `findings` (ringkasan awal), dan `model` aktif. Ambil `continuation_id` dari respons.
   - **Langkah 2 / Final (`step_number: 2`, `total_steps: 2`, `next_step_required: false`, `continuation_id` dari langkah 1):** Kirim hasil pemeriksaan + `relevant_files` kunci agar `pal` menjalankan analisis akhir (expert analysis) oleh Gemini dan mengembalikan daftar kritik/temuan nyata.
3. **Catat Feedback Mentah:** Wajib salin dan simpan seluruh isi feedback/kritik asli dari Gemini ke dalam file `AUDIT_LOG.md` di root proyek (diurutkan berdasarkan nomor tugas dan timestamp).
4. **Perbaikan Revisi:** Jika Gemini menemukan bug, celah keamanan, atau ketidaksesuaian goal, wajib perbaiki kode terlebih dahulu sebelum melapor ke pengguna.
5. **Tes Browser Otomatis:** Gunakan MCP `playwright` untuk membuka website lokal, mengecek console error (wajib 0 error), dan memastikan elemen UI tampil rapi.
6. **Rem Anti-Loop:** Maksimal lakukan 2 putaran revisi per tugas. Jika masih bermasalah setelah 2 kali putaran, BERHENTI dan laporkan ringkasan masalahnya ke pengguna untuk keputusan.
'@
[System.IO.File]::WriteAllText("$baseSkillDir\gemini-auditor-loop\SKILL.md", $auditorSkill, $utf8NoBom)

New-Item -ItemType Directory -Force -Path "$baseSkillDir\modern-web-builder" | Out-Null
$webSkill = @'
---
name: modern-web-builder
description: Membangun website modern, responsif, dan bebas kode usang dengan menarik dokumentasi terbaru lewat Context7 MCP.
---
# Standar Pembangunan Website Modern
1. **Dokumentasi Terbaru:** Sebelum memakai framework atau library (Tailwind CSS, React, Next.js, Vite, dll.), panggil MCP `context7` untuk mengambil sintaks versi terbaru agar bebas halusinasi kode lama.
2. **Desain Responsif & Rapi:** Pastikan tampilan wajib mobile-first, kontras warna nyaman dibaca, animasi halus, dan tidak ada link atau tombol mati.
3. **Kode Modular:** Pisahkan struktur HTML/komponen, styling, dan logika JavaScript secara rapi agar mudah diaudit oleh Gemini.
'@
[System.IO.File]::WriteAllText("$baseSkillDir\modern-web-builder\SKILL.md", $webSkill, $utf8NoBom)

foreach ($name in @('goal-to-spec-mandor', 'gemini-auditor-loop', 'modern-web-builder')) {
  $p = "$baseSkillDir\$name\SKILL.md"
  $b = [System.IO.File]::ReadAllBytes($p)[0..2]
  "$name -> bytes: " + (($b | ForEach-Object { $_.ToString('X2') }) -join ' ')
}

Get-ChildItem $baseSkillDir -Directory | Select-Object -ExpandProperty Name
```

Pastikan ketiga custom `SKILL.md` memiliki header byte `2D 2D 2D` (`---`, bukan `EF BB BF`). Langsung lanjut ke **Tahap 6A**.

---

### TAHAP 6A — Inisialisasi Proyek Smoke Test, `AGENTS.md` (Bagian 1–6) & Persiapan 1x Restart
Buat proyek tes di `$env:USERPROFILE\antigravity-smoke-test`, pasang `AGENTS.md`, `SPEC.md`, `TASKS.md`, dan buat Git checkpoint pertama (PowerShell 5.1 tanpa `&&`):

```powershell
$ErrorActionPreference = 'Stop'
$proj = "$env:USERPROFILE\antigravity-smoke-test"
New-Item -ItemType Directory -Force -Path $proj | Out-Null
Set-Location $proj
if (-not (Test-Path "$proj\.git")) { git init }
if (-not (git config user.name)) { git config user.name "Developer" }
if (-not (git config user.email)) { git config user.email "dev@local.invalid" }

$utf8NoBom = New-Object System.Text.UTF8Encoding $false

$agentsContent = @'
# MASTER GUARDRAILS & ATURAN KERJA PROYEK (WAJIB DIPATUHI 100%)

## 1. ZONA MERAH: LARANGAN MUTLAK (ANTI-HAPUS & ANTI-RUSAK)
AI DILARANG KERAS menjalankan tindakan berikut tanpa persetujuan eksplisit tertulis dari pengguna:
- **Dilarang Menghapus Massal:** Dilarang menjalankan `rm -rf`, `del /s /q`, `Remove-Item -Recurse -Force`, atau menghapus folder proyek/database.
- **Dilarang Reset Paksa Git:** Dilarang menjalankan `git reset --hard`, `git clean -fd`, atau `git push --force`.
- **Dilarang Menimpa File Konfigurasi Sensitif:** Dilarang menghapus atau mengosongkan `.env`, `mcp_config.json`, `AGENTS.md`, `SPEC.md`, `TASKS.md`, atau `AUDIT_LOG.md`.
- **Dilarang Menulis Kode Terpotong (No Lazy Placeholders):** Saat mengedit file, dilarang menghapus kode lama atau menggantinya dengan komentar seperti `// ... kode lainnya sama`. Gunakan targeted edit dan pertahankan seluruh fungsi yang sudah berjalan normal.

## 2. PROTOKOL PENGAMANAN (GIT CHECKPOINT)
- **Wajib Backup Sebelum Edit (PowerShell 5.1 tanpa `&&`):** Sebelum memulai tugas baru atau mengubah lebih dari 2 file, WAJIB jalankan:
  `git add .; if ($?) { git commit -m "checkpoint sebelum tugas X" }`

## 3. PROTOKOL ANTI-HALUSINASI (EVIDENCE-FIRST)
- **Baca Dulu, Baru Edit:** Dilarang menebak isi file, struktur folder, atau nama variabel. Selalu baca file terkait sebelum mengedit.
- **Wajib Cek Dokumentasi Terbaru:** Sebelum menulis sintaks framework/library, WAJIB gunakan MCP `context7`.
- **Dilarang Mengaku "Sudah Jalan" Tanpa Bukti:** Wajib jalankan server lokal/build dan verifikasi 0 console error via MCP `playwright`.
- **Jujur Jika Tidak Tahu:** Jika menemui error tidak jelas, BERHENTI dan tanyakan ke pengguna.

## 4. PROTOKOL FOKUS & PRIORITAS MANDOR (SCOPE LOCK)
- **Satu Sumber Kebenaran (Anti-Bentrok):** Jika proyek menggunakan `/bmad setup`, jadikan `_bmad-output/` sebagai satu-satunya acuan. Gunakan `goal-to-spec-mandor` (`SPEC.md` & `TASKS.md`) HANYA untuk proyek cepat tanpa BMAD.
- **Kerjakan 1 Tugas per Sesi:** Fokus hanya pada 1 nomor tugas aktif. Dilarang melakukan refactoring pada fitur lain yang sudah berjalan normal.

## 5. PROTOKOL AUDIT GEMINI & REM DARURAT
- **Model Aktif & Multi-Step `pal:codereview`:** Setiap selesai 1 tugas, WAJIB panggil tool `codereview` dari MCP `pal` hingga tuntas (`step_number: 1` -> `step_number: 2` dengan `continuation_id` dan `next_step_required: false`) menggunakan `DEFAULT_MODEL` aktif (`gemini-3.5-flash-lite` atau model yang terdaftar di `$env:USERPROFILE\.gemini\config\pal_gemini_models.json`) serta menyertakan kode yang diubah + kriteria tugas.
- **Transparansi Log:** Wajib salin seluruh feedback mentah dari Gemini ke file `AUDIT_LOG.md` (urut berdasarkan nomor tugas dan waktu).
- **Batas Maksimal 2 Putaran:** Maksimal lakukan 2 kali revisi berdasarkan feedback Gemini per tugas. Jika setelah 2 putaran masih error, WAJIB BERHENTI dan laporkan ringkasannya ke pengguna.

## 6. PROTOKOL CONDITIONAL AUTO-PROCEED
Agent BOLEH melanjutkan otomatis antar sub-langkah teknis di dalam **1 tugas aktif** HANYA JIKA seluruh syarat berikut terpenuhi:
1. Tidak ada perintah **Zona Merah** yang dijalankan atau direncanakan.
2. **Git Checkpoint** sebelum tugas aktif sudah tercatat (`git commit` berhasil).
3. Perubahan tetap berada di dalam **scope tugas aktif** pada `TASKS.md` atau `_bmad-output/`.
4. Hasil audit `pal:codereview` bersih (atau revisi masih `<= 2` putaran) dan verifikasi `playwright` menunjukkan **0 console error**.

Agent **WAJIB BERHENTI** dan meminta keputusan pengguna bila salah satu kondisi berikut muncul:
- Terdapat ambiguitas pada `SPEC.md` / kebutuhan pengguna.
- Dibutuhkan perintah yang menyentuh Zona Merah atau perubahan konfigurasi sensitif.
- Masih terdapat bug/error setelah **2 putaran revisi**.
- 1 tugas telah selesai sepenuhnya — laporkan hasil dan tunggu perintah pengguna sebelum masuk ke tugas berikutnya.
'@
[System.IO.File]::WriteAllText("$proj\AGENTS.md", $agentsContent, $utf8NoBom)

$specContent = @'
# SPEC.md — Katalog Jasa Videografi (Smoke Test)

## Ringkasan Tujuan
Mini-web statis 1 halaman responsif (*mobile-first*) untuk menampilkan 2 paket jasa videografi dan tombol pemesanan WhatsApp otomatis.

## Fitur Wajib (Tugas 1)
1. Header semantik & Hero section.
2. 2 Paket layanan dengan tombol pilih paket (`aria-pressed`).
3. Tombol CTA WhatsApp terformat aman (`encodeURIComponent`) + `<link rel="icon" href="data:," />` agar 0 error 404 di browser.
'@
[System.IO.File]::WriteAllText("$proj\SPEC.md", $specContent, $utf8NoBom)

$tasksContent = @'
# TASKS.md — Daftar Tugas Smoke Test

- [ ] **Tugas 1:** Bangun mini-web katalog jasa videografi (`index.html`, `styles.css`, `app.js`), audit via `pal:codereview` ke `AUDIT_LOG.md`, dan verifikasi 0 console error via `playwright`.
'@
[System.IO.File]::WriteAllText("$proj\TASKS.md", $tasksContent, $utf8NoBom)

git add .; if ($?) { git commit -m "checkpoint sebelum tugas 1" }
git log --oneline -n 3
```

**Titik Henti Wajib 1x Restart IDE:**
Setelah Tahap 6A berhasil, sampaikan pesan singkat kepada pengguna:
1. Tahap 0–6A sudah terpasang dan terverifikasi.
2. Minta pengguna **menutup penuh dan membuka ulang Antigravity IDE (1x Restart)** agar IDE memuat ulang PATH (`uvx`, `agy`), `GEMINI_API_KEY`, plugin `bmad`, 3 Custom Skills, dan 3 server MCP (`pal`, `context7`, `playwright`).
3. Minta pengguna membuka **New Chat** di folder `$env:USERPROFILE\antigravity-smoke-test`, memastikan di panel **Manage MCP Servers** ketiga server (`pal`, `context7`, `playwright`) berstatus aktif, lalu mengetik: **`Lanjutkan Tahap 6B Smoke Test`**.

---

### TAHAP 6B — Smoke Test End-to-End (Wajib Lulus 6/6 Gerbang PASS)
Saat pengguna mengetik **`Lanjutkan Tahap 6B Smoke Test`**, jalankan siklus penuh secara otomatis:
1. Cek `context7` (`resolve-library-id` + `query-docs`) untuk referensi dokumentasi terbaru (**PASS 4 bagian `context7`**).
2. Tulis kode modular Tugas 1 (`index.html`, `styles.css`, `app.js`, UTF-8 tanpa BOM) sesuai `SPEC.md`.
3. Jalankan `pal:codereview` multi-step sampai tuntas (`step_number: 1` → `step_number: 2` + `continuation_id`) menggunakan `DEFAULT_MODEL` aktif, lalu salin **seluruh feedback mentah Gemini** ke `AUDIT_LOG.md` (**PASS 3 & PASS 5**).
4. Jalankan server HTTP lokal (`python -m http.server 8765 --bind 127.0.0.1`), buka `http://127.0.0.1:8765/index.html` lewat `playwright:browser_navigate`, cek `browser_snapshot` dan `browser_console_messages` (**0 Errors, 0 Warnings**; revisi maks 2 putaran bila ada error), lalu tutup browser dan matikan server (**PASS 4 bagian `playwright` & PASS 6**).
5. Tandai `[x]` di `TASKS.md`, lakukan commit akhir PowerShell 5.1 (`git add .; if ($?) { git commit -m "tugas 1 selesai - lolos audit gemini dan playwright" }`).

**Gerbang Verifikasi Wajib (DILARANG menyatakan siap pakai sebelum semua 6 PASS terverifikasi nyata):**
- [ ] **PASS 1:** `git`, `node` (v22+), `agy`, dan `uvx` terdeteksi tanpa error di PowerShell.
- [ ] **PASS 2:** `/bmad` dan 3 Custom Skills (`goal-to-spec-mandor`, `gemini-auditor-loop`, `modern-web-builder`) aktif terbaca di Antigravity.
- [ ] **PASS 3:** `pal` berhasil menerima balasan teks review nyata dari Gemini (bukan `API_KEY_INVALID`).
- [ ] **PASS 4:** `context7` menarik dokumentasi terbaru dan `playwright` membuka browser lokal tanpa console error.
- [ ] **PASS 5:** File `AUDIT_LOG.md` tercipta di root proyek berisi feedback mentah Gemini.
- [ ] **PASS 6:** Siklus penuh (Mandor → Git Checkpoint → Coding → Audit Gemini → Revisi maks 2x → Preview Playwright 0 error → Git commit) berhasil 1 kali tanpa macet.

---

### TAHAP 7 — Serah Terima & 4 Template Prompt Harian
Setelah 6/6 PASS terpenuhi, berikan 4 template prompt harian siap copy-paste kepada pengguna:
1. **Memulai Proyek Baru (Fase Mandor)** — wawancara 3–5 pertanyaan, pilih 1 sumber kebenaran (`_bmad-output/` untuk proyek besar via `/bmad setup`, atau `SPEC.md` + `TASKS.md` via `goal-to-spec-mandor` untuk proyek cepat).
2. **Mengerjakan 1 Tugas + Audit + Conditional Auto-Proceed** — Git checkpoint PowerShell 5.1 → `context7` → coding modular → `pal:codereview` 2-step ke `AUDIT_LOG.md` → `playwright` 0 console error → berhenti per tugas.
3. **Melanjutkan Proyek di Sesi New Chat** — baca `AGENTS.md`, `SPEC.md`/`_bmad-output/`, `TASKS.md`, `AUDIT_LOG.md`, dan `git log` sebelum lanjut ke tugas berikutnya.
4. **Penanganan Stuck / Revisi UI** — cek bukti via `playwright`, rujuk `context7`, targeted edit tanpa *lazy placeholder*, audit ulang (maks 2 putaran revisi).
