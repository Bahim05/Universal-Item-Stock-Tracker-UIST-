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
| [CLAUDE.md](CLAUDE.md) | Aturan kerja untuk Claude Code |
