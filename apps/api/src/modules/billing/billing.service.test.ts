import { randomInt, randomUUID } from 'node:crypto';
import { QUOTA_EXCEEDED } from '@uist/shared';
import { eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdapterResolver } from '../../adapters';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import { SIMULATOR_CATALOG } from '../../adapters/simulator/catalog';
import * as simulator from '../../adapters/simulator/simulator.service';
import { createDb, type Db } from '../../db/client';
import { marketplaceConnections, stockMovements } from '../../db/schema';
import { quotaExceeded } from '../../lib/errors';
import { errorHandler } from '../../middleware/error-handler';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile } from '../auth/auth.service';
import { adjustStock, listAllMovements, listMovements } from '../inventory/inventory.service';
import * as connections from '../marketplace/connections.service';
import * as listings from '../marketplace/listings.service';
import { createProduct } from '../products/products.service';
import * as billing from './billing.service';

describe('hasRoom', () => {
  it('membolehkan satu lagi selama pemakaian di bawah batas', () => {
    expect(billing.hasRoom(9, 10)).toBe(true);
    expect(billing.hasRoom(10, 10)).toBe(false);
    // Setelah downgrade pemakaian bisa melebihi batas.
    expect(billing.hasRoom(11, 10)).toBe(false);
  });

  it('null berarti tak terbatas', () => {
    expect(billing.hasRoom(1_000_000, null)).toBe(true);
  });
});

describe('error kuota', () => {
  it('dibalas 403 dengan kode QUOTA_EXCEEDED', async () => {
    const app = new Hono();
    app.onError(errorHandler);
    app.get('/', () => {
      throw quotaExceeded('Kuota habis');
    });

    const res = await app.request('/');
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'Kuota habis', code: QUOTA_EXCEEDED });
  });
});

// Test kuota dengan simulator dan database Supabase sungguhan. Test di
// blok ini berjalan berurutan dan memakai keadaan dari test sebelumnya.

const WEB_ORIGIN = 'http://localhost:5173';
const shopeeItems = SIMULATOR_CATALOG.shopee;
const tokopediaItems = SIMULATOR_CATALOG.tokopedia;

