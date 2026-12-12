import { and, desc, eq, sql } from 'drizzle-orm';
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

export function listMovements(db: Db, userId: string, productId: string, limit: number) {
  return db
    .select()
    .from(stockMovements)
    .where(and(eq(stockMovements.productId, productId), eq(stockMovements.userId, userId)))
    .orderBy(desc(stockMovements.createdAt))
    .limit(limit);
}
