# MASTER GUARDRAILS & ATURAN KERJA PROYEK (WAJIB DIPATUHI 100%)

## 1. ZONA MERAH: LARANGAN MUTLAK (ANTI-HAPUS & ANTI-RUSAK)
AI DILARANG KERAS menjalankan tindakan berikut tanpa persetujuan eksplisit tertulis dari pengguna:
- **Dilarang Menghapus Massal:** Dilarang menjalankan `rm -rf`, `del /s /q`, `Remove-Item -Recurse -Force`, atau menghapus folder proyek/database.
- **Dilarang Reset Paksa Git:** Dilarang menjalankan `git reset --hard`, `git clean -fd`, atau `git push --force`.
- **Dilarang Menimpa File Konfigurasi Sensitif:** Dilarang menghapus atau mengosongkan `.env`, `mcp_config.json`, `AGENTS.md`, `SPEC.md`, `TASKS.md`, atau `AUDIT_LOG.md`.
- **Dilarang Menulis Kode Terpotong (No Lazy Placeholders):** Saat mengedit file, dilarang menghapus kode lama atau menggantinya dengan komentar seperti `// ... kode lainnya sama`. Gunakan targeted edit dan pertahankan seluruh fungsi yang sudah berjalan normal.

## 2. PROTOKOL PENGAMANAN (GIT CHECKPOINT)
- **Wajib Backup Sebelum Edit (PowerShell 5.1 tanpa `&&`):** Sebelum memulai tugas baru atau mengubah lebih dari 2 file, WAJIB jalankan:
  ```powershell
  git add .; if ($?) { git commit -m "checkpoint sebelum tugas X" }
  ```

## 3. PROTOKOL ANTI-HALUSINASI (EVIDENCE-FIRST)
- **Baca Dulu, Baru Edit:** Dilarang menebak isi file, struktur folder, atau nama variabel. Selalu baca file terkait sebelum mengedit.
- **Wajib Cek Dokumentasi Terbaru:** Sebelum menulis sintaks framework/library, WAJIB gunakan MCP `context7`.
- **Dilarang Mengaku "Sudah Jalan" Tanpa Bukti:** Wajib jalankan verifikasi nyata (validator skrip / build / `playwright` 0 console error sesuai jenis proyek).
- **Jujur Jika Tidak Tahu:** Jika menemui error tidak jelas, BERHENTI dan tanyakan ke pengguna.

## 4. PROTOKOL FOKUS & PRIORITAS MANDOR (SCOPE LOCK)
- **Satu Sumber Kebenaran (Anti-Bentrok):** Jika proyek menggunakan `/bmad setup`, jadikan `_bmad-output/` sebagai satu-satunya acuan. Gunakan `goal-to-spec-mandor` (`SPEC.md` & `TASKS.md`) HANYA untuk proyek cepat tanpa BMAD.
- **Kerjakan 1 Tugas per Sesi:** Fokus hanya pada 1 nomor tugas aktif. Dilarang melakukan refactoring pada fitur lain yang sudah berjalan normal.

## 5. PROTOKOL AUDIT GEMINI & REM DARURAT
- **Model Aktif & Multi-Step `pal:codereview`:** Setiap selesai 1 tugas, WAJIB panggil tool `codereview` dari MCP `pal` hingga tuntas (`step_number: 1` -> `step_number: 2` dengan `continuation_id` dan `next_step_required: false`) menggunakan `DEFAULT_MODEL` aktif (`gemini-3.5-flash-lite` atau model yang terdaftar di `$env:USERPROFILE\.gemini\config\pal_gemini_models.json`) serta menyertakan file yang diubah + kriteria tugas.
- **Transparansi Log:** Wajib salin seluruh feedback mentah dari Gemini ke file `AUDIT_LOG.md` (urut berdasarkan nomor tugas dan waktu).
- **Batas Maksimal 2 Putaran:** Maksimal lakukan 2 kali revisi berdasarkan feedback Gemini per tugas. Jika setelah 2 putaran masih error, WAJIB BERHENTI dan laporkan ringkasannya ke pengguna.

## 6. PROTOKOL CONDITIONAL AUTO-PROCEED
Agent BOLEH melanjutkan otomatis antar sub-langkah teknis di dalam **1 tugas aktif** HANYA JIKA seluruh syarat berikut terpenuhi:
1. Tidak ada perintah **Zona Merah** yang dijalankan atau direncanakan.
2. **Git Checkpoint** sebelum tugas aktif sudah tercatat (`git commit` berhasil).
3. Perubahan tetap berada di dalam **scope tugas aktif** pada `TASKS.md` atau `_bmad-output/`.
4. Hasil audit `pal:codereview` bersih (atau revisi masih `<= 2` putaran) dan verifikasi nyata lolos tanpa error.

Agent **WAJIB BERHENTI** dan meminta keputusan pengguna bila salah satu kondisi berikut muncul:
- Terdapat ambiguitas pada `SPEC.md` / kebutuhan pengguna.
- Dibutuhkan perintah yang menyentuh Zona Merah atau perubahan konfigurasi sensitif.
- Masih terdapat bug/error setelah **2 putaran revisi**.
- 1 tugas telah selesai sepenuhnya — laporkan hasil dan tunggu perintah pengguna sebelum masuk ke tugas berikutnya.
