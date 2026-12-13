import type { StockMovementReason } from '@uist/shared';
import { and, desc, eq, gte, inArray, lt, type SQL, sql } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { marketplaceConnections, products, stockMovements } from '../../db/schema';

// Menambah delta ke stok dalam satu UPDATE. PostgreSQL mengunci baris
// produk selama transaksi berjalan, jadi dua perubahan bersamaan dijalankan
// bergantian dan tidak saling menimpa. RETURNING memberi stok sesudahnya.
// Hasilnya undefined kalau produk tidak ada atau milik pengguna lain.
export async function incrementStock(tx: Tx, userId: string, productId: string, delta: number) {
  const [row] = await tx
    .update(products)
    .set({ stockOnHand: sql`${products.stockOnHand} + ${delta}` })
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .returning({ stockOnHand: products.stockOnHand });
  return row;
}

export async function insertMovement(tx: Tx, values: typeof stockMovements.$inferInsert) {
  const [row] = await tx.insert(stockMovements).values(values).returning();
  if (!row) {
    throw new Error('Insert stock_movements tidak mengembalikan baris');
  }
  return row;
}

export async function productExists(db: Db, userId: string, productId: string) {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, productId), eq(products.userId, userId)));
  return row !== undefined;
}

// historyDays null berarti riwayat penuh. Batas waktunya dihitung dengan
// jam database, sama dengan created_at, supaya tidak terpengaruh selisih
// jam server.
export function listMovements(
  db: Db,
  userId: string,
  productId: string,
  options: { limit: number; historyDays: number | null },
) {
  return db
    .select()
    .from(stockMovements)
    .where(
      and(
        eq(stockMovements.productId, productId),
        eq(stockMovements.userId, userId),
        withinHistory(options.historyDays),
      ),
    )
    .orderBy(desc(stockMovements.createdAt))
    .limit(options.limit);
}

// Batas waktu riwayat paket. historyDays null berarti riwayat penuh.
const withinHistory = (historyDays: number | null) =>
  historyDays === null
    ? undefined
    : gte(stockMovements.createdAt, sql`now() - make_interval(days => ${historyDays})`);

// Tanggal filter dibaca sebagai hari di zona WIB, karena penjual UIST
// berada di Indonesia. "to" mencakup hari itu sampai pukul 23.59.
const startOfDay = (date: string) => sql`(${date}::date)::timestamp AT TIME ZONE 'Asia/Jakarta'`;
const startOfNextDay = (date: string) =>
  sql`(${date}::date + 1)::timestamp AT TIME ZONE 'Asia/Jakarta'`;

// Riwayat stok semua produk untuk halaman Riwayat Stok, lengkap dengan nama
// produk dan marketplace sumbernya (null untuk perubahan manual).
export function listAllMovements(
  db: Db,
  userId: string,
  options: {
    limit: number;
    historyDays: number | null;
    productId?: string;
    reason?: StockMovementReason;
    from?: string;
    to?: string;
  },
) {
  const conditions: (SQL | undefined)[] = [
    eq(stockMovements.userId, userId),
    withinHistory(options.historyDays),
  ];
  if (options.productId) conditions.push(eq(stockMovements.productId, options.productId));
  if (options.reason) conditions.push(eq(stockMovements.reason, options.reason));
  if (options.from) conditions.push(gte(stockMovements.createdAt, startOfDay(options.from)));
  if (options.to) conditions.push(lt(stockMovements.createdAt, startOfNextDay(options.to)));

  return db
    .select({
      id: stockMovements.id,
      productId: stockMovements.productId,
      delta: stockMovements.delta,
      reason: stockMovements.reason,
      connectionId: stockMovements.connectionId,
      reference: stockMovements.reference,
      balanceAfter: stockMovements.balanceAfter,
      createdBy: stockMovements.createdBy,
      createdAt: stockMovements.createdAt,
      productName: products.name,
      productSku: products.sku,
      productImagePath: products.imagePath,
      marketplace: marketplaceConnections.marketplace,
    })
    .from(stockMovements)
    .innerJoin(products, eq(products.id, stockMovements.productId))
    .leftJoin(marketplaceConnections, eq(marketplaceConnections.id, stockMovements.connectionId))
    .where(and(...conditions))
    .orderBy(desc(stockMovements.createdAt))
    .limit(options.limit);
}

// Total delta stok yang sudah dicatat untuk satu pesanan dari satu toko:
// pengurangan saat pesanan masuk ditambah pengembalian saat dibatalkan.
// Negatif berarti masih ada stok pesanan itu yang belum dikembalikan.
export async function sumOrderDelta(
  tx: Tx,
  userId: string,
  productId: string,
  connectionId: string,
  orderRef: string,
) {
  const [row] = await tx
    .select({ total: sql<number>`coalesce(sum(${stockMovements.delta}), 0)::int` })
    .from(stockMovements)
    .where(
      and(
        eq(stockMovements.userId, userId),
        eq(stockMovements.productId, productId),
        eq(stockMovements.connectionId, connectionId),
        eq(stockMovements.reference, orderRef),
        inArray(stockMovements.reason, ['marketplace_order', 'order_cancelled']),
      ),
    );
  return row?.total ?? 0;
}

// Baris ledger pesanan dan pembatalan sejak hari `since` (WIB), lengkap
// dengan marketplace sumbernya (null kalau tokonya sudah diputuskan).
export function listSalesMovements(
  db: Db,
  userId: string,
  options: { since: string; historyDays: number | null },
) {
  return db
    .select({
      createdAt: stockMovements.createdAt,
      delta: stockMovements.delta,
      reason: stockMovements.reason,
      productId: stockMovements.productId,
      connectionId: stockMovements.connectionId,
      reference: stockMovements.reference,
      marketplace: marketplaceConnections.marketplace,
    })
    .from(stockMovements)
    .leftJoin(marketplaceConnections, eq(marketplaceConnections.id, stockMovements.connectionId))
    .where(
      and(
        eq(stockMovements.userId, userId),
        inArray(stockMovements.reason, ['marketplace_order', 'order_cancelled']),
        gte(stockMovements.createdAt, startOfDay(options.since)),
        withinHistory(options.historyDays),
      ),
    );
}
