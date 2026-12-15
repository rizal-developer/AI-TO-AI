# Ruang AI · Cozy 3D Live AI Office

Dashboard web lokal 3D interaktif (`Three.js` + `React 19` + `Express 5`) untuk memantau kolaborasi **AI-to-AI** secara transparan:
**Agen A (Mandor) → Agen B (Developer) → Agen C (Gemini Auditor) → Agen D (Playwright QA)**.

## Jalankan Langsung Setelah Clone (Auto-Install + Auto-Build + Auto-Buka Browser)

### Windows (PowerShell 5.1)
```powershell
npm install; if ($?) { npm start }
```
Atau klik ganda **`start.bat`** / jalankan **`.\start.ps1`**.

### macOS / Linux
```bash
./start.sh
```

Script `npm start` (`scripts/launch.mjs`) secara otomatis akan:
1. Mengecek & memasang `node_modules` jika belum ada.
2. Membangun bundle produksi (`dist/`) lewat `scripts/build.mjs` jika belum tersedia.
3. Menyalakan server lokal pada `http://127.0.0.1:3030` (otomatis pindah ke `3031..3045` jika port `3030` sedang dipakai).
4. Memverifikasi `/api/health` lalu membuka browser otomatis ke studio 3D.

## Fitur Utama

- **Guided Room Tour 6 Langkah:** Muncul otomatis pada kunjungan pertama (tersimpan di `localStorage`) dan bisa diputar ulang kapan saja lewat tombol **Room Tour**.
- **Studio 3D Cozy 360° & Denah 2D Fallback:** Putar kamera bebas 360°, zoom halus, preset cepat (`Studio`, `Meja`, `Kucing`), serta mode **Siang ↔ Malam**.
- **6 Objek 3D Interaktif:**
  - **Kucing Kantor:** Melompat ceria + partikel hati melayang.
  - **Papan Tulis Alur Kerja:** Membuka tab **Tugas & Spec**.
  - **Rak Buku & Piala Audit:** Membuka tab **Audit Log** mentah dari Gemini.
  - **Pantry / Mesin Espresso:** Mengaktifkan semburan animasi uap kopi hangat.
  - **Meja Ruang Rapat:** Memutar ulang animasi busur feedback & toast terbaru.
  - **Lampu Taman Studio:** Mengganti pencahayaan **Siang ↔ Malam** langsung dari scene 3D.
- **Animasi Studio Ringan:** Jam dinding analog real-time, kibaran bendera Merah Putih, partikel cahaya ambien, serta busur cahaya + amplop terbang saat agen saling mengirim feedback.
- **Uji Live AI-to-AI (Opsional `GEMINI_API_KEY`):** Salin `.env.example` menjadi `.env` lalu isi `GEMINI_API_KEY=...` (atau set environment variable OS) untuk memanggil Google Gemini API secara nyata langsung dari browser. Tanpa API key, **Room Tour** dan **Replay Audit** tetap berjalan penuh.
