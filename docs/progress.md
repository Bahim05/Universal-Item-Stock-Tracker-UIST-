# Progress

Catatan kemajuan proyek. File ini diperbarui setiap kali satu fase selesai, dan perubahannya masuk ke commit fase itu (tidak ada commit terpisah khusus untuk file ini).

Keputusan besar tetap dicatat di dokumen yang relevan (`docs/02` sampai `docs/06`). File ini hanya menyimpan keputusan kecil yang tidak punya tempat lain, hal yang masih terbuka, dan catatan untuk sesi berikutnya.

## Fase yang sudah selesai

| Fase | Commit | Ringkasan |
|---|---|---|
| Dokumen rencana | `5b986bb` docs: tambah dokumen rencana proyek | README, docs/01 sampai 07 |
| 0. Fondasi | `9e195ee` chore: setup monorepo pnpm dengan TypeScript, Biome, dan Vitest | Monorepo `apps/web`, `apps/api`, `packages/shared`; `/health` di API; validasi env dengan Zod |
| 1. Database | `24b031b` feat: tambah skema database, migration, dan seed | 9 tabel dengan RLS aktif, migration `0000_init`, seed paket dan akun demo yang bisa dijalankan ulang |
| 2. Backend inti | `53e67b6` feat: tambah middleware auth, modul produk, kategori, dan inventory | Verifikasi JWT lewat JWKS, profil otomatis, CRUD kategori dan produk, stok masuk/keluar dengan ledger, riwayat stok |
| 3. Marketplace | `ca6bfd9` feat: tambah adapter marketplace, simulator, koneksi toko, dan listing | Interface adapter, simulator Shopee dan Tokopedia dengan tabel `sim_*`, alur hubungkan toko bergaya OAuth, daftar barang toko dengan saran SKU, tautkan dan lepas listing |
| 4. Sinkronisasi | `82b1c0e` feat: tambah sinkronisasi stok lewat webhook, push ke marketplace, dan ulang push yang gagal | `updateStock` dan `parseWebhook` di adapter, endpoint `/webhooks/:marketplace` dengan idempotency, pesanan dan pembatalan mengubah stok lalu didorong ke toko lain, stok manual dan listing baru ikut didorong, `sync_logs`, endpoint coba lagi, simulasi pesanan masuk |
| 5. Billing | `c654454` feat: tambah kuota paket, batas riwayat stok, dan ganti paket simulasi | Modul `billing`, kuota produk tertaut dan jumlah toko (403 `QUOTA_EXCEEDED`), filter `history_days` di riwayat stok, `GET /api/billing`, `GET /api/billing/plans`, `POST /api/billing/plan` |
| 6. Desain UI | `4d9332d` feat: tambah design token, komponen dasar, logo, dan halaman Produk contoh | Catatan ekstraksi referensi di `docs/references/`, keputusan arah visual di docs/07, design token Tailwind v4 di `apps/web/src/styles`, komponen dasar di `apps/web/src/components`, halaman Produk contoh dengan data palsu |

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

## Fase 7 berjalan: 7a, jalur demo, 7c, dan 7d

Yang sudah selesai: 7a (login, router, rute wajib login), jalur demo (data demo lewat seed, Produk dan Detail Produk dengan data asli, Marketplace, Riwayat Stok), 7c (Dasbor), dan 7d (Paket, Akun, kelola kategori di filter Produk). Yang belum: landing page dan PWA (7e).

Pengecekan 7c dan 7d: `pnpm lint`, `pnpm typecheck`, 51 test (2 test baru di `dashboard.service.test.ts`: hitungan produk, stok menipis, dan listing gagal hanya milik sendiri; aktivitas terbaru mengikuti `history_days` dan dibatasi 8 baris), build web, dan detector impeccable lolos. Test dijalankan dua kali berturut-turut dan lolos keduanya.
- Uji di browser dengan pengguna uji sementara berisi data demo dan satu listing yang dibuat gagal (dihapus sesudahnya), di 1440 px dan 375 px:
  - Masuk langsung ke Dasbor. Tombol "Coba lagi" di Dasbor membuat Gagal sinkron 1 menjadi 0, dan kartu gelap pindah ke Total produk.
  - Paket: upgrade ke Starter mengubah sidebar menjadi "7 dari 50". Pindah ke Gratis lewat dialog konfirmasi.
  - Akun: nama usaha kosong ditolak "Nama usaha wajib diisi", lalu tersimpan.
  - Kelola kategori: nama yang sudah dipakai ditolak, ubah nama berhasil, hapus kategori yang sedang difilter membuat filter kembali ke semua dan produknya menjadi tanpa kategori.
  - Di HP, kartu Aktivitas sempat melebar keluar layar. Sudah diperbaiki (`grid-cols-1`).
