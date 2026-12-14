# BUKU PANDUAN LENGKAP: AGENT-TO-AGENT CODING ARCHITECTURE
**Membangun Tim AI Mandor – Pekerja – Auditor di Antigravity IDE (Windows PowerShell 5.1)**

> **Tujuan Buku Ini:** Membantu siapa pun (termasuk pengguna yang hanya punya ide kasar dalam bahasa sehari-hari) menyulap **Antigravity IDE di Windows** menjadi pabrik software AI-ke-AI yang terstruktur, aman dari hapus massal, diaudit silang oleh model Gemini lain, dan diuji di browser Chromium sungguhan — cukup dengan **melampirkan 1 file prompt** (`LAMPIRKAN_PROMPT_1X_RUN.md`) dan mengetik **`Jalankan sampai tuntas`**.

---

## DAFTAR ISI
1. **Bab 1:** Visi, Tujuan & Arsitektur *Mandor – Pekerja – Auditor*
2. **Bab 2:** Tahap Persiapan Wajib (Link & Cara Ambil Gemini API Key Tanpa Bocor)
3. **Bab 3:** Cara Pakai "1x Lampirkan & Jalankan" di Antigravity IDE Teman
4. **Bab 4:** Master Prompt 1x-Run & Seluruh Kodingan Konfigurasi
5. **Bab 5:** 10 Jebakan Nyata di Windows & Solusi yang Sudah Tertanam
6. **Bab 6:** 6 Gerbang Verifikasi Wajib (PASS 1–6) & Troubleshooting Cepat
7. **Bab 7:** 4 Template Prompt Harian Siap Copy-Paste

---

## BAB 1 — Visi, Tujuan & Arsitektur Agent-to-Agent

### 1.1 Masalah yang Dipecahkan
Membuat website atau aplikasi dengan AI sering gagal karena tiga hal klasik:
1. **AI langsung ngoding tanpa rencana** → hasilnya berantakan dan melenceng dari maunya pengguna.
2. **AI memakai sintaks library versi lama** → muncul error kompilasi atau tampilan rusak.
3. **Tidak ada yang mengaudit dan menguji** → AI mengaku *"sudah jalan"*, padahal halaman error di browser atau file proyek malah ter-reset.

### 1.2 Solusi: Sistem Kolaborasi 3 Peran (Mandor – Pekerja – Auditor)
Sistem ini memisahkan AI menjadi tiga peran yang saling mengawasi:

| Peran | Komponen / Tool | Tugas Utama |
|---|---|---|
| **Mandor** | Plugin **BMAD-METHOD** (`/bmad`) & skill `goal-to-spec-mandor` | Mewawancarai pengguna (3–5 pertanyaan), memecah ide kasar menjadi `_bmad-output/` atau `SPEC.md` + `TASKS.md`. |
| **Pekerja** | **Antigravity IDE** + MCP **Context7** (`@upstash/context7-mcp`) + skill `modern-web-builder` | Membuat *Git Checkpoint*, menarik dokumentasi versi terbaru lewat `context7`, lalu menulis kode modular 1 tugas per sesi. |
| **Auditor** | MCP **PAL** (`pal-mcp-server` → Gemini API) + MCP **Playwright** + skill `gemini-auditor-loop` | Menjalankan `pal:codereview` 2-langkah, mencatat seluruh kritik mentah ke **`AUDIT_LOG.md`**, dan mengecek halaman lokal di Chromium hingga **0 console error** (maks 2 putaran revisi). |
| **Sabuk Pengaman** | **`AGENTS.md`** (Bagian 1–6) + Git | Melarang perintah hapus massal/reset paksa, wajib commit sebelum tugas, mengunci scope, dan mengatur *Conditional Auto-Proceed*. |

