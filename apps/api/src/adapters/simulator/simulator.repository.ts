import { and, asc, eq, gt, sql } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { simItems, simShops } from '../../db/schema';
import type { SimulatedMarketplace } from './catalog';

// Query "server marketplace" tiruan. Lihat catatan di atas tabel sim_* di
// schema.ts: query di sini menyaring berdasarkan toko dan token, bukan
// user_id, karena marketplace tidak mengenal pengguna UIST.

export async function findShopByOwner(
  db: Db | Tx,
  ownerUserId: string,
  marketplace: SimulatedMarketplace,
) {
  const [row] = await db
    .select()
    .from(simShops)
    .where(and(eq(simShops.ownerUserId, ownerUserId), eq(simShops.marketplace, marketplace)));
  return row;
}

// Mengembalikan undefined kalau toko untuk pemilik dan marketplace ini
// sudah dibuat request lain yang berjalan bersamaan.
export async function insertShop(tx: Tx, values: typeof simShops.$inferInsert) {
  const [row] = await tx
    .insert(simShops)
    .values(values)
    .onConflictDoNothing({ target: [simShops.ownerUserId, simShops.marketplace] })
    .returning();
  return row;
}

export async function insertItems(tx: Tx, values: (typeof simItems.$inferInsert)[]) {
  if (values.length > 0) {
    await tx.insert(simItems).values(values);
  }
}

// Waktu kedaluwarsa dihitung dengan jam database, sama dengan jam yang
// dipakai redeemAuthCode. Jam server API bisa selisih beberapa detik.
export async function setAuthCode(db: Db, shopId: string, code: string, ttlSeconds: number) {
  await db
    .update(simShops)
    .set({ authCode: code, authCodeExpiresAt: sql`now() + make_interval(secs => ${ttlSeconds})` })
    .where(eq(simShops.id, shopId));
}

// Menukar kode dengan token dalam satu UPDATE. Kode langsung dikosongkan,
// jadi dua penukaran bersamaan dengan kode yang sama tidak mungkin sama-sama
// berhasil.
export async function redeemAuthCode(
  db: Db,
  marketplace: SimulatedMarketplace,
  code: string,
  accessToken: string,
) {
  const [row] = await db
    .update(simShops)
    .set({ accessToken, authCode: null, authCodeExpiresAt: null })
    .where(
      and(
        eq(simShops.marketplace, marketplace),
        eq(simShops.authCode, code),
        gt(simShops.authCodeExpiresAt, sql`now()`),
      ),
    )
    .returning();
  return row;
}

export async function findShopByToken(
  db: Db,
  marketplace: SimulatedMarketplace,
  externalShopId: string,
  accessToken: string,
) {
  const [row] = await db
    .select({ id: simShops.id })
    .from(simShops)
    .where(
      and(
        eq(simShops.marketplace, marketplace),
        eq(simShops.externalShopId, externalShopId),
        eq(simShops.accessToken, accessToken),
      ),
    );
  return row;
}

// ID di katalog dibuat berurutan, jadi urutan ID = urutan katalog
// (termasuk ukuran S, M, L, XL yang tidak urut kalau diurutkan per abjad).
export function listItems(db: Db, shopId: string) {
  return db
    .select()
    .from(simItems)
    .where(eq(simItems.shopId, shopId))
    .orderBy(asc(simItems.externalItemId), asc(simItems.externalVariantId));
}
