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
| image_path | text null | Untuk prototype: path gambar contoh dari seed |
| stock_on_hand | integer | Boleh negatif. Selalu diubah bersama `stock_movements` |
| low_stock_threshold | integer | |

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

Unique (connection_id, external_event_id): kunci idempotency. `created_at` sekaligus menjadi waktu event diterima, jadi tidak ada kolom `received_at` terpisah.

### sync_logs

| Kolom | Tipe | Catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| listing_id | uuid FK listings | |
| target_stock | integer | Angka yang didorong, minimal 0 |
| status | enum | success, failed |
| attempts | integer | Bertambah setiap kali tombol coba lagi ditekan |
| error | text null | |
| finished_at | timestamptz null | |

Status `pending` dan `dead` ditambahkan bersama antrean job setelah prototype.

## Aturan

- Perubahan stok selalu: insert `stock_movements` + update `products.stock_on_hand`, dalam satu transaksi. Baris produk dikunci dengan `SELECT ... FOR UPDATE`, atau diubah dengan `UPDATE ... SET stock_on_hand = stock_on_hand + delta RETURNING stock_on_hand` supaya dua perubahan bersamaan tidak saling menimpa.
- Stok induk boleh negatif. Angka yang didorong ke marketplace adalah `max(stock_on_hand, 0)`.
- Jumlah produk tertaut = jumlah produk dengan minimal satu baris di `listings`. Dibandingkan dengan `plans.max_linked_products` sebelum tautan baru dibuat.
- Batas riwayat (`history_days`) hanya menyaring tampilan. Data `stock_movements` tidak dihapus, jadi riwayat lengkap kembali terlihat setelah upgrade.
- Satu SKU = satu varian.

## Keamanan dan RLS

- Lapisan pertama adalah filter `user_id` di setiap query repository.
- Backend tersambung sebagai role `postgres` yang mengabaikan RLS, jadi RLS tidak melindungi query backend.
- RLS tetap diaktifkan di **semua** tabel. Tujuannya menutup Data API Supabase: tanpa RLS, setiap tabel di schema `public` bisa dibaca dan diubah siapa saja yang memegang publishable key (yang memang ada di browser).
- Untuk prototype tidak ada policy sama sekali, karena frontend tidak membaca database secara langsung. Policy `SELECT` dengan `auth.uid() = user_id` ditambahkan hanya di tabel yang dipantau Realtime, ketika Realtime dipasang setelah prototype.
