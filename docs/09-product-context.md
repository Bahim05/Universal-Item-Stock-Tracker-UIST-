# 09. Konteks Produk untuk Desain

Catatan produk untuk skill impeccable (pengganti `PRODUCT.md`, disimpan di `docs/` supaya root repo tetap rapi). Isinya fakta produk, bukan keputusan visual. Keputusan visual ada di [07-design-references.md](07-design-references.md).

<!-- impeccable:product-schema 1 -->

## Platform

web (PWA, dipakai di laptop dan HP)

## Pengguna

Penjual UMKM yang berjualan di dua marketplace atau lebih dan masih memperbarui stok secara manual. UIST dibuka di HP maupun laptop saat penjual sedang mengatur atau merekap stok. Bukan pemakaian sekilas dengan satu tangan, tapi tampilan tetap harus mudah dipakai oleh penjual yang tidak terbiasa dengan aplikasi bisnis.

Penonton kedua: dosen dan penonton saat demo presentasi tugas, serta perekrut yang melihat repo sebagai portofolio.

## Tujuan Produk

Menjaga angka stok tetap sama di semua marketplace supaya tidak terjadi oversell. Detail di [01-product.md](01-product.md).

## Positioning

Fokus pada satu pekerjaan, sinkronisasi stok, dengan tampilan sederhana dan harga terjangkau. Berbeda dari aplikasi omnichannel serba ada (Ginee, Jubelio, BigSeller).

## Konteks Pemakaian

- Alur utama: hubungkan toko, tautkan produk, pesanan masuk mengurangi stok induk, stok baru didorong ke toko lain.
- Penjual memeriksa status sinkron dan menekan "Coba lagi" kalau ada yang gagal.
- Saat demo, pesanan dibuat dari halaman Simulasi pembeli di jendela sebelah, dan bahwa marketplace-nya simulasi dijelaskan secara lisan. Layar penjual hanya memberi penanda kecil "Mode simulasi".

## Kemampuan dan Batasan

- Fitur prototype: [02-requirements.md](02-requirements.md). Daftar layar: [08-screens.md](08-screens.md).
- Istilah tetap: **Produk** (bukan "barang"), Stok Masuk, Stok Keluar, Riwayat Stok, Marketplace, Paket.
- Antarmuka berbahasa Indonesia.
- Marketplace di prototype masih simulator. Upgrade paket masih simulasi tanpa pembayaran.

## Komitmen Merek

- Nama: UIST (Universal Item Stock Tracker).
- Arah visual yang sudah disepakati pemilik proyek ada di docs/07: karakter "buku stok", pinus (hijau kebiruan) sebagai warna utama, limau hanya di logo untuk app. Landing page boleh lebih berwarna (krem, mint, aqua, kuning, limau) dan lebih banyak gerak daripada app, dengan sedikit kartu dan sudut tajam.

## Bukti yang Tersedia

- Belum ada testimoni, jumlah pengguna, logo pelanggan, atau statistik pemakaian. **Jangan dikarang.**
- Fakta yang boleh ditampilkan: empat paket dan harganya, dua marketplace di simulator (Shopee dan Tokopedia).
- Tangkapan layar app baru ada setelah Fase 7.

## Prinsip Produk

1. Angka stok harus selalu bisa dipercaya dan mudah dibaca.
2. Kegagalan sinkron harus terlihat dan bisa diperbaiki dengan satu tombol.
3. Sederhana lebih penting daripada lengkap.
4. Jujur: tidak ada klaim atau angka yang belum terbukti.

## Aksesibilitas

Belum ada ketentuan khusus. Dipakai patokan WCAG AA: kontras cukup, bisa dipakai dengan keyboard, area sentuh minimal 44 px, dan menghormati pengaturan reduce motion.