- Yang belum dicek: Esc pertama setelah menghapus kategori tidak menutup panel, Esc kedua menutupnya. Kemungkinan aturan close watcher Chrome saat dua dialog dibuka tanpa klik pengguna di antaranya (terjadi dengan klik otomatis). Perlu dicoba dengan klik sungguhan.

Keputusan kecil di 7c dan 7d:
- **Dasbor punya endpoint sendiri `GET /api/dashboard`** di modul `dashboard`, bukan gabungan beberapa endpoint di frontend, supaya listing gagal tidak perlu endpoint daftar baru dan satu refresh 3 detik cukup satu request. Aktivitas terbaru memanggil `listAllMovements` dari service inventory dengan `limit` 8, jadi batas `history_days` tidak bisa terlewat.
- **Endpoint daftar `sync_logs` tetap tidak dibuat.** Dasbor cukup membaca status `failed` di `listings`.
- **Test API dijalankan satu file per satu (`fileParallelism: false`).** Dengan lima file test yang memakai database, pool 5 koneksi per file melewati batas 15 klien session pooler Supabase (`EMAXCONNSESSION`). Lama `pnpm test` naik dari sekitar 30 menjadi 80 detik.
- **Tampilan baris riwayat dipindah ke `features/history/movement-parts.tsx`** supaya Riwayat Stok dan Dasbor memakai komponen yang sama.
- **Paket Starter ditonjolkan (kartu gelap, label "Disarankan")** sebagai paket berbayar termurah. Tanpa label "paling populer" karena belum ada data pengguna.
- **Fitur paket yang belum dibuat diberi tanda "menyusul"** (notifikasi email dan WhatsApp, impor seluruh toko, laporan penjualan).
- **Kuota penuh memakai warna peringatan, bukan merah**, karena bukan error.
- **"Kelola kategori…" adalah pilihan terakhir di `<select>` filter.** Memilihnya membuka panel tanpa mengubah filter. Kategori baru tetap dibuat dari form produk.
- **Form Akun mewajibkan nama dan nama usaha** (`profileUpdateSchema.required()`). Mengubah nama usaha tidak mengganti nama toko simulasi yang sudah terhubung.
- **`PlaceholderPage` dihapus** karena semua menu sudah punya halaman.

Pengecekan jalur demo: `pnpm lint`, `pnpm typecheck`, 49 test (1 test baru: Riwayat Stok semua produk hanya berisi milik sendiri dan filternya bekerja, ditambah pengecekan `history_days` untuk endpoint baru di test kuota), build web, dan detector impeccable lolos.
- `pnpm db:seed` dijalankan dua kali berturut-turut. Hasil dicek langsung di database: di setiap listing, stok UIST sama dengan stok toko simulator dan statusnya `synced`. Ledger berisi 10 stok awal, 1 stok masuk, 1 stok keluar, dan 3 pesanan.
- Uji di browser dengan pengguna uji sementara yang diisi data demo yang sama (dihapus sesudahnya), di 1440 px dan 375 px:
  - Produk menampilkan 10 produk, 7 tertaut. Sidebar "7 dari 10 produk tertaut".
  - Simulasi pesanan 2 kaos di Shopee: stok UIST 28 menjadi 26 (digit berputar), Tokopedia ikut menjadi 26 dan Tersinkron.
  - Tautkan kaos XL dengan saran SKU: peringatan "stok di Shopee diganti dari 6 menjadi 4" tampil, sidebar menjadi 8 dari 10.
  - Riwayat Stok menampilkan semua perubahan dengan sumber dan stok sesudahnya. Detail Produk: Stok masuk 10 dari 26 menjadi 36, notifikasi "dikirim ke 2 toko".
  - Putuskan Tokopedia, Hubungkan lagi lewat halaman izin simulator, kembali ke Marketplace dengan saran SKU muncul lagi.
  - Bottom sheet pesanan di HP: fokus langsung di kolom Jumlah dan Enter mengirim pesanan.

