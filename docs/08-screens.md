# 08. Daftar Layar

Istilah yang dipakai konsisten di app, proposal, dan video: **Produk** (bukan "barang").

## Tanpa login
1. **Landing Page** (`/`), layar publik pertama. Arahan lengkap di bagian "Landing page" di [07-design-references.md](07-design-references.md). Kodenya di `apps/web/src/features/landing/`, satu file per seksi.
   Urutan seksi mengikuti video `LandingPage.mp4`:
   1. Header: logo, tautan ke seksi (Fitur, Cara kerja, Paket, Tim, FAQ), tombol "Masuk" dan "Coba gratis". Kalau sudah login, tombolnya "Buka Dasbor".
   2. Pembuka: foto gudang stok yang diredupkan pinus, judul "Stok sama di semua marketplace.", tombol "Coba gratis" dan "Lihat cara kerja", dan peragaan sinkron stok.
   3. Pita teks berjalan berisi nama fitur dan marketplace (diulang setelah "Cara kerja").
   4. Masalah: kolase tiga foto dan penjelasan oversell. Angka di bawahnya hanya fakta produk: 2 marketplace, 4 paket, mulai Rp0.
   5. Fitur utama dalam empat kartu: sinkron otomatis, stok masuk dan keluar, riwayat stok, status sinkron.
   6. Cara kerja dalam empat langkah: daftar, hubungkan toko, tautkan produk, stok tersinkron.
   7. Kenapa UIST (latar hijau tua): fokus satu pekerjaan, sederhana, harga terjangkau, nyaman di HP.
   8. Galeri tangkapan layar asli akun demo: Dasbor, Produk, Riwayat Stok, Marketplace. Diklik untuk diperbesar.
   9. Empat kartu paket dari `PLANS` di `packages/shared`. Starter disorot kartu gelap. Fitur yang belum dibuat diberi tanda "menyusul".
   10. Tim: tiga anggota dengan foto (inisial kalau foto tidak ada).
   11. FAQ buka-tutup, termasuk penjelasan bahwa Shopee dan Tokopedia masih simulasi, dengan kartu "Coba gratis" di sampingnya.
   12. Penutup berfoto dengan tombol "Coba gratis", lalu footer (halaman, akun, nama tim, catatan simulasi).

   Seksi di video yang tidak dipakai: penghargaan, formulir kontak, testimoni, pita angka statistik ("150+", "2000+"), blog, dan newsletter.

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
