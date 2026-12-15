# Antigravity Gabungan: Agent-to-Agent Coding Architecture & Live AI Office 3D

Paket lengkap untuk membangun tim AI **Mandor – Developer – Gemini Auditor – Playwright QA** di **Antigravity IDE (Windows PowerShell 5.1)** sekaligus memantau seluruh kolaborasi secara visual lewat dashboard web **Ruang AI · Cozy 3D Live AI Office** — lengkap dengan **auto-install**, **auto-build**, dan **auto-buka port lokal**.

---

## Live AI Office 3D (Upgrade Terbaru)

Kantor virtual 3D interaktif (`Three.js` + `React 19` + `Express 5`) tempat 4 agen AI bekerja, mengirim tugas, saling mengkritik dengan **Google Gemini**, dan memverifikasi aplikasi secara transparan:

- **Guided Room Tour 6 Langkah:** Muncul otomatis saat pertama kali dibuka dan dapat diputar ulang kapan saja via tombol **Room Tour** (+ navigasi keyboard `ArrowLeft` / `ArrowRight` / `Escape`).
- **Studio 3D Natural 360° & Denah 2D Fallback:** Rotasi kamera bebas 360°, zoom halus, preset cepat (`Studio`, `Meja`, `Kucing`), serta mode **Siang ↔ Malam**.
- **6 Objek 3D Berfungsi Interaktif:**
  1. **Kucing Kantor** → Klik agar kucing melompat ceria + partikel hati melayang.
  2. **Papan Tulis Alur Kerja** → Klik untuk membuka tab **Tugas & Spec**.
  3. **Rak Buku & Piala Audit** → Klik untuk membuka **Audit Log** mentah dari Gemini.
  4. **Pantry Kopi & Galon** → Klik untuk menyeduh kopi dan memicu semburan animasi uap hangat.
  5. **Meja Ruang Rapat** → Klik untuk memutar ulang animasi busur feedback & toast terbaru.
  6. **Lampu Taman Studio** → Klik untuk mengganti pencahayaan **Siang ↔ Malam** langsung dari scene 3D.
- **Animasi Studio Ringan:** Jam dinding analog real-time, kibaran bendera Merah Putih, partikel cahaya lembut, lencana status anti-tabrakan, serta busur cahaya + amplop 3D terbang + toast slide-in setiap kali agen saling mengirim feedback.

### Galeri Tangkapan Layar (Live AI Office 3D)

| Tampilan Utama Siang (Studio 3D Cozy) | Guided Room Tour (Langkah 1/6 Otomatis) |
|---|---|
| ![Live AI Office 3D Mode Siang](docs/screenshots/01-live-ai-office-day.png) | ![Room Tour Otomatis Langkah 1](docs/screenshots/02-room-tour-welcome.png) |

| Live Feedback Mode Malam (Busur + Toast Notifikasi) | Room Tour Sorotan Area Rapat & Busur Feedback |
|---|---|
| ![Live Feedback Mode Malam](docs/screenshots/03-live-feedback-night.png) | ![Room Tour Feedback Area Rapat](docs/screenshots/04-room-tour-feedback.png) |

| Rotasi Bebas 360° & Sudut Kamar Santai / Rak Piala |
|---|
| ![Rotasi Bebas 360 Derajat](docs/screenshots/05-studio-rotated-360.png) |

---

## Cara Clone → Auto-Install → Auto-Buka Port Lokal (1 Perintah)

> **Catatan keamanan standar Git:** Perintah `git clone` sendiri tidak mengeksekusi script otomatis secara diam-diam. Jalankan 1 baris perintah di bawah ini agar setelah clone, sistem langsung meng-install dependensi, mem-build frontend, menyalakan port lokal `127.0.0.1:3030` (auto-fallback `3031..3045` jika terpakai), dan membuka browser otomatis.

### Opsi A — Langsung Jalankan Dashboard Web Live AI Office 3D (Tanpa Perlu API Key untuk Tour & Replay)