Pengecekan 7a: `pnpm lint`, `pnpm typecheck`, build web, dan detector impeccable lolos. Uji di browser dengan pengguna uji sementara `test+<acak>@uist.test` (dibuat lewat Admin API, dihapus sesudahnya):
- Halaman wajib login tanpa sesi diarahkan ke `/masuk`. Setelah masuk, app kembali ke alamat yang tadi dituju.
- Password salah menampilkan "Email atau password salah."
- Sidebar menampilkan paket dan kuota asli dari `GET /api/billing`.
- Pindah menu berjalan. Keluar kembali ke `/masuk` dan sesi di browser terhapus.
- Halaman Daftar, Lupa password, dan Atur password baru baru dicek tampilannya, belum dicoba kirim email.

Pengaturan Supabase yang belum diubah: Site URL masih `http://localhost:3000` (alamat API) dan Redirect URLs kosong. Tautan di email Daftar dan Lupa password butuh `http://localhost:5173/**` di Redirect URLs.

- **Alamat halaman berbahasa Indonesia** (`/masuk`, `/produk`, `/riwayat`), sama dengan teks menu. `/` sementara diarahkan ke `/dasbor` sampai landing page dibuat di 7e.
- **Env web dicek dengan Zod saat app dibuka** (`lib/env.ts`). Kalau belum lengkap, tampil halaman yang menyebut variabel mana yang kurang. App dimuat dengan `import()` setelah env valid, karena klien Supabase dan API membaca env saat file-nya dimuat.
- **`VITE_API_URL` ditambahkan ke `.env.example`** dengan default `http://localhost:3000`. API dipanggil langsung (CORS sudah mengizinkan `WEB_ORIGIN`), tanpa proxy Vite.
- **Token login diambil dari sesi Supabase di setiap panggilan API** (`lib/api.ts`), karena supabase-js bisa memperbarui token kapan saja.
- **Cache TanStack Query dibersihkan saat keluar**, supaya data pengguna sebelumnya tidak terlihat oleh pengguna berikutnya di browser yang sama.
- **Skema form login ada di `features/auth/schemas.ts`, bukan `packages/shared`,** karena backend tidak pernah menerima password.
- **Pesan error Supabase Auth diterjemahkan berdasarkan kode errornya** (`auth-errors.ts`), bukan isi pesan.
- **Daftar hanya meminta nama, email, dan password.** Nama dikirim sebagai `full_name` di metadata, lalu dibaca backend saat membuat profil. Nama usaha diisi di halaman Akun (7d).
- **Tombol limau di menu bawah HP membuka `/produk?tambah=1`.** Halaman Produk membuka panel tambah lalu menghapus parameter itu dari alamat.
- **Halaman yang belum dibuat memakai `PlaceholderPage`**, supaya semua menu sudah bisa diklik.
- **Tipe `Me` (balasan `GET /api/me`) ditambahkan ke `packages/shared`.**
- **Token `text-display` (40/46) ditambahkan** untuk judul besar di halaman Masuk.

