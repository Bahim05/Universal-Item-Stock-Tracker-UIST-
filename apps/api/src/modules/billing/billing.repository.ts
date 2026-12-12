import { and, asc, count, countDistinct, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { listings, marketplaceConnections, plans, profiles } from '../../db/schema';

// Kolom paket yang dikirim ke frontend (bentuk `Plan` di @uist/shared).
const planColumns = {
  id: plans.id,
  code: plans.code,
  name: plans.name,
  priceMonthly: plans.priceMonthly,
  maxLinkedProducts: plans.maxLinkedProducts,
  maxConnections: plans.maxConnections,
  historyDays: plans.historyDays,
  canImportAll: plans.canImportAll,
  hasEmailNotification: plans.hasEmailNotification,
  hasWhatsappNotification: plans.hasWhatsappNotification,
  hasSalesReport: plans.hasSalesReport,
};

export function listPlans(db: Db) {
  return db.select(planColumns).from(plans).orderBy(asc(plans.priceMonthly));
}

export async function findPlanByCode(db: Db, code: string) {
  const [row] = await db.select(planColumns).from(plans).where(eq(plans.code, code));
  return row;
}

export async function findUserPlan(db: Db | Tx, userId: string) {
  const [row] = await db
    .select(planColumns)
    .from(profiles)
    .innerJoin(plans, eq(plans.id, profiles.planId))
    .where(eq(profiles.id, userId));
  return row;
}

export async function setUserPlan(db: Db, userId: string, planId: string) {
  await db.update(profiles).set({ planId }).where(eq(profiles.id, userId));
}

// Mengunci baris profil sampai transaksi selesai. Dua request tautan yang
// datang bersamaan untuk pengguna yang sama jadi berjalan bergantian, jadi
// request kedua menghitung kuota setelah listing request pertama tersimpan.
export async function lockProfile(tx: Tx, userId: string) {
  await tx.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, userId)).for('update');
}

// Produk tertaut = produk dengan minimal satu listing, jadi yang dihitung
// product_id yang berbeda, bukan jumlah listing.
export async function countLinkedProducts(db: Db | Tx, userId: string) {
  const [row] = await db
    .select({ total: countDistinct(listings.productId) })
    .from(listings)
    .where(eq(listings.userId, userId));
  return row?.total ?? 0;
}

export async function productHasListing(tx: Tx, userId: string, productId: string) {
  const [row] = await tx
    .select({ id: listings.id })
    .from(listings)
    .where(and(eq(listings.userId, userId), eq(listings.productId, productId)))
    .limit(1);
  return row !== undefined;
}

export async function countConnections(db: Db, userId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(marketplaceConnections)
    .where(eq(marketplaceConnections.userId, userId));
  return row?.total ?? 0;
}
