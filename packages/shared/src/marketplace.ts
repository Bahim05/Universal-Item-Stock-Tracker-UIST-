import type { Marketplace } from './schemas';

// Nama marketplace untuk teks antarmuka dan pesan error.
export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  shopee: 'Shopee',
  tokopedia: 'Tokopedia',
  tiktok: 'TikTok Shop',
  lazada: 'Lazada',
};

// Barang di toko marketplace, dalam bentuk yang sama untuk semua
// marketplace. Satu objek = satu varian (aturan "satu SKU = satu varian").
export type ExternalItem = {
  externalItemId: string;
  // null kalau barang tidak punya varian.
  externalVariantId: string | null;
  name: string;
  variantName: string | null;
  // SKU yang diisi penjual di marketplace. Bisa kosong.
  sku: string | null;
  imageUrl: string | null;
  stock: number;
};

// Barang toko seperti yang ditampilkan saat memilih listing untuk ditautkan.
export type ShopItem = ExternalItem & {
  // Produk UIST yang sudah ditautkan ke barang ini.
  linkedProductId: string | null;
  // Produk UIST dengan SKU sama yang belum punya listing di toko ini.
  // Hanya saran, tidak ditautkan otomatis.
  suggestedProductId: string | null;
};