```mermaid
flowchart LR
  U["Ide Kasar Pengguna"] --> M["Mandor: Wawancara 3-5 Pertanyaan"]
  M --> S["SPEC.md + TASKS.md atau _bmad-output"]
  S --> G["Git Checkpoint PowerShell 5.1"]
  G --> C["Context7: Cek Dokumentasi Terbaru"]
  C --> P["Pekerja: Coding 1 Tugas Modular"]
  P --> A["Auditor PAL: codereview 2-Step ke Gemini"]
  A --> L["Salin Kritik Mentah ke AUDIT_LOG.md"]
  L --> D{"Lolos & 0 Error?"}
  D -- "Revisi ke-1 atau ke-2" --> P
  D -- "Masih gagal setelah 2x" --> H["STOP & Lapor Pengguna"]
  D -- "Ya" --> W["Playwright: Tes Browser Lokal 0 Console Error"]
  W --> K["Git Commit Tugas Selesai & Tunggu Perintah Lanjut"]
```

### 1.3 Stack Resmi yang Digunakan
1. **BMAD-METHOD & Antigravity Plugin:** `https://github.com/bmad-code-org/BMAD-METHOD` dan `https://github.com/bmad-code-org/bmad-plugins`
2. **PAL MCP Server (Auditor Gemini):** `https://github.com/BeehiveInnovations/pal-mcp-server`
3. **Context7 MCP (Dokumentasi Terbaru):** `https://github.com/upstash/context7` (`@upstash/context7-mcp@latest`)
4. **Playwright MCP (Tester Browser):** `https://github.com/microsoft/playwright-mcp` (`@playwright/mcp@latest`)
5. **Awesome Agent Skills:** `https://github.com/vercel-labs/agent-skills`

---

## BAB 2 — Tahap Persiapan Wajib (Link & Cara Ambil API Key Tanpa Bocor)

> [!IMPORTANT]
> **Keamanan Nomor Satu:** Jangan pernah menempelkan API Key asli ke dalam file yang dibagikan ke orang lain atau menyimpannya polos di `mcp_config.json`. Simpan API Key di **Windows User Environment Variable** (`GEMINI_API_KEY`).

### 2.1 Prasyarat Minimum PC Windows
Pastikan komputer teman Anda memenuhi syarat berikut sebelum memulai:
- **OS:** Windows 10 / Windows 11 (64-bit) dengan **Windows PowerShell 5.1** dan koneksi internet aktif.
- **Google Chrome** terpasang (diperlukan oleh Playwright MCP secara default).
- **Antigravity IDE** sudah terpasang dan sudah login.
- **Git for Windows** (`https://git-scm.com/downloads/win`), **Node.js LTS v22+** (`https://nodejs.org/`), dan **Python 3.11+** (`https://www.python.org/downloads/` — centang *"Add Python to PATH"* saat instalasi).

### 2.2 Cara Mengambil Gemini API Key Resmi (Beserta Link)
1. Buka halaman resmi **Google AI Studio API Keys**:
   `https://aistudio.google.com/apikey`
2. Login dengan akun Google Anda.
3. Klik tombol **Create API key** (pilih proyek Google Cloud atau buat proyek baru bila diminta).
4. Salin kunci yang muncul (umumnya berawalan `AIza...`, atau kunci proyek Google AI terbaru yang diberikan oleh AI Studio).
5. **Catatan Tier Kuota Model (Penting):**
   - Pada **Free Tier**, model cepat seperti **`gemini-3.5-flash-lite`** aktif dan stabil (`HTTP 200 OK`), sehingga kita jadikan `DEFAULT_MODEL` di `pal`.
   - Model kelas **Pro** (`gemini-3.1-pro-preview`) sering terkena limit kuota *free tier* (`HTTP 429 RESOURCE_EXHAUSTED`). Jika teman Anda ingin memakai model Pro untuk audit mendalam, aktifkan *billing* pada proyek Google Cloud terkait di `https://console.cloud.google.com/` lalu ubah `DEFAULT_MODEL` di `mcp_config.json` menjadi `"gemini-3.1-pro-preview"`.

### 2.3 Cara Menyimpan API Key ke Windows Environment Variable
Buka **PowerShell** biasa di Windows teman Anda, lalu jalankan perintah ini (ganti isi dalam tanda kutip dengan API Key milik Anda sendiri):

```powershell
setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"
```

Verifikasi bahwa kunci sudah tersimpan di registry User Windows:

```powershell
$saved = [Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")
if ([string]::IsNullOrWhiteSpace($saved)) {
  "GAGAL: GEMINI_API_KEY masih kosong"
} else {
  "BERHASIL tersimpan di User Env | panjang karakter: " + $saved.Length
}
```

