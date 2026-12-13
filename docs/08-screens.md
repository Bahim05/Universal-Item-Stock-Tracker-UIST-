# 08. Daftar Layar

Istilah yang dipakai konsisten di app, proposal, dan video: **Produk** (bukan "barang").

## Tanpa login
1. **Landing Page** (`/`), layar publik pertama. Arahan lengkap di bagian "Landing page" di [07-design-references.md](07-design-references.md). Kodenya di `apps/web/src/features/landing/`, satu file per seksi.
   Susunan awalnya mengikuti video `LandingPage.mp4`, lalu diperkaya pada revisi 13 Des. Latar tiap seksi selang-seling dengan pemisah melengkung atau miring:
   1. Header: logo, tautan ke seksi (Fitur, Coba sendiri, Cara kerja, Paket, Tim, FAQ), tombol "Masuk" dan "Coba gratis". Kalau sudah login, tombolnya "Buka Dasbor". Di atasnya bar progres gulir.
   2. Pembuka (foto gudang diredupkan pinus): judul "Stok sama di semua marketplace.", tombol "Coba gratis" dan "Lihat cara kerja", peragaan sinkron stok, dan notifikasi pesanan contoh yang melayang.
   3. Dua pita teks miring (koral dan aqua).
   4. Masalah (krem): kolase tiga foto, penjelasan oversell, dan empat fakta produk: 2 marketplace, 4 paket, 10 produk di paket Gratis, mulai Rp0.
   5. "Dua pembeli, hanya satu yang tersisa" (pinus): satu panggung dengan foto kaos di tengah, Pembeli A (Shopee) dan Pembeli B (Tokopedia) di kiri dan kanan, garis waktu tiga adegan, dan tab "Tanpa UIST" (berakhir pesanan dibatalkan) atau "Pakai UIST" (aman). Di HP, foto di atas dan kedua pembeli berdampingan.
   6. "Semua stok tersinkronisasi" (mint) dengan susunan bento: kartu besar buku stok yang berubah mengikuti pesanan, stok masuk dan keluar, riwayat stok, dan status sinkron yang memerah saat gagal.
   7. Coba sendiri (aqua): tombol "Pesan di Shopee", "Pesan di Tokopedia", dan "Restok +10". Stok UIST dan kedua toko berubah di browser, angkanya langsung di latar tanpa kotak.
   8. Cara kerja (krem): daftar, hubungkan toko, tautkan produk, stok tersinkron. Garisnya terisi saat digulir.
   9. Di balik layar (pinus): pesanan, webhook, stok UIST, toko lain, termasuk kiriman ganda yang hanya dihitung sekali, dengan angka stok di tengah.
   10. Untuk siapa (mint): toko fashion, kopi dan minuman, kemasan dan kerajinan, foto produk contoh tanpa kartu.
   11. Kenapa UIST (aqua): fokus satu pekerjaan, sederhana, harga terjangkau, selalu di genggaman, dalam satu panel bersekat garis.
   12. "Penasaran dengan aplikasinya?" (krem): video layar asli akun demo dengan tab Dasbor, Produk, Riwayat Stok, Marketplace.
   13. Paket (mint): empat kartu dari `PLANS` di `packages/shared`, Starter disorot, lalu tabel perbandingan bersudut tajam. Fitur yang belum dibuat diberi tanda "menyusul".
   14. Rencana Pengembangan (pinus): daftar notifikasi, impor katalog, laporan penjualan, pembayaran, dan sinkronisasi marketplace resmi, semuanya "Belum tersedia".
   15. Tim (krem): foto tanpa latar di atas blok abu-abu bergradasi, nama dan jabatan rata kiri, berurutan Ibrahim, Naila, Reihan, sama besar (lebar grid paling banyak 800 px). Inisial kalau foto tidak ada.
   16. FAQ (mint): judul di kiri, pertanyaan buka-tutup di kanan, termasuk penjelasan bahwa Shopee dan Tokopedia masih simulasi.
   17. Penutup berfoto dengan tombol "Coba gratis", lalu footer (halaman, akun, nama tim, catatan simulasi).

   Seksi di video yang tidak dipakai: penghargaan, formulir kontak, testimoni, pita angka statistik ("150+", "2000+"), blog, dan newsletter. Testimoni baru boleh ditambahkan kalau ada hasil wawancara asli dengan izin.

   - Tanpa testimoni, jumlah pengguna, atau statistik karangan. Angka hanya fakta produk
   - Di HP: satu kolom, elemen ditumpuk, tombol selebar layar, tautan header pindah ke menu
2. **Masuk** (`/masuk`), dengan tautan "Kembali ke beranda". Desktop: panel kiri berjudul "Stok sama di semua marketplace." dengan peragaan sinkron stok, form di kartu kanan. Di HP panel menjadi pita pendek. Layout yang sama dipakai Daftar, Lupa password, dan Atur password baru
3. **Daftar** (`/daftar`). Kalau Supabase meminta konfirmasi email, tampil pesan "Cek email kamu"
4. **Lupa password** (`/lupa-password`). Pesan setelah kirim sama untuk email terdaftar maupun tidak
5. **Atur password baru** (`/atur-password`), tujuan tautan di email lupa password

