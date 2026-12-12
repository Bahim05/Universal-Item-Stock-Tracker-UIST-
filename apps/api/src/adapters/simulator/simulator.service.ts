import { randomBytes, randomInt } from 'node:crypto';
import { type ExternalItem, MARKETPLACE_LABELS, type SimulateOrderInput } from '@uist/shared';
import type { Db } from '../../db/client';
import { AppError, conflict, notFound } from '../../lib/errors';
import type { AuthorizedShop, ItemRef, ShopCredentials } from '../marketplace.adapter';
import { SIMULATOR_CATALOG, type SimulatedMarketplace } from './catalog';
import * as repo from './simulator.repository';
import type { SimulatorWebhookPayload, WebhookDelivery } from './webhook';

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

  // Penjual sungguhan biasanya memakai nama usaha yang sama di setiap
  // marketplace, jadi toko tiruan juga begitu.
  const names = await repo.findOwnerNames(db, ownerUserId);
  const shopName =
    names?.businessName.trim() ||
    (names?.fullName.trim() ? `Toko ${names.fullName.trim()}` : 'Toko Saya');

  return db.transaction(async (tx) => {
    const created = await repo.insertShop(tx, {
      ownerUserId,
      marketplace,
      // ID toko 14 digit acak dari generator kriptografis. Webhook belum
      // memakai signature, jadi ID ini yang membuat pesanan palsu ke toko
      // orang lain sulit dikirim: tidak berpola dan terlalu banyak untuk
      // ditebak satu per satu.
      externalShopId: String(randomInt(10_000_000_000_000, 100_000_000_000_000)),
      shopName,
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

// Seperti API marketplace asli, setiap panggilan atas nama toko dicek
// tokennya. Token yang tidak berlaku lagi berarti toko perlu dihubungkan ulang.
async function authorizedShop(db: Db, marketplace: SimulatedMarketplace, shop: ShopCredentials) {
  const found = await repo.findShopByToken(db, marketplace, shop.externalShopId, shop.accessToken);
  if (!found) {
    throw conflict('Akses ke toko ditolak marketplace. Hubungkan ulang toko ini');
  }
  return found;
}

export async function listItems(
  db: Db,
  marketplace: SimulatedMarketplace,
  shop: ShopCredentials,
): Promise<ExternalItem[]> {
  const found = await authorizedShop(db, marketplace, shop);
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

export async function updateStock(
  db: Db,
  marketplace: SimulatedMarketplace,
  shop: ShopCredentials,
  item: ItemRef,
  quantity: number,
) {
  const found = await authorizedShop(db, marketplace, shop);
  if (!(await repo.setItemStock(db, found.id, item, quantity))) {
    throw notFound('Barang tidak ditemukan di toko marketplace');
  }
}

const randomId = (bytes: number) => randomBytes(bytes).toString('hex');

// Nomor pesanan bergaya marketplace: tanggal (YYMMDD, WIB) lalu 8 karakter
// acak, misalnya 261212A3F09C1B. Tanpa awalan khusus simulator, karena
// nomor ini tampil di Riwayat Stok.
function orderNumber() {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .replaceAll('-', '');
  return `${date}${randomId(4).toUpperCase()}`;
}

// Pembeli tiruan memesan satu barang di toko simulator milik penjual ini.
// Simulator berperan sebagai marketplace: stok tokonya sendiri dikurangi,
// lalu UIST diberi tahu lewat webhook, persis seperti marketplace asli.
export async function placeOrder(
  db: Db,
  deliver: WebhookDelivery,
  ownerUserId: string,
  marketplace: SimulatedMarketplace,
  input: SimulateOrderInput,
) {
  const shop = await repo.findShopByOwner(db, ownerUserId, marketplace);
  if (!shop) {
    throw notFound(`Toko ${MARKETPLACE_LABELS[marketplace]} belum terhubung. Hubungkan dulu`);
  }

  const item = { externalItemId: input.externalItemId, externalVariantId: input.externalVariantId };
  if (!(await repo.decrementItemStock(db, shop.id, item, input.quantity))) {
    // Marketplace asli menolak pesanan yang melebihi stok tokonya. Karena
    // itu stok yang selalu disamakan UIST mencegah oversell.
    if (!(await repo.findItem(db, shop.id, item))) {
      throw notFound('Barang tidak ditemukan di toko marketplace');
    }
    throw conflict('Stok barang ini di marketplace tidak cukup');
  }

  const payload: SimulatorWebhookPayload = {
    shop_id: shop.externalShopId,
    event_id: `evt_${randomId(12)}`,
    event: 'order.created',
    order_sn: orderNumber(),
    items: [
      { item_id: item.externalItemId, model_id: item.externalVariantId, quantity: input.quantity },
    ],
  };
  // Pesanan sudah terjadi di marketplace apa pun balasan UIST, jadi hasil
  // webhook diteruskan apa adanya, termasuk kalau gagal.
  const webhook = await deliver(marketplace, payload);
  return { orderRef: payload.order_sn, webhook };
}
