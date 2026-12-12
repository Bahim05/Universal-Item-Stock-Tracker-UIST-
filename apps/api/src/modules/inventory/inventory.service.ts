import type { StockAdjustmentInput } from '@uist/shared';
import type { Db, Tx } from '../../db/client';
import type { stockMovements } from '../../db/schema';
import { notFound } from '../../lib/errors';
import * as repo from './inventory.repository';

type MovementReason = (typeof stockMovements.$inferInsert)['reason'];

export type StockChange = {
  userId: string;
  productId: string;
  // Positif = stok masuk, negatif = stok keluar.
  delta: number;
  reason: MovementReason;
  // Toko asal kalau perubahan datang dari marketplace (Fase 4).
  connectionId?: string | null;
  // Nomor pesanan atau catatan pengguna.
  reference?: string | null;
  // null kalau perubahan dilakukan sistem.
  createdBy?: string | null;
};

// Satu-satunya jalan untuk mengubah stok. Meminta `tx` supaya update stok
// dan catatan ledger selalu berada di transaksi yang sama: kalau salah
// satunya gagal, keduanya dibatalkan. Stok boleh menjadi negatif (oversell).
export async function applyStockChange(tx: Tx, change: StockChange) {
  if (!Number.isInteger(change.delta) || change.delta === 0) {
    throw new Error(`Delta stok harus bilangan bulat selain 0, didapat ${change.delta}`);
  }

  const updated = await repo.incrementStock(tx, change.userId, change.productId, change.delta);
  if (!updated) {
    throw notFound('Produk tidak ditemukan');
  }

  return repo.insertMovement(tx, {
    userId: change.userId,
    productId: change.productId,
    delta: change.delta,
    reason: change.reason,
    connectionId: change.connectionId ?? null,
    reference: change.reference ?? null,
    balanceAfter: updated.stockOnHand,
    createdBy: change.createdBy ?? null,
  });
}

// Stok masuk atau keluar yang dicatat pengguna sendiri.
export function adjustStock(
  db: Db,
  userId: string,
  productId: string,
  input: StockAdjustmentInput,
) {
  return db.transaction((tx) =>
    applyStockChange(tx, {
      userId,
      productId,
      delta: input.type === 'in' ? input.quantity : -input.quantity,
      reason: input.type === 'in' ? 'manual_in' : 'manual_out',
      reference: input.note || null,
      createdBy: userId,
    }),
  );
}

// Batas riwayat per paket (history_days) ditambahkan di Fase 5.
export async function listMovements(db: Db, userId: string, productId: string) {
  if (!(await repo.productExists(db, userId, productId))) {
    throw notFound('Produk tidak ditemukan');
  }
  return repo.listMovements(db, userId, productId, 100);
}