Keputusan kecil di jalur demo:
- **Data demo dibuat lewat service app** (`createProduct`, alur izin simulator, `linkListing`, `adjustStock`, pesanan simulator yang lewat `receiveWebhook`), bukan insert langsung, supaya aturan "stok hanya lewat service inventory" tetap terjaga dan stok toko simulator selalu sama dengan UIST.
- **Seed mengosongkan data akun demo setiap kali dijalankan** (koneksi, toko simulator, produk, kategori). Tujuh produk ditautkan, jadi paket Gratis masih punya sisa 3 untuk diperagakan: GULA-AREN-500 (saran di Tokopedia), KAOS-HTM-XL (saran di Shopee), TOTE-KNVS-NTR (barang Shopee tanpa SKU).
- **Riwayat seed tidak dimundurkan tanggalnya.** Sudah diganti saat rombak UI: riwayat demo sekarang mundur 14 hari.
- **Tidak ada listing gagal di data demo.** Status gagal hanya muncul kalau push benar-benar gagal, dan seed tidak memalsukannya. Tombol "Coba lagi" belum bisa diperagakan dengan data demo.
- **Ringkasan listing di daftar produk diambil dengan satu query tambahan** di `products.repository.ts`, lalu digabung di service. Modul products tidak mengimpor service marketplace karena marketplace sudah mengimpor products.
- **Tanggal filter Riwayat Stok dibaca sebagai hari WIB** (`Asia/Jakarta`).
- **Tipe balasan API ditambahkan ke `packages/shared`:** `Product`, `ProductListItem`, `Category`, `Connection`, `ProductListing`, `StockMovement`, `StockMovementRow`, `RetryResult`, `SimulatedOrderResult`, dan `movementListQuerySchema`.
- **Pencarian dan filter kategori di halaman Produk berjalan di browser**, karena daftar produk UMKM kecil dan hasilnya langsung terlihat.
- **Tulisan "simulator" dihapus dari layar penjual (permintaan pemilik proyek).** Penggantinya satu penanda kecil "Mode simulasi" di sidebar dan bar atas HP. Halaman izin tetap bergaya UIST yang netral tanpa logo atau warna merek Shopee dan Tokopedia, supaya tidak meniru merek orang lain. Alamatnya `/izin-toko/:marketplace`.
- **Pesanan dipindah dari halaman Marketplace ke halaman Simulasi pembeli (`/simulasi`).** Panel hasil sinkron di Marketplace (`OrderSheet`) dihapus, karena penjual tidak memesan barangnya sendiri. Perubahan terlihat di jendela UIST lewat pengambilan data ulang setiap 3 detik dan sorotan limau (`useFlashOnChange`).
- **Nama toko tiruan memakai nama usaha di profil**, atau `Toko <nama>` kalau nama usaha kosong. Toko yang sudah ada berganti nama setelah `pnpm db:seed`.
- **Nomor pesanan simulasi bergaya marketplace** (`YYMMDD` WIB lalu 8 karakter heksadesimal), tanpa awalan `SIM-`.
- **Pesanan dari toko yang sudah diputuskan berlabel "Toko terputus", bukan "Manual".** `connection_id` di ledger menjadi null saat toko diputuskan (`ON DELETE SET NULL`).
- **`Sheet` memfokuskan kolom isian pertama setelah dibuka.** `showModal()` memfokuskan tombol Tutup karena prop `autoFocus` React tidak menjadi atribut HTML, sehingga Enter menutup panel. Panel tautkan, pesanan, dan stok juga dipasang ulang (`key`) setiap dibuka supaya tidak membawa sisa keadaan lama.
- **Data stok diambil ulang setiap 3 detik** (`LIVE_REFRESH_MS`) di Produk, Detail Produk, Marketplace, Riwayat Stok, dan Simulasi pembeli. TanStack Query berhenti mengambil ulang saat tab tersembunyi.
- **Halaman awal setelah login dan alamat `/` sementara ke `/produk`**, karena Dasbor belum dibuat. Sudah dikembalikan ke `/dasbor` di 7c.

## Rombak UI setelah 7d (selesai)

Latar belakang: kritik desain impeccable (skor 25/40) dan pemilik proyek merasa warna dan susunannya sama persis dengan app temannya. Arah visual baru dicatat di docs/07 dan layar di docs/08.

Pengecekan: `pnpm lint`, `pnpm typecheck`, 57 test (6 baru: riwayat demo, ringkasan penjualan, dan tanggal mundur), build web, dan detector impeccable lolos. Diuji di browser dengan pengguna uji berisi data sintetis (1440 px dan 375 px, dihapus sesudahnya): Coba lagi di Dasbor, filter tanggal, filter di HP, pratinjau stok keluar. Akun demo sudah diisi ulang dengan `pnpm db:seed` (152 perubahan stok).

Keputusan kecil:
- **Riwayat demo mundur 14 hari** (`db/demo-history.ts`, angka acak berbenih tetap). Dicatat lewat `applyStockChange` dengan parameter `occurredAt` yang hanya dipakai seed. Ini mengganti keputusan "Riwayat seed tidak dimundurkan tanggalnya". Pesanan hari ini tetap lewat webhook. Stok akhir: kaos M 9 (batas 8), jadi pesanan 2 buah saat demo membuatnya "Menipis".
- **Paket Gratis menampilkan 7 dari 14 hari.** Upgrade ke Starter membuka sisanya di Riwayat Stok.
- **Login demo memakai `DEMO_USER_EMAIL` dan `DEMO_USER_PASSWORD` di `apps/api/.env`.** Akun lain tidak diubah seed.
- **Tiga kartu angka di halaman Produk dihapus**, karena isinya sama dengan Dasbor. Tidak ada tab status di Produk (permintaan pemilik proyek).
- **Gambar produk belum ada**, diganti kotak inisial berwarna per kategori.
- **Pesan gagal sinkron** menjadi "Gagal menghubungi marketplace" tanpa "coba lagi nanti", supaya tidak bertentangan dengan tombol "Coba lagi".

## Grafik dan animasi Dasbor (selesai)

