# Progress

Catatan kemajuan proyek. File ini diperbarui setiap kali satu fase selesai, dan perubahannya masuk ke commit fase itu (tidak ada commit terpisah khusus untuk file ini).

Keputusan besar tetap dicatat di dokumen yang relevan (`docs/02` sampai `docs/06`). File ini hanya menyimpan keputusan kecil yang tidak punya tempat lain, hal yang masih terbuka, dan catatan untuk sesi berikutnya.

## Fase yang sudah selesai

| Fase | Commit | Ringkasan |
|---|---|---|
| Dokumen rencana | `5b986bb` docs: tambah dokumen rencana proyek | README, CLAUDE.md, docs/01 sampai 07 |
| 0. Fondasi | `9e195ee` chore: setup monorepo pnpm dengan TypeScript, Biome, dan Vitest | Monorepo `apps/web`, `apps/api`, `packages/shared`; `/health` di API; validasi env dengan Zod |
| 1. Database | `24b031b` feat: tambah skema database, migration, dan seed | 9 tabel dengan RLS aktif, migration `0000_init`, seed paket dan akun demo yang bisa dijalankan ulang |
| 2. Backend inti | `53e67b6` feat: tambah middleware auth, modul produk, kategori, dan inventory | Verifikasi JWT lewat JWKS, profil otomatis, CRUD kategori dan produk, stok masuk/keluar dengan ledger, riwayat stok |
| 3. Marketplace | `ca6bfd9` feat: tambah adapter marketplace, simulator, koneksi toko, dan listing | Interface adapter, simulator Shopee dan Tokopedia dengan tabel `sim_*`, alur hubungkan toko bergaya OAuth, daftar barang toko dengan saran SKU, tautkan dan lepas listing |
| 4. Sinkronisasi | `82b1c0e` feat: tambah sinkronisasi stok lewat webhook, push ke marketplace, dan ulang push yang gagal | `updateStock` dan `parseWebhook` di adapter, endpoint `/webhooks/:marketplace` dengan idempotency, pesanan dan pembatalan mengubah stok lalu didorong ke toko lain, stok manual dan listing baru ikut didorong, `sync_logs`, endpoint coba lagi, simulasi pesanan masuk |
| 5. Billing | `c654454` feat: tambah kuota paket, batas riwayat stok, dan ganti paket simulasi | Modul `billing`, kuota produk tertaut dan jumlah toko (403 `QUOTA_EXCEEDED`), filter `history_days` di riwayat stok, `GET /api/billing`, `GET /api/billing/plans`, `POST /api/billing/plan` |
| 6. Desain UI | (diisi setelah commit) | Catatan ekstraksi referensi di `docs/references/`, keputusan arah visual di docs/07, design token Tailwind v4 di `apps/web/src/styles`, komponen dasar di `apps/web/src/components`, halaman Produk contoh dengan data palsu |

Pengecekan terakhir (Fase 6): `pnpm lint`, `pnpm typecheck`, 48 test, dan `pnpm --filter @uist/web build` lolos. Detector impeccable tidak menemukan masalah.
- Halaman Produk contoh dicek di browser pada lebar 1440 px, 800 px, dan 375 px: tabel menjadi daftar kartu di HP, sidebar menjadi menu bawah, panel samping menjadi bottom sheet, dan tabel digulir ke samping di 800 px.
- Alur yang dicoba: form kosong menampilkan pesan error dari skema Zod bersama, tambah produk menaikkan Total produk lewat NumberFlow dengan sorotan limau di baris baru dan notifikasi, ubah batas stok menipis menaikkan kartu Stok menipis.
- Fokus keyboard terlihat di semua area (limau di atas hijau tua).
- Yang belum dicek di browser: tampilan dengan reduce motion aktif. Aturannya ada di CSS (`index.css`) dan NumberFlow.

Pengecekan Fase 5: `pnpm lint`, `pnpm typecheck`, dan 48 test lolos, termasuk 11 test billing (7 memakai database Supabase).
- Test dijalankan dua kali berturut-turut dan lolos keduanya.
- Test "dua tautan bersamaan" dicek dengan mematikan kunci baris profil sementara. Tanpa kunci, test itu gagal 3 dari 3 kali, jadi test benar-benar menjaga kunci tersebut.
- Uji coba sekali lewat HTTP dengan token login asli (pengguna uji sementara, `app` dijalankan di proses skrip):
  - `GET /api/billing` membalas paket Gratis dengan pemakaian 0, tanpa `createdAt`. Tanpa token dibalas 401.
  - `GET /api/billing/plans` urut free, starter, basic, pro. `POST /api/billing/plan` dengan kode salah dibalas 400 beserta `fields`.
  - Hubungkan Shopee simulator, tautkan 10 produk, lalu produk ke-11 dibalas 403 `{ error, code: "QUOTA_EXCEEDED" }`.
  - Upgrade ke Starter, produk ke-11 berhasil. Downgrade ke Gratis berhasil dengan pemakaian 11, dan produk baru ditolak 403.
  - Riwayat stok terbaca. Sesudahnya tidak ada pengguna uji, `sim_shops`, atau koneksi tersisa, dan profil demo tetap ada.

