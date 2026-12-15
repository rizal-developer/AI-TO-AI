# Antigravity Gabungan: Agent-to-Agent Coding Architecture (Windows)

Paket lengkap untuk membangun tim AI **Mandor – Pekerja – Auditor** di dalam **Antigravity IDE (Windows PowerShell 5.1)** — cukup dengan **1x pasang** atau **melampirkan 1 file prompt**.

## Apa Fungsi Sistem Ini? (Analogi Membangun Rumah)

Bayangkan Anda ingin **membangun rumah**, tetapi Anda bukan tukang bangunan dan tidak mengerti istilah teknik konstruksi:
- Kalau Anda menyuruh satu AI langsung membangun dari nol tanpa rencana, sering kali temboknya miring, pakai material kedaluwarsa, lalu mengaku *"rumah sudah jadi"* padahal pintunya macet.

Sistem ini mengubah **Antigravity IDE** menjadi **tim konstruksi AI yang saling mengawasi**:

| Peran di Sistem | Analogi Membangun Rumah | Cara Kerjanya Secara Sederhana |
|---|---|---|
| **Anda (Pengguna)** | **Pemilik Rumah** | Cukup bercerita dalam bahasa sehari-hari: *"Saya mau buat website katalog jasa videografi dengan tombol pesan WhatsApp."* |
| **Mandor** (`BMAD` / `goal-to-spec-mandor`) | **Arsitek & Mandor Proyek** | Tidak langsung ngoding. Ia bertanya 3–5 hal dulu (warna, halaman, fitur), lalu menggambar denah (`SPEC.md` / `_bmad-output/`) dan memecah pekerjaan menjadi daftar tugas berurutan (`TASKS.md`). |
| **Pekerja** (`Antigravity` + `Context7`) | **Tukang Ahli** | Sebelum bekerja, ia selalu mencadangkan titik aman (**Git Checkpoint**), membuka buku panduan teknis edisi terbaru lewat **Context7** (agar bebas kode usang), lalu mengerjakan **1 tugas saja** per sesi. |
| **Auditor** (`PAL Gemini` + `Playwright`) | **Inspektor Kualitas Independen** | Setelah 1 tugas selesai, kode diperiksa oleh **AI lain (Gemini)** lewat **PAL MCP**, seluruh kritik mentahnya dicatat transparan di **`AUDIT_LOG.md`**, lalu website dibuka di browser sungguhan lewat **Playwright** untuk memastikan **0 error** (maksimal 2 putaran revisi). |
| **Sabuk Pengaman** (`AGENTS.md`) | **Aturan Keselamatan Kerja (K3)** | Melarang AI menghapus folder proyek, me-reset Git paksa, atau memotong kode lama sembarangan. |

**Hasilnya:** Anda tidak perlu mengetik prompt teknis yang rumit — cukup berikan tujuan akhir, pantau hasil per tugas, dan pastikan setiap bagian sudah lolos audit sebelum lanjut ke tugas berikutnya.

## Alur Kerja Mandor – Pekerja – Auditor

```mermaid
flowchart LR
  U["Ide Kasar"] --> M["Mandor: BMAD / goal-to-spec-mandor"]
  M --> G["Git Checkpoint PowerShell 5.1"]
  G --> C["Context7: Dokumentasi Terbaru"]
  C --> P["Pekerja: Coding 1 Tugas Modular"]
  P --> A["Auditor PAL: codereview 2-Step ke Gemini"]
  A --> L["Salin Kritik Mentah ke AUDIT_LOG.md"]
  L --> W["Playwright: Tes Browser Lokal 0 Console Error"]
  W --> K["Git Commit & Lanjut Tugas Berikutnya"]
```

---

## Persiapan Wajib Sebelum Mulai (2 Menit)

1. **Ambil Gemini API Key** dari Google AI Studio: https://aistudio.google.com/apikey
2. **Simpan ke Windows User Environment Variable** (buka PowerShell biasa, jalankan 1 baris ini agar key Anda aman dan tidak pernah masuk ke file config/Git):
   ```powershell
   setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"
   ```
