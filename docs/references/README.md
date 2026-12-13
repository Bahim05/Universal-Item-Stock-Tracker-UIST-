# Catatan Ekstraksi Referensi (Fase 6)

Hasil mempelajari referensi di [docs/07-design-references.md](../07-design-references.md). Isinya catatan dan angka, bukan salinan HTML atau CSS. Folder `Referensi UI/` berisi gambar dan video milik orang lain, hanya disimpan lokal dan tidak masuk git.

| File | Isi |
|---|---|
| [video-landing-page.md](video-landing-page.md) | Ukuran, warna, jarak, dan gerak dari `LandingPage.mp4` |
| [gambar-referensi-ui.md](gambar-referensi-ui.md) | Pola dari setiap gambar di folder `Referensi UI/` |
| [situs-komponen.md](situs-komponen.md) | NumberFlow, GitHub Actions, dan Linear Integrations, hanya untuk komponennya |
| [font-angka.md](font-angka.md) | Kenapa Poppins butuh font pendamping untuk angka stok |
| [foto-produk.md](foto-produk.md) | Sumber dan lisensi foto produk contoh |
| [foto-landing.md](foto-landing.md) | Sumber dan lisensi foto landing page, serta aturan foto tim |
| `screenshots/` | Tangkapan layar situs referensi dan perbandingan font |

## Sumber gaya (keputusan Fase 6)

- Landing page dan app mengikuti gambar folder dan video untuk tata letak, tipografi, jarak, radius, dan animasi dasar. Warnanya diganti palet UIST.
- Wise dan pin Pinterest tidak dipakai. Dua tangkapan layar Wise yang sempat diambil sudah dihapus.
- NumberFlow, GitHub Actions, dan Linear hanya dipakai untuk komponen yang tidak ada di video dan gambar folder: angka stok, ikon status sinkron, dan kartu marketplace.
- Font Poppins dipilih pemilik proyek.

## Cara mengukur

- Situs dibuka di Chrome, lalu nilai yang benar-benar dipakai halaman dibaca dengan `getComputedStyle` (font, ukuran, warna, radius, bayangan, transisi).
- Video dipecah per detik dengan ffmpeg. Warna diambil per piksel. Ukuran dihitung dari perbandingan lebar: halaman di video selebar 575 px, dianggap desain asli 1440 px, jadi setiap ukuran dikali sekitar 2,5. Hasilnya perkiraan, bisa meleset sekitar 10%.
- Gambar folder diambil warnanya per piksel dengan ffmpeg. Struktur dan polanya dicatat dengan kata-kata.