### 2.4 Transparansi Teknis tentang Mode "1x Jalan Otomatis"
Agar jujur dan tidak ada langkah yang macet diam-diam, ada **2 aksi singkat di pihak manusia** yang memang wajib dilakukan demi keamanan Windows & Antigravity:
1. **1x Setel `GEMINI_API_KEY` lewat `setx`** di awal (atau saat diminta di Tahap 0), supaya key rahasia tidak tertulis polos di riwayat chat maupun file konfigurasi.
2. **1x Restart penuh Antigravity IDE** antara **Tahap 6A** dan **Tahap 6B** agar aplikasi IDE memuat ulang `PATH` (`uvx`, `agy`), Environment Variable (`GEMINI_API_KEY`), plugin `bmad`, 3 Custom Skills, serta mengikat ulang seluruh tool server MCP (`pal`, `context7`, `playwright`) di **New Chat**.

---

## BAB 3 — Cara Pakai "1x Lampirkan & Jalankan" di Antigravity IDE Teman

### 3.1 Cara A — Paling Praktis: Lampirkan File `LAMPIRKAN_PROMPT_1X_RUN.md`
1. Kirimkan dua file berikut ke teman Anda:
   - `BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md` (untuk dibaca sebagai panduan).
   - `LAMPIRKAN_PROMPT_1X_RUN.md` (untuk dilampirkan ke AI Antigravity IDE).
2. Pastikan teman Anda sudah menjalankan `setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"` di PowerShell (Bab 2.3).
3. Buka **Antigravity IDE** pada folder kerja kosong (atau workspace baru).
4. Buka chat baru (**New Chat**), lampirkan file **`LAMPIRKAN_PROMPT_1X_RUN.md`**, lalu ketik satu kalimat ini:
   ```text
   Jalankan sampai tuntas
   ```
5. AI akan mengeksekusi **Tahap 0 → Tahap 6A secara beruntun tanpa berhenti per tahap** (memeriksa prasyarat, memasang `uv`/`agy` jika belum ada, memasang `bmad`, mengonfigurasi `mcp_config.json` tanpa BOM + `pal_gemini_models.json`, memasang Chromium Playwright, menguji ping `pal` & `context7`, memasang Vercel + 3 Custom Skills, dan menyiapkan folder `antigravity-smoke-test` beserta `AGENTS.md`).
6. Saat AI berhenti di akhir **Tahap 6A**: tutup penuh & buka ulang **Antigravity IDE (1x Restart)**, buka folder proyek tes `antigravity-smoke-test`, pastikan ketiga MCP (`pal`, `context7`, `playwright`) aktif di panel **Manage MCP Servers**, buka **New Chat**, lalu ketik:
   ```text
   Lanjutkan Tahap 6B Smoke Test
   ```
7. AI menyelesaikan *Smoke Test End-to-End* hingga **6/6 PASS** dan menampilkan 4 Template Prompt Harian.

### 3.2 Cara B — Copy-Paste Langsung
Jika tidak ingin melampirkan file, buka `LAMPIRKAN_PROMPT_1X_RUN.md`, salin seluruh isinya, tempel ke chat baru Antigravity IDE, lalu akhiri dengan kalimat **`Jalankan sampai tuntas`**.

### 3.3 Pengaturan Approval Terminal Selama vs Sesudah Instalasi
- **Selama proses instalasi otomatis (Tahap 1–6A):** teman Anda boleh menyetujui perintah setup di terminal atau mengaktifkan auto-approve sementara khusus sesi instalasi agar tidak perlu klik berulang kali.
- **Sesudah instalasi selesai (kerja harian):** WAJIB kembalikan setelan terminal agent di **Settings → Agent** ke mode **Ask / Request Approval** sebagai lapisan pertahanan ganda mendampingi `AGENTS.md`.

---

## BAB 4 — Master Prompt 1x-Run & Seluruh Kodingan Konfigurasi

Seluruh isi **Master Prompt 1x-Run** telah dikemas lengkap dan siap pakai di file terpisah **`LAMPIRKAN_PROMPT_1X_RUN.md`** agar langsung bisa dilampirkan tanpa terpotong. Di bawah ini adalah rincian kodingan inti yang tertanam di dalamnya sebagai referensi teknis dan audit.

