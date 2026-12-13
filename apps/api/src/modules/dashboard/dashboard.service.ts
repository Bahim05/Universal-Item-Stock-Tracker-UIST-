import type { DashboardSummary } from '@uist/shared';
import type { Db } from '../../db/client';
import { addDays, wibDate } from '../../lib/wib';
import { getHistoryDays } from '../billing/billing.service';
import { listAllMovements, listSalesMovements } from '../inventory/inventory.service';
import * as repo from './dashboard.repository';
import { summarizeSales } from './dashboard.summary';

// Jumlah aktivitas stok terbaru yang tampil di Dasbor. Selebihnya dibuka
// lewat halaman Riwayat Stok.
export const RECENT_MOVEMENTS_LIMIT = 6;

// Periode grafik penjualan. Dipendekkan kalau batas riwayat paket lebih
// pendek.
export const SALES_PERIOD_DAYS = 7;

export async function getDashboard(db: Db, userId: string, now = new Date()) {
  const historyDays = await getHistoryDays(db, userId);
  const periodDays = Math.min(SALES_PERIOD_DAYS, historyDays ?? SALES_PERIOD_DAYS);
  const today = wibDate(now);

  const [products, failedListings, recentMovements, sales, shops] = await Promise.all([
    repo.listProductStocks(db, userId),
    repo.listFailedListings(db, userId),
    listAllMovements(db, userId, {}, RECENT_MOVEMENTS_LIMIT),
    listSalesMovements(db, userId, addDays(today, 1 - periodDays)),
    repo.listShops(db, userId),
  ]);
  const { lastOrderByConnection, ...summary } = summarizeSales(sales, products, {
    today,
    days: periodDays,
  });

  return {
    totalProducts: products.length,
    // Aturan menipis sama dengan frontend (stockLevel di StockNumber.tsx):
    // stok sama dengan atau di bawah batas.
    lowStockCount: products.filter((p) => p.stockOnHand <= p.lowStockThreshold).length,
    failedListings,
    recentMovements,
    periodDays,
    ...summary,
    shops: shops.map((shop) => ({
      ...shop,
      lastOrderAt: lastOrderByConnection.get(shop.connectionId) ?? null,
    })),
  } satisfies Record<keyof DashboardSummary, unknown>;
}
