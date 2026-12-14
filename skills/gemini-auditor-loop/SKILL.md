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