### 4.1 Struktur `mcp_config.json` Bersih (Tanpa API Key Polos & Tanpa BOM)
Gunakan skrip generator PowerShell berikut untuk menulis `$env:USERPROFILE\.gemini\config\mcp_config.json` secara dinamis (otomatis mendeteksi path `uvx.exe` milik PC mana pun dan mempertahankan server MCP tambahan yang mungkin sudah dimiliki pengguna):

```powershell
$geminiCfgDir = "$env:USERPROFILE\.gemini\config"
New-Item -ItemType Directory -Force -Path $geminiCfgDir | Out-Null

$modelsPath = Join-Path $geminiCfgDir "pal_gemini_models.json"
$mcpConfigPath = Join-Path $geminiCfgDir "mcp_config.json"

$uvxCmd = (Get-Command uvx -ErrorAction SilentlyContinue).Source
if (-not $uvxCmd) { $uvxCmd = "$env:USERPROFILE\.local\bin\uvx.exe" }

$mcpObj = [ordered]@{
  mcpServers = [ordered]@{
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
}

$jsonText = $mcpObj | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($mcpConfigPath, $jsonText, (New-Object System.Text.UTF8Encoding $false))
```

Contoh format JSON hasil jadinya (catatan: ganti `C:\\Users\\NAMA_USER` sesuai profil Windows masing-masing bila menulis manual):

```json
{
  "mcpServers": {
    "pal": {
      "command": "C:\\Users\\NAMA_USER\\.local\\bin\\uvx.exe",
      "args": [
        "--native-tls",
        "--with",
        "mcp<2",
        "--from",
        "git+https://github.com/BeehiveInnovations/pal-mcp-server.git",
        "pal-mcp-server"
      ],
      "env": {
        "DEFAULT_MODEL": "gemini-3.5-flash-lite",
        "GEMINI_MODELS_CONFIG_PATH": "C:\\Users\\NAMA_USER\\.gemini\\config\\pal_gemini_models.json"
      }
    },
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp@latest"]
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

### 4.2 Katalog Model Aktif `pal_gemini_models.json`
Karena 5 model bawaan `pal-mcp-server` v9.8.2 (`gemini-2.5-*`, `gemini-2.0-*`, `gemini-3-pro-preview`) sudah *deprecated* (`HTTP 404`), file JSON berikut wajib dihubungkan melalui `GEMINI_MODELS_CONFIG_PATH`:

```json
{
  "models": [
    {
      "model_name": "gemini-3.5-flash-lite",
      "friendly_name": "Gemini 3.5 Flash-Lite",
      "aliases": ["flash", "flashlite", "flash-lite"],
      "intelligence_score": 14,
      "description": "Fast Gemini 3.5 Flash-Lite model (active on free/standard API tier)",
      "context_window": 1048576,
      "max_output_tokens": 65536,
      "supports_extended_thinking": false,
      "supports_system_prompts": true,
      "supports_streaming": true,
      "supports_function_calling": true,
      "supports_json_mode": true,
      "supports_images": true,
      "supports_temperature": true,
      "allow_code_generation": true,
      "max_image_size_mb": 32.0
    },
    {
      "model_name": "gemini-3.8-flash",
      "friendly_name": "Gemini 3.8 Flash",
      "aliases": ["flash38"],
      "intelligence_score": 16,
      "description": "Balanced Gemini 3.8 Flash model for code review and reasoning",
      "context_window": 1048576,
      "max_output_tokens": 65536,
      "max_thinking_tokens": 24576,
      "supports_extended_thinking": true,
      "supports_system_prompts": true,
      "supports_streaming": true,
      "supports_function_calling": true,
      "supports_json_mode": true,
      "supports_images": true,
      "supports_temperature": true,
      "allow_code_generation": true,
      "max_image_size_mb": 32.0
    },
    {
      "model_name": "gemini-3.1-pro-preview",
      "friendly_name": "Gemini 3.1 Pro Preview",
      "aliases": ["pro", "gemini-pro", "gemini3"],
      "intelligence_score": 18,
      "description": "Deep reasoning Pro model (requires Pro tier quota / billing)",
      "context_window": 1048576,
      "max_output_tokens": 65536,
      "max_thinking_tokens": 32768,
      "supports_extended_thinking": true,
      "supports_system_prompts": true,
      "supports_streaming": true,
      "supports_function_calling": true,
      "supports_json_mode": true,
      "supports_images": true,
      "supports_temperature": true,
      "allow_code_generation": true,
      "max_image_size_mb": 32.0
    }
  ]
}
```

### 4.3 Skrip Pemasang Awesome Skills + 3 Custom Skills (UTF-8 Tanpa BOM)
Ringkasan skrip yang dijalankan pada Tahap 5 di dalam `LAMPIRKAN_PROMPT_1X_RUN.md`:
- Meng-clone `https://github.com/vercel-labs/agent-skills.git` dengan `-c http.sslBackend=openssl` dan menyalin seluruh isinya ke `$env:USERPROFILE\.agents\skills\`.
- Menulis `goal-to-spec-mandor\SKILL.md`, `gemini-auditor-loop\SKILL.md`, dan `modern-web-builder\SKILL.md` menggunakan `[System.IO.File]::WriteAllText(..., (New-Object System.Text.UTF8Encoding $false))` agar dijamin bebas BOM (`2D 2D 2D`).