3. Pastikan **Windows 10/11**, **Google Chrome**, **Git** (`https://git-scm.com/downloads/win`), **Node.js v22+** (`https://nodejs.org/`), dan **Antigravity IDE** sudah terpasang.

---

## Pilih Salah Satu Cara Instalasi (Tinggal Jalankan!)

### Cara 1 — Otomatis via PowerShell (`setup.ps1`)
Clone repo ini lalu jalankan installer resmi:

```powershell
git clone --depth 1 https://github.com/rizal-developer/AI-TO-AI.git "$env:USERPROFILE\AI-TO-AI"
Set-Location "$env:USERPROFILE\AI-TO-AI"
.\setup.ps1
```

### Cara 2 — 1x Lampirkan Prompt di Antigravity IDE (Tanpa Sentuh Terminal Manual)
1. Buka **New Chat** di Antigravity IDE.
2. Lampirkan file [`LAMPIRKAN_PROMPT_1X_RUN.md`](LAMPIRKAN_PROMPT_1X_RUN.md).
3. Ketik: **`Jalankan sampai tuntas`**
4. Setelah **Tahap 6A** selesai: tutup penuh & buka ulang Antigravity IDE (**1x Restart**), buka folder proyek tes `antigravity-smoke-test` di **New Chat**, lalu ketik: **`Lanjutkan Tahap 6B Smoke Test`**.

---

## Isi Repositori Ini

| File / Folder | Fungsi |
|---|---|
| [`BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md`](BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md) | Buku panduan lengkap 7 Bab (arsitektur, cara ambil API key, master prompt, 10 jebakan nyata Windows, troubleshooting, 4 template harian). |
| [`LAMPIRKAN_PROMPT_1X_RUN.md`](LAMPIRKAN_PROMPT_1X_RUN.md) | File standalone siap dilampirkan di Antigravity IDE untuk setup otomatis. |
| [`setup.ps1`](setup.ps1) | Installer PowerShell 5.1 otomatis (mendukung `-DryRun`, `-SkipPlaywright`, `-SkipPing`). |
| [`config/`](config/) | `pal_gemini_models.json` (katalog model Gemini aktif) & `mcp_config.template.json` (tanpa API key polos). |
| [`skills/`](skills/) | 3 Custom Skills (`goal-to-spec-mandor`, `gemini-auditor-loop`, `modern-web-builder`) UTF-8 tanpa BOM. |
| [`templates/`](templates/) | `AGENTS.md` (Master Guardrails Bagian 1–6) & `PROMPT_HARIAN.md` (4 template siap copy-paste). |
| [`scripts/`](scripts/) | `test_pal_ping.py`, `test_context7_ping.py`, dan `verify_repo.ps1` (validator anti-leak, UTF-8 tanpa BOM, PowerShell AST, JSON). |
| [`CARA_PUBLISH_GITHUB.md`](CARA_PUBLISH_GITHUB.md) | Panduan 3 langkah bagi pemilik untuk mem-publish repo lokal ini ke akun GitHub. |

---

## 6 Gerbang Verifikasi (PASS 1–6)

1. **PASS 1:** `git`, `node` v22+, `agy`, dan `uvx` terdeteksi di PowerShell.
2. **PASS 2:** Plugin `bmad` (`/bmad`) dan 3 Custom Skills terbaca aktif di Antigravity IDE.
3. **PASS 3:** `pal` menerima balasan nyata dari Gemini (bukan `API_KEY_INVALID`).
4. **PASS 4:** `context7` menarik dokumentasi terbaru dan `playwright` membuka preview lokal dengan **0 console error**.
5. **PASS 5:** `AUDIT_LOG.md` tercipta otomatis berisi kritik mentah Gemini.
6. **PASS 6:** Siklus Mandor → Git Checkpoint → Coding → Audit Gemini → Revisi (maks 2x) → Preview Playwright → Git Commit berjalan 1 putaran penuh tanpa macet.

## Keamanan & Privasi
Repositori ini tidak mengandung API key, email, maupun kredensial pribadi apa pun. Seluruh `GEMINI_API_KEY` dibaca langsung dari Windows User Environment Variable.

## Lisensi
[MIT](LICENSE)