**Windows (PowerShell 5.1):**
```powershell
git clone --depth 1 https://github.com/rizal-developer/AI-TO-AI.git "$env:USERPROFILE\AI-TO-AI"; if ($?) { Set-Location "$env:USERPROFILE\AI-TO-AI" }; if ($?) { .\start-office.ps1 }
```
Atau setelah clone, cukup klik ganda **`start-office.bat`**.

**macOS / Linux:**
```bash
git clone --depth 1 https://github.com/rizal-developer/AI-TO-AI.git "$HOME/AI-TO-AI" && cd "$HOME/AI-TO-AI" && ./start-office.sh
```

> Untuk mengaktifkan tombol **"Uji Live AI-to-AI"** (memanggil Gemini API asli langsung dari web), salin `live-ai-office\.env.example` menjadi `live-ai-office\.env` lalu isi `GEMINI_API_KEY=...` (atau set `setx GEMINI_API_KEY "..."` di Windows). Tanpa API key, **Room Tour 3D**, **Objek Interaktif**, dan **Replay Audit** tetap berjalan 100%.

### Opsi B — Setup Penuh Arsitektur IDE (Antigravity + BMAD + PAL + Context7 + Playwright + Live AI Office 3D)

1. Ambil Gemini API Key di https://aistudio.google.com/apikey lalu simpan ke Windows User Environment Variable:
   ```powershell
   setx GEMINI_API_KEY "TEMPEL_API_KEY_GEMINI_ANDA"
   ```
2. Pastikan **Windows 10/11**, **Google Chrome**, **Git**, **Node.js v20+**, dan **Antigravity IDE** sudah terpasang.
3. Clone dan jalankan `setup.ps1` (otomatis memasang plugin, MCP, 4 custom skills termasuk `smooth-cozy-canvas-art`, sekaligus meng-install, menyalakan, dan membuka **Live AI Office 3D**):
   ```powershell
   git clone --depth 1 https://github.com/rizal-developer/AI-TO-AI.git "$env:USERPROFILE\AI-TO-AI"; if ($?) { Set-Location "$env:USERPROFILE\AI-TO-AI" }; if ($?) { .\setup.ps1 }
   ```

---

## Apa Fungsi Sistem Ini? (Analogi Membangun Rumah)

Bayangkan Anda ingin **membangun rumah**, tetapi Anda bukan tukang bangunan dan tidak mengerti istilah teknik konstruksi:
- Kalau Anda menyuruh satu AI langsung membangun dari nol tanpa rencana, sering kali temboknya miring, pakai material kedaluwarsa, lalu mengaku *"rumah sudah jadi"* padahal pintunya macet.

Sistem ini mengubah **Antigravity IDE** menjadi **tim konstruksi AI yang saling mengawasi**:

| Peran di Sistem | Analogi Membangun Rumah | Cara Kerjanya Secara Sederhana |
|---|---|---|
| **Anda (Pengguna)** | **Pemilik Rumah** | Cukup bercerita dalam bahasa sehari-hari atau memantau lewat **Live AI Office 3D**. |
| **Agen A · Mandor** (`BMAD` / `goal-to-spec-mandor`) | **Arsitek & Mandor Proyek** | Bertanya 3–5 hal inti terlebih dahulu, lalu menggambar spesifikasi (`SPEC.md`) dan memecah tugas berurutan (`TASKS.md`). |
| **Agen B · Developer** (`modern-web-builder`) | **Tukang Ahli** | Wajib membuat **Git Checkpoint**, menarik dokumentasi terbaru lewat **Context7**, lalu mengerjakan tugas modular. |
| **Agen C · Gemini Auditor** (`pal:codereview`) | **Inspektor Kualitas Independen** | Memeriksa kode lewat model **Gemini** lain (`PAL MCP`), mencatat seluruh kritik mentah ke **`AUDIT_LOG.md`**, dan mengembalikan ke Developer jika ada bug (maksimal 2 putaran revisi). |
| **Agen D · Playwright QA** (`playwright`) | **Uji Fungsi & Kelayakan Browser** | Membuka aplikasi di browser sungguhan untuk memastikan **0 Console Error**, **0 Network Error**, dan tampilan rapi. |
| **Sabuk Pengaman** (`AGENTS.md`) | **Aturan Keselamatan Kerja (K3)** | Melarang AI menghapus folder proyek, me-reset Git paksa, atau memotong kode lama sembarangan. |

