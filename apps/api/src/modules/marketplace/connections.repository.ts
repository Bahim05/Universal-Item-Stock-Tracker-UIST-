import type { Marketplace } from '@uist/shared';
import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { marketplaceConnections } from '../../db/schema';

// Kolom yang aman dikirim ke frontend. Token toko tidak pernah ikut.
const publicColumns = {
  id: marketplaceConnections.id,
  marketplace: marketplaceConnections.marketplace,
  shopName: marketplaceConnections.shopName,
  externalShopId: marketplaceConnections.externalShopId,
  status: marketplaceConnections.status,
  connectedAt: marketplaceConnections.connectedAt,
};

export function listConnections(db: Db, userId: string) {
  return db
    .select(publicColumns)
    .from(marketplaceConnections)
    .where(eq(marketplaceConnections.userId, userId))
    .orderBy(asc(marketplaceConnections.marketplace));
}

// Termasuk token, hanya untuk dipakai service saat memanggil adapter.
export async function findConnection(db: Db, userId: string, connectionId: string) {
  const [row] = await db
    .select()
    .from(marketplaceConnections)
    .where(
      and(eq(marketplaceConnections.id, connectionId), eq(marketplaceConnections.userId, userId)),
    );
  return row;
}

export async function connectionExists(db: Db, userId: string, marketplace: Marketplace) {
  const [row] = await db
    .select({ id: marketplaceConnections.id })
    .from(marketplaceConnections)
    .where(
      and(
        eq(marketplaceConnections.userId, userId),
        eq(marketplaceConnections.marketplace, marketplace),
      ),
    );
  return row !== undefined;
}

export async function insertConnection(
  db: Db,
  values: Omit<typeof marketplaceConnections.$inferInsert, 'id'>,
) {
  const [row] = await db.insert(marketplaceConnections).values(values).returning(publicColumns);
  if (!row) {
    throw new Error('Insert marketplace_connections tidak mengembalikan baris');
  }
  return row;
}

// Listing toko ini ikut terhapus lewat ON DELETE CASCADE. Riwayat stok
// tetap ada, dengan connection_id menjadi null.
export async function deleteConnection(db: Db, userId: string, connectionId: string) {
  const rows = await db
    .delete(marketplaceConnections)
    .where(
      and(eq(marketplaceConnections.id, connectionId), eq(marketplaceConnections.userId, userId)),
    )
    .returning({ id: marketplaceConnections.id });
  return rows.length > 0;
}

// Satu-satunya query koneksi tanpa filter user_id: webhook datang tanpa
// login, jadi pemilik toko justru dicari lewat query ini. Unique
// (marketplace, external_shop_id) menjamin hasilnya paling banyak satu.
// Semua query sesudahnya memakai userId dari baris ini.
export async function findConnectionByShop(
  db: Db,
  marketplace: Marketplace,
  externalShopId: string,
) {
  const [row] = await db
    .select({ id: marketplaceConnections.id, userId: marketplaceConnections.userId })
    .from(marketplaceConnections)
    .where(
      and(
        eq(marketplaceConnections.marketplace, marketplace),
        eq(marketplaceConnections.externalShopId, externalShopId),
      ),
    );
  return row;
}
