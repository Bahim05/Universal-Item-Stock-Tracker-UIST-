import type { Db } from '../../db/client';
import { listAllMovements } from '../inventory/inventory.service';
import * as repo from './dashboard.repository';

// Jumlah aktivitas stok terbaru yang tampil di Dasbor. Selebihnya dibuka
// lewat halaman Riwayat Stok.
export const RECENT_MOVEMENTS_LIMIT = 8;

export async function getDashboard(db: Db, userId: string) {
  const [counts, failedListings, recentMovements] = await Promise.all([
    repo.countProducts(db, userId),
    repo.listFailedListings(db, userId),
    listAllMovements(db, userId, {}, RECENT_MOVEMENTS_LIMIT),
  ]);
  return {
    totalProducts: counts.total,
    lowStockCount: counts.lowStock,
    failedListings,
    recentMovements,
  };
}