Pengecekan Fase 4: `pnpm lint`, `pnpm typecheck`, dan 37 test lolos, termasuk 10 test sinkronisasi yang memakai database Supabase.
- Test dijalankan dua kali berturut-turut. Sesudahnya tidak ada pengguna uji, `sim_shops`, koneksi, `inbound_events`, atau `sync_logs` tersisa, dan profil demo tetap ada.
- Migration `0002_connection_shop_unique` sudah diterapkan ke Supabase.
- Uji coba sekali lewat HTTP dengan token login asli (pengguna uji sementara, `app` dijalankan di proses skrip):
  - Hubungkan dua toko simulator (ID toko 14 digit), buat produk, lalu tautkan ke keduanya. Stok di kedua toko langsung menjadi stok UIST.
  - Simulasi pesanan 3 di Shopee sampai ke webhook lewat `app.request()`: stok induk 7, Tokopedia 7. Pesanan 99 ditolak 409.
  - Webhook manual dua kali dengan event sama: `processed` lalu `duplicate`. Pembatalan berhasil mengembalikan stok.
  - Stok manual didorong. Coba lagi pada listing `synced` dibalas 409, dan tanpa login dibalas 401.

Pengecekan Fase 3: 27 test lolos, termasuk 9 test marketplace yang memakai database Supabase.
- Migration `0001_marketplace_simulator` sudah diterapkan ke Supabase.
- Uji coba sekali lewat HTTP dengan token login asli (pengguna uji sementara): alur authorize, izin simulator, dan callback; kode salah dan kode dipakai ulang; TikTok Shop (400); daftar 12 barang Shopee dengan saran untuk `KAOS-HTM-M`; tautkan, tautkan ulang (409), daftar listing produk, lepas tautan, dan putus toko. Semuanya sesuai.

Pengecekan Fase 2: 18 test lolos dan uji coba manual endpoint produk, kategori, dan stok sesuai.

## Keputusan kecil selama Fase 6

- **Catatan produk untuk skill impeccable ada di `docs/09-product-context.md`, bukan `PRODUCT.md` di root**, supaya root repo tetap rapi. Skill tidak membacanya otomatis, jadi di awal sesi desain file ini dibaca manual.
- **Salinan pribadi skill impeccable (v4.13.2) sudah dihapus.** Yang dipakai versi plugin v4.8.0. Ada versi v4.13.8 (`npx impeccable update`), belum dipasang.
- **Palet bawaan Tailwind dimatikan** (`--color-*: initial` di `tokens.css`). Kelas seperti `bg-blue-500` tidak menghasilkan apa-apa, jadi komponen hanya bisa memakai warna UIST.
- **Font diimpor subset Latin saja** (`@fontsource/poppins/latin-400.css` dan seterusnya). Subset Devanagari dan lainnya tidak ikut ter-build.
- **Biome dikonfigurasi membaca sintaks Tailwind** (`css.parser.tailwindDirectives`), karena `@theme` dan `@custom-variant` bukan CSS standar.
- **Durasi NumberFlow 600 ms memakai kurva pegas bawaannya**, dibaca dari `NumberFlowElement.defaultProps`, bukan disalin.
- **Panel samping dan bottom sheet satu komponen (`Sheet`) dengan `<dialog>` bawaan browser.** Bentuknya dipilih CSS lewat breakpoint `md` (768 px). Fokus terkunci, tombol Esc, dan latar yang tidak bisa diklik diurus browser.
- **Tabel dan daftar kartu sama-sama ada di halaman, CSS yang memilih** (`ResponsiveTable`). Tidak ada kode JavaScript yang membaca lebar layar.
- **Tipe `SyncStatus` dan `SYNC_STATUSES` ditambahkan ke `packages/shared`.** Nilainya sama dengan enum `listing_sync_status` di database. Skema database tidak diubah.
- **Halaman Produk contoh memakai data palsu di `features/products/sample-products.ts`** dan jeda simpan palsu 600 ms. Keduanya dihapus di Fase 7.
- **Tautan menu belum berpindah halaman.** Router dipasang di Fase 7.
- **Status toko tertaut berupa ikon dan teks berwarna tanpa latar** (`SyncStatusLabel`), revisi pemilik proyek setelah melihat halaman contoh. Pil berwarna tidak dipakai.
- **Logo dari file pemilik proyek, dipindah dari root ke `apps/web/public/logo-uist.png`.** Simbolnya digambar ulang sebagai SVG di `components/Logo.tsx` supaya bagian gelapnya bisa menjadi putih di atas sidebar hijau tua. Warna logo (`#02321F`, limau `#ACD43B`) dipakai apa adanya dan sedikit berbeda dari token `green-900` dan `lime-400`. Tulisan "UIST" memakai Poppins 600.
- **Di HP ada bar atas berisi logo**, karena sidebar tidak tampil.