## Alur Kerja Mandor – Developer – Auditor – QA

```mermaid
flowchart LR
  U["Ide Kasar"] --> M["Agen A Mandor: SPEC.md & TASKS.md"]
  M --> G["Git Checkpoint PowerShell 5.1"]
  G --> C["Context7: Dokumentasi Terbaru"]
  C --> P["Agen B Developer: Coding Modular"]
  P --> A["Agen C Gemini Auditor: pal:codereview"]
  A --> L["Audit Log & Live AI Office 3D"]
  L --> W["Agen D Playwright QA: 0 Console Error"]
  W --> K["Git Commit & Lapor Selesai ke Mandor"]
```

---

## Isi Repositori Ini

| File / Folder | Fungsi |
|---|---|
| [`live-ai-office/`](live-ai-office/) | Aplikasi web **Ruang AI · Cozy 3D Live AI Office** siap pakai (Express + React + Three.js + Vitest + auto-launcher). |
| [`start-office.ps1`](start-office.ps1) / [`start-office.bat`](start-office.bat) / [`start-office.sh`](start-office.sh) | Launcher 1-klik / 1-perintah untuk auto-install, auto-build, auto-start port lokal, dan auto-buka browser. |
| [`docs/screenshots/`](docs/screenshots/) | Dokumentasi visual tampilan Live AI Office 3D (Siang, Malam, Room Tour, Live Feedback, Rotasi 360°). |
| [`setup.ps1`](setup.ps1) | Installer lengkap Windows PowerShell 5.1 (Antigravity MCP, BMAD, Skills, sekaligus peluncuran Live AI Office 3D). |
| [`skills/`](skills/) | 4 Custom Skills (`goal-to-spec-mandor`, `gemini-auditor-loop`, `modern-web-builder`, `smooth-cozy-canvas-art`) UTF-8 tanpa BOM. |
| [`BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md`](BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md) | Buku panduan lengkap 7 Bab (arsitektur, cara ambil API key, master prompt, 10 jebakan nyata Windows, 4 template harian). |
| [`LAMPIRKAN_PROMPT_1X_RUN.md`](LAMPIRKAN_PROMPT_1X_RUN.md) | File standalone siap dilampirkan di Antigravity IDE untuk setup otomatis. |
| [`config/`](config/) | `pal_gemini_models.json` & `mcp_config.template.json` (tanpa API key polos). |
| [`templates/`](templates/) | `AGENTS.md` (Master Guardrails) & `PROMPT_HARIAN.md` (4 template siap copy-paste). |
| [`scripts/`](scripts/) | `test_pal_ping.py`, `test_context7_ping.py`, dan `verify_repo.ps1` (validator anti-leak, UTF-8 tanpa BOM, PowerShell AST, JSON). |

---

## 6 Gerbang Verifikasi (PASS 1–6)

1. **PASS 1:** `git`, `node` v20+, `agy`, dan `uvx` terdeteksi di PowerShell.
2. **PASS 2:** Plugin `bmad` dan 4 Custom Skills (termasuk `smooth-cozy-canvas-art`) terbaca aktif.
3. **PASS 3:** `pal` menerima balasan nyata dari Gemini (bukan `API_KEY_INVALID`).
4. **PASS 4:** `context7` menarik dokumentasi terbaru dan `playwright` membuka preview lokal dengan **0 console error**.
5. **PASS 5:** `AUDIT_LOG.md` tercipta otomatis berisi kritik mentah Gemini & tersinkron ke Live AI Office 3D.
6. **PASS 6:** Siklus Mandor → Git Checkpoint → Developer → Gemini Auditor → Playwright QA → Git Commit berjalan penuh tanpa macet.

## Keamanan & Privasi
Repositori ini tidak mengandung API key, email, maupun kredensial pribadi apa pun. Seluruh `GEMINI_API_KEY` dibaca dari Windows User Environment Variable atau file `.env` lokal (diabaikan oleh `.gitignore`).

## Lisensi
[MIT](LICENSE)
