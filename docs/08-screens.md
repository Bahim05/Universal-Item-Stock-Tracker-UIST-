# 08. Daftar Layar

Istilah yang dipakai konsisten di app, proposal, dan video: **Produk** (bukan "barang").

## Tanpa login
1. **Landing Page** (`/`), layar publik pertama. Arahan lengkap di bagian "Landing page" di [07-design-references.md](07-design-references.md). Dibangun di Fase 7.
   Urutan seksi mengikuti video `LandingPage.mp4`:
   1. Header: logo, tautan ke seksi (Fitur, Cara kerja, Paket, FAQ), tombol "Masuk" dan "Coba gratis".
   2. Pembuka berlatar hijau tua: judul besar soal stok yang sama di semua marketplace, satu kalimat penjelasan, tombol "Coba gratis" dan "Lihat cara kerja", tangkapan layar app UIST.
   3. Pita teks berjalan berisi nama fitur dan marketplace, misalnya "Sinkron stok, Shopee, Tokopedia, Riwayat stok".
   4. Masalah (pengganti seksi "About"): stok yang diperbarui manual menyebabkan oversell, pembatalan, dan penalti dari marketplace. Di samping teks ada kolase tangkapan layar app. Angka di bawahnya hanya fakta produk, misalnya "2 marketplace", "4 paket", "mulai Rp0".
   5. Fitur utama (pengganti seksi "Services") dalam kartu: sinkronisasi stok otomatis, stok masuk dan keluar, riwayat stok, status sinkron dengan tombol coba lagi.
   6. Cara kerja dalam langkah bernomor: daftar, hubungkan toko, tautkan produk, stok tersinkron saat pesanan masuk.
   7. Kenapa UIST (pengganti seksi "Why choose us", latar hijau tua): fokus pada satu pekerjaan, tampilan sederhana untuk seller mikro, harga terjangkau, bisa dipakai di HP. Tanpa klaim yang belum terbukti.
   8. Galeri tangkapan layar app (pengganti "Featured works"): Dasbor, Produk, Riwayat Stok, Marketplace.
   9. Empat kartu paket (Gratis, Starter, Basic, Pro) sesuai [01-product.md](01-product.md). Paket unggulan memakai kartu gelap dengan tombol limau.
   10. FAQ dalam bentuk daftar yang bisa dibuka-tutup, dengan kartu "Coba gratis" di sampingnya.
   11. Penutup berlatar hijau tua dengan tombol "Coba gratis", lalu footer (navigasi, kontak tim, keterangan proyek PKM-K).

   Seksi di video yang dihapus: penghargaan, formulir kontak, testimoni, tim, pita angka statistik ("150+", "2000+"), blog, dan langganan newsletter. Blog dan newsletter dihapus karena belum ada isinya.

   - Tanpa testimoni, jumlah pengguna, atau statistik karangan. Angka hanya fakta produk, seperti jumlah paket dan marketplace yang didukung
   - Di HP: satu kolom, elemen ditumpuk, tombol selebar layar, tautan header pindah ke menu
2. **Masuk** (`/masuk`)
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