## Keputusan kecil selama Fase 5

- **Fungsi `hasRoom(used, max)` menjadi satu-satunya tempat aturan batas.** Artinya "masih boleh menambah satu lagi", dan `null` berarti tak terbatas. Nama ini dipilih menggantikan `isWithinLimit` di rencana, karena pemakaian yang sama dengan batas berarti sudah penuh.
- **Kunci baris dipasang di `profiles`, bukan di `listings`.** Yang perlu diantrekan adalah semua tautan milik satu pengguna, dan baris profil adalah satu-satunya baris yang pasti ada untuk setiap pengguna.
- **Pengecekan kuota dilewati untuk produk yang sudah punya listing**, sebelum paket dibaca. Menautkan produk lama ke toko lain tidak pernah ditolak kuota.
- **Batas toko dicek dua kali**, saat halaman izin dibuka dan sebelum kode ditukar, karena paket bisa diganti di antara kedua langkah itu.
- **Bentuk paket yang dikirim API ditulis sebagai tipe `Plan` di `packages/shared`**, dan repository memilih kolomnya satu per satu, jadi `created_at` dan `updated_at` paket tidak ikut terkirim.
- **`POST /api/billing/plan` dipakai untuk upgrade dan downgrade.** Mengganti ke paket yang sama tidak dianggap error.
- **Test batas toko menyisipkan koneksi TikTok dan Lazada palsu langsung ke database**, karena simulator hanya punya dua marketplace dan paket Gratis membolehkan dua toko.

## Keputusan kecil selama Fase 4

- **Pembersihan pengguna uji yang tertinggal hanya menghapus akun berumur lebih dari 15 menit.** Vitest menjalankan file test secara paralel. Dengan tiga file test yang memakai database, `removeLeftovers()` di satu file bisa menghapus pengguna uji yang baru dibuat file lain.
- **Format webhook simulator sengaja berbeda dari bentuk UIST** (`shop_id`, `order_sn`, `model_id`), supaya terlihat bahwa adapter yang menerjemahkan. Skemanya hanya dipakai backend, jadi ada di `adapters/simulator/webhook.ts`, bukan `packages/shared`. Skema input simulasi pesanan (`simulateOrderSchema`) ada di `packages/shared` karena akan dipakai tombol di frontend.
- **Payload webhook yang tidak valid dibalas 400 dengan format error Zod** (`error` dan `fields`), sama dengan endpoint lain.
- **`pushProductStock` memakai `Promise.all`**, jadi listing di beberapa toko didorong bersamaan. Pool koneksi tetap 5.
- **Error push yang bukan `AppError` diganti pesan umum** "Gagal menghubungi marketplace. Coba lagi nanti", dan detailnya hanya di `console.error`, supaya `last_error` yang terlihat penjual tidak berisi detail teknis.
- **ID toko simulator yang sudah ada tidak diubah.** Aturan 14 digit hanya berlaku untuk toko yang dibuat sesudah Fase 4. Saat ini belum ada toko simulator di database.
- **Jumlah pesanan simulasi dibatasi 1 sampai 100 per pesanan.**
- **Batas webhook ditambahkan setelah commit Fase 4, dari temuan review keamanan otomatis** (commit `fix:` terpisah). Body di atas 64 KB dibalas 413 oleh `bodyLimit` bawaan Hono sebelum dibaca, dan satu event paling banyak berisi 100 barang. Alasannya: endpoint webhook publik, body disimpan utuh di `inbound_events.payload`, dan setiap barang memicu query di dalam satu transaksi. Saran lain dari review itu (signature HMAC, rate limit) tidak diambil, sesuai keputusan menunda verifikasi signature.

