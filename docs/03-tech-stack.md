# 03. Tech Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Bahasa | TypeScript di semua lapisan | Type checker menangkap kesalahan sebelum kode dijalankan, dan tipe data bisa dibagi antara frontend dan backend |
| Runtime | Node.js 24 (LTS) | Versi LTS terbaru, bisa membaca file `.env` sendiri lewat `--env-file` sehingga tidak perlu library dotenv |
| Monorepo | pnpm workspaces | Frontend, backend, dan kode bersama dalam satu repositori |
| Frontend | React + Vite + vite-plugin-pwa | Build cepat, app bisa dipasang sebagai PWA |
| Data di frontend | TanStack Query | Mengurus fetch, cache, dan status loading dari API. Data diambil ulang setelah setiap aksi |
| Routing frontend | React Router | Standar dan banyak dokumentasinya |
| Styling | Tailwind CSS dengan design token sendiri | Tidak memakai tampilan bawaan library komponen supaya UI tidak terlihat generik |
| Ikon | lucide-react | Ikon gratis (ISC) dengan bentuk konsisten. Hanya ikon yang diimpor yang ikut ter-build |
| Font | @fontsource/poppins, @fontsource/outfit | File font ikut ter-bundle, jadi tetap jalan saat PWA offline dan tanpa request ke Google |
| Animasi angka | @number-flow/react | Digit stok berputar ke angka baru, menghormati reduce motion |
| Login di browser | @supabase/supabase-js | Klien resmi Supabase Auth: masuk, daftar, lupa password, dan memperbarui token sendiri. Di frontend hanya dipakai untuk Auth, data tetap lewat API Hono |
| Backend | Node.js + Hono + @hono/node-server | Framework ringan dan eksplisit, dibuat untuk TypeScript. `@hono/node-server` adalah adapter resmi supaya Hono berjalan di Node |
| Menjalankan TS | tsx | Menjalankan file `.ts` langsung, di development (restart otomatis saat file berubah) dan di hosting (tanpa langkah build, sehingga masuk `dependencies`). Dipilih daripada fitur TypeScript bawaan Node karena fitur bawaan mewajibkan ekstensi `.ts` di setiap import dan tidak mendukung `enum` |
| Validasi | Zod | Aturan validasi ditulis sekali di `packages/shared`, dipakai frontend dan backend. Juga dipakai untuk memvalidasi environment variable |
| Database | PostgreSQL di Supabase | Database relasional untuk data stok yang harus konsisten |
| Akses database | Drizzle ORM + drizzle-kit (devDependency) | Sintaks mirip SQL. drizzle-kit membuat file SQL migration dari skema TypeScript dan menerapkannya ke database, jadi setiap perubahan skema tercatat di git |
| Driver PostgreSQL | postgres (postgres.js) | Penghubung Node ke PostgreSQL yang direkomendasikan Drizzle dan Supabase, bisa dipakai lewat session pooler |
| Autentikasi | Supabase Auth | Login di frontend, backend memverifikasi token (JWT) secara lokal dengan fungsi JWKS bawaan Hono, tanpa library tambahan (lihat Catatan Supabase) |
| Testing | Vitest | Satu tool test untuk frontend dan backend |
| Lint dan format | Biome | Satu tool untuk lint dan format |
| Hosting web | Vercel | Menyajikan hasil build Vite, gratis untuk prototype |
| Hosting API | Render (paket Free, Singapura) | Menjalankan proses Node biasa, bukan serverless. Paket Free tidur setelah 15 menit tanpa request |

Ditunda sampai setelah prototype (lihat [06-roadmap.md](06-roadmap.md)): pg-boss (antrean job), Supabase Realtime, Supabase Storage untuk foto produk. Storage sudah dipakai untuk foto tim di landing page (bucket publik `team`, diunggah manual), tanpa library tambahan.

## Catatan Supabase

- Supabase dipakai sebagai infrastruktur (database dan Auth). Semua logika bisnis tetap di backend Hono.
- Backend tersambung lewat **session pooler** (port 5432 di host `*.pooler.supabase.com`). Koneksi langsung (`db.<ref>.supabase.co`) hanya bisa diakses lewat IPv6 kecuali membayar add-on IPv4, sedangkan banyak ISP rumahan belum mendukung IPv6. Yang tidak cocok untuk transaksi dan untuk pg-boss nanti adalah _transaction pooler_ (port 6543), bukan session pooler.
- Backend tersambung sebagai role `postgres`, yang mengabaikan RLS. RLS tetap diaktifkan di semua tabel untuk menutup akses lewat Data API Supabase memakai publishable key (lihat [05-database.md](05-database.md)).
- **Verifikasi token login.** Project memakai signing key asimetris ES256. Backend memverifikasi token secara lokal dengan kunci publik dari `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, memakai `verifyWithJwks` bawaan Hono (`hono/jwt`).
  - Yang diperiksa: tanda tangan, `exp`, `iss` (`<SUPABASE_URL>/auth/v1`), dan `aud` (`authenticated`). Algoritma dibatasi `ES256`.
  - Kunci publik disimpan di memori selama 10 menit, sama dengan lama cache JWKS di sisi Supabase. Fungsi bawaan Hono sendiri mengambil ulang JWKS di setiap request.
  - Alternatif yang tidak dipilih: `getUser` (satu panggilan jaringan ke Supabase di setiap request), `getClaims` dari `@supabase/supabase-js` dan library `jose` (menambah library), serta rahasia JWT HS256 lama (tidak disarankan Supabase).
  - Yang dikorbankan: token pengguna yang sudah logout tetap diterima sampai kedaluwarsa (default 1 jam). Ini diterima untuk prototype karena belum ada aksi yang sangat sensitif.
- Project di paket gratis bisa di-pause kalau lama tidak dipakai. Buka app sehari sebelum presentasi.

## Hasil riset aplikasi sejenis

- Jubelio memakai Node.js, JavaScript, TypeScript, PostgreSQL, REST API, dan webhook, dengan arsitektur microservice dan message queue.
- Stack Ginee dan BigSeller tidak ditemukan sumbernya.
- Shopee Open Platform memakai REST API v2, otorisasi toko bergaya OAuth dengan access token per toko, dan push mechanism (webhook) yang diverifikasi dengan signature.
- Pola umum sistem sinkronisasi stok: terima webhook secepatnya lalu proses secara asinkron, idempotency key di setiap event, ledger berbasis delta, rekonsiliasi berkala, dan dead letter queue.

UIST memakai modular monolith, bukan microservices, karena ukuran tim dan beban yang jauh lebih kecil. Untuk prototype, sinkronisasi diproses langsung di service (tanpa antrean). Idempotency key dan ledger berbasis delta tetap dipakai, sedangkan antrean, retry otomatis, dead letter, dan rekonsiliasi ditunda.
