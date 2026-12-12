import { and, asc, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { listings, marketplaceConnections, products } from '../../db/schema';

type ProductFilters = { search?: string; categoryId?: string };

// Tanda % dan _ punya arti khusus di ILIKE, jadi di-escape supaya pencarian
// "50%" mencari teks itu apa adanya.
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (ch) => `\\${ch}`);

export function listProducts(db: Db, userId: string, filters: ProductFilters) {
  const conditions: SQL[] = [eq(products.userId, userId)];
  if (filters.categoryId) {
    conditions.push(eq(products.categoryId, filters.categoryId));
  }
  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`;
    const match = or(ilike(products.name, pattern), ilike(products.sku, pattern));
    if (match) conditions.push(match);
  }
  return db
    .select()
    .from(products)
    .where(and(...conditions))
    .orderBy(asc(products.name));
}

// Ringkasan listing (marketplace dan status sinkron) untuk daftar produk.
// Diambil dalam satu query untuk semua produk yang tampil, bukan satu query
// per produk.
export function listListingSummaries(db: Db, userId: string, productIds: string[]) {
  if (productIds.length === 0) return Promise.resolve([]);
  return db
    .select({
      productId: listings.productId,
      marketplace: marketplaceConnections.marketplace,
      syncStatus: listings.syncStatus,
    })
    .from(listings)
    .innerJoin(marketplaceConnections, eq(marketplaceConnections.id, listings.connectionId))
    .where(and(eq(listings.userId, userId), inArray(listings.productId, productIds)))
    .orderBy(asc(marketplaceConnections.marketplace));
}

export function findProductsBySkus(db: Db, userId: string, skus: string[]) {
  if (skus.length === 0) return Promise.resolve([]);
  return db
    .select({ id: products.id, sku: products.sku })
    .from(products)
    .where(and(eq(products.userId, userId), inArray(products.sku, skus)));
}

export async function findProduct(db: Db | Tx, userId: string, productId: string) {
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, productId), eq(products.userId, userId)));
  return row;
}

// Produk baru selalu mulai dari stok 0. Stok awal ditambahkan lewat
// service inventory supaya tercatat di ledger.
export async function insertProduct(
  tx: Tx,
  values: Omit<typeof products.$inferInsert, 'id' | 'stockOnHand'>,
) {
  const [row] = await tx
    .insert(products)
    .values({ ...values, stockOnHand: 0 })
    .returning();
  if (!row) {
    throw new Error('Insert products tidak mengembalikan baris');
  }
  return row;
}

export async function updateProduct(
  db: Db,
  userId: string,
  productId: string,
  values: Partial<
    Pick<typeof products.$inferInsert, 'sku' | 'name' | 'categoryId' | 'lowStockThreshold'>
  >,
) {
  const [row] = await db
    .update(products)
    .set(values)
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .returning();
  return row;
}

// Riwayat stok produk ikut terhapus lewat ON DELETE CASCADE.
export async function deleteProduct(db: Db, userId: string, productId: string) {
  const rows = await db
    .delete(products)
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .returning({ id: products.id });
  return rows.length > 0;
}