## Keputusan kecil selama Fase 3

- **Waktu kedaluwarsa kode izin dihitung dengan jam database.** Test menemukan jam laptop sekitar 1,7 detik lebih cepat dari jam Supabase. Kode ditulis dan dibandingkan dengan `now()` database supaya hanya satu jam yang dipakai.
- **Barang ditautkan berdasarkan data dari adapter, bukan dari request.** Service memanggil `listItems()` lalu mencari barangnya, sehingga barang yang tidak ada di toko dibalas 404. `externalImageUrl` diambil dari data itu.
- **Pesan constraint dibedakan lewat nama constraint.** `db/errors.ts` punya `violatedUniqueConstraint()`. Pesan untuk barang yang sudah tertaut sengaja netral, karena PostgreSQL bisa melaporkan constraint barang walaupun produknya sama.
- **Saran SKU harus sama persis** (peka huruf besar-kecil), dan tidak muncul untuk produk yang sudah punya listing di toko itu.
- **Katalog simulator berisi 12 varian di Shopee dan 8 barang di Tokopedia.** Isinya kopi, kaos dengan ukuran, kemasan, dan totebag, tanpa merek asli dan tanpa gambar. Lima SKU sama di kedua toko, kopi susu sengaja beda SKU, dan beberapa barang tanpa SKU.
- **Endpoint simulator selalu aktif.** Penonaktifan di luar demo mode dibahas di Fase 8.
- **Nama toko simulator `Toko Simulator <Marketplace>`.** Seed Fase 8 bisa memberi nama lain.

## Keputusan kecil selama Fase 2

- **Middleware auth memakai `verifyWithJwks` dari `hono/jwt`, bukan middleware `jwk` siap pakai.** Fungsinya sama-sama bawaan Hono. Middleware `jwk` mengambil ulang JWKS di setiap request dan menyimpan payload tanpa tipe, sedangkan versi sendiri cukup sekitar 40 baris dan menyimpan `userId` bertipe jelas.
- **Gagal mengambil JWKS dibalas 500, bukan 401.** Kalau Supabase tidak bisa dihubungi, itu masalah server, bukan sesi pengguna.
- **Validasi request tanpa `@hono/zod-validator`.** Helper kecil di `apps/api/src/lib/validate.ts` cukup dan tidak menambah library. ID di URL juga divalidasi sebagai UUID supaya teks acak dibalas 400, bukan 500.
- **`zod` ditambahkan sebagai dependency `packages/shared`.** Skema input bersama ada di `packages/shared/src/schemas.ts`. Library ini sudah tercantum di tech stack.
- **`authAdmin` dipindah dari `seed.ts` ke `apps/api/src/db/auth-admin.ts`.** Seed dan test sama-sama memakainya.
- **Kategori produk dicek kepemilikannya di service.** Foreign key saja tidak cukup, karena kategori milik pengguna lain ada di tabel yang sama.
- **Riwayat stok dibatasi 100 baris terbaru.** Filter `history_days` per paket menyusul di Fase 5.
- **Menghapus produk ikut menghapus riwayat stoknya** (cascade yang sudah ada di skema).
- **Test 10 perubahan bersamaan lolos tanpa perlu diturunkan.** Pool koneksi `postgres.js` berisi 5, jadi request ke-6 dan seterusnya mengantre di aplikasi, tidak membuka koneksi baru ke session pooler.
- **Aturan pengguna uji.**
  - Email wajib `test+<acak>@uist.test`, dan helper hanya mau menghapus akun yang cocok dengan pola itu dan bukan `DEMO_USER_EMAIL`.
  - Test tidak pernah membaca atau mengubah akun demo.

## Keputusan kecil selama Fase 0 dan 1

Belum tercatat di dokumen lain.

### Tooling

- **pnpm 12 memblokir build script dependency.** esbuild (dipakai Vite dan tsx) diizinkan lewat `allowBuilds` di `pnpm-workspace.yaml`. Dependency baru yang butuh build script perlu diizinkan dengan cara yang sama.
- **Biome tidak memformat Markdown dan folder migration.** Biome sempat mengubah tabel di docs dan file JSON milik drizzle-kit, jadi `**/*.md` dan `**/migrations` dikecualikan di `biome.json`.
- **`.gitattributes` memaksa akhir baris LF.** Git di laptop ini memakai `core.autocrlf=true` di level system, yang bisa membuat diff penuh perubahan CRLF.
- **Frontend tidak dibuat dengan `pnpm create vite`.** Template itu membawa ESLint, padahal linter proyek ini Biome.
- **`packages/shared` tidak punya langkah build.** `@uist/shared` diekspor langsung dari `src/index.ts`, lalu dibaca Vite dan tsx apa adanya.
- **Vitest dijalankan sekali dari root.** Root memakai `projects`, dan setiap paket punya config sendiri dengan `defineProject`.

