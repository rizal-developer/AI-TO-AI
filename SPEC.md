# SPEC.md — Buku Panduan, Master Prompt 1x-Run & Repo Siap-GitHub Antigravity Gabungan

## Ringkasan Tujuan
Menyusun paket repositori siap-publish ke GitHub (beserta buku panduan dan file lampiran prompt 1x-run) agar rekan/pengguna lain dapat memasang arsitektur AI-ke-AI (*Mandor – Pekerja – Auditor*) di Antigravity IDE Windows secara otomatis tanpa kebocoran API key atau data pribadi.

## Deliverables
### Tugas 1 — Buku & File Lampiran Prompt 1x-Run
1. **`BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md`** — Buku panduan lengkap 7 Bab berbahasa Indonesia (Visi & Arsitektur + Mermaid, Panduan Ambil Gemini API Key & `setx`, Cara Pakai 1x Lampirkan, Master Prompt & Kodingan, 10 Jebakan Nyata Windows, 6 Gerbang PASS & Troubleshooting, 4 Template Harian).
2. **`LAMPIRKAN_PROMPT_1X_RUN.md`** — File lampiran standalone siap kirim untuk teman di Antigravity IDE (cukup lampirkan & ketik **`Jalankan sampai tuntas`**).

### Tugas 2 — Struktur Repo Siap-GitHub & Installer Otomatis
3. **`.gitignore`** & **`LICENSE`** (MIT, tanpa data pribadi).
4. **`README.md`** & **`CARA_PUBLISH_GITHUB.md`** — Halaman depan repo GitHub profesional dan panduan 3-langkah publish ke GitHub.
5. **`setup.ps1`** — Skrip installer 1x-run PowerShell 5.1 (mendukung `-DryRun`, `-SkipPlaywright`, `-SkipPing`).
6. **`config/`** — `pal_gemini_models.json` dan `mcp_config.template.json` (tanpa API key polos, tanpa BOM).
7. **`skills/`** — 3 Custom Skills (`goal-to-spec-mandor`, `gemini-auditor-loop`, `modern-web-builder`) dalam UTF-8 tanpa BOM.
8. **`templates/`** — `AGENTS.md` (Bagian 1–6 lengkap) dan `PROMPT_HARIAN.md` (4 template harian).
9. **`scripts/`** — `test_pal_ping.py`, `test_context7_ping.py`, dan `verify_repo.ps1` (Automated Validator: 0 BOM, 0 privacy leak, PowerShell 5.1 AST parser, JSON validator, Python syntax check).

## Kriteria Penerimaan Wajib
1. **0 Kebocoran Data Pribadi:** Tidak boleh ada API key asli, email pribadi, username lokal, atau path pribadi di seluruh file repo.
2. **100% Valid PowerShell 5.1:** Seluruh `.ps1` dan seluruh blok ```` ```powershell ```` di file `.md` lolos `Parser::ParseInput` dengan 0 syntax error dan 0 operator `&&`.
3. **100% Valid JSON:** Seluruh `config/*.json` dan seluruh blok ```` ```json ```` di file `.md` lolos `ConvertFrom-Json` dengan 0 error.
4. **UTF-8 Tanpa BOM:** Seluruh file teks di repo bebas UTF-8 BOM (`EF BB BF`).
5. **Lolos Uji & Audit:** `verify_repo.ps1` exit 0, `setup.ps1 -DryRun` exit 0, `test_pal_ping.py` & `test_context7_ping.py` lulus, dan audit `pal:codereview` tercatat di `AUDIT_LOG.md`.