### 4.4 Ringkasan Isi Wajib `AGENTS.md` (Bagian 1–6)
Setiap proyek baru wajib memiliki `AGENTS.md` di root proyek yang memuat:
1. **Zona Merah:** Larangan `rm -rf`, `del /s /q`, `Remove-Item -Recurse -Force`, `git reset --hard`, `git clean -fd`, `git push --force`, menimpa file sensitif, dan *lazy placeholders*.
2. **Git Checkpoint PowerShell 5.1 (tanpa `&&`):** `git add .; if ($?) { git commit -m "checkpoint sebelum tugas X" }`.
3. **Anti-Halusinasi:** Baca dulu sebelum edit, cek `context7`, verifikasi 0 console error via `playwright`.
4. **Scope Lock:** `_bmad-output/` untuk proyek `/bmad setup`, `SPEC.md` + `TASKS.md` untuk proyek cepat; 1 tugas per sesi.
5. **Protokol Audit Gemini & Rem Darurat:** `pal:codereview` 2-langkah (`step_number: 1` → `step_number: 2` + `continuation_id`) memakai `DEFAULT_MODEL` aktif, salin seluruh feedback mentah ke `AUDIT_LOG.md`, maksimal 2 putaran revisi.
6. **Protokol Conditional Auto-Proceed:** Lanjut otomatis di dalam 1 tugas aktif hanya jika tidak menyentuh Zona Merah, checkpoint Git tercatat, berada di scope tugas aktif, dan lolos audit + 0 console error; berhenti antar tugas untuk konfirmasi pengguna.

---

## BAB 5 — 10 Jebakan Nyata di Windows & Solusi yang Sudah Tertanam

Seluruh solusi di bawah ini berasal dari uji lapangan nyata dan sudah ditanamkan langsung ke `LAMPIRKAN_PROMPT_1X_RUN.md`:

