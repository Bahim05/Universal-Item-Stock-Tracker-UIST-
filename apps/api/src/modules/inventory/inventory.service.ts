import type { MovementListQuery, StockAdjustmentInput } from '@uist/shared';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db, Tx } from '../../db/client';
import type { stockMovements } from '../../db/schema';
import { notFound } from '../../lib/errors';
import { getHistoryDays } from '../billing/billing.service';
import { pushProductStock } from '../sync/push.service';
import * as repo from './inventory.repository';

type MovementReason = (typeof stockMovements.$inferInsert)['reason'];

export type StockChange = {
  userId: string;
  productId: string;
  // Positif = stok masuk, negatif = stok keluar.
  delta: number;
  reason: MovementReason;
  // Toko asal kalau perubahan datang dari marketplace.
  connectionId?: string | null;
  // Nomor pesanan atau catatan pengguna.
  reference?: string | null;
  // null kalau perubahan dilakukan sistem.
  createdBy?: string | null;
  // Waktu kejadian kalau bukan sekarang. Hanya dipakai seed data demo untuk
  // membuat riwayat beberapa hari ke belakang.
  occurredAt?: Date;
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
    // undefined berarti memakai default database, yaitu sekarang.
    createdAt: change.occurredAt,
  });
}

// Stok masuk atau keluar yang dicatat pengguna sendiri. Setelah tersimpan,
// stok baru didorong ke semua listing produk ini, karena perubahannya tidak
// berasal dari toko mana pun. Push yang gagal tidak membatalkan perubahan
// stok; kegagalannya terlihat di status listing.
export async function adjustStock(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  productId: string,
  input: StockAdjustmentInput,
) {
  const movement = await db.transaction((tx) =>
    applyStockChange(tx, {
      userId,
      productId,
      delta: input.type === 'in' ? input.quantity : -input.quantity,
      reason: input.type === 'in' ? 'manual_in' : 'manual_out',
      reference: input.note || null,
      createdBy: userId,
    }),
  );
  await pushProductStock(db, adapters, userId, productId);
  return movement;
}

// Berapa stok dari satu pesanan yang masih bisa dikembalikan saat pesanan
// itu dibatalkan, dihitung dari ledger. Pesanan yang tidak pernah
// mengurangi stok (misalnya masuk sebelum produk ditautkan) atau yang sudah
// dikembalikan hasilnya 0.
export async function returnableOrderQuantity(
  tx: Tx,
  userId: string,
  productId: string,
  connectionId: string,
  orderRef: string,
) {
  const total = await repo.sumOrderDelta(tx, userId, productId, connectionId, orderRef);
  return Math.max(-total, 0);
}

// Riwayat Stok semua produk. Memakai batas history_days paket yang sama
// dengan riwayat per produk. Dasbor memakai fungsi ini juga dengan limit
// kecil, supaya aktivitas terbaru tidak bisa melewati batas paket.
export async function listAllMovements(
  db: Db,
  userId: string,
  query: MovementListQuery,
  limit = 200,
) {
  const historyDays = await getHistoryDays(db, userId);
  return repo.listAllMovements(db, userId, { ...query, limit, historyDays });
}

export async function listMovements(db: Db, userId: string, productId: string) {
  if (!(await repo.productExists(db, userId, productId))) {
    throw notFound('Produk tidak ditemukan');
  }
  // Batas riwayat paket hanya menyaring respons. Data lama tetap ada di
  // database, jadi terlihat lagi setelah upgrade.
  const historyDays = await getHistoryDays(db, userId);
  return repo.listMovements(db, userId, productId, { limit: 100, historyDays });
}

// Pesanan dan pembatalan sejak tanggal `since` (hari WIB), untuk ringkasan
// penjualan di Dasbor. Tetap dibatasi history_days paket.
export async function listSalesMovements(db: Db, userId: string, since: string) {
  const historyDays = await getHistoryDays(db, userId);
  return repo.listSalesMovements(db, userId, { since, historyDays });
}
