import type { StockMovementRow } from './inventory';
import type { Marketplace } from './schemas';

// Listing yang terakhir gagal didorong ke marketplace, untuk daftar
// "Gagal sinkron" di Dasbor.
export type FailedListing = {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  marketplace: Marketplace;
  shopName: string;
  lastError: string | null;
  updatedAt: string;
};

// Balasan GET /api/dashboard. Aktivitas terbaru mengikuti batas
// history_days paket, sama dengan halaman Riwayat Stok.
export type DashboardSummary = {
  totalProducts: number;
  lowStockCount: number;
  failedListings: FailedListing[];
  recentMovements: StockMovementRow[];
};
