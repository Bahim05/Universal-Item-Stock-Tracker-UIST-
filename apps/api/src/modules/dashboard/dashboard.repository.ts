import { and, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { listings, marketplaceConnections, products } from '../../db/schema';

// Total produk dan jumlah produk menipis dalam satu query. Aturan menipis
// sama dengan frontend (stockLevel di StockNumber.tsx): stok sama dengan
// atau di bawah batas.
export async function countProducts(db: Db, userId: string) {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      lowStock: sql<number>`count(*) filter (where ${products.stockOnHand} <= ${products.lowStockThreshold})::int`,
    })
    .from(products)
    .where(eq(products.userId, userId));
  return { total: row?.total ?? 0, lowStock: row?.lowStock ?? 0 };
}

// Listing berstatus failed, yang paling baru gagal di atas.
export function listFailedListings(db: Db, userId: string) {
  return db
    .select({
      id: listings.id,
      productId: listings.productId,
      productName: products.name,
      productSku: products.sku,
      marketplace: marketplaceConnections.marketplace,
      shopName: marketplaceConnections.shopName,
      lastError: listings.lastError,
      updatedAt: listings.updatedAt,
    })
    .from(listings)
    .innerJoin(products, eq(products.id, listings.productId))
    .innerJoin(marketplaceConnections, eq(marketplaceConnections.id, listings.connectionId))
    .where(and(eq(listings.userId, userId), eq(listings.syncStatus, 'failed')))
    .orderBy(desc(listings.updatedAt));
}