describe.skipIf(!dbTestEnv)('kuota paket', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  let adapters: AdapterResolver;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let other: TestUser;
  let shopeeId: string;
  let tokopediaId: string;
  // Produk milik owner, urut sesuai barang Shopee yang ditautkan.
  const productIds: string[] = [];

  beforeAll(async () => {
    if (!dbTestEnv) return;
    users = createTestUsers(dbTestEnv);
    await users.removeLeftovers();

    ({ db, close: closeDb } = createDb(dbTestEnv.DATABASE_URL));
    adapters = createAdapterResolver({ db, webOrigin: WEB_ORIGIN });
    owner = await users.create();
    other = await users.create();
    for (const user of [owner, other]) {
      await ensureProfile(db, user.id, 'Pengguna Uji');
    }

    shopeeId = (await connect(owner, 'shopee')).id;
    tokopediaId = (await connect(owner, 'tokopedia')).id;
    for (let i = 0; i < 13; i++) {
      productIds.push((await newProduct(owner.id)).id);
    }
  });

  afterAll(async () => {
    for (const user of [owner, other]) {
      if (user) await users.remove(user);
    }
    await closeDb?.();
  });

  async function connect(user: TestUser, marketplace: 'shopee' | 'tokopedia') {
    await connections.getAuthUrl(db, adapters, user.id, marketplace);
    const code = await issueCode(user, marketplace);
    return connections.connectWithCode(db, adapters, user.id, marketplace, code);
  }

  async function issueCode(user: TestUser, marketplace: 'shopee' | 'tokopedia') {
    const { redirectUrl } = await simulator.authorize(db, WEB_ORIGIN, user.id, marketplace);
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Alamat callback tidak membawa kode');
    return code;
  }

  const newProduct = (userId: string) =>
    createProduct(db, userId, {
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      name: 'Produk uji',
      categoryId: null,
      lowStockThreshold: 0,
      initialStock: 0,
    });

  // Menautkan produk ke-`index` owner ke barang Shopee ke-`itemIndex`.
  const linkShopee = (productIndex: number, itemIndex = productIndex) => {
    const item = shopeeItems[itemIndex];
    const productId = productIds[productIndex];
    if (!item || !productId) throw new Error('Indeks barang atau produk di luar katalog');
    return listings.linkListing(db, adapters, owner.id, productId, {
      connectionId: shopeeId,
      externalItemId: item.externalItemId,
      externalVariantId: item.externalVariantId,
    });
  };

  const quotaError = { status: 403, code: QUOTA_EXCEEDED };

  it('paket Gratis menolak produk tertaut ke-11', async () => {
    for (let i = 0; i < 10; i++) await linkShopee(i);

    await expect(linkShopee(10)).rejects.toMatchObject(quotaError);
    const summary = await billing.getSummary(db, owner.id);
    expect(summary.plan.code).toBe('free');
    expect(summary.usage).toEqual({ linkedProducts: 10, connections: 2 });
  });

  it('produk yang sudah tertaut tetap boleh ditautkan ke toko kedua saat kuota penuh', async () => {
    const item = tokopediaItems[0];
    const productId = productIds[0];
    if (!item || !productId) throw new Error('Katalog Tokopedia kosong');

    const listing = await listings.linkListing(db, adapters, owner.id, productId, {
      connectionId: tokopediaId,
      externalItemId: item.externalItemId,
      externalVariantId: item.externalVariantId,
    });
    expect(listing.syncStatus).toBe('synced');
    expect((await billing.getSummary(db, owner.id)).usage.linkedProducts).toBe(10);
  });

  it('upgrade ke Starter membolehkan produk ke-11', async () => {
    const summary = await billing.changePlan(db, owner.id, { planCode: 'starter' });
    expect(summary.plan.maxLinkedProducts).toBe(50);

    await linkShopee(10);
    expect((await billing.getSummary(db, owner.id)).usage.linkedProducts).toBe(11);
  });

  it('setelah downgrade, produk lama tetap disinkronkan dan tautan baru ditolak', async () => {
    await billing.changePlan(db, owner.id, { planCode: 'free' });
    const productId = productIds[10];
    if (!productId) throw new Error('Produk tidak ada');

    await adjustStock(db, adapters, owner.id, productId, { type: 'in', quantity: 5 });
    const [listing] = await listings.listProductListings(db, owner.id, productId);
    expect(listing).toMatchObject({ syncStatus: 'synced', lastPushedStock: 5 });

    await expect(linkShopee(11)).rejects.toMatchObject(quotaError);
    expect((await billing.getSummary(db, owner.id)).usage.linkedProducts).toBe(11);
  });

  it('dua tautan bersamaan saat kuota tinggal satu hanya meloloskan satu', async () => {
    // Lepas dua produk supaya pemakaian 9 dari 10.
    for (const productId of [productIds[9], productIds[10]]) {
      if (!productId) throw new Error('Produk tidak ada');
      const [listing] = await listings.listProductListings(db, owner.id, productId);
      if (!listing) throw new Error('Listing tidak ada');
      await listings.unlinkListing(db, owner.id, listing.id);
    }
    expect((await billing.getSummary(db, owner.id)).usage.linkedProducts).toBe(9);

    const results = await Promise.allSettled([linkShopee(11, 9), linkShopee(12, 10)]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.reason).toMatchObject(quotaError);
    expect((await billing.getSummary(db, owner.id)).usage.linkedProducts).toBe(10);
  });

  it('riwayat stok paket Gratis menyembunyikan data lebih dari 7 hari tanpa menghapusnya', async () => {
    const productId = productIds[1];
    if (!productId) throw new Error('Produk tidak ada');
    const old = await adjustStock(db, adapters, owner.id, productId, { type: 'in', quantity: 3 });
    const recent = await adjustStock(db, adapters, owner.id, productId, {
      type: 'in',
      quantity: 2,
    });
    await db
      .update(stockMovements)
      .set({ createdAt: sql`now() - interval '8 days'` })
      .where(eq(stockMovements.id, old.id));

    const visibleOnFree = (await listMovements(db, owner.id, productId)).map((m) => m.id);
    expect(visibleOnFree).toEqual([recent.id]);
    // Riwayat Stok semua produk memakai batas yang sama.
    const allOnFree = (await listAllMovements(db, owner.id, { productId })).map((m) => m.id);
    expect(allOnFree).toEqual([recent.id]);

    await billing.changePlan(db, owner.id, { planCode: 'basic' });
    const visibleOnBasic = (await listMovements(db, owner.id, productId)).map((m) => m.id);
    expect(visibleOnBasic).toEqual([recent.id, old.id]);
    const allOnBasic = (await listAllMovements(db, owner.id, { productId })).map((m) => m.id);
    expect(allOnBasic).toEqual([recent.id, old.id]);

    await billing.changePlan(db, owner.id, { planCode: 'free' });
  });

  it('paket Gratis menolak toko ketiga, dan upgrade ke Basic membolehkannya', async () => {
    // Simulator hanya punya Shopee dan Tokopedia, jadi dua koneksi lain
    // disisipkan langsung untuk mencapai batas 2 toko.
    await db.insert(marketplaceConnections).values(
      (['tiktok', 'lazada'] as const).map((marketplace) => ({
        userId: other.id,
        marketplace,
        shopName: `Toko uji ${marketplace}`,
        externalShopId: `uji-${randomInt(1e9, 1e10)}`,
        accessToken: 'token-uji',
      })),
    );

    await expect(connections.getAuthUrl(db, adapters, other.id, 'shopee')).rejects.toMatchObject(
      quotaError,
    );
    // Kode yang sudah terbit sebelumnya juga ditolak saat ditukar.
    const code = await issueCode(other, 'shopee');
    await expect(
      connections.connectWithCode(db, adapters, other.id, 'shopee', code),
    ).rejects.toMatchObject(quotaError);

    await billing.changePlan(db, other.id, { planCode: 'basic' });
    const connection = await connections.connectWithCode(db, adapters, other.id, 'shopee', code);
    expect(connection.marketplace).toBe('shopee');
    expect((await billing.getSummary(db, other.id)).usage.connections).toBe(3);
  });
});
