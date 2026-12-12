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
