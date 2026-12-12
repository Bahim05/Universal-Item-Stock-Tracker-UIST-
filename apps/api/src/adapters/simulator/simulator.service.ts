import { randomBytes, randomInt } from 'node:crypto';
import { type ExternalItem, MARKETPLACE_LABELS } from '@uist/shared';
import type { Db } from '../../db/client';
import { AppError } from '../../lib/errors';
import type { AuthorizedShop, ShopCredentials } from '../marketplace.adapter';
import { SIMULATOR_CATALOG, type SimulatedMarketplace } from './catalog';
import * as repo from './simulator.repository';

// Logika "server marketplace" tiruan: membuat toko, menerbitkan kode izin,
// menukar kode dengan token, dan melayani daftar barang. Dipanggil oleh
// simulator.routes.ts (peran halaman izin marketplace) dan
// simulator.adapter.ts (peran API marketplace yang dipanggil UIST).

const AUTH_CODE_TTL_SECONDS = 5 * 60;

const randomSecret = () => randomBytes(24).toString('base64url');

// Toko tiruan dibuat sekali per pengguna per marketplace dan dipakai lagi
// kalau penjual menghubungkan ulang, seperti toko asli yang tetap ada
// walaupun aplikasinya dicabut. Isinya disalin dari katalog.
async function ensureShop(db: Db, ownerUserId: string, marketplace: SimulatedMarketplace) {
  const existing = await repo.findShopByOwner(db, ownerUserId, marketplace);
  if (existing) return existing;

  return db.transaction(async (tx) => {
    const created = await repo.insertShop(tx, {
      ownerUserId,
      marketplace,
      externalShopId: String(randomInt(100_000_000, 1_000_000_000)),
      shopName: `Toko Simulator ${MARKETPLACE_LABELS[marketplace]}`,
    });
    if (!created) {
      // Request lain membuat toko yang sama lebih dulu; pakai yang itu.
      const raced = await repo.findShopByOwner(tx, ownerUserId, marketplace);
      if (!raced) throw new Error('Toko simulator tidak ditemukan setelah konflik insert');
      return raced;
    }
    await repo.insertItems(
      tx,
      SIMULATOR_CATALOG[marketplace].map((item) => ({ ...item, shopId: created.id })),
    );
    return created;
  });
}

// Langkah "penjual menekan Izinkan" di halaman izin. Hasilnya alamat
// callback UIST yang membawa kode sekali pakai, seperti redirect OAuth.
export async function authorize(
  db: Db,
  webOrigin: string,
  ownerUserId: string,
  marketplace: SimulatedMarketplace,
) {
  const shop = await ensureShop(db, ownerUserId, marketplace);
  const code = randomSecret();
  await repo.setAuthCode(db, shop.id, code, AUTH_CODE_TTL_SECONDS);

  const redirect = new URL('/marketplace/callback', webOrigin);
  redirect.searchParams.set('marketplace', marketplace);
  redirect.searchParams.set('code', code);
  return { redirectUrl: redirect.toString() };
}

// Menukar kode dengan token baru. Token lama toko itu ikut tidak berlaku.
export async function exchangeCode(
  db: Db,
  marketplace: SimulatedMarketplace,
  code: string,
): Promise<AuthorizedShop> {
  const shop = await repo.redeemAuthCode(db, marketplace, code, `sim_${randomSecret()}`);
  if (!shop?.accessToken) {
    throw new AppError(400, 'Kode otorisasi tidak valid atau sudah kedaluwarsa. Ulangi dari awal');
  }
  return {
    externalShopId: shop.externalShopId,
    shopName: shop.shopName,
    accessToken: shop.accessToken,
    // Token simulator tidak kedaluwarsa, jadi tidak perlu refresh token.
    refreshToken: null,
  };
}

export async function listItems(
  db: Db,
  marketplace: SimulatedMarketplace,
  shop: ShopCredentials,
): Promise<ExternalItem[]> {
  const found = await repo.findShopByToken(db, marketplace, shop.externalShopId, shop.accessToken);
  if (!found) {
    throw new AppError(409, 'Akses ke toko ditolak marketplace. Hubungkan ulang toko ini');
  }
  const rows = await repo.listItems(db, found.id);
  return rows.map((row) => ({
    externalItemId: row.externalItemId,
    externalVariantId: row.externalVariantId,
    name: row.name,
    variantName: row.variantName,
    sku: row.sku,
    imageUrl: row.imageUrl,
    stock: row.stock,
  }));
}
