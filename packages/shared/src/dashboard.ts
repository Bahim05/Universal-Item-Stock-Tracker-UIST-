import type { StockMovementRow } from './inventory';
import type { Marketplace } from './schemas';

// Listing yang terakhir gagal didorong ke marketplace, untuk daftar
// "Gagal sinkron" di Dasbor.
export type FailedListing = {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  productImagePath: string | null;
  marketplace: Marketplace;
  shopName: string;
  lastError: string | null;
  updatedAt: string;
};

// Unit terjual dalam satu hari (WIB), dipisah per marketplace.
export type DailySales = {
  date: string;
  units: Partial<Record<Marketplace, number>>;
};

export type TopProduct = {
  productId: string;
  productName: string;
  imagePath: string | null;
  units: number;
};

// Perkiraan hari sampai stok habis: sisa stok dibagi rata-rata unit terjual
// per hari dalam periode. daysLeft 0 berarti stok sudah habis.
export type StockForecast = {
  productId: string;
  productName: string;
  imagePath: string | null;
  stock: number;
  daysLeft: number;
};

export type ShopStatus = {
  connectionId: string;
  marketplace: Marketplace;
  shopName: string;
  linkedCount: number;
  failedCount: number;
  // Pesanan terakhir dalam periode, null kalau belum ada.
  lastOrderAt: string | null;
};

// Balasan GET /api/dashboard. Semua angka penjualan dan aktivitas terbaru
// mengikuti batas history_days paket, sama dengan halaman Riwayat Stok.
export type DashboardSummary = {
  totalProducts: number;
  lowStockCount: number;
  failedListings: FailedListing[];
  recentMovements: StockMovementRow[];
  // Panjang periode penjualan dalam hari, biasanya 7.
  periodDays: number;
  ordersToday: number;
  ordersYesterday: number;
  unitsSold: number;
  // Satu entri per hari dalam periode, dari yang paling lama.
  salesByDay: DailySales[];
  topProducts: TopProduct[];
  forecasts: StockForecast[];
  shops: ShopStatus[];
};
