# 06. Roadmap

Setiap fase diselesaikan dan dites sebelum lanjut ke fase berikutnya.

UIST adalah prototype untuk demo tugas dan portofolio. Yang terlihat saat demo dibuat dengan benar, pengaman untuk skala besar ditunda ke bagian "Setelah prototype". Kalau ragu antara versi sederhana dan versi lengkap, pilih yang sederhana dan catat apa yang dikorbankan.

| Fase | Isi | Hasil yang bisa dicek |
|---|---|---|
| 0. Fondasi | Monorepo pnpm, TypeScript, Biome, Vitest, project Supabase, environment variable | `pnpm dev` menjalankan web dan api kosong |
| 1. Database | Skema Drizzle, migration, RLS aktif di semua tabel, seed plans dan akun demo | Tabel muncul di Supabase, seed bisa dijalankan ulang |
| 2. Backend inti | Middleware auth, modul products, categories, inventory (ledger) | Test: stok dan ledger selalu konsisten |
| 3. Marketplace | Interface adapter, simulator, koneksi toko, listing, pemetaan produk. Tanpa pengecekan kuota | Bisa menghubungkan toko simulator dan menautkan produk |
| 4. Sinkronisasi | Webhook masuk, idempotency lewat unique constraint, dorong stok langsung dari service, sync_logs, endpoint coba lagi | Test: event ganda tidak mengurangi stok dua kali |
| 5. Billing | Paket di profil, pengecekan kuota (termasuk saat menautkan produk dari Fase 3), upgrade simulasi | Test: paket Gratis menolak produk tertaut ke-11 |
| 6. Desain UI | Buka referensi di `docs/07-design-references.md` dengan browser, ekstrak font, layout, warna, jarak, dan animasi, gabungkan jadi arah visual dan design token UIST, lalu buat komponen dasar dengan skill impeccable | Catatan ekstraksi di `docs/references/`, halaman contoh dengan design token final |
| 7. Frontend | Semua halaman, PWA, data diambil ulang setelah aksi | Alur utama bisa diklik dari awal sampai akhir |
| 8. Demo mode | Tombol simulasi pesanan, data seed yang meyakinkan dengan gambar contoh | Skenario demo presentasi berjalan mulus |
| 9. Rilis | Deploy, README portofolio, screenshot | App bisa dibuka lewat tautan |

## Keputusan yang sudah diambil

- `DATABASE_URL` memakai session pooler Supabase (lihat [03-tech-stack.md](03-tech-stack.md)).
- Driver PostgreSQL untuk Drizzle adalah `postgres` (postgres.js).
- Stok induk boleh negatif, angka yang didorong ke marketplace minimal 0.
- Perubahan stok memakai `SELECT ... FOR UPDATE` atau `UPDATE` atomik di dalam transaksi, tanpa kolom `version`.
- Batas riwayat paket hanya menyembunyikan data di tampilan.
- API butuh hosting yang prosesnya terus menyala, bukan serverless.
- Rilis: web di Vercel, API di Render paket Free (Singapura), database tetap project Supabase yang sama dengan development. Paket Free tidur saat sepi, diterima untuk prototype.
- Backend memverifikasi JWT Supabase secara lokal lewat JWKS dengan fungsi bawaan Hono, dengan cache kunci 10 menit (lihat [03-tech-stack.md](03-tech-stack.md)).
- Profil dibuat oleh middleware di setiap request yang lolos auth, dengan `INSERT ... ON CONFLICT DO NOTHING`.
- Test stok memakai database Supabase yang sama, dengan pengguna uji sementara `test+<acak>@uist.test`. Test dilewati kalau `apps/api/.env` tidak ada.
- Simulator menyimpan isi toko di tabel `sim_shops` dan `sim_items` di database yang sama, dan query-nya tidak menyaring `user_id` (lihat [05-database.md](05-database.md)).
- Memutus toko menghapus baris koneksi beserta listingnya. Status `disconnected` belum dipakai.
- Satu produk paling banyak satu listing per toko (unique `(product_id, connection_id)`).
- Belum ada environment variable untuk memilih adapter. Ditambahkan bersama adapter asli.
- Sinkronisasi berjalan langsung di request: webhook, perubahan stok, dan push ke marketplace (lihat [04-architecture.md](04-architecture.md)). Stok dari pesanan didorong ke toko lain saja, stok manual ke semua toko.
- Idempotency webhook memakai `INSERT ... ON CONFLICT DO NOTHING` pada unique `(connection_id, external_event_id)`.
- Pembatalan pesanan hanya mengembalikan stok yang masih tertahan pesanan itu menurut ledger.
- Satu toko marketplace hanya boleh terhubung ke satu akun UIST (unique `(marketplace, external_shop_id)`).
- Menautkan listing langsung mengganti stok di marketplace dengan stok UIST.
- **Untuk Fase 7:** layar tautkan produk wajib memberi tahu pengguna, sebelum menautkan, bahwa stok barang itu di marketplace akan diganti dengan stok UIST.
- Simulator menolak pesanan yang melebihi stok tokonya (409), dan belum bisa membatalkan pesanan.
- Downgrade paket selalu diizinkan. Produk tertaut dan toko yang sudah ada tetap disinkronkan walaupun melebihi batas paket baru. Tautan dan toko baru ditolak sampai pemakaian turun di bawah batas (lihat celahnya di "Setelah prototype").
- Kuota habis dibalas 403 dengan `code: "QUOTA_EXCEEDED"`.
- Paket yang lebih tinggi mencakup fitur paket di bawahnya, jadi paket Pro tetap punya notifikasi email walaupun docs/01 tidak menyebutnya.
- **Untuk Fase 7:** tombol ganti paket diberi label bahwa ini simulasi tanpa pembayaran.
- **Untuk Fase 7:** semua tampilan riwayat stok, termasuk aktivitas terbaru di dashboard, wajib memakai endpoint yang sudah menerapkan batas `history_days`. Saat ini hanya `GET /api/products/:id/movements`. Endpoint baru untuk aktivitas dashboard harus memakai `getHistoryDays` yang sama.
- Fase 6 memakai versi plugin skill impeccable (`impeccable:impeccable`). Salinan skill pribadi di `~/.claude/skills/impeccable` sudah dihapus di awal Fase 6.
- **Fase 7 dikerjakan per bagian, dengan jalur demo lebih dulu:** 7a login dan router, lalu data demo (seed), Produk, Detail Produk, Marketplace, dan Riwayat Stok. Dasbor, Paket, Akun, landing page, dan PWA menyusul. Seed data demo yang di tabel tertulis Fase 8 sudah dikerjakan di Fase 7. Fase 8 tinggal gambar contoh dan pemolesan skenario demo.
- Landing page dan app mengikuti gambar di `docs/references/Referensi UI/` dan video `LandingPage.mp4`. Wise dan pin Pinterest tidak dipakai (lihat [07-design-references.md](07-design-references.md)).

