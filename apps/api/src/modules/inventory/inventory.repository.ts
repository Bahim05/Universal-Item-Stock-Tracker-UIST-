import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { products, stockMovements } from '../../db/schema';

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
        options.historyDays === null
          ? undefined
          : gte(
              stockMovements.createdAt,
              sql`now() - make_interval(days => ${options.historyDays})`,
            ),
      ),
    )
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