Permintaan pemilik proyek setelah melihat hasil rombak: grafik garis, pie chart, lebih banyak animasi saat ada pesanan dan hover. Kartu angka dan tiga kartu bawah dipertahankan, tanpa ikon tambahan dan tanpa penanda toko di bagian atas.

Pengecekan: `pnpm lint`, `pnpm typecheck`, build web, dan detector impeccable lolos (tidak ada perubahan backend). Diuji di browser dengan pengguna uji sementara (dihapus sesudahnya): hover grafik dan pie, pesanan dipicu lewat skrip saat Dasbor terbuka (angka, grafik, pie, dan notifikasi berubah), tampilan 375 px.

Keputusan kecil:
- **Grafik digambar sendiri dengan SVG** (`SalesLineChart.tsx`, `ShopPie.tsx`), tanpa library grafik. Batas sumbu dihitung dari angka tertinggi dengan ruang 15%, supaya garis tidak terpotong.
- **Shopee koral (`chart-1`), Tokopedia pinus (`chart-2`)**, hanya dipakai di grafik dan cincin notifikasi.
- **Notifikasi pesanan baru** (`useOrderNotifications`) membaca `GET /api/movements?reason=marketplace_order&from=<hari ini>` setiap 3 detik, jadi tidak perlu endpoint baru.
- **Perubahan angka** (`useValueChange`) berlaku untuk semua `StockNumber`, jadi Produk, Detail Produk, Marketplace, dan Simulasi ikut menampilkan selisihnya.
- **Grafik hanya bergerak karena pesanan.** Stok keluar manual bukan penjualan.

## Foto produk dan label (selesai)

- Penanda "Mode simulasi" dan "Langsung" dihapus (permintaan pemilik proyek). Halaman pembeli dibuka dengan mengetik `/simulasi`.
- Foto contoh di `apps/web/public/products/` dari Unsplash, latar dibuang menjadi PNG transparan. Sumber di `docs/references/foto-produk.md`.
- Gambar produk demo diisi seed (`products.image_path`), gambar barang toko dari katalog simulator. Akun demo yang sudah ada diisi langsung tanpa seed ulang.
- Seed tidak lagi menimpa nama dan nama usaha akun demo yang sudah diubah; hanya paket yang dikembalikan ke Gratis.
- Kotak foto persegi bersudut tajam, mengikuti daftar produk acuan pemilik proyek.
- Foto juga tampil di Riwayat Stok dan Dasbor. Endpoint riwayat dan Dasbor kini mengirim `products.image_path`.
- Di 1024 px, tabel Produk dan Riwayat sempat meluber dan filter Riwayat terjepit; diperbaiki (kolom Kategori tampil mulai 1280 px, filter 2 baris di bawah 1280 px).

## Unggah foto produk (selesai)

Permintaan pemilik proyek; sebelumnya ditunda (FR-04, FR-19).

Pengecekan: `pnpm lint`, `pnpm typecheck`, 61 test (4 baru di `images.service.test.ts`), build web, dan detector impeccable lolos. Diuji di browser dengan pengguna uji (dihapus sesudahnya): tambah produk dengan foto, lalu hapus fotonya lewat Ubah produk.

- Disimpan di tabel baru `product_images` (migration `0003`, sudah diterapkan ke Supabase), bukan Supabase Storage, supaya tidak perlu layanan dan pengaturan baru. Pindah ke Storage dicatat sebagai FR-19.
- Browser mengecilkan foto ke sisi terpanjang 640 px (WebP) lewat canvas, sekaligus membuang EXIF termasuk lokasi GPS. API membatasi 1 MB dan mengecek jenis dari isi file.
- `GET /uploads/:id` publik dengan ID acak (tag `<img>` tidak bisa mengirim token).
- `Sheet` tidak lagi memfokuskan input file tersembunyi.

## Halaman Masuk dan landing page (menunggu dicek pemilik proyek)

Permintaan pemilik proyek: halaman Masuk terasa membosankan, lalu landing page. Persiapan demo dan PWA menunggu sesudahnya.

