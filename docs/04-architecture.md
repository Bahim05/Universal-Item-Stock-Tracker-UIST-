# 04. Arsitektur

## Struktur monorepo

```
uist/
├── apps/
│   ├── web/                   # Frontend PWA (React)
│   │   ├── .env.example       # Variabel VITE_* (ikut terkirim ke browser, jangan isi rahasia)
│   │   ├── public/            # File statis apa adanya (logo, foto produk contoh, foto landing; foto tim tidak di sini, tetapi di bucket Supabase Storage)
│   │   └── src/
│   │       ├── features/      # auth, landing, layout, products, marketplace, sync, billing, dashboard
│   │       ├── components/    # Komponen UI bersama (tombol, field, tabel responsif, panel, notifikasi, kerangka app)
│   │       ├── lib/           # API client, Supabase client, env, cache TanStack Query, helper form
│   │       └── styles/        # Design token (tokens.css, Tailwind v4 @theme) dan gaya dasar (index.css)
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
│           │   ├── index.ts                    # Memilih adapter per marketplace
│           │   ├── simulator/                  # Marketplace tiruan untuk demo (katalog, format webhook, routes, service, repository)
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

`packages/shared` diekspor langsung dari file `.ts` (tanpa langkah build). Vite dan tsx bisa membaca TypeScript langsung. API di hosting juga dijalankan dengan tsx, tanpa langkah build (`pnpm --filter @uist/api start`).

## Lapisan di backend

1. **Routes**: menerima request, memvalidasi input dengan Zod, memanggil service.
2. **Service**: logika bisnis (cek kuota, ubah stok, dorong stok ke marketplace).
3. **Repository**: satu-satunya lapisan yang menulis query database. Setiap query wajib menyaring `user_id`.

Route tidak boleh memanggil repository secara langsung.

Service melempar `AppError` (400, 403, 404, 409) dengan pesan berbahasa Indonesia. Error handler mengubahnya menjadi `{ "error": "..." }`. Kuota paket yang habis dibalas 403 dengan `{ "error": "...", "code": "QUOTA_EXCEEDED" }`, supaya frontend bisa menampilkan tombol upgrade tanpa membaca isi pesan. Error validasi Zod dibalas 400 beserta daftar field yang salah, dan error lain dibalas 500.

Fungsi yang harus berjalan di dalam transaksi, seperti `applyStockChange` di service inventory, meminta parameter bertipe `Tx` (objek transaksi Drizzle), sehingga tidak bisa dipanggil di luar transaksi.

## Endpoint API

Semua route di bawah `/api` wajib membawa header `Authorization: Bearer <token Supabase>`. Middleware auth memverifikasi token, lalu middleware profil membuat profil paket `free` kalau belum ada. `/health` dan `/webhooks/:marketplace` terbuka tanpa login.

| Method dan path | Fungsi |
|---|---|
| `GET /api/me`, `PATCH /api/me` | Profil dan paket aktif, ubah nama dan nama usaha |
| `GET /api/billing` | Paket aktif dan pemakaiannya: `{ plan, usage: { linkedProducts, connections } }`. Batasnya dibaca dari `plan` (null = tak terbatas) |
| `GET /api/billing/plans` | Semua paket, urut harga |
| `POST /api/billing/plan` | Ganti paket `{ planCode }` (simulasi, tanpa pembayaran). Upgrade dan downgrade selalu berhasil. Balasannya sama dengan `GET /api/billing` |
| `GET /api/dashboard` | Ringkasan Dasbor: hitungan produk dan yang perlu restok, `failedListings`, 6 aktivitas terbaru, penjualan 7 hari (pesanan hari ini dan kemarin, unit per hari per marketplace, produk terlaris, perkiraan stok habis), dan status tiap toko. Riwayat dibaca lewat service inventory, jadi ikut batas `history_days` |
| `GET /api/categories`, `POST /api/categories` | Daftar dan tambah kategori |
| `PATCH /api/categories/:id`, `DELETE /api/categories/:id` | Ubah dan hapus kategori. Produknya tidak ikut terhapus |
| `GET /api/products?search=&categoryId=` | Daftar produk, cari berdasarkan nama atau SKU. Setiap produk membawa `listings: [{ marketplace, syncStatus }]` untuk kolom "Toko tertaut" |
| `GET /api/products/:id`, `POST /api/products` | Detail dan tambah produk. Stok awal dicatat di ledger sebagai `adjustment` |
| `PATCH /api/products/:id`, `DELETE /api/products/:id` | Ubah data produk (tanpa stok) dan hapus produk |
| `PUT /api/products/:id/image`, `DELETE /api/products/:id/image` | Unggah (body berisi file gambar, maksimal 1 MB, jenis dicek dari isinya) dan hapus foto produk |
| `GET /uploads/:id` | Foto unggahan, tanpa login |
| `POST /api/products/:id/stock` | Stok masuk atau keluar dengan catatan. Stok baru langsung didorong ke semua listing produk itu |
| `GET /api/products/:id/movements` | Riwayat stok, 100 terbaru, hanya dalam `history_days` paket pengguna. Data yang lebih lama tidak dihapus |
| `GET /api/movements?productId=&reason=&from=&to=` | Riwayat Stok semua produk, 200 terbaru, dengan nama produk dan marketplace sumbernya (`null` untuk perubahan manual atau toko yang sudah diputuskan). Memakai batas `history_days` yang sama. Tanggal `YYYY-MM-DD` dibaca sebagai hari di zona WIB |
| `GET /api/connections` | Toko yang terhubung, tanpa token |
| `POST /api/connections/:marketplace/authorize` | Alamat halaman izin marketplace. 409 kalau marketplace itu sudah terhubung, 403 kalau jumlah toko sudah mencapai `max_connections` |
| `POST /api/connections/:marketplace/callback` | Menukar kode izin `{ code }` dengan token, lalu menyimpan koneksi. Batas toko dicek ulang sebelum kode ditukar |
| `DELETE /api/connections/:id` | Memutus toko. Listing toko itu ikut terhapus, riwayat stok tetap ada |
| `GET /api/connections/:id/items` | Barang di toko, ditandai `linkedProductId` dan `suggestedProductId` (SKU sama persis) |
| `GET /api/products/:id/listings`, `POST /api/products/:id/listings` | Listing milik produk, dan menautkan barang toko ke produk. Saat ditautkan, stok di marketplace langsung diganti stok UIST, dan balasannya sudah berstatus `synced` atau `failed`. Produk yang belum tertaut ditolak 403 kalau kuota `max_linked_products` habis |
| `DELETE /api/listings/:id` | Melepas tautan listing |
| `POST /api/listings/:id/retry` | Tombol "Coba lagi": mendorong stok terbaru ke listing berstatus `failed`. Listing dengan status lain dibalas 409. Balasannya `{ id, syncStatus, lastPushedStock, lastError }`, tetap 200 walaupun gagal lagi |
| `POST /api/simulator/:marketplace/authorize` | Milik marketplace tiruan: penjual menekan "Izinkan", balasannya alamat callback berisi kode |
| `POST /api/simulator/:marketplace/orders` | Milik marketplace tiruan: pembeli tiruan memesan `{ externalItemId, externalVariantId, quantity }`. Dipakai halaman Simulasi pembeli (`/simulasi`) |
| `POST /webhooks/:marketplace` | Tanpa login. Webhook pesanan dari marketplace. Balasannya `{ status: "processed", changedProducts, unlinkedItems }` atau `{ status: "duplicate" }`; toko yang tidak terhubung dibalas 404, payload yang salah 400. Body di atas 64 KB dibalas 413 sebelum dibaca (`bodyLimit` bawaan Hono), dan satu event paling banyak berisi 100 barang |

## Modul

| Modul | Tanggung jawab |
|---|---|
| auth | Verifikasi token Supabase, profil pengguna |
| products | Produk, kategori |
| inventory | Ledger stok, update manual, riwayat |
| marketplace | Koneksi toko, listing, pemetaan produk |
| sync | Webhook masuk, dorong stok ke marketplace, log, coba lagi. `push.service.ts` tidak mengimpor inventory supaya inventory bisa memanggilnya tanpa import melingkar |
| billing | Paket, pengecekan kuota, upgrade simulasi. Service lain memanggil `assertCanLinkProduct`, `assertCanConnect`, dan `getHistoryDays` |
| dashboard | Ringkasan Dasbor. Hanya membaca: produk, listing gagal, dan toko dari repository sendiri, riwayat dari service inventory. Perhitungan penjualan ada di `dashboard.summary.ts` (fungsi murni) |
| demo | Endpoint simulasi pesanan, hanya aktif di demo mode |

## Adapter marketplace

Semua marketplace memenuhi interface `MarketplaceAdapter` di `adapters/marketplace.adapter.ts`:

- `getAuthUrl()` dan `exchangeCode(code)`: alur otorisasi toko
- `listItems(shop)`: barang di toko, satu objek per varian
- `updateStock(shop, item, qty)`: mengganti angka stok satu varian di toko. Melempar error kalau gagal, dan pemanggil yang mencatatnya
- `parseWebhook(body)`: ubah payload pesanan menjadi event standar UIST `MarketplaceEvent` `{ externalShopId, externalEventId, type, orderRef, items }`. Payload yang tidak sesuai dibalas 400

Setiap panggilan ke toko membawa `ShopCredentials` (`externalShopId` dan `accessToken`), seperti API marketplace asli. `verifyWebhook()` (cek signature HMAC) ditambahkan bersama adapter asli.

Adapter dipilih oleh `createAdapterResolver` di `adapters/index.ts`. Untuk prototype semua marketplace dilayani simulator, jadi belum ada environment variable untuk memilih adapter. Variabel itu ditambahkan bersama adapter asli. Simulator hanya melayani Shopee dan Tokopedia; marketplace lain dibalas 400.

### Simulator

- Simulator berperan sebagai server marketplace. Isi tokonya disimpan di tabel `sim_shops` dan `sim_items` (lihat [05-database.md](05-database.md)), jadi tetap ada setelah server restart. Hanya kode di `adapters/simulator/` yang membaca tabel itu.
- Toko tiruan dibuat sekali per pengguna per marketplace saat pertama kali diizinkan, dengan isi dari `adapters/simulator/catalog.ts`. Menghubungkan ulang memakai toko yang sama dengan token baru.
- Alur hubungkan toko meniru OAuth:
  1. Frontend meminta `POST /api/connections/:marketplace/authorize` dan membuka halaman izin tiruan `/izin-toko/:marketplace`.
  2. Halaman izin memanggil `POST /api/simulator/:marketplace/authorize`. Simulator menerbitkan kode sekali pakai yang berlaku 5 menit dan mengarahkan ke `/marketplace/callback?marketplace=...&code=...`.
  3. Halaman callback mengirim kode ke `POST /api/connections/:marketplace/callback`.
- Penyederhanaan: tanpa parameter `state` (kedua langkah wajib login UIST), tanpa refresh token (token simulator tidak kedaluwarsa). Waktu kedaluwarsa kode dihitung dengan jam database supaya tidak terpengaruh selisih jam server.
- ID toko simulator adalah 14 digit acak dari generator kriptografis (`randomInt` di `node:crypto`). Karena webhook belum memakai signature, ID yang tidak berpola dan sulit ditebak inilah yang mempersulit pengiriman pesanan palsu ke toko orang lain.
- Webhook simulator memakai format sendiri bergaya marketplace (`shop_id`, `event_id`, `event: "order.created" | "order.cancelled"`, `order_sn`, `items[].item_id/model_id/quantity`), didefinisikan di `adapters/simulator/webhook.ts`. Shopee dan Tokopedia simulator memakai format yang sama.
- Pesanan simulasi (`POST /api/simulator/:marketplace/orders`):
  1. Simulator mengurangi `sim_items.stock` toko itu dalam satu `UPDATE` yang hanya berhasil kalau stoknya cukup. Kalau kurang, balasannya 409, seperti marketplace asli yang menolak pesanan melebihi stok toko.
  2. Simulator membuat `order_sn` bergaya marketplace (tanggal WIB `YYMMDD` lalu 8 karakter acak, tanpa awalan khusus simulator karena tampil di Riwayat Stok) dan `event_id` acak, lalu mengirim webhook ke `/webhooks/:marketplace` lewat `app.request()`, yaitu fitur Hono untuk memanggil route app sendiri tanpa lewat jaringan. Webhook melewati route, parser, dan error handler yang sama dengan webhook asli, dan tidak perlu environment variable berisi alamat API.
  3. Fungsi pengirim (`WebhookDelivery`) dibuat di `app.ts` dan diteruskan ke route simulator, jadi test bisa memberi versi sendiri.
  4. Balasannya `{ orderRef, webhook: { status, body } }`. Pesanan tetap terjadi di marketplace walaupun webhook gagal.
- Simulator belum bisa membatalkan pesanan (butuh tabel pesanan simulator). Pembatalan diuji lewat webhook langsung.

## Alur sinkronisasi (prototype)

Semua langkah berjalan langsung di dalam satu request, tanpa antrean job. Kodenya ada di `modules/sync/webhook.service.ts` dan `push.service.ts`.

1. Marketplace (atau tombol simulasi) mengirim webhook ke `POST /webhooks/:marketplace`. `adapter.parseWebhook()` mengubahnya menjadi `MarketplaceEvent`.
2. Koneksi dicari lewat `(marketplace, external_shop_id)`. Ini satu-satunya query koneksi tanpa filter `user_id`, karena webhook datang tanpa login. Pemilik diambil dari baris itu, dan semua query sesudahnya memfilter `user_id` pemilik. Unique `(marketplace, external_shop_id)` menjamin hasilnya paling banyak satu.
3. Dalam satu transaksi:
   - Event disimpan ke `inbound_events` dengan `INSERT ... ON CONFLICT (connection_id, external_event_id) DO NOTHING RETURNING`. Kalau tidak ada baris yang kembali, event itu ganda: transaksi selesai tanpa mengubah stok dan balasannya `duplicate` (idempotency). `ON CONFLICT DO NOTHING` dipakai karena error unique di tengah transaksi akan membatalkan seluruh transaksi. Dua event sama yang datang bersamaan juga aman: insert kedua menunggu yang pertama selesai, lalu tidak menyisipkan apa pun.
   - Setiap barang dicari listingnya di toko itu. Barang yang belum ditautkan dilewati (`unlinkedItems`).
   - Jumlah dijumlahkan per produk, lalu produk diproses urut ID supaya dua pesanan bersamaan selalu mengunci baris produk dalam urutan yang sama dan tidak saling menunggu selamanya (deadlock).
   - `order_created`: `applyStockChange` dengan delta negatif, reason `marketplace_order`, `connection_id` toko, dan `reference` nomor pesanan. Stok boleh menjadi negatif.
   - `order_cancelled`: yang dikembalikan `min(jumlah di event, stok yang masih tertahan pesanan itu)`. Stok yang tertahan dihitung dari ledger, yaitu jumlah `delta` dengan reason `marketplace_order` atau `order_cancelled` untuk toko dan nomor pesanan yang sama. Pembatalan pesanan yang tidak pernah mengurangi stok, atau pembatalan kedua dengan event ID lain, tidak menaikkan stok.
   - Kalau ada langkah yang gagal, seluruh transaksi batal, termasuk insert event, dan balasannya 500. Kiriman ulang diproses dari awal.
4. Setelah commit, stok baru didorong ke listing produk itu di **toko lain**. Toko asal tidak didorong karena marketplace sudah mengubah stoknya sendiri saat pesanan terjadi. Push dijalankan di luar transaksi supaya baris produk tidak terkunci selama menunggu marketplace.
5. Setiap push memanggil `adapter.updateStock()` dengan `max(stok, 0)`, lalu mencatat hasilnya di listing dan di baris `sync_logs` baru, dalam satu transaksi kecil.
   - Berhasil: listing `synced`, `last_pushed_stock` diisi, `last_error` dikosongkan.
   - Gagal: listing `failed` dan `last_error` diisi. `last_pushed_stock` tidak diubah, jadi tetap menunjukkan angka terakhir yang benar-benar sampai.
   - Pesan dari `AppError` disimpan apa adanya. Error lain diganti pesan umum dan detailnya hanya dicatat di log server.
   - Satu listing yang gagal tidak menghentikan listing lain dan tidak membuat webhook gagal.
6. Pengguna bisa menekan "Coba lagi" (`POST /api/listings/:id/retry`). Yang didorong stok terbaru, dan log gagal terakhir listing itu diperbarui (`attempts + 1`).
7. Sumber perubahan lain juga mendorong stok:
   - Stok manual (`POST /api/products/:id/stock`) didorong ke semua listing produk itu.
   - Listing yang baru ditautkan langsung menerima stok UIST.
8. Frontend mengambil ulang data setelah aksi (lewat TanStack Query), tanpa Realtime.

Keterbatasan yang diterima untuk prototype:
- Push tidak membawa nomor urut. Kalau dua perubahan untuk produk yang sama terjadi hampir bersamaan, push yang membawa angka lama bisa tiba terakhir. Masalah ini nanti diselesaikan rekonsiliasi berkala.
- Dua pembatalan dengan event ID berbeda untuk pesanan yang sama, kalau tiba di saat yang persis sama, bisa sama-sama lolos karena jumlah di ledger dihitung sebelum baris produk terkunci.
- Endpoint webhook publik tanpa signature. Yang menghalangi pesanan palsu hanya ID toko yang acak.

## Demo mode

- `pnpm db:seed` mengisi akun demo lewat `apps/api/src/db/demo-data.ts`: 5 kategori, 10 produk, toko Shopee dan Tokopedia simulator yang sudah terhubung, 7 produk tertaut, dan riwayat stok (stok manual serta pesanan simulasi). Semua dibuat lewat service yang sama dengan app, jadi stok UIST, stok toko simulator, dan ledger selalu konsisten.
- Setiap kali seed dijalankan, data akun demo dikosongkan lalu dibuat ulang, supaya rekaman dan presentasi selalu mulai dari keadaan yang sama. Akun lain tidak disentuh.
- Gambar contoh produk belum ada (menyusul di Fase 8).
- Layar penjual tidak menampilkan tulisan "simulator". Satu-satunya penanda adalah label kecil "Mode simulasi" di sidebar (dan bar atas HP), yang juga membuka halaman Simulasi pembeli di tab baru. Saat demo, bahwa marketplace-nya simulasi dijelaskan secara lisan.
- Nama toko tiruan sama dengan nama usaha di profil penjual, seperti penjual sungguhan yang memakai nama sama di setiap marketplace.
- Tombol "Hubungkan" membuka halaman izin tiruan (`/izin-toko/:marketplace`) yang meniru alur otorisasi marketplace (lihat bagian Simulator). Tampilannya bergaya UIST yang netral, tanpa logo, warna, atau tata letak resmi marketplace asli.
- Pesanan dibuat dari halaman Simulasi pembeli (`/simulasi`), di luar kerangka app, yang berperan sebagai pembeli di Shopee dan Tokopedia. Penjual tidak memesan barangnya sendiri dari dalam app. Saat merekam, halaman ini dibuka di jendela sebelah UIST.
- Pesanan mengirim webhook dari simulator ke endpoint webhook yang sama, sehingga alur sinkronisasi yang berjalan sama dengan alur asli.
- Halaman Produk, Detail Produk, Marketplace, dan Riwayat Stok mengambil data ulang setiap 3 detik, dan baris yang berubah disorot limau, supaya pesanan dari jendela sebelah langsung terlihat.

## Hosting

API butuh hosting dengan proses yang terus menyala (bukan serverless), supaya nanti bisa menjalankan antrean job dan karena koneksi database dipakai terus-menerus. Web di Vercel, API di Render (lihat bagian Deploy di README).

Render memakai paket Free: prosesnya biasa (bukan serverless), tetapi tidur setelah 15 menit tanpa request dan butuh sekitar 1 menit untuk bangun. Ini diterima untuk prototype karena belum ada antrean job. Begitu antrean job dipasang, API perlu paket yang tidak tidur.
