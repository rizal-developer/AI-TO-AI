---
name: smooth-cozy-canvas-art
description: Standar grafis universal untuk proyek game 2D/2.5D dan simulasi web agar selalu tajam (HiDPI anti-aliased), memakai karakter manusia ilustrasi 2D berlapis (bukan balok/pixel), warna hangat cozy, rotasi sudut pandang 4 arah, dan HUD anti-tabrakan.
---
# Standar Grafis Universal Cozy 2.5D & Karakter 2D Berlapis

Gunakan standar ini secara wajib setiap kali membangun atau merevisi tampilan visual interaktif (kantor virtual, game 2D/2.5D, simulasi, atau kanvas interaktif).

## 1. Wajib HiDPI & Anti-Aliasing (Anti-Pixel / Anti-Gerigi)
- **HTML5 Canvas 2D:** Setiap `<canvas>` wajib menghitung `const dpr = Math.min(window.devicePixelRatio || 1, 2)`, mengatur ukuran fisik `canvas.width = Math.round(cssWidth * dpr)` dan `canvas.height = Math.round(cssHeight * dpr)`, lalu memanggil `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`. Wajib mengaktifkan `ctx.imageSmoothingEnabled = true`, `ctx.imageSmoothingQuality = 'high'`, `ctx.lineJoin = 'round'`, dan `ctx.lineCap = 'round'`.
- **PixiJS v8:** Jika memakai PixiJS v8, wajib inisialisasi dengan `antialias: true`, `autoDensity: true`, `resolution: Math.min(window.devicePixelRatio || 1, 2)`, serta hindari `roundPixels: true` pada vektor/kurva halus.

## 2. Larangan Karakter Kotak/Balok — Wajib Ilustrasi 2D Berlapis
- **Dilarang keras** merender karakter manusia dari kotak/kubus/balok primitif atau sprite *pixelated* kasar.
- Gunakan **karakter ilustrasi 2D berlapis** (SVG vektor tajam atau kurva Bezier Canvas 2D) bergaya *chibi / stylized*:
  - Kepala membulat proporsional, gaya rambut berlapis, rona pipi lembut, dan mata yang berkedip berkala (*periodic blink*).
  - Garis tepi (*outline*) berwarna cokelat gelap hangat (`#3D2C2E`), **bukan** hitam pekat `#000000`.
  - Pakaian, jas/hoodie/rompi, dan properti peran (papan klip, headphone, kacamata, kaca pembesar) digambar dengan gradasi cahaya lembut.
  - Wajib memiliki bayangan oval transparan lembut (*soft ground shadow*) tepat di bawah kaki.

## 3. Atmosfer Warna *Cozy* & Furnitur Membulat
- Prioritaskan palet warna hangat yang nyaman di mata pada mode siang (lantai kayu *honey-oak* bertekstur halus, dinding krem/pastel terang `#FFFBEB`, pencahayaan lembut, tanaman berdaun melengkung, sudut furnitur membulat).
- Pada mode malam, gunakan kontras hangat yang tetap jelas terbaca (lampu ruangan & aksen lembut, bukan hitam pekat tanpa detail).

## 4. Animasi Natural (*Juicy Motion*)
- Terapkan animasi *idle* hidup: gerakan bernapas sinusoidal halus (`Math.sin`), kedipan mata berkala, ayunan tangan saat bekerja/mengetik atau berjalan, dan transisi kurva *ease-out* untuk perpindahan maupun paket komunikasi antar agen.

## 5. Multi-View 2.5D (Rotasi 4 Arah) & HUD Anti-Tabrakan
- Sediakan kontrol rotasi sudut pandang 90° untuk 4 arah (**Utara, Timur, Selatan, Barat**) beserta zoom halus dan *reset* kamera.
- Hitung ulang *depth sorting* (urutan gambar dari belakang ke depan berdasarkan koordinat yang sudah diputar) di setiap frame agar karakter dan furnitur tidak pernah saling menembus atau terpotong dinding depan.
- Label status di atas karakter wajib ringkas (*compact badge*) dan melewati *collision solver* 2D (*anti-overlap*) agar **tidak pernah bertumpuk** di sudut pandang mana pun; detail panjang ditampilkan di panel samping atau kartu *hover* terpisah.