- **Halaman Masuk:** panel peragaan sinkron (`components/SyncDemo.tsx`, data contoh di `sync-demo-frames.ts`), kartu form, tombol tampilkan password, dan tautan "Kembali ke beranda".
- **Landing page di `/`** (`features/landing/`), urutan seksi di docs/08. Dimuat terpisah (`lazy` di `router.tsx`).
- Daftar paket dipindah ke `PLANS` di `packages/shared`, dipakai seed dan landing. Teks fitur paket di `lib/plans.ts`, dipakai landing dan halaman Paket.
- Foto Unsplash di `public/landing/` (sumber di `docs/references/foto-landing.md`).
- **Belum:** `public/landing/app-*.webp` masih gambar penanda "Tangkapan layar menyusul" (ikut di commit titik aman atas persetujuan pemilik proyek). Ganti dengan tangkapan layar akun demo: pemilik proyek login sendiri di jendela browser terpisah.

Keputusan kecil:
- **Warna landing memakai palet pinus**, limau hanya di logo, dan tanpa label `//` di atas judul seksi.
- **Peragaan berjalan sendiri di browser** tanpa memanggil API. Tombol jeda hanya ikon, dan diam kalau reduce motion aktif.
- **Teks "Proyek PKM-K" dihapus** dari halaman Masuk dan tidak dipakai di landing (permintaan pemilik proyek).
- **Seksi tim dipakai lagi.** Foto tim tidak masuk git (`Meet Our Team/` dan `apps/web/public/team/` di `.gitignore`), jadi build dari GitHub menampilkan inisial.
- **FAQ terus terang** bahwa Shopee dan Tokopedia masih simulasi.

## Revisi kedua landing page (selesai dikerjakan, menunggu dicek pemilik proyek)

Masukan pemilik proyek setelah melihat revisi pertama: terlalu banyak kartu (ada kartu di dalam kartu), terlalu banyak sudut bulat, warna pink, kuning, dan biru muda terasa kontras dan tidak nyambung, plus banyak perubahan teks. Semua teks dan perubahan per foto dikerjakan, kecuali desain ulang kartu cerita "dua pembeli" yang menunggu pilihan sketsa (gantungan baju tanpa kartu, atau satu panggung besar).

Pengecekan: `pnpm lint`, `pnpm typecheck`, 61 test, build web, dan detector impeccable lolos. Dicek di 1440, 768, dan 375 px serta reduce motion, dan interaksi "Coba sendiri", kartu status gagal, garis "Cara kerja", FAQ, serta video galeri (main, pindah tab, jeda) dicoba.

Keputusan kecil:
- **Sudut 4 px, lebih sedikit kartu, dan gradasi lembut** (docs/07). Koral hanya tinggal untuk tanda keadaan buruk dan sedikit teks. Limau masuk landing atas permintaan pemilik proyek.
- **Galeri jadi video** dari akun demo (docs/references/foto-landing.md). Perekaman membuat beberapa pesanan simulasi, jadi stok Kaos Hitam M di akun demo turun; `pnpm db:seed` mengembalikannya.
- **Tombol pembuka "Buka Dasbor" dihapus** saat sudah login karena sama dengan tombol header. Pengunjung yang belum login tetap melihat "Coba gratis".
- **Kalimat pengganti** "tanpa fitur yang tidak kamu pakai" menjadi "supaya kamu bisa fokus jualan" (diminta diganti, kata-katanya usulan).
- **FAQ tanpa kartu samping:** judul di kiri, pertanyaan di kanan.

## Revisi pertama landing page (13 Des 2026)

Masukan pemilik proyek (13 Des 2026) atas versi pertama: animasi terlalu sedikit, warna membosankan (banyak latar putih polos), isi terlalu singkat, ada ruang kosong di seksi fitur, tim perlu jabatan, dan kalimat "tampilannya menyesuaikan layar" jelek. Semuanya dikerjakan. Urutan seksi terbaru ada di docs/08, warna dan animasi di docs/07.

Pengecekan: `pnpm lint`, `pnpm typecheck`, 61 test, build web, dan detector impeccable lolos. Dicek di 1440, 1024, 768, dan 375 px serta reduce motion: tidak ada gulir ke samping dan konsol bersih. Interaksi yang dicoba: "Coba sendiri" sampai stok habis lalu restok, "Coba lagi", garis "Cara kerja", kiriman ganda di "Di balik layar", FAQ, galeri, dan menu HP.

Keputusan kecil:
- **Tanpa library animasi baru.** CSS, IntersectionObserver, dan NumberFlow yang sudah ada.
- **Hook bersama baru** di `lib/`: `use-in-view`, `use-live` (peragaan hanya berjalan kalau terlihat dan tanpa reduce motion), `use-steps`, dan `use-tilt`. `SyncDemo` kini berhenti saat tidak terlihat, juga di halaman Masuk.
- **Kartu tim hanya foto, nama, dan jabatan.** Kalimat deskripsi dan chip keahlian dari usulan tidak dipakai (permintaan pemilik proyek). Urutan Naila, Ibrahim, Reihan.
- **"Coba sendiri" mulai dari stok 5** supaya keadaan habis cepat terlihat, dan tombolnya terkunci selama satu rangkaian sinkron berjalan.
- **Testimoni tidak dibuat** karena belum ada hasil wawancara asli.