### Environment variable

- **Env dibaca dengan `--env-file-if-exists` bawaan Node, tanpa dotenv.** Kalau `.env` belum ada, yang muncul pesan validasi Zod yang menyebut variabel mana yang kurang, bukan error Node.
- **`drizzle.config.ts` memakai `process.loadEnvFile`.** Dipanggil hanya kalau `apps/api/.env` ada.
- **`SUPABASE_URL` dinormalkan ke origin.** Yang disalin dari dashboard Supabase kadang berakhiran `/rest/v1/`. Path itu dibuang di `env.ts` dan `seed.ts` (ada test-nya).

### Supabase dan seed

- **Seed membuat akun demo lewat Supabase Admin API.** Seed memanggil `fetch` dengan header `apikey` berisi secret key (`sb_secret_...`).
  - Kalau akun sudah ada, password-nya disamakan dengan `DEMO_USER_PASSWORD`.
  - Kalau belum ada, akun dibuat dengan `email_confirm: true`.
- **Paket di-upsert berdasarkan `code`.** Seed boleh dijalankan berkali-kali.
- **Paket Pro diberi fitur email = true.** docs/01 tidak menyebut email untuk Pro. Paket yang lebih tinggi dianggap mencakup fitur paket di bawahnya. Disetujui di Fase 5 dan dicatat di docs/06.
- **NOTICE soal nama constraint terpotong dibiarkan.** PostgreSQL memotong nama constraint unik `listings` ke 63 karakter. Tidak berpengaruh pada perilaku.

## Belum diputuskan

- **Label `//` di atas judul seksi landing page.** Video referensi memakainya, tapi skill impeccable melarang label di atas judul (eyebrow). Diputuskan saat landing page dibangun di Fase 7.
- **Penyedia hosting backend dan frontend.** Backend harus proses yang terus menyala.
- **Format notifikasi WhatsApp.** Setelah prototype.

## Catatan untuk sesi berikutnya

- **Mulai Fase 7 (Frontend).** Fase ini banyak halaman, jadi pecah per kelompok halaman di awal sesi.
  - Pakai komponen di `apps/web/src/components` dan token di `apps/web/src/styles/tokens.css`. Hapus `sample-products.ts` dan jeda simpan palsu di halaman Produk.
  - Landing page mengikuti urutan seksi di `docs/08-screens.md` dan aturan animasi di docs/07, termasuk seksi muncul sekali 500 ms.
  - Di awal sesi desain, baca `docs/09-product-context.md` dan `docs/references/` karena skill impeccable tidak menemukannya sendiri.
- **Pegangan untuk Fase 7:** layar tautkan produk wajib memberi tahu bahwa stok di marketplace akan diganti stok UIST (dicatat di docs/06).
  - Error 403 dengan `code: "QUOTA_EXCEEDED"` (konstanta `QUOTA_EXCEEDED` di `@uist/shared`) menampilkan tombol upgrade.
  - Tombol ganti paket diberi label simulasi tanpa pembayaran.
  - Semua tampilan riwayat stok, termasuk aktivitas terbaru di dashboard, memakai endpoint yang menerapkan `history_days`.
  - Status sinkronisasi per listing ada di `GET /api/products/:id/listings`. Endpoint daftar `sync_logs` belum ada dan dibuat kalau dashboard membutuhkannya.
- **Pegangan umum:**
  - Route baru dipasang di `apps/api/src/app.ts` di bawah `/api`, jadi otomatis wajib login.
  - Test yang butuh database memakai `dbTestEnv` dan `createTestUsers` di `apps/api/src/test/`.
- **`pnpm test` butuh internet dan `apps/api/.env`.** Kalau `.env` tidak ada, test inventory dilewati.
- **`apps/api/.env` sudah terisi dan bekerja.** Isinya: `DATABASE_URL` lewat session pooler (`aws-1-ap-southeast-1`, port 5432), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, dan `DEMO_USER_*`.
- **`apps/web/.env` belum dibuat.** Baru dibutuhkan saat frontend memanggil Supabase Auth.
- **Belum ada remote GitHub dan belum pernah push.**
