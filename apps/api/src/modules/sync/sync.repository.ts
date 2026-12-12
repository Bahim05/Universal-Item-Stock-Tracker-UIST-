import { and, desc, eq, ne, sql } from 'drizzle-orm';
import type { ItemRef } from '../../adapters/marketplace.adapter';
import type { Db, Tx } from '../../db/client';
import {
  inboundEvents,
  listings,
  marketplaceConnections,
  products,
  syncLogs,
} from '../../db/schema';

// Mencatat event masuk. ON CONFLICT DO NOTHING memakai unique
// (connection_id, external_event_id): kalau event yang sama sudah tercatat,
// PostgreSQL tidak menyisipkan apa pun dan tidak melempar error, sehingga
// transaksi tetap bisa diakhiri dengan rapi. Hasilnya undefined untuk event
// ganda. Kalau dua request membawa event yang sama bersamaan, insert kedua
// menunggu yang pertama selesai lalu ikut berakhir tanpa baris.
export async function insertInboundEvent(
  tx: Tx,
  values: Omit<typeof inboundEvents.$inferInsert, 'id' | 'status' | 'processedAt'>,
) {
  const [row] = await tx
    .insert(inboundEvents)
    // Event disimpan dan diproses di transaksi yang sama, jadi langsung
    // berstatus processed. received dan failed dipakai setelah ada antrean.
    .values({ ...values, status: 'processed', processedAt: sql`now()` })
    .onConflictDoNothing({ target: [inboundEvents.connectionId, inboundEvents.externalEventId] })
    .returning({ id: inboundEvents.id });
  return row;
}

// Produk UIST yang ditautkan ke satu varian di toko ini, atau undefined
// kalau barang itu belum ditautkan.
export async function findLinkedProductId(
  tx: Tx,
  userId: string,
  connectionId: string,
  item: ItemRef,
) {
  const [row] = await tx
    .select({ productId: listings.productId })
    .from(listings)
    .where(
      and(
        eq(listings.userId, userId),
        eq(listings.connectionId, connectionId),
        eq(listings.externalItemId, item.externalItemId),
        // null sama dengan null, untuk barang tanpa varian.
        sql`${listings.externalVariantId} is not distinct from ${item.externalVariantId}`,
      ),
    );
  return row?.productId;
}

// Semua yang dibutuhkan untuk mendorong stok ke satu listing: alamat barang,
// kredensial toko, dan stok induk produknya saat ini.
const pushTargetColumns = {
  listingId: listings.id,
  syncStatus: listings.syncStatus,
  externalItemId: listings.externalItemId,
  externalVariantId: listings.externalVariantId,
  marketplace: marketplaceConnections.marketplace,
  externalShopId: marketplaceConnections.externalShopId,
  accessToken: marketplaceConnections.accessToken,
  stockOnHand: products.stockOnHand,
};

const pushTargetQuery = (db: Db) =>
  db
    .select(pushTargetColumns)
    .from(listings)
    .innerJoin(marketplaceConnections, eq(marketplaceConnections.id, listings.connectionId))
    .innerJoin(products, eq(products.id, listings.productId));

export type PushTarget = Awaited<ReturnType<typeof listPushTargets>>[number];

// Listing satu produk, kecuali yang ada di toko asal perubahan.
export function listPushTargets(
  db: Db,
  userId: string,
  productId: string,
  excludeConnectionId?: string,
) {
  return pushTargetQuery(db).where(
    and(
      eq(listings.userId, userId),
      eq(listings.productId, productId),
      excludeConnectionId ? ne(listings.connectionId, excludeConnectionId) : undefined,
    ),
  );
}

export async function findPushTarget(db: Db, userId: string, listingId: string) {
  const [row] = await pushTargetQuery(db).where(
    and(eq(listings.id, listingId), eq(listings.userId, userId)),
  );
  return row;
}

// Mencatat hasil push di listing. last_pushed_stock hanya diganti kalau
// berhasil, supaya tetap menunjukkan angka terakhir yang benar-benar
// sampai di marketplace. undefined kalau listing sudah dilepas.
export async function updateListingSync(
  tx: Tx,
  userId: string,
  listingId: string,
  result: { targetStock: number; error: string | null },
) {
  const [row] = await tx
    .update(listings)
    .set(
      result.error === null
        ? { syncStatus: 'synced', lastPushedStock: result.targetStock, lastError: null }
        : { syncStatus: 'failed', lastError: result.error },
    )
    .where(and(eq(listings.id, listingId), eq(listings.userId, userId)))
    .returning({
      id: listings.id,
      syncStatus: listings.syncStatus,
      lastPushedStock: listings.lastPushedStock,
      lastError: listings.lastError,
    });
  return row;
}

export async function insertSyncLog(
  tx: Tx,
  values: Omit<typeof syncLogs.$inferInsert, 'id' | 'attempts' | 'finishedAt'>,
) {
  await tx.insert(syncLogs).values({ ...values, attempts: 1, finishedAt: sql`now()` });
}

// Log gagal terakhir milik listing, yang diperbarui saat tombol coba lagi
// ditekan.
export async function findLatestFailedLog(tx: Tx, userId: string, listingId: string) {
  const [row] = await tx
    .select({ id: syncLogs.id })
    .from(syncLogs)
    .where(
      and(
        eq(syncLogs.userId, userId),
        eq(syncLogs.listingId, listingId),
        eq(syncLogs.status, 'failed'),
      ),
    )
    .orderBy(desc(syncLogs.createdAt))
    .limit(1);
  return row;
}

export async function updateSyncLogAttempt(
  tx: Tx,
  userId: string,
  logId: string,
  values: { targetStock: number; status: 'success' | 'failed'; error: string | null },
) {
  await tx
    .update(syncLogs)
    .set({ ...values, attempts: sql`${syncLogs.attempts} + 1`, finishedAt: sql`now()` })
    .where(and(eq(syncLogs.id, logId), eq(syncLogs.userId, userId)));
}