| # | Masalah Nyata yang Ditemukan | Dampak Jika Tidak Ditangani | Solusi yang Sudah Tertanam |
|---|---|---|---|
| 1 | **UTF-8 BOM (`\ufeff` / `EF BB BF`)** pada JSON & Markdown | `agy mcp list` error: `invalid character '\ufeff' looking for beginning of value` | Semua file `.json` & `.md` ditulis lewat `[System.IO.File]::WriteAllText` dengan `UTF8Encoding($false)`. |
| 2 | **Operator `&&`** di skrip PowerShell 5.1 | Error syntax `The token '&&' is not a valid statement separator` | Diganti dengan `;` dan `if ($?) { ... }`. |
| 3 | **Error SSL `schannel: SEC_E_UNTRUSTED_ROOT`** | `git clone` gagal saat mengunduh repo GitHub di balik proxy/antivirus HTTPS | Set `git config --global http.sslBackend openssl` + flag `-c http.sslBackend=openssl` dan `--native-tls` pada `uvx`. |
| 4 | **Installer `uv` & `agy` putus/timeout** | Prasyarat `MISSING`, `pal` dan `agy plugin` tidak bisa jalan | Disiapkan jalur fallback otomatis: `pip install --user uv` → `.local\bin`, serta `winget` / binary manifest resmi untuk `agy`. |
| 5 | **`pal-mcp-server` 9.8.2 crash terhadap `mcp==2.3.0`** | `AttributeError: 'Server' object has no attribute 'list_tools'` | Disematkan pin `"--with", "mcp<2"` pada argumen `uvx` di `mcp_config.json`. |
| 6 | **5 Model Gemini bawaan PAL sudah 404** | `pal` menolak model aktif atau API mengembalikan `404 NOT_FOUND` | Dibuat `pal_gemini_models.json` dan dihubungkan via `GEMINI_MODELS_CONFIG_PATH`. |
| 7 | **`pal:codereview` adalah workflow 2 langkah** | Memanggil 1x hanya berhenti di `pause_for_code_review` tanpa kritik Gemini | Skill `gemini-auditor-loop` mewajibkan `step_number: 1` lalu `step_number: 2` (`next_step_required: false`) dengan `continuation_id`. |
| 8 | **Kuota Free Tier Pro (`HTTP 429`) vs Flash-Lite (`HTTP 200`)** | Audit gagal terus dengan `RESOURCE_EXHAUSTED` pada akun gratis | `DEFAULT_MODEL` diset ke `gemini-3.5-flash-lite` (bisa dinaikkan ke `gemini-3.1-pro-preview` bila billing aktif). |
| 9 | **Binary Chromium Playwright belum terunduh** | Browser gagal terbuka saat verifikasi UI | Menjalankan `npx -y playwright install chromium` di Tahap 4. |
| 10 | **Sesi chat lama tidak mengikat ulang tool `context7` pasca-refresh** | Muncul error `tool resolve-library-id is not enabled for server context7` | Wajib 1x Restart IDE setelah Tahap 6A dan melanjutkan Tahap 6B di **New Chat**. |

---

## BAB 6 — 6 Gerbang Verifikasi Wajib & Panduan Troubleshooting

### 6.1 Checklist 6 Gerbang PASS (Definition of Done)
Sistem baru boleh dinyatakan siap dipakai untuk proyek nyata apabila keenam gerbang ini **PASS**:
- [ ] **PASS 1:** `git`, `node` (v22+), `agy`, dan `uvx` terdeteksi di PowerShell tanpa error.
- [ ] **PASS 2:** Plugin `bmad` (`/bmad`) dan 3 Custom Skills (`goal-to-spec-mandor`, `gemini-auditor-loop`, `modern-web-builder`) aktif terbaca di Antigravity.
- [ ] **PASS 3:** `pal` berhasil menerima balasan review nyata dari Gemini (bukan `API_KEY_INVALID`).
- [ ] **PASS 4:** `context7` menarik dokumentasi terbaru dan `playwright` membuka halaman lokal tanpa *console error*.
- [ ] **PASS 5:** File `AUDIT_LOG.md` tercipta di root proyek berisi feedback mentah Gemini.
- [ ] **PASS 6:** Siklus penuh (Mandor → Git Checkpoint → Coding → Audit Gemini → Revisi maks 2x → Preview Playwright 0 error → Git commit) berhasil 1 kali tanpa macet.

### 6.2 Troubleshooting Cepat
- **Error `API_KEY_INVALID` saat tes `pal`:** Pastikan `setx GEMINI_API_KEY` sudah dijalankan dengan key baru dari `https://aistudio.google.com/apikey` dan Antigravity IDE sudah di-restart penuh agar membaca env var terbaru.
- **Error `npx` merah di panel MCP Antigravity:** Ubah `"command": "npx"` di `mcp_config.json` menjadi `"command": "cmd"` dan ubah `"args"` menjadi `["/c", "npx", "-y", "@upstash/context7-mcp@latest"]` (lakukan hal sama untuk `playwright`), simpan tanpa BOM, lalu Refresh di **Manage MCP Servers**.
- **Error `favicon.ico` 404 di Playwright Console:** Tambahkan `<link rel="icon" href="data:," />` di `<head>` HTML proyek web statis agar console bersih `0 Errors`.

---

