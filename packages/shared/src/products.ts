import type { SyncStatus } from './marketplace';
import type { Marketplace } from './schemas';

// Bentuk data seperti yang dikirim API. Tanggal dikirim sebagai teks ISO
// (JSON tidak punya tipe tanggal), jadi bertipe string di sini.

export type Category = {
  id: string;
  name: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  categoryId: string | null;
  imagePath: string | null;
  // Stok induk. Boleh negatif kalau terjadi oversell.
  stockOnHand: number;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
};

// Ringkasan satu listing untuk kolom "Toko tertaut" di daftar produk.
export type ListingSummary = {
  marketplace: Marketplace;
  syncStatus: SyncStatus;
};

// Satu baris GET /api/products.
export type ProductListItem = Product & {
  listings: ListingSummary[];
};

// Unggah foto produk: tipe yang diterima dan ukuran maksimum setelah
// dikecilkan di browser.
export const PRODUCT_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type ProductImageType = (typeof PRODUCT_IMAGE_TYPES)[number];
export const PRODUCT_IMAGE_MAX_BYTES = 1024 * 1024;

// Foto unggahan disajikan API di alamat ini. Foto contoh (seed) disajikan
// aplikasi web.
export const UPLOAD_PATH_PREFIX = '/uploads/';
