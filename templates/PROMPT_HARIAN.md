# 4 TEMPLATE PROMPT HARIAN SIAP COPY-PASTE

> **Tips:** Selalu mulai proyek baru atau lanjutkan sesi kerja di **New Chat** agar seluruh MCP (`pal`, `context7`, `playwright`) terikat penuh.

## Template 1 — Memulai Proyek Baru (Fase Mandor)
```text
Saya ingin membangun proyek baru di folder ini dengan goal berikut:
"[TULIS IDE KASAR ANDA DALAM BAHASA SEHARI-HARI DI SINI]"

Aturan wajib:
1. JANGAN langsung menulis kode.
2. Pastikan `AGENTS.md` (Master Guardrails Bagian 1–6) sudah terpasang di root proyek dan jalankan `git init` jika belum ada repo Git.
3. Aktifkan skill `goal-to-spec-mandor` (atau `/bmad setup` jika proyek kompleks — pilih satu sumber kebenaran saja).
4. Ajukan 3–5 pertanyaan klarifikasi singkat kepada saya, lalu susun `SPEC.md` dan `TASKS.md` bernomor urut. Berhenti dan tunggu persetujuan saya sebelum mengerjakan Tugas 1.
```

## Template 2 — Mengerjakan 1 Tugas + Audit Gemini + Conditional Auto-Proceed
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

## Template 3 — Melanjutkan Proyek di Sesi *New Chat*
```text
Lanjutkan proyek di folder ini pada sesi baru.

Langkah pertama (baca dulu, jangan menebak):
1. Baca `AGENTS.md`, `SPEC.md`, `TASKS.md` (atau `_bmad-output/`), dan bagian terakhir `AUDIT_LOG.md`.
2. Cek `git status` dan `git log --oneline -n 5` untuk mengetahui posisi commit terakhir.
3. Ringkas status tugas terakhir yang selesai dan rencana untuk **Tugas [NOMOR BERIKUTNYA]**, lalu langsung kerjakan dengan protokol lengkap (Git checkpoint → `context7` → coding → `pal:codereview` ke `AUDIT_LOG.md` → verifikasi `playwright` 0 console error).
```

## Template 4 — Penanganan Stuck / Revisi UI
```text
Kita sedang menemui kendala/revisi pada Tugas [NOMOR]:
- Gejala / revisi yang saya inginkan: "[JELASKAN MASALAH ATAU PERUBAHAN UI YANG DIINGINKAN]"

Aturan wajib:
1. Jangan menghapus file massal, jangan `git reset --hard`, dan jangan mengubah fitur lain di luar bagian yang bermasalah.
2. Baca file terkait terlebih dahulu, lalu periksa halaman lokal via MCP `playwright` (`browser_snapshot` & `browser_console_messages`) untuk melihat bukti nyata error/tampilan.
3. Jika ada error library/framework, cek dokumentasi terbaru via `context7`.
4. Perbaiki dengan targeted edit (tanpa lazy placeholder), audit ulang lewat `pal:codereview` → catat ke `AUDIT_LOG.md`, dan verifikasi ulang via `playwright` (maksimal 2 putaran revisi; jika masih gagal, berhenti dan jelaskan akar masalahnya).
```