## BAB 7 — 4 Template Prompt Harian Siap Copy-Paste

### Template 1 — Memulai Proyek Baru (Fase Mandor)
```text
Saya ingin membangun proyek baru di folder ini dengan goal berikut:
"[TULIS IDE KASAR ANDA DALAM BAHASA SEHARI-HARI DI SINI]"

Aturan wajib:
1. JANGAN langsung menulis kode.
2. Pastikan `AGENTS.md` (Master Guardrails Bagian 1–6) sudah terpasang di root proyek dan jalankan `git init` jika belum ada repo Git.
3. Aktifkan skill `goal-to-spec-mandor` (atau `/bmad setup` jika proyek kompleks — pilih satu sumber kebenaran saja).
4. Ajukan 3–5 pertanyaan klarifikasi singkat kepada saya, lalu susun `SPEC.md` dan `TASKS.md` bernomor urut. Berhenti dan tunggu persetujuan saya sebelum mengerjakan Tugas 1.
```

### Template 2 — Mengerjakan 1 Tugas + Audit Gemini + Conditional Auto-Proceed
```text
Lanjut kerjakan **Tugas [NOMOR TUGAS]** dari `TASKS.md` (atau `_bmad-output/`).

Ikuti `AGENTS.md` secara ketat:
1. Jalankan Git checkpoint PowerShell 5.1 (tanpa `&&`):
   `git add .; if ($?) { git commit -m "checkpoint sebelum tugas [NOMOR]" }`
2. Cek sintaks terbaru via MCP `context7` sebelum menulis kode, lalu kerjakan HANYA scope Tugas [NOMOR] secara modular.
3. Jalankan audit wajib `pal:codereview` multi-step sampai tuntas (`step_number: 1` → `step_number: 2` + `continuation_id`) menggunakan `DEFAULT_MODEL` aktif di `pal_gemini_models.json`, lalu salin seluruh feedback mentah Gemini ke `AUDIT_LOG.md`.
4. Uji preview lokal lewat MCP `playwright` hingga **0 console error** (maksimal 2 putaran revisi).
5. Terapkan Protokol **Conditional Auto-Proceed** (Bagian 6 `AGENTS.md`) untuk sub-langkah di dalam Tugas [NOMOR], lalu BERHENTI setelah Tugas [NOMOR] selesai dan laporkan hasilnya kepada saya.
```

### Template 3 — Melanjutkan Proyek di Sesi *New Chat*
```text
Lanjutkan proyek di folder ini pada sesi baru.

Langkah pertama (baca dulu, jangan menebak):
1. Baca `AGENTS.md`, `SPEC.md`, `TASKS.md` (atau `_bmad-output/`), dan bagian terakhir `AUDIT_LOG.md`.
2. Cek `git status` dan `git log --oneline -n 5` untuk mengetahui posisi commit terakhir.
3. Ringkas status tugas terakhir yang selesai dan rencana untuk **Tugas [NOMOR BERIKUTNYA]**, lalu langsung kerjakan dengan protokol lengkap (Git checkpoint → `context7` → coding → `pal:codereview` ke `AUDIT_LOG.md` → verifikasi `playwright` 0 console error).
```

### Template 4 — Penanganan Stuck / Revisi UI
```text
Kita sedang menemui kendala/revisi pada Tugas [NOMOR]:
- Gejala / revisi yang saya inginkan: "[JELASKAN MASALAH ATAU PERUBAHAN UI YANG DIINGINKAN]"

Aturan wajib:
1. Jangan menghapus file massal, jangan `git reset --hard`, dan jangan mengubah fitur lain di luar bagian yang bermasalah.
2. Baca file terkait terlebih dahulu, lalu periksa halaman lokal via MCP `playwright` (`browser_snapshot` & `browser_console_messages`) untuk melihat bukti nyata error/tampilan.
3. Jika ada error library/framework, cek dokumentasi terbaru via `context7`.
4. Perbaiki dengan targeted edit (tanpa lazy placeholder), audit ulang lewat `pal:codereview` → catat ke `AUDIT_LOG.md`, dan verifikasi ulang via `playwright` (maksimal 2 putaran revisi; jika masih gagal, berhenti dan jelaskan akar masalahnya).
```