## Setelah prototype

Ditunda supaya prototype tidak over-engineered. Urutan di bawah tidak mengikat.

| Fitur | Penggantinya di prototype |
|---|---|
| Antrean job pg-boss | Sinkronisasi dijalankan langsung di service |
| Retry otomatis dengan jeda bertambah | Status `failed` di `sync_logs` dan tombol "Coba lagi" |
| Dead letter queue (status `dead`) | Tidak ada, log `failed` tetap terlihat |
| Rekonsiliasi berkala (termasuk memperbaiki push yang tiba tidak berurutan) | Tidak ada. Push yang membawa angka lama bisa tiba terakhir kalau dua perubahan terjadi hampir bersamaan |
| Supabase Realtime (dan policy RLS `SELECT`) | Frontend mengambil ulang data setelah aksi |
| Enkripsi token marketplace | Token tiruan dari simulator disimpan apa adanya |
| Verifikasi signature webhook (`verifyWebhook`, HMAC) | Tidak ada. Endpoint `/webhooks/:marketplace` publik, dan pesanan palsu hanya dipersulit oleh ID toko simulator 14 digit acak |
| Parameter `state` OAuth saat menghubungkan toko: dibuat di `getAuthUrl`, disimpan untuk pengguna dan marketplace itu, dicek sekali pakai di callback. **Wajib sebelum adapter Shopee asli dipakai**, untuk mencegah connection CSRF (kode izin orang lain dikirim ke callback pengguna) | Tidak ada. Kedua langkah wajib login UIST, kode izin acak, sekali pakai, dan hangus dalam 5 menit, dan tokonya hanya toko simulator |
| Foto unggahan di Supabase Storage | Foto disimpan di tabel `product_images`, maksimal 1 MB, disajikan lewat `/uploads/:id` |
| Tabel `subscriptions` (riwayat langganan) | Kolom `plan_id` di `profiles` |
| Menutup celah downgrade: upgrade, menautkan banyak produk, lalu downgrade tetap menyinkronkan semuanya. Misalnya dengan menolak downgrade selama pemakaian melebihi batas paket tujuan | Tidak ada. Upgrade masih simulasi, jadi celah ini tidak merugikan siapa pun |
| Test untuk lapisan lain | Test hanya untuk logika perubahan stok dan kuota |
| FR-14 sampai FR-18 di [02-requirements.md](02-requirements.md) | Tidak ada |

## Belum diputuskan

- Format notifikasi WhatsApp (setelah prototype)
