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
│           ├── db/            # Skema Drizzle, migration, seed, helper Admin API
│           ├── lib/           # Error aplikasi (AppError), helper validasi request
│           ├── middleware/    # Auth, error handler
│           └── test/          # Helper test: memuat .env, pengguna uji sementara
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

Service melempar `AppError` (400, 404, 409) dengan pesan berbahasa Indonesia. Error handler mengubahnya menjadi `{ "error": "..." }`. Error validasi Zod dibalas 400 beserta daftar field yang salah, dan error lain dibalas 500.

Fungsi yang harus berjalan di dalam transaksi, seperti `applyStockChange` di service inventory, meminta parameter bertipe `Tx` (objek transaksi Drizzle), sehingga tidak bisa dipanggil di luar transaksi.

## Endpoint API

Semua route di bawah `/api` wajib membawa header `Authorization: Bearer <token Supabase>`. Middleware auth memverifikasi token, lalu middleware profil membuat profil paket `free` kalau belum ada. `/health` terbuka tanpa login.

| Method dan path | Fungsi |
|---|---|
| `GET /api/me`, `PATCH /api/me` | Profil dan paket aktif, ubah nama dan nama usaha |
| `GET /api/categories`, `POST /api/categories` | Daftar dan tambah kategori |
| `PATCH /api/categories/:id`, `DELETE /api/categories/:id` | Ubah dan hapus kategori. Produknya tidak ikut terhapus |
| `GET /api/products?search=&categoryId=` | Daftar produk, cari berdasarkan nama atau SKU |
| `GET /api/products/:id`, `POST /api/products` | Detail dan tambah produk. Stok awal dicatat di ledger sebagai `adjustment` |
| `PATCH /api/products/:id`, `DELETE /api/products/:id` | Ubah data produk (tanpa stok) dan hapus produk |
| `POST /api/products/:id/stock` | Stok masuk atau keluar dengan catatan |
| `GET /api/products/:id/movements` | Riwayat stok, 100 terbaru |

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
