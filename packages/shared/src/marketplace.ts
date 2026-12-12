import type { Marketplace } from './schemas';

// Nama marketplace untuk teks antarmuka dan pesan error.
export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  shopee: 'Shopee',
  tokopedia: 'Tokopedia',
  tiktok: 'TikTok Shop',
  lazada: 'Lazada',
};

// Status sinkron listing, sama dengan enum listing_sync_status di database.
export const SYNC_STATUSES = ['synced', 'pending', 'failed'] as const;
export type SyncStatus = (typeof SYNC_STATUSES)[number];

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

// Toko yang terhubung, seperti dikirim GET /api/connections (tanpa token).
export type Connection = {
  id: string;
  marketplace: Marketplace;
  shopName: string;
  externalShopId: string;
  status: 'connected' | 'expired' | 'disconnected';
  connectedAt: string;
};

// Listing milik satu produk, seperti dikirim GET /api/products/:id/listings.
// lastPushedStock adalah angka terakhir yang dikirim UIST ke toko itu, bukan
// stok toko saat ini: toko asal pesanan mengurangi stoknya sendiri dan tidak
// didorong ulang.
export type ProductListing = {
  id: string;
  productId: string;
  connectionId: string;
  marketplace: Marketplace;
  shopName: string;
  externalItemId: string;
  externalVariantId: string | null;
  externalImageUrl: string | null;
  lastPushedStock: number | null;
  syncStatus: SyncStatus;
  lastError: string | null;
  createdAt: string;
};

// Balasan POST /api/listings/:id/retry.
export type RetryResult = {
  id: string;
  syncStatus: SyncStatus;
  lastPushedStock: number | null;
  lastError: string | null;
};

// Balasan POST /api/simulator/:marketplace/orders. `webhook.body` adalah
// balasan endpoint webhook UIST: processed (stok diubah) atau duplicate.
export type SimulatedOrderResult = {
  orderRef: string;
  webhook: {
    status: number;
    body:
      | { status: 'processed'; changedProducts: number; unlinkedItems: number }
      | { status: 'duplicate' }
      | { error: string };
  };
};