## Persiapan deploy (13 Des 2026)

Web ke Vercel, API ke Render Free (Singapura), database project Supabase yang sama. Langkah dan environment variable ada di README bagian Deploy. Deploy-nya sendiri dilakukan pemilik proyek di dashboard dan belum dicoba.

Pengecekan: `pnpm build`, `pnpm typecheck`, `pnpm lint`, dan 62 test (1 baru di `env.test.ts`) lolos. Web di-build dari clone bersih, dan API dijalankan dengan `start` setelah install mode produksi, lalu `/health` menjawab.

Keputusan kecil:
- **`tsx` pindah ke `dependencies`**, karena install mode produksi melewati devDependencies.
- **`engines.node` menjadi `24.x`**, supaya hosting tidak memilih versi mayor yang lebih baru.
- **`WEB_ORIGIN` dan `VITE_API_URL` dipangkas menjadi origin**, supaya "/" di ujung tidak merusak CORS atau alamat API.
- **API tidak menulis file ke disk.** Foto unggahan ada di database, jadi disk Render Free yang hilang tidak berpengaruh.
- **Daftar dan Lupa password belum jalan untuk umum** (email bawaan Supabase hanya ke anggota tim). Butuh SMTP sendiri.

## Setelah deploy (13 Des 2026)

Web hidup di https://uist-one.vercel.app dan API di https://universal-item-stock-tracker-uist.onrender.com. `WEB_ORIGIN`, Site URL, dan Redirect URLs sudah diisi. CORS sudah dicek dari luar, dan login akun demo sudah dicoba pemilik proyek. Data demo diisi ulang dengan `pnpm db:seed`; jalankan lagi sebelum laporan dinilai, karena paket Gratis hanya menampilkan 7 hari riwayat.

- **Foto tim dimuat dari bucket publik `team` di Supabase Storage** (permintaan pemilik proyek), supaya tetap tidak masuk git. Foto lokal di `apps/web/public/team/` hanya sumber unggahan.
- **Ikon tab** (`public/favicon.svg`): simbol logo versi putih seperti di web, di atas hijau pinus supaya terlihat di tab gelap maupun terang.
- **PWA belum dibuat** dan ditunda oleh pemilik proyek. `vite-plugin-pwa`, manifest, dan service worker belum ada.

## Rencana fase berikutnya (menunggu persetujuan)

Urutan yang disarankan, satu baris per sesi:

1. **Persiapan demo (Fase 8) dan PWA.**
   - Tombol "Batalkan pesanan" di halaman pembeli, supaya pengembalian stok saat pesanan batal bisa diperagakan.
   - Saklar "gagalkan pengiriman berikutnya" di halaman pembeli (khusus simulator), supaya gagal sinkron dan "Coba lagi" bisa diperagakan.
   - Tombol "kirim ulang webhook yang sama" untuk membuktikan stok tidak berkurang dua kali.
   - PWA: `vite-plugin-pwa`, ikon dari logo, cache kerangka app, lalu coba pasang di laptop dan HP. 
   - Catatan urutan rekaman demo.
2. ~~Landing page~~ selesai, lihat bagian di atas.
3. **Rilis (Fase 9).** Repo GitHub dan push, pilih hosting (API butuh proses yang terus menyala), Site URL dan Redirect URLs Supabase, README portofolio dengan tangkapan layar.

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
- **Nama toko simulator `Toko Simulator <Marketplace>`.** Diganti nama usaha penjual di Fase 7.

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

## Dibahas sebelum merekam demo

