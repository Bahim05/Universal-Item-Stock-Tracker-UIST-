# 04. Arsitektur

## Struktur monorepo

```
uist/
├── apps/
│   ├── web/                   # Frontend PWA (React)
│   │   ├── .env.example       # Variabel VITE_* (ikut terkirim ke browser, jangan isi rahasia)
│   │   └── src/
│   │       ├── features/      # products, categories, marketplace, sync, billing, dashboard
│   │       ├── components/    # Komponen UI bersama
│   │       ├── lib/           # API client, Supabase client
│   │       └── styles/        # Design token
│   └── api/                   # Backend (Hono)
│       ├── .env.example       # Variabel rahasia backend
│       └── src/
│           ├── modules/       # Satu folder per modul
│           │   └── products/
│           │       ├── products.routes.ts      # Route HTTP, validasi input
│           │       ├── products.service.ts     # Logika bisnis
│           │       └── products.repository.ts  # Query database
│           ├── adapters/
│           │   ├── marketplace.adapter.ts      # Interface umum
│           │   ├── simulator/                  # Marketplace tiruan untuk demo
│           │   └── shopee/                     # Setelah prototype
│           ├── db/            # Skema Drizzle, migration, seed
│           └── middleware/    # Auth, error handler
├── packages/
│   └── shared/                # Skema Zod dan tipe bersama (@uist/shared)
└── docs/
```

Folder dibuat saat fase yang membutuhkannya dimulai, bukan sekaligus di awal.

Environment variable dipisah per app. Semua variabel berawalan `VITE_` dimasukkan Vite ke kode yang dikirim ke browser, jadi file `.env` milik web hanya boleh berisi nilai publik. Kunci rahasia hanya ada di `.env` milik api.

`packages/shared` diekspor langsung dari file `.ts` (tanpa langkah build). Vite dan tsx bisa membaca TypeScript langsung. Cara build API untuk production diputuskan saat rilis.

## Lapisan di backend

1. **Routes**: menerima request, memvalidasi input dengan Zod, memanggil service.
2. **Service**: logika bisnis (cek kuota, ubah stok, dorong stok ke marketplace).
3. **Repository**: satu-satunya lapisan yang menulis query database. Setiap query wajib menyaring `user_id`.

Route tidak boleh memanggil repository secara langsung.

## Modul

| Modul | Tanggung jawab |
|---|---|
| auth | Verifikasi token Supabase, profil pengguna |
| products | Produk, kategori |
| inventory | Ledger stok, update manual, riwayat |
| marketplace | Koneksi toko, listing, pemetaan produk |
| sync | Webhook masuk, dorong stok ke marketplace, log, coba lagi |
| billing | Paket, pengecekan kuota, upgrade simulasi |
| demo | Endpoint simulasi pesanan, hanya aktif di demo mode |

## Adapter marketplace

Semua marketplace memenuhi interface yang sama, kira-kira:

- `getAuthUrl()` dan `exchangeCode()`: alur otorisasi toko
- `listItems()`: ambil listing dari toko
- `updateStock(itemId, variantId, qty)`: dorong angka stok
- `parseWebhook(request)`: ubah payload marketplace menjadi event standar UIST

Simulator meniru alur otorisasi Shopee (halaman izin, token per toko) supaya penggantian ke adapter asli tidak mengubah logika inti. Pilihan adapter diatur lewat environment variable. `verifyWebhook()` (cek signature HMAC) ditambahkan bersama adapter asli.

## Alur sinkronisasi (prototype)

Semua langkah berjalan langsung di dalam satu request, tanpa antrean job.

1. Marketplace (atau tombol simulasi) mengirim webhook pesanan baru.
2. Backend menyimpan event ke `inbound_events`. Kalau pasangan `(connection_id, external_event_id)` sudah ada, unique constraint menolaknya dan event diabaikan (idempotency).
3. Service inventory, dalam satu transaksi: kunci baris produk (`SELECT ... FOR UPDATE`) atau pakai `UPDATE ... SET stock_on_hand = stock_on_hand + delta RETURNING`, lalu tambahkan baris di `stock_movements`. Stok boleh menjadi negatif.
4. Untuk setiap listing produk itu di marketplace lain, service sync memanggil `adapter.updateStock()` dengan angka `max(stok, 0)` dan mencatat hasilnya di `sync_logs`.
5. Kalau gagal, status listing dan log menjadi `failed`. Pengguna bisa menekan "Coba lagi" yang memanggil endpoint retry.
6. Frontend mengambil ulang data setelah aksi (lewat TanStack Query), tanpa Realtime.

## Demo mode

- Akun demo dengan data seed: kategori, produk dengan gambar contoh, toko Shopee dan Tokopedia simulator, listing, dan riwayat stok.
- Tombol "Hubungkan" membuka halaman izin tiruan yang meniru alur otorisasi marketplace.
- Tombol "Simulasikan pesanan masuk" mengirim webhook dari simulator ke endpoint webhook yang sama, sehingga alur sinkronisasi yang berjalan sama dengan alur asli.

## Hosting

API butuh hosting dengan proses yang terus menyala (bukan serverless), supaya nanti bisa menjalankan antrean job dan karena koneksi database dipakai terus-menerus. Pilihan penyedia diputuskan di fase rilis.
