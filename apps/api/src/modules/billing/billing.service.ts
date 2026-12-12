import type { BillingSummary, ChangePlanInput } from '@uist/shared';
import type { Db, Tx } from '../../db/client';
import { notFound, quotaExceeded } from '../../lib/errors';
import * as repo from './billing.repository';

// Apakah masih ada tempat untuk satu lagi. `max` null berarti tak terbatas.
export function hasRoom(used: number, max: number | null) {
  return max === null || used < max;
}

async function getUserPlan(db: Db | Tx, userId: string) {
  const plan = await repo.findUserPlan(db, userId);
  // Hanya terjadi kalau profil belum dibuat (seed paket belum dijalankan).
  if (!plan) throw notFound('Profil tidak ditemukan');
  return plan;
}

// Dipanggil linkListing di dalam transaksi yang sama dengan insert listing.
// Produk yang sudah punya listing di toko lain tidak menambah hitungan,
// jadi selalu boleh ditautkan ke toko berikutnya walaupun kuota penuh.
// Produk yang sudah tertaut tidak pernah diperiksa di sini, sehingga tetap
// disinkronkan apa pun paketnya (termasuk setelah downgrade).
export async function assertCanLinkProduct(tx: Tx, userId: string, productId: string) {
  await repo.lockProfile(tx, userId);
  if (await repo.productHasListing(tx, userId, productId)) return;

  const plan = await getUserPlan(tx, userId);
  const used = await repo.countLinkedProducts(tx, userId);
  if (!hasRoom(used, plan.maxLinkedProducts)) {
    throw quotaExceeded(
      `Kuota produk tertaut paket ${plan.name} sudah habis (${used} dari ${plan.maxLinkedProducts}). Upgrade paket untuk menautkan produk lain`,
    );
  }
}

// Dipanggil sebelum membuka halaman izin dan sebelum kode izin ditukar.
// Tanpa kunci baris: simulator hanya menerbitkan satu kode per
// marketplace, dan unique (user_id, marketplace) sudah menolak koneksi
// ganda.
export async function assertCanConnect(db: Db, userId: string) {
  const plan = await getUserPlan(db, userId);
  const used = await repo.countConnections(db, userId);
  if (!hasRoom(used, plan.maxConnections)) {
    throw quotaExceeded(
      `Paket ${plan.name} hanya bisa menghubungkan ${plan.maxConnections} toko. Upgrade paket untuk menghubungkan toko lain`,
    );
  }
}

// Batas riwayat stok dalam hari. null berarti riwayat penuh.
export async function getHistoryDays(db: Db, userId: string) {
  return (await getUserPlan(db, userId)).historyDays;
}

export function listPlans(db: Db) {
  return repo.listPlans(db);
}

export async function getSummary(db: Db, userId: string): Promise<BillingSummary> {
  const [plan, linkedProducts, connections] = await Promise.all([
    getUserPlan(db, userId),
    repo.countLinkedProducts(db, userId),
    repo.countConnections(db, userId),
  ]);
  return { plan, usage: { linkedProducts, connections } };
}

// Ganti paket simulasi, tanpa pembayaran. Downgrade selalu diizinkan:
// produk dan toko yang sudah ada tetap disinkronkan, dan yang baru ditolak
// sampai pemakaian di bawah batas paket baru (lihat docs/06).
export async function changePlan(db: Db, userId: string, input: ChangePlanInput) {
  const plan = await repo.findPlanByCode(db, input.planCode);
  // Kode sudah divalidasi Zod, jadi ini hanya terjadi kalau seed belum jalan.
  if (!plan) throw notFound('Paket tidak ditemukan');
  await repo.setUserPlan(db, userId, plan.id);
  return getSummary(db, userId);
}
