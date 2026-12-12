import { and, asc, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { listings, marketplaceConnections } from '../../db/schema';

// Listing yang sudah ada di satu toko, untuk menandai barang yang sudah
// tertaut saat penjual memilih listing.
export function listByConnection(db: Db, userId: string, connectionId: string) {
  return db
    .select({
      productId: listings.productId,
      externalItemId: listings.externalItemId,
      externalVariantId: listings.externalVariantId,
    })
    .from(listings)
    .where(and(eq(listings.userId, userId), eq(listings.connectionId, connectionId)));
}

// Listing milik satu produk beserta marketplace dan nama tokonya.
export function listByProduct(db: Db, userId: string, productId: string) {
  return db
    .select({
      id: listings.id,
      productId: listings.productId,
      connectionId: listings.connectionId,
      marketplace: marketplaceConnections.marketplace,
      shopName: marketplaceConnections.shopName,
      externalItemId: listings.externalItemId,
      externalVariantId: listings.externalVariantId,
      externalImageUrl: listings.externalImageUrl,
      lastPushedStock: listings.lastPushedStock,
      syncStatus: listings.syncStatus,
      lastError: listings.lastError,
      createdAt: listings.createdAt,
    })
    .from(listings)
    .innerJoin(marketplaceConnections, eq(marketplaceConnections.id, listings.connectionId))
    .where(and(eq(listings.userId, userId), eq(listings.productId, productId)))
    .orderBy(asc(marketplaceConnections.marketplace));
}

export async function insertListing(tx: Tx, values: Omit<typeof listings.$inferInsert, 'id'>) {
  const [row] = await tx.insert(listings).values(values).returning();
  if (!row) {
    throw new Error('Insert listings tidak mengembalikan baris');
  }
  return row;
}

export async function deleteListing(db: Db, userId: string, listingId: string) {
  const rows = await db
    .delete(listings)
    .where(and(eq(listings.id, listingId), eq(listings.userId, userId)))
    .returning({ id: listings.id });
  return rows.length > 0;
}
