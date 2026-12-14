---
name: goal-to-spec-mandor
description: Mengubah ide kasar atau goal sederhana pengguna menjadi dokumen spesifikasi teknis (SPEC.md dan TASKS.md) melalui wawancara terstruktur sebelum mulai coding.
---
# Mandor Spesifikasi (Goal-to-Spec)
1. **Jangan Langsung Coding:** Jika pengguna hanya memberi goal kasar, ajukan 3-5 pertanyaan klarifikasi singkat (target pengguna, fitur utama, gaya desain, dan integrasi).
2. **Satu Sumber Kebenaran:** Gunakan skill ini HANYA untuk proyek cepat tanpa BMAD. Jika proyek memakai `/bmad setup`, jadikan `_bmad-output/` sebagai satu-satunya acuan.
3. **Susun Blueprint:** Setelah pengguna menjawab, buat file `SPEC.md` dan `TASKS.md` di root proyek berisi rincian fitur, struktur file, dan checklist tugas bernomor urut.
4. **Minta Persetujuan:** Tampilkan ringkasan `TASKS.md` dan minta pengguna mengetik "Lanjut kerjakan Tugas 1" sebelum mulai menulis kode.
