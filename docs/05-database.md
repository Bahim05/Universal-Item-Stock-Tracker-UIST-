# 05. Database

PostgreSQL di Supabase. Semua PK memakai UUID. Semua tabel punya `created_at`, dan tabel yang bisa diubah punya `updated_at` (`stock_movements` tidak, karena ledger hanya ditambah).

Sumber kebenaran struktur tabel adalah `apps/api/src/db/schema.ts`. File SQL di `apps/api/src/db/migrations/` dibuat dari skema itu dengan `pnpm db:generate` dan diterapkan dengan `pnpm db:migrate`. `pnpm db:seed` mengisi paket dan akun demo, dan aman dijalankan berulang kali.

Semua tabel milik pengguna punya kolom `user_id` supaya repository bisa menyaring langsung tanpa join.

## Tabel

### profiles

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | Sama dengan id user di Supabase Auth |
| full_name | text | |
| business_name | text | |
| plan_id | uuid FK plans | Paket aktif. Default paket `free`. Upgrade simulasi mengganti kolom ini |

Tabel `subscriptions` (riwayat langganan, tanggal mulai dan berakhir) ditunda sampai ada pembayaran asli.

Menghapus akun di Supabase Auth ikut menghapus profil dan, lewat `ON DELETE CASCADE`, semua data pengguna itu. Profil pengguna baru dibuat oleh backend saat pengguna pertama kali memanggil API, bukan oleh trigger database, supaya logika bisnis tetap di Hono. Middleware profil menjalankan `INSERT ... ON CONFLICT DO NOTHING` dengan paket `free` di setiap request yang sudah lolos verifikasi token, jadi aman juga kalau dua request pertama datang bersamaan. `full_name` diambil dari `user_metadata.full_name` di token kalau ada. Akibatnya ada jeda singkat di mana akun sudah ada tetapi profilnya belum. Profil akun demo dibuat oleh seed.

### plans

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| code | text unique | free, starter, basic, pro |
| name | text | |
| price_monthly | integer | Rupiah |
| max_linked_products | integer null | null = tak terbatas |
| max_connections | integer null | null = tak terbatas |
| history_days | integer null | null = penuh |
| can_import_all | boolean | |
| has_email_notification | boolean | |
| has_whatsapp_notification | boolean | |
| has_sales_report | boolean | |

### categories

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| name | text | unique (user_id, name) |

### products

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| category_id | uuid FK categories null | |
| sku | text | unique (user_id, sku) |
| name | text | |
| image_path | text null | Gambar contoh dari seed (`/products/...`, disajikan web) atau foto unggahan (`/uploads/:id`, disajikan API) |
| stock_on_hand | integer | Boleh negatif. Selalu diubah bersama `stock_movements` |
| low_stock_threshold | integer | |

### product_images

Foto yang diunggah penjual, satu per produk. Ikut terhapus bersama produknya.

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | Dipakai di alamat `/uploads/:id` |
| user_id | uuid FK profiles | |
| product_id | uuid FK products | unique |
| content_type | text | `image/png`, `image/jpeg`, atau `image/webp`, ditentukan dari isi file |
| data | bytea | Maksimal 1 MB |

`GET /uploads/:id` tidak memakai login (tag `<img>` tidak bisa mengirim token), jadi query-nya tidak menyaring `user_id`. Siapa pun yang punya alamatnya bisa membuka foto itu, sama seperti foto produk di marketplace. ID-nya acak.

### marketplace_connections

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| marketplace | enum | shopee, tokopedia, tiktok, lazada |
| shop_name | text | |
| external_shop_id | text | |
| access_token | text | Token tiruan dari simulator. Enkripsi ditunda sampai ada token asli |
| refresh_token | text null | |
| status | enum | connected, expired, disconnected |
| connected_at | timestamptz | |

Unique (user_id, marketplace): satu toko per marketplace per pengguna.

`UNIQUE (marketplace, external_shop_id)` bernama `marketplace_connections_shop_unique`: satu toko marketplace hanya terhubung ke satu akun UIST. Webhook datang tanpa login dan pemiliknya dicari lewat pasangan ini, jadi hasilnya harus selalu satu baris. Menghubungkan toko yang sudah dipakai akun lain dibalas 409. Ditambahkan di migration `0002_connection_shop_unique`.

### listings

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| product_id | uuid FK products | |
| connection_id | uuid FK marketplace_connections | |
| external_item_id | text | |
| external_variant_id | text null | Varian di dalam item marketplace |
| external_image_url | text null | Foto dari marketplace |
| last_pushed_stock | integer null | |
| sync_status | enum | synced, pending, failed |
| last_error | text null | |

`UNIQUE NULLS NOT DISTINCT (connection_id, external_item_id, external_variant_id)`. Tanpa `NULLS NOT DISTINCT`, PostgreSQL menganggap dua `null` berbeda, sehingga listing ganda tanpa varian tetap bisa masuk.

`UNIQUE (product_id, connection_id)` bernama `listings_product_connection_unique`: satu produk paling banyak satu listing per toko, jadi sinkronisasi cukup mendorong satu angka per toko. Namanya ditulis sendiri supaya service bisa membedakan pesan error kedua constraint.

Listing baru berstatus `pending` hanya sebentar: begitu dibuat, stok UIST langsung didorong ke barang itu dan statusnya menjadi `synced` atau `failed`. `last_pushed_stock` hanya diganti saat push berhasil.

### stock_movements (ledger)

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| product_id | uuid FK products | |
| delta | integer | Positif = masuk, negatif = keluar |
| reason | enum | manual_in, manual_out, marketplace_order, order_cancelled, adjustment |
| connection_id | uuid FK null | Asal perubahan kalau dari marketplace |
| reference | text null | Nomor pesanan atau catatan |
| balance_after | integer | |
| created_by | uuid FK profiles null | null kalau dari sistem |

