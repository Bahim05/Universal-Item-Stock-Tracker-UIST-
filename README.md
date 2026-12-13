# UIST - Universal Item Stock Tracker

Aplikasi SaaS berbasis PWA untuk menyinkronkan stok antarmarketplace (Shopee, Tokopedia, dan lainnya) bagi penjual UMKM. Ketika produk terjual di satu marketplace, stok di marketplace lain ikut diperbarui otomatis.

Proyek tugas Kewirausahaan (PKM-K), Informatika Universitas Diponegoro, sekaligus proyek portofolio.

Tim: Naila Ayu Farras Hanun, Reihan Remigia Rihi, Ibrahim Naufaltsaqif Handoko.

## Menjalankan secara lokal

Butuh Node.js 24 dan pnpm.

```powershell
pnpm install
```

Salin `apps/api/.env.example` menjadi `apps/api/.env` dan `apps/web/.env.example` menjadi `apps/web/.env`, lalu isi nilainya dari dashboard Supabase. Buat tabel database-nya:

```powershell
pnpm db:migrate
```

Lalu jalankan:

```powershell
pnpm dev
```

Web berjalan di http://localhost:5173 dan API di http://localhost:3000. Perintah lain: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format`.

Marketplace di prototype ini adalah simulasi: Shopee dan Tokopedia dilayani simulator di backend, belum terhubung ke API marketplace asli. Pesanan untuk demo dibuat dari halaman Simulasi pembeli (`/simulasi`).

Untuk demo, jalankan seed lalu masuk dengan akun demo (`DEMO_USER_EMAIL` dan `DEMO_USER_PASSWORD` di `apps/api/.env`). Seed mengosongkan lalu mengisi ulang data akun demo setiap kali dijalankan.

```powershell
pnpm db:seed
```

## Deploy

Web dipasang di **Vercel**, API di **Render** (paket Free), database dan login tetap di **Supabase**.

### Yang perlu diketahui dulu

- **API di Render Free tidur setelah 15 menit tanpa request** dan butuh sekitar 1 menit untuk bangun. Sebelum demo, buka `https://<alamat-api>/health` dan tunggu sampai muncul `{"status":"ok"}`.
- **Daftar dan Lupa password belum jalan untuk umum.** Email bawaan Supabase hanya terkirim ke anggota tim project dan sangat dibatasi (2 email per jam). Masuk memakai akun demo. Supaya jalan untuk umum, pasang SMTP (server pengirim email) sendiri di Supabase.
- Project Supabase gratis bisa di-pause kalau lama tidak dipakai. Buka app sehari sebelum presentasi.

Urutannya: API dulu, lalu web, lalu sambungkan keduanya.

### 1. API di Render

New > Web Service, pilih repo ini.

| Pengaturan | Nilai |
|---|---|
| Root Directory | kosong (root repo) |
| Runtime | Node |
| Region | Singapore |
| Instance Type | Free |
| Build Command | `pnpm install --frozen-lockfile` |
| Start Command | `pnpm --filter @uist/api start` |
| Health Check Path | `/health` |

*Health check* adalah alamat yang dipanggil Render untuk memastikan server hidup. Versi Node dibaca dari `engines` di `package.json` (24.x).

| Variabel | Nilai |
|---|---|
| `DATABASE_URL` | Supabase: tombol Connect > Session pooler (port 5432). Rahasia |
| `SUPABASE_URL` | Supabase: Project URL |
| `SUPABASE_SECRET_KEY` | Supabase: Project Settings > API Keys (`sb_secret_...`). Rahasia |
| `WEB_ORIGIN` | Alamat web di Vercel. Isi `http://localhost:5173` dulu, ganti di langkah 3 |

`PORT` tidak perlu diisi, Render mengisinya sendiri.

### 2. Web di Vercel

Add New > Project, impor repo ini.

| Pengaturan | Nilai |
|---|---|
| Framework Preset | Vite |
| Root Directory | `apps/web` |
| Include files outside the root directory in the Build Step | aktif (bawaan), karena web memakai `packages/shared` |
| Build, Output, dan Install Command | bawaan (tidak diubah) |
| Node.js Version (Settings > Build and Deployment) | 24.x |

| Variabel | Nilai |
|---|---|
| `VITE_SUPABASE_URL` | Supabase: Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase: Project Settings > API Keys (`sb_publishable_...`) |
| `VITE_API_URL` | Alamat API di Render |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1`, supaya Vercel memakai versi pnpm dari `package.json` |

Semua variabel `VITE_*` ikut terkirim ke browser, jadi jangan diisi secret key. Nilainya ditanam saat build: setelah mengubahnya, lakukan Redeploy.

### 3. Sambungkan keduanya

1. Di Render, ganti `WEB_ORIGIN` menjadi alamat Vercel. Ini dipakai untuk CORS, aturan browser tentang situs mana yang boleh memanggil API. Hanya satu alamat yang diizinkan, jadi Preview Deployment Vercel tidak bisa memanggil API.
2. Di Supabase, Authentication > URL Configuration:
   - **Site URL**: alamat Vercel.
   - **Redirect URLs**: `https://<alamat-vercel>/**` dan `http://localhost:5173/**`.

### Foto tim

Foto tim tidak masuk git, jadi disimpan di Supabase Storage:

1. Storage > New bucket, nama `team`, aktifkan **Public bucket**.
2. Unggah `ibrahim.webp`, `naila.webp`, dan `reihan.webp` ke bucket itu (nama file harus persis).

Foto di bucket publik bisa dibuka siapa saja yang tahu alamatnya. Kalau bucket kosong, web menampilkan inisial.

### 4. Database dan data demo

Versi online memakai project Supabase yang sama dengan development, jadi tabel dan data demonya sudah ada. Kalau ada migration baru atau data demo perlu diulang, jalankan dari laptop (memakai `apps/api/.env`):

```powershell
pnpm db:migrate
```

```powershell
pnpm db:seed
```

- `db:migrate` hanya menerapkan migration yang belum pernah diterapkan.
- `db:seed` **mengosongkan lalu mengisi ulang data akun demo**. Akun lain tidak disentuh. Jangan dijalankan saat akun demo sedang dipakai presentasi.
- `pnpm test` juga memakai database ini, jadi jangan dijalankan saat presentasi.
- Password akun demo tidak ditulis di repo. Pakai password yang kuat karena situsnya bisa dibuka siapa saja.

## Dokumen rencana

| File | Isi |
|---|---|
| [docs/01-product.md](docs/01-product.md) | Masalah, target pengguna, paket dan harga |
| [docs/02-requirements.md](docs/02-requirements.md) | Functional dan non-functional requirements |
| [docs/03-tech-stack.md](docs/03-tech-stack.md) | Tech stack dan alasannya |
| [docs/04-architecture.md](docs/04-architecture.md) | Struktur monorepo, modul, alur sinkronisasi |
| [docs/05-database.md](docs/05-database.md) | Skema database |
| [docs/06-roadmap.md](docs/06-roadmap.md) | Urutan pengerjaan dan keputusan yang belum diambil |
| [docs/07-design-references.md](docs/07-design-references.md) | Daftar referensi desain |
| [docs/08-screens.md](docs/08-screens.md) | Daftar layar dan isinya |
| [docs/09-product-context.md](docs/09-product-context.md) | Konteks produk untuk keputusan desain |
