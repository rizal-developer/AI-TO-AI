# SPEC.md — Ruang AI · Live AI Office 3D

## Tujuan Proyek
Membangun dashboard lokal **Live AI Office 3D** di folder `live-ai-office/` yang terinspirasi dari `yugienugraha/ruang` untuk memantau kolaborasi AI-to-AI secara transparan (Mandor → Developer → Gemini Auditor → Playwright QA) dengan visualisasi kantor 3D bernuansa Indonesia, sinkronisasi real-time file proyek, mode Replay Audit, dan eksekusi uji coba **Live Gemini AI-to-AI** secara langsung.

## Arsitektur & Fitur Wajib
1. **4 Agen Kolaboratif Transparan:**
   - `mandor` — **Agen A · Mandor / PM** (`goal-to-spec-mandor`)
   - `developer` — **Agen B · Developer** (`modern-web-builder`)
   - `auditor` — **Agen C · Gemini Auditor** (`pal:codereview`)
   - `qa` — **Agen D · Playwright QA** (`playwright`)
2. **Kantor Virtual 3D (Three.js + WebGL Fallback ke 2D SVG):**
   - Ruang studio cutaway bernuansa Indonesia: 4 workstation, ruang rapat berdinding kaca dengan papan tulis & TV presentasi, area santai & pantry (dispenser galon biru, AC split, sofa, tanaman), halaman luar dengan bendera Merah Putih & lampu taman.
   - Mode **Siang / Malam** (lighting & lampu taman berubah otomatis).
   - 4 avatar 3D bergaya voxel/low-poly yang bergerak di lorong antar zona, animasi mengetik saat bekerja, dan halo status.
   - **Animasi Handoff Transparan:** Garis lengkung neon (`QuadraticBezierCurve3`) + paket 3D terbang dari pengirim ke penerima + riak kedatangan saat agen mengirim tugas, kode, kritik/revisi, atau status lolos.
   - Floating label proyeksi 3D-ke-layar yang menampilkan peran, status, dan ringkasan aksi aktif secara real-time.
   - Fallback otomatis ke denah 2D SVG interaktif apabila WebGL tidak tersedia di browser.
3. **Panel Transparansi Kolaborasi (Live Feed, Audit Log, Kanban):**
   - **Live Feed:** Menampilkan alur pesan `Pengirim ➔ Penerima`, tipe event, model AI yang dipakai, ringkasan aksi dalam Bahasa Indonesia, dan akordeon teks mentah (`<pre>`) untuk kritik Gemini / kode / log Playwright (aman dari XSS, tanpa `innerHTML` mentah).
   - **Audit Log:** Mem-parsing `AUDIT_LOG.md` per putaran (Critical/High/Medium/Low, Continuation ID, status Playwright, feedback mentah, tindak lanjut).
   - **Kanban & Spec:** Visualisasi alur status + daftar tugas `TASKS.md` + pratinjau `SPEC.md`.
4. **Backend Node/Express (`127.0.0.1:3030`) & Real Live Gemini Runner:**
   - Bind ketat ke `127.0.0.1` (localhost-only) dengan proteksi path traversal dan header `X-Content-Type-Options: nosniff`.
   - Memantau folder proyek di workspace root (`live-ai-office` serta proyek aktif di sekitarnya) via SSE `/api/stream`.
   - Endpoint `POST /api/live-run` menjalankan kolaborasi nyata 6 tahap menggunakan `GEMINI_API_KEY` dari environment variable (header `x-goog-api-key`, bukan query param) dengan auto-fallback `gemini-3.5-flash` → `gemini-3.5-flash-lite`.
5. **Kualitas & Keamanan:**
   - 0 console error & 0 console warning pada verifikasi Playwright.
   - Unit test Vitest untuk parser, security path guard, sintesis event, dan state agen.
