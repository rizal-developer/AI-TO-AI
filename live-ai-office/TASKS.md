# TASKS.md — Daftar Tugas Live AI Office 3D

- [x] **Tugas 1:** Inisialisasi proyek (`SPEC.md`, `TASKS.md`, `package.json`, `tsconfig.json`, `vite.config.ts`) dan instalasi dependensi.
- [x] **Tugas 2:** Bangun backend Express (`server/workspace.js`, `server/geminiRunner.js`, `server/index.js`) dengan parser `TASKS.md` & `AUDIT_LOG.md`, SSE live stream, dan Real Gemini Runner.
- [x] **Tugas 3:** Bangun frontend 3D Virtual Office (`Three.js` + fallback 2D SVG) serta panel transparan (`LiveFeedPanel`, `AuditLogPanel`, `KanbanPanel`, `TopHud`, `AgentModal`, `LiveRunModal`).
- [x] **Tugas 4:** Tulis unit test (`tests/workspace.test.js`), jalankan `npm test`, `npm run build`, dan audit kode lewat PAL `codereview` (`AUDIT_LOG.md`).
- [x] **Tugas 5:** Jalankan server produksi lokal (`127.0.0.1:3030`), uji Real Live Gemini Run, dan lakukan verifikasi UI/console via Playwright.
- [x] **Tugas 6:** Upgrade grafis ke **Cozy 2.5D HiDPI Canvas** (anti-pixel), karakter ilustrasi 2D berlapis, rotasi 4 arah (Utara/Timur/Selatan/Barat), dan HUD anti-tabrakan.
- [x] **Tugas 7:** Upgrade ke **True 3D Natural 360°** (karakter halus non-pixel, kucing kantor, rak buku/piala, poster, jam dinding, rotasi bebas 360°) beserta notifikasi & animasi *live feedback*.
- [x] **Tugas 8:** Tambahkan **Room Tour** interaktif saat awal masuk, fungsikan seluruh objek 3D utama, bersihkan kontrol HUD redundan, dan tambah animasi studio ringan.
