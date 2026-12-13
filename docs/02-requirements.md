# 02. Requirements

UIST dibangun sebagai prototype untuk demo tugas dan portofolio. Prinsipnya: yang terlihat saat demo dibuat dengan benar, pengaman untuk skala besar ditunda. Daftar yang ditunda ada di bagian "Setelah prototype" di [06-roadmap.md](06-roadmap.md).

## Functional requirements

### Prototype

| ID | Requirement |
|---|---|
| FR-01 | Akun: daftar, masuk, keluar, lupa password (Supabase Auth) |
| FR-02 | Produk: tambah, ubah, hapus, cari produk berbasis SKU, dengan stok induk |
| FR-03 | Kategori: buat, ubah, hapus kategori milik pengguna |
| FR-04 | Gambar produk: data seed memakai gambar contoh, dan penjual bisa mengunggah foto produknya (PNG, JPG, atau WebP, dikecilkan di browser) |
| FR-05 | Koneksi marketplace: hubungkan satu toko per marketplace |
| FR-06 | Pemetaan produk: tautkan produk ke listing di tiap marketplace, dibatasi kuota paket |
| FR-07 | Sinkronisasi stok: pesanan dari satu marketplace mengurangi stok induk, lalu stok baru langsung didorong ke marketplace lain |
| FR-08 | Update stok manual: stok masuk dan stok keluar dengan catatan |
| FR-09 | Dashboard: total produk, stok menipis, aktivitas terbaru, status sinkronisasi |
| FR-10 | Riwayat stok: perubahan, waktu, sumber (manual atau marketplace). Paket dengan batas riwayat hanya menyembunyikan data lama di tampilan, data tidak dihapus |
| FR-11 | Monitoring sinkronisasi: status berhasil atau gagal per listing, dengan tombol coba lagi |
| FR-12 | Paket: lihat paket, kuota terpakai, upgrade (disimulasikan dengan mengganti paket di profil, tanpa pembayaran) |
| FR-13 | Demo mode: marketplace simulasi, data seed, dan halaman Simulasi pembeli (`/simulasi`) untuk membuat pesanan masuk |

### Aturan stok

- Stok induk boleh negatif. Pesanan dari marketplace sudah terjadi dan tidak bisa ditolak, jadi angka negatif menunjukkan oversell dengan jujur.
- Angka yang didorong ke marketplace minimal 0.

### Setelah prototype

| ID | Requirement |
|---|---|
| FR-14 | Notifikasi stok menipis lewat email dan WhatsApp |
| FR-15 | Laporan penjualan (paket Pro) |
| FR-16 | Impor seluruh katalog toko (paket Pro) |
| FR-17 | Adapter Shopee dan Tokopedia asli |
| FR-18 | Pembayaran langganan lewat payment gateway |
| FR-19 | Pindahkan foto produk unggahan ke Supabase Storage (sekarang di database) |

### Di luar cakupan

- Bundling (satu listing berisi beberapa produk)
- Lebih dari satu toko per marketplace per pengguna
- Manajemen gudang, POS, akuntansi

## Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | PWA: bisa dipasang dan dipakai di HP dan laptop |
| NFR-02 | Isolasi data: setiap pengguna hanya bisa mengakses datanya sendiri (filter `user_id` di repository, RLS aktif di semua tabel) |
| NFR-03 | Keamanan: HTTPS saat dirilis. Enkripsi token marketplace dan verifikasi signature webhook ditunda karena simulator tidak memakai token asli |
| NFR-04 | Idempotency: event yang sama tidak boleh mengubah stok dua kali (unique constraint di `inbound_events`) |
| NFR-05 | Konsistensi: perubahan stok dan catatan ledger terjadi dalam satu transaksi |
| NFR-06 | Ketahanan: sinkronisasi yang gagal dicatat sebagai `failed` di `sync_logs` dan bisa diulang lewat tombol coba lagi. Retry otomatis ditunda |
| NFR-07 | Kecepatan: stok di marketplace lain diperbarui dalam hitungan detik setelah pesanan masuk (pada mode simulator) |
| NFR-08 | Kode terpisah per lapisan dan per modul, dengan test untuk logika perubahan stok dan kuota |
| NFR-09 | Antarmuka berbahasa Indonesia |