- **Kekhawatiran penonton: "kalau belum tersambung ke marketplace, bisa saja tombol Pesan langsung mengurangi stok di app, tanpa integrasi apa pun."** Rencana awal pemilik proyek: menampilkan halaman Simulasi pembeli sebentar di rekaman sambil berkata "seakan-akan ada pesanan masuk". Perlu diputuskan cara membuktikan bahwa alurnya sungguhan. Bahan diskusi:
  - Yang sudah nyata di kode: pesanan mengubah stok toko simulasi lebih dulu, lalu webhook dikirim ke endpoint `/webhooks/:marketplace` yang sama dengan marketplace asli, diterjemahkan adapter, dicek idempotency, baru stok UIST berubah dan didorong ke toko lain. Simulator memenuhi interface `MarketplaceAdapter` yang sama dengan adapter Shopee nanti.
  - Kemungkinan bukti di rekaman: stok toko lain (Tokopedia) ikut berubah, nomor pesanan dari marketplace tercatat di Riwayat Stok, webhook yang sama dikirim dua kali tetapi stok hanya berkurang sekali (idempotency), atau satu slide arsitektur adapter.
- **Halaman Simulasi pembeli (`/simulasi`) bisa disalahpahami sebagai fitur untuk pembeli.** Pengguna UIST hanya penjual, dan halaman ini hanya menggantikan peran Shopee dan Tokopedia selama demo. Saran yang belum diputuskan:
  1. Ganti sudut pandang ke sisi marketplace ("Panel demo marketplace", tombol "Kirim pesanan").
  2. Tampilan dibedakan dari UIST (tanpa logo, warna abu-abu netral).
  3. Halaman ini tidak ikut direkam; cukup jendela UIST.
  4. Sudah: penanda "Mode simulasi" dihapus dari app. Halaman ini dibuka dengan mengetik `/simulasi`.

## Belum diputuskan

- **Format notifikasi WhatsApp.** Setelah prototype.

## Catatan untuk sesi berikutnya

- **Status di akhir sesi ini (13 Des 2026):** 7a, jalur demo, 7c, 7d, rombak UI, grafik dan animasi Dasbor, foto produk, dan unggah foto selesai dan di-commit. Alur demo utama sudah jalan. Halaman Masuk dan landing page versi pertama di-commit sebagai titik aman, lalu landing page direvisi (lihat bagiannya di atas). Fase 7 belum selesai (PWA dan gambar galeri), jadi belum ada baris Fase 7 di tabel atas. Belum ada yang di-push.
- **Belum bisa diperagakan:** gagal sinkron dan "Coba lagi" (simulator tidak pernah gagal), dan pembatalan pesanan (belum ada tombolnya). Keduanya ada di rencana nomor 1.
- **Migration terakhir `0003_faithful_queen_noir`** sudah diterapkan ke Supabase.
- **Lanjutkan dengan "Rencana fase berikutnya" di atas** setelah disetujui.
  - Sebelum merekam: bahas bagian "Dibahas sebelum merekam demo" di atas, lalu jalankan `pnpm db:seed`.
  - Pengaturan Supabase yang masih perlu diubah pemilik proyek: Site URL ke `http://localhost:5173` dan Redirect URLs `http://localhost:5173/**` (untuk email Daftar dan Lupa password).
  - Pakai komponen di `apps/web/src/components` dan token di `apps/web/src/styles/tokens.css`.
  - Di awal sesi desain, baca `docs/09-product-context.md` dan `docs/references/` karena skill impeccable tidak menemukannya sendiri.
  - Detector impeccable dijalankan lewat `scripts/impeccable detect <folder>` di folder skill impeccable. Untuk file `.tsx` hanya aturan regex yang berjalan.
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
- **`apps/web/.env` sudah dibuat dan bekerja** (URL Supabase, publishable key, `VITE_API_URL`).
- **Repo sudah di GitHub** (remote `origin`).

### Revisi ketiga landing page

- Cerita "Dua pembeli, hanya satu yang tersisa" jadi satu panggung bertiga adegan (Tanpa UIST / Pakai UIST).
- Semua titik di teks landing page dihapus (kecuali pemisah ribuan).
- Cerita dua pembeli dan status sinkron dipercepat, dan baru mulai setelah elemennya benar-benar terlihat, supaya tidak terlewat saat digulir.
- Tim: foto tanpa latar di atas blok abu-abu bergradasi setinggi 3/4 foto, teks rata kiri, grid diperkecil jadi paling lebar 800 px. Potongan dibuat ulang dari foto asli beresolusi penuh memakai bentuk dari file NoBG (disimpan di `apps/web/public/team/`, tidak masuk git). Foto asli Naila kecil (667x864), jadi paling lembut.
- Sudah dicek: lint, typecheck, 61 test, build, detector impeccable, tampilan 1440/768/375 dan reduce motion, serta interaksi panggung cerita (tab, adegan, jeda), coba sendiri, status sinkron, video, dan FAQ.
