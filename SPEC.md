# SPEC.md — Buku Panduan & Master Prompt 1x-Run Antigravity Gabungan

## Ringkasan Tujuan
Menyusun paket dokumentasi lengkap dan siap dibagikan kepada rekan/pengguna lain agar dapat memasang arsitektur AI-ke-AI (*Mandor – Pekerja – Auditor*) di Antigravity IDE Windows dengan cukup melampirkan satu file prompt dan mengetik kata kunci eksekusi otomatis (**"Jalankan sampai tuntas"**).

## Deliverables (Scope Tugas 1)
1. **`BUKU_PANDUAN_ANTIGRAVITY_GABUNGAN.md`** — Buku panduan lengkap 7 Bab berbahasa Indonesia:
   - **Bab 1:** Visi, Tujuan & Arsitektur Agent-to-Agent (Mandor – Pekerja – Auditor) beserta diagram alur Mermaid dan daftar stack resmi.
   - **Bab 2:** Tahap Persiapan Wajib (tautan & langkah mengambil Gemini API Key di Google AI Studio, perbedaan free tier vs billing, cara menyimpan aman ke Windows Environment Variable `setx GEMINI_API_KEY`, checklist prasyarat minimum Windows, serta penjelasan jujur tentang 2 titik interaksi OS yang tetap dibutuhkan).
   - **Bab 3:** Cara Pakai "1x Lampirkan & Jalankan" di Antigravity IDE (Cara A lampirkan `LAMPIRKAN_PROMPT_1X_RUN.md` + ketik `"Jalankan sampai tuntas"`, Cara B copy-paste manual, pengaturan approval selama instalasi vs pasca-instalasi).
   - **Bab 4:** Master Prompt 1x-Run Lengkap beserta seluruh skrip PowerShell 5.1, JSON konfigurasi, 3 Custom Skills, dan `AGENTS.md`.
   - **Bab 5:** 10 Jebakan Nyata di Windows & Solusi Otomatis yang Sudah Tertanam (UTF-8 BOM, larangan `&&` di PowerShell 5.1, SSL schannel, fallback `uv`/`agy`, pin `mcp<2` pada `pal`, katalog model `pal_gemini_models.json`, `codereview` 2-step, kuota Pro 429 vs Flash-Lite 200, Chromium Playwright, dan *New Chat* binding `context7`).
   - **Bab 6:** 6 Gerbang Verifikasi Wajib (PASS 1 s/d PASS 6) & Panduan Troubleshooting Cepat.
   - **Bab 7:** 4 Template Prompt Harian Siap Copy-Paste.
2. **`LAMPIRKAN_PROMPT_1X_RUN.md`** — File lampiran standalone siap kirim untuk teman, berisi prompt eksekusi penuh mode *Auto-Proceed* (Tahap 0 → Tahap 6A beruntun → 1x Restart IDE → Tahap 6B Smoke Test 6/6 PASS → Tahap 7) lengkap dengan seluruh kodingan PowerShell 5.1 dinamis (`$env:USERPROFILE`, `$env:LOCALAPPDATA`, `$env:TEMP`), JSON valid, 3 Custom Skills, dan `AGENTS.md`.

## Kriteria Penerimaan Wajib
1. **0 Kebocoran Data Pribadi:** Tidak boleh ada API key asli, alamat email pribadi, username lokal, atau path pribadi pada kedua deliverable.
2. **100% Valid PowerShell 5.1:** Seluruh blok kode `powershell` lolos `Parser::ParseInput` dengan 0 syntax error dan 0 operator `&&`.
3. **100% Valid JSON:** Seluruh blok kode `json` lolos `ConvertFrom-Json` dengan 0 error.
4. **UTF-8 Tanpa BOM:** Seluruh file `.md` di proyek tidak mengandung UTF-8 BOM (`EF BB BF`).
5. **Jujur Secara Teknis:** Menjelaskan secara transparan bahwa `setx GEMINI_API_KEY` (1x di awal) dan Restart Antigravity IDE (1x antara Tahap 6A dan 6B) wajib dilakukan agar sistem operasi dan IDE mewarisi PATH, environment variable, dan tool MCP dengan benar.
6. **Lolos Audit Gemini (`pal:codereview`):** Seluruh kritik mentah tercatat di `AUDIT_LOG.md` dan ditindaklanjuti hingga bersih (maks 2 putaran revisi).
