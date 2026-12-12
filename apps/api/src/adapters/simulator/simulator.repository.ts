import { and, asc, eq, gt, gte, sql } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { profiles, simItems, simShops } from '../../db/schema';
import type { ItemRef } from '../marketplace.adapter';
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

// Nama usaha penjual, dipakai sebagai nama toko tiruan. Di marketplace asli
// nama toko diisi penjual sendiri; di simulator, akun UIST sekaligus akun
// penjual, jadi namanya diambil dari profil.
export async function findOwnerNames(db: Db | Tx, ownerUserId: string) {
  const [row] = await db
    .select({ businessName: profiles.businessName, fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.id, ownerUserId));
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

// Mencocokkan satu varian. IS NOT DISTINCT FROM menganggap null sama dengan
// null, jadi satu kondisi ini berlaku untuk barang dengan atau tanpa varian.
const isItem = (shopId: string, item: ItemRef) =>
  and(
    eq(simItems.shopId, shopId),
    eq(simItems.externalItemId, item.externalItemId),
    sql`${simItems.externalVariantId} is not distinct from ${item.externalVariantId}`,
  );

// Mengembalikan undefined kalau barang tidak ada di toko.
export async function setItemStock(db: Db, shopId: string, item: ItemRef, stock: number) {
  const [row] = await db
    .update(simItems)
    .set({ stock })
    .where(isItem(shopId, item))
    .returning({ id: simItems.id });
  return row;
}

// Pembeli memesan barang: stok dikurangi dalam satu UPDATE, hanya kalau
// stoknya cukup, supaya dua pesanan bersamaan tidak membuat stok toko minus.
// Mengembalikan undefined kalau barang tidak ada atau stoknya kurang.
export async function decrementItemStock(db: Db, shopId: string, item: ItemRef, quantity: number) {
  const [row] = await db
    .update(simItems)
    .set({ stock: sql`${simItems.stock} - ${quantity}` })
    .where(and(isItem(shopId, item), gte(simItems.stock, quantity)))
    .returning({ stock: simItems.stock });
  return row;
}

export async function findItem(db: Db, shopId: string, item: ItemRef) {
  const [row] = await db.select().from(simItems).where(isItem(shopId, item));
  return row;
}
