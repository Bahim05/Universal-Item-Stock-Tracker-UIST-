# Situs Referensi untuk Komponen Tertentu

Tiga situs ini hanya dipakai untuk komponen yang tidak ada di video dan gambar folder. Dibuka di Chrome pada 12 Desember 2026, tanpa login.

## NumberFlow (https://number-flow.barvian.me/)

Untuk: angka stok yang berubah di Dasbor, Produk, dan Detail Produk. Tangkapan layar: `screenshots/numberflow.jpg`.

- Komponen React `@number-flow/react`. Setiap digit berputar ke angka baru, dan digit yang tidak berubah diam.
- Nilai bawaan yang terbaca dari komponen di halaman:
  - `transformTiming`: 900 ms dengan easing `linear(...)` berbentuk pegas (cepat di awal, melambat panjang di akhir).
  - `spinTiming`: mengikuti `transformTiming` kalau tidak diisi.
  - `opacityTiming`: 450 ms `ease-out`.
- Contoh di dokumentasinya memakai 750 ms.
- Dokumentasinya menyebut komponen ini tanpa dependency lain, aksesibel, dan bisa diatur.
- **Catatan untuk UIST:** 900 ms terasa lambat untuk pemakaian sehari-hari. Kalau dipakai, durasinya dipendekkan (lihat usulan arah visual).

## GitHub Actions (https://github.com/vercel/next.js/actions)

Untuk: badge status sinkron. Tangkapan layar: `screenshots/github-actions.jpg` (tema gelap, mengikuti pengaturan akun di browser).

- Setiap status memakai ikon 16 px dengan **bentuk berbeda**, bukan hanya warna berbeda:
  - berhasil: lingkaran terisi dengan centang (`check-circle-fill`), hijau `rgb(63, 185, 80)` di tema gelap
  - butuh tindakan: segitiga peringatan, kuning
  - dilewati: lingkaran dengan garis miring, abu-abu `rgb(145, 152, 161)`
  - berjalan: lingkaran berputar
- Ikon diletakkan di kiri judul, dan teks penjelasnya kecil dan abu-abu di bawah.
- **Diambil:** bentuk ikon yang berbeda per status, supaya tetap terbaca oleh pengguna buta warna. Ukuran ikon 16 px.

## Linear Integrations (https://linear.app/integrations)

Untuk: kartu Shopee dan Tokopedia di halaman Marketplace. Tangkapan layar: `screenshots/linear-integrations.jpg`.

- Kartu 304×168 px, padding 20 px, sudut 12 px, garis 1 px yang sangat samar, tanpa bayangan.
- Isi: logo 40 px di kotak bersudut, nama tebal, keterangan kecil "By Linear", lalu deskripsi dua baris di bawah.
- Grid dua kolom dengan jarak sekitar 24 px.
- Transisi hover hanya warna latar dan garis, 80 ms.
- **Diambil:** susunan logo, nama, dan deskripsi, serta hover yang hanya mengubah warna. Tombol Hubungkan atau Putuskan ditambahkan di bagian bawah kartu.
