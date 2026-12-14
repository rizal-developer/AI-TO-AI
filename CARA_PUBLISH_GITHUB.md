# Cara Mem-Publish Repositori Ini ke GitHub (3 Langkah)

Repositori lokal ini sudah bersih (0 API key, 0 email pribadi, 0 data sensitif), sudah di-`git init`, dan sudah siap di-push ke GitHub.

## Langkah 1 — Buat Repo Kosong di GitHub
1. Buka `https://github.com/new` dan login ke akun GitHub Anda.
2. Isi **Repository name**, misalnya: `antigravity-gabungan`.
3. Pilih **Public** (jika ingin dibagikan ke teman/publik) atau **Private**.
4. **JANGAN** centang *Add a README*, *.gitignore*, atau *License* (karena semuanya sudah ada di folder lokal ini).
5. Klik **Create repository**, lalu salin URL HTTPS repo Anda (misal: `https://github.com/USERNAME_ANDA/antigravity-gabungan.git`).

## Langkah 2 — Pastikan Nama Branch `main` & Hubungkan Remote (PowerShell 5.1)
Buka PowerShell di folder proyek ini, lalu jalankan (ganti `USERNAME_ANDA` dengan username GitHub Anda):

```powershell
git branch -M main
git remote add origin https://github.com/USERNAME_ANDA/antigravity-gabungan.git
git -c http.sslBackend=openssl push -u origin main
```

*(Catatan: Jika muncul error sertifikat `schannel`, flag `-c http.sslBackend=openssl` sudah otomatis mengatasinya, atau jalankan `git config --global http.sslBackend openssl` sekali saja.)*

## Langkah 3 — Bagikan Link Repo ke Teman Anda
Setelah push berhasil, cukup kirimkan URL repo GitHub Anda ke teman. Teman Anda tinggal mengikuti instruksi di `README.md` (menjalankan `.\setup.ps1` atau melampirkan `LAMPIRKAN_PROMPT_1X_RUN.md`).
