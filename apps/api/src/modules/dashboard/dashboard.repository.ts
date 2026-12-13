import { and, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { listings, marketplaceConnections, products } from '../../db/schema';

// Stok semua produk milik pengguna, dasar hitungan menipis dan perkiraan
// stok habis.
export function listProductStocks(db: Db, userId: string) {
  return db
    .select({
      id: products.id,
      name: products.name,
      imagePath: products.imagePath,
      stockOnHand: products.stockOnHand,
      lowStockThreshold: products.lowStockThreshold,
    })
    .from(products)
    .where(eq(products.userId, userId));
}

// Listing berstatus failed, yang paling baru gagal di atas.
export function listFailedListings(db: Db, userId: string) {
  return db
    .select({
      id: listings.id,
      productId: listings.productId,
      productName: products.name,
      productSku: products.sku,
      productImagePath: products.imagePath,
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

// Toko terhubung beserta jumlah listing dan yang gagal.
export function listShops(db: Db, userId: string) {
  return db
    .select({
      connectionId: marketplaceConnections.id,
      marketplace: marketplaceConnections.marketplace,
      shopName: marketplaceConnections.shopName,
      linkedCount: sql<number>`count(${listings.id})::int`,
      failedCount: sql<number>`count(*) filter (where ${listings.syncStatus} = 'failed')::int`,
    })
    .from(marketplaceConnections)
    .leftJoin(listings, eq(listings.connectionId, marketplaceConnections.id))
    .where(eq(marketplaceConnections.userId, userId))
    .groupBy(marketplaceConnections.id)
    .orderBy(marketplaceConnections.marketplace);
}