## Di dalam app (menu samping)

### Dasbor
- Halaman awal setelah login (`/dasbor`), datanya dari `GET /api/dashboard`, diambil ulang setiap 3 detik
- Judulnya sapaan "Halo, <nama usaha>" dengan tanggal hari ini
- Kalau ada listing gagal sinkron, kotak merah paling atas berisi daftarnya dan tombol "Coba lagi"
- Satu kartu berisi empat angka yang dipisah garis: pesanan hari ini (dibanding kemarin), unit terjual 7 hari, produk perlu restok, listing gagal sinkron
- Grafik garis unit terjual per hari per toko (rincian muncul saat diarahkan) dan pie chart porsi per toko, dalam satu kartu
- Perkiraan stok habis (stok dibagi rata-rata terjual per hari), produk terlaris, dan status toko dalam satu kartu
- Aktivitas stok terbaru, 6 baris, dengan tautan ke Riwayat Stok
- Daftar produk di Dasbor (gagal sinkron, perkiraan stok habis, terlaris, aktivitas) memakai foto produk
- Semua angka penjualan mengikuti batas history_days paket

### Produk
- Satu kartu: pencarian dan filter kategori, sekat garis, lalu tabel: foto dan nama produk, kategori, status Shopee, status Tokopedia, stok
- Pilihan "Kelola kategori…" di akhir dropdown filter membuka panel ubah nama dan hapus kategori
- Tombol "Tambah produk"

### Detail Produk
- Info produk dan stok saat ini, tombol Stok Masuk dan Stok Keluar
- Listing tertaut per toko beserta status sinkron, tombol "Coba lagi" kalau gagal
- Riwayat stok produk ini
- Tombol "Tautkan ke marketplace" (membuka halaman Marketplace)
- Lepas tautan per toko dan hapus produk, keduanya dengan dialog konfirmasi

### Form tambah dan ubah produk
- Panel samping, bukan halaman sendiri
- Kategori: pilih yang sudah ada atau ketik nama baru
- Foto produk (opsional): pilih, ganti, atau hapus. Foto dikecilkan di browser sebelum diunggah

### Riwayat Stok
- Semua perubahan stok dari semua produk: waktu, foto dan nama produk, jenis perubahan, sumber (manual atau marketplace), jumlah, stok sesudahnya
- Filter produk, jenis perubahan, "Dari tanggal", dan "Sampai tanggal" berjajar di dalam kartu tabel. Di HP dilipat di balik tombol "Filter"
- Mengikuti batas history_days paket (`GET /api/movements`)
- Diambil ulang setiap 3 detik, baris baru disorot

### Marketplace
- Kartu Shopee dan Tokopedia: tombol Hubungkan atau Putuskan
- Daftar barang di tiap toko (dengan foto), saran pencocokan SKU, dan tombol Tautkan
- Peringatan saat menautkan: stok di marketplace akan diganti dengan stok UIST
- Tidak ada tombol pesanan di sini: pesanan dibuat dari halaman Simulasi pembeli
- Kalau kuota habis (403 `QUOTA_EXCEEDED`), pesan error disertai tautan ke halaman Paket

### Halaman izin simulator
- Alamat `/izin-toko/:marketplace`, di luar kerangka app tetapi wajib login
- Meniru alur layar izin marketplace (izinkan atau tolak, daftar akses), lalu kembali ke `/marketplace/callback`
- Tampilan bergaya UIST yang netral, tanpa logo, warna, atau tata letak resmi marketplace asli, dan tanpa tulisan "simulator". Menampilkan nama usaha penjual sebagai nama toko

### Simulasi pembeli (khusus demo)
- Alamat `/simulasi`, di luar kerangka app tetapi wajib login, dibuka dengan mengetik alamatnya (tidak ada tautan di dalam app)
- Dua kolom (Shopee dan Tokopedia): foto barang di tiap toko, stok toko, kolom jumlah, tombol Pesan
- Daftar pesanan terakhir, dengan keterangan kalau barangnya belum tertaut ke UIST
- Dipakai di jendela sebelah UIST saat merekam

### Paket
- Paket aktif dan kuota terpakai (produk tertaut dan toko), kuota penuh berwarna peringatan
- Empat kartu paket. Starter ditonjolkan sebagai "Disarankan". Fitur yang belum dibuat (notifikasi, impor, laporan) diberi tanda "menyusul"
- Tombol upgrade berlabel "Simulasi upgrade, belum ada pembayaran". Pindah ke paket lebih murah memakai dialog konfirmasi

### Akun
- Email (hanya dibaca), nama, nama usaha, tombol keluar

## Keputusan
- Monitoring sinkronisasi tidak punya halaman sendiri, digabung ke Dasbor dan Detail Produk.
- Kategori tidak punya halaman sendiri, dikelola dari form produk dan filter.
- Riwayat Stok punya halaman sendiri karena menjadi bukti utama sinkronisasi saat demo.
- Pesanan baru dari marketplace memunculkan notifikasi di halaman mana pun di dalam app.