### inbound_events

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| connection_id | uuid FK | |
| external_event_id | text | |
| event_type | enum | order_created, order_cancelled |
| payload | jsonb | |
| status | enum | received, processed, failed |
| processed_at | timestamptz null | |

Unique (connection_id, external_event_id): kunci idempotency. Event disisipkan dengan `ON CONFLICT DO NOTHING`, jadi event ganda tidak menghasilkan baris dan tidak mengubah stok. `created_at` sekaligus menjadi waktu event diterima, jadi tidak ada kolom `received_at` terpisah.

Event disimpan dan diproses di transaksi yang sama, jadi langsung berstatus `processed` dengan `processed_at` terisi. Kalau pemrosesan gagal, baris event ikut batal. Status `received` dan `failed` baru dipakai setelah ada antrean job.

### sync_logs

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| listing_id | uuid FK listings | |
| target_stock | integer | Angka yang didorong, minimal 0 |
| status | enum | success, failed |
| attempts | integer | Mulai dari 1. Bertambah setiap kali tombol coba lagi ditekan |
| error | text null | |
| finished_at | timestamptz null | |

Setiap push (pesanan, stok manual, listing baru) menambah satu baris. Tombol coba lagi tidak menambah baris, tetapi memperbarui baris `failed` terakhir listing itu: `attempts + 1`, dan `target_stock`, `status`, `error`, serta `finished_at` diganti dengan hasil percobaan terbaru.

Status `pending` dan `dead` ditambahkan bersama antrean job setelah prototype.

### sim_shops dan sim_items (marketplace simulator)

Dua tabel ini adalah "server marketplace" tiruan untuk demo, bukan data UIST. Hanya kode di `apps/api/src/adapters/simulator/` yang membacanya. Query-nya menyaring berdasarkan toko dan token, bukan `user_id`, karena marketplace asli tidak mengenal pengguna UIST. Ini pengecualian yang disengaja dari aturan filter `user_id`.

`sim_shops`:

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| owner_user_id | uuid FK profiles | Penjual pemilik toko. Cascade saat akun dihapus |
| marketplace | enum | Hanya shopee dan tokopedia yang dipakai |
| external_shop_id | text | 14 digit acak dari generator kriptografis, unique per marketplace. Sulit ditebak karena webhook belum memakai signature |
| shop_name | text | |
| access_token | text null | Diisi saat kode ditukar. Penukaran baru mengganti token lama |
| auth_code | text null unique | Kode izin sekali pakai |
| auth_code_expires_at | timestamptz null | 5 menit, dihitung dengan jam database |

Unique `(owner_user_id, marketplace)`: satu toko tiruan per pengguna per marketplace.

`sim_items`: satu baris per varian barang, dengan kolom `shop_id`, `external_item_id`, `external_variant_id` (null kalau tanpa varian), `name`, `variant_name`, `sku` (boleh kosong), `image_url`, dan `stock`. `UNIQUE NULLS NOT DISTINCT (shop_id, external_item_id, external_variant_id)`. Isi awalnya disalin dari `catalog.ts`.

## Aturan

- Perubahan stok selalu: insert `stock_movements` + update `products.stock_on_hand`, dalam satu transaksi. Baris produk dikunci dengan `SELECT ... FOR UPDATE`, atau diubah dengan `UPDATE ... SET stock_on_hand = stock_on_hand + delta RETURNING stock_on_hand` supaya dua perubahan bersamaan tidak saling menimpa.
- Stok induk boleh negatif. Angka yang didorong ke marketplace adalah `max(stock_on_hand, 0)`.
- Jumlah produk tertaut = jumlah produk dengan minimal satu baris di `listings`. Dibandingkan dengan `plans.max_linked_products` sebelum tautan baru dibuat. Produk yang sudah punya listing di toko lain tidak menambah hitungan.
  - Pengecekan dan insert listing berjalan dalam satu transaksi yang lebih dulu mengunci baris `profiles` pengguna (`SELECT ... FOR UPDATE`). Dua tautan bersamaan jadi berjalan bergantian, sehingga tidak bisa sama-sama lolos saat kuota tinggal satu.
- Jumlah toko dibandingkan dengan `plans.max_connections` sebelum halaman izin dibuka dan sebelum kode izin ditukar, tanpa kunci baris.
- Batas riwayat (`history_days`) hanya menyaring tampilan (`created_at >= now() - history_days hari`, dengan jam database). Data `stock_movements` tidak dihapus, jadi riwayat lengkap kembali terlihat setelah upgrade.
- Downgrade tidak mengubah data: listing dan koneksi yang melebihi batas paket baru tetap ada dan tetap disinkronkan.
- Satu SKU = satu varian.

## Keamanan dan RLS

- Lapisan pertama adalah filter `user_id` di setiap query repository. Pengecualiannya hanya tabel `sim_*` milik simulator (lihat di atas).
- Backend tersambung sebagai role `postgres` yang mengabaikan RLS, jadi RLS tidak melindungi query backend.
- RLS tetap diaktifkan di **semua** tabel. Tujuannya menutup Data API Supabase: tanpa RLS, setiap tabel di schema `public` bisa dibaca dan diubah siapa saja yang memegang publishable key (yang memang ada di browser).
- Untuk prototype tidak ada policy sama sekali, karena frontend tidak membaca database secara langsung. Policy `SELECT` dengan `auth.uid() = user_id` ditambahkan hanya di tabel yang dipantau Realtime, ketika Realtime dipasang setelah prototype.
