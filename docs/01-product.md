# 01. Produk

## Masalah

Penjual UMKM yang berjualan di lebih dari satu marketplace memperbarui stok secara manual di tiap aplikasi. Stok yang terlambat diperbarui menyebabkan oversell: pesanan masuk untuk barang yang sudah habis. Pesanan akhirnya dibatalkan, dan toko dengan tingkat pembatalan tinggi terkena penalti dari marketplace.

## Solusi

UIST menyimpan satu stok induk per produk (SKU). Setiap pesanan dari marketplace mana pun mengurangi stok induk, lalu angka baru didorong ke semua marketplace yang terhubung.

## Target pengguna

Penjual UMKM yang berjualan di dua marketplace atau lebih dan masih memperbarui stok secara manual.

## Positioning

Berbeda dari aplikasi omnichannel serba ada seperti Ginee, Jubelio, dan BigSeller, UIST fokus pada satu pekerjaan: menjaga angka stok tetap sama di semua marketplace. Tampilannya dibuat sederhana untuk seller mikro, dengan notifikasi lewat WhatsApp dan harga yang terjangkau.

## Paket dan harga

| Paket | Harga/bulan | Produk tertaut | Marketplace | Riwayat stok | Fitur tambahan |
|---|---|---|---|---|---|
| Gratis | Rp0 | 10 | 2 | 7 hari | Sinkronisasi stok |
| Starter | Rp49.000 | 50 | 2 | 30 hari | Notifikasi email |
| Basic | Rp79.000 | 150 | 3 | Penuh | Notifikasi email |
| Pro | Rp149.000 | Tak terbatas | Semua | Penuh | Impor seluruh toko, notifikasi WhatsApp, laporan penjualan |

### Aturan freemium (masukan dosen)

- Paket Gratis tidak bisa menyambungkan seluruh toko. Produk ditautkan satu per satu sampai batas kuota.
- Impor seluruh toko hanya tersedia di paket Pro.
- Saat kuota habis, app menolak tautan baru dan menawarkan upgrade. Produk yang sudah tertaut tetap disinkronkan.
- "Produk tertaut" adalah produk yang punya minimal satu listing marketplace.

### Asumsi biaya (dari PPT 2)

- Biaya tetap: Rp4.950.000 per bulan.
- Biaya variabel: Rp20.000 per pengguna berbayar per bulan.
- Margin per pengguna: Starter Rp29.000, Basic Rp59.000, Pro Rp129.000.

## Pembanding

| | Ginee | Jubelio | BigSeller | UIST |
|---|---|---|---|---|
| Skema harga | Paket, harga tidak ditampilkan, minimal 6 bulan | Rp150 per order | Basic Rp495.000/bulan | Freemium, Rp49.000 sampai Rp149.000 |
| Paket gratis | Tidak ada | Free trial | 1.500 pesanan, 3 toko, 500 SKU | 10 produk, 2 marketplace |
| Cakupan | OMS, WMS, chat, POS | Akuntansi, WMS, POS, chat | Stok, promosi, POS, laporan | Sinkronisasi stok |

Data pembanding diambil dari PPT 2 kelompok dan perlu dicek ulang sebelum proposal final.
