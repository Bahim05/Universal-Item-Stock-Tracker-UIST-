import { randomUUID } from 'node:crypto';
import type { Marketplace } from '@uist/shared';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdapterResolver } from '../../adapters';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import { SIMULATOR_CATALOG } from '../../adapters/simulator/catalog';
import * as simulator from '../../adapters/simulator/simulator.service';
import { createDb, type Db } from '../../db/client';
import { simShops } from '../../db/schema';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile, getProfile } from '../auth/auth.service';
import { createProduct } from '../products/products.service';
import * as connections from './connections.service';
import * as listings from './listings.service';

// Test alur hubungkan toko dan penautan listing dengan simulator dan
// database Supabase sungguhan. Test di file ini berjalan berurutan dan
// sebagian memakai toko yang dihubungkan test sebelumnya.

const WEB_ORIGIN = 'http://localhost:5173';

describe.skipIf(!dbTestEnv)('marketplace dengan simulator', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  let adapters: AdapterResolver;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let stranger: TestUser;

  beforeAll(async () => {
    if (!dbTestEnv) return;
    users = createTestUsers(dbTestEnv);
    await users.removeLeftovers();

    ({ db, close: closeDb } = createDb(dbTestEnv.DATABASE_URL));
    adapters = createAdapterResolver({ db, webOrigin: WEB_ORIGIN });
    owner = await users.create();
    stranger = await users.create();
    for (const user of [owner, stranger]) {
      await ensureProfile(db, user.id, 'Pengguna Uji');
      await getProfile(db, user.id);
    }
  });

  afterAll(async () => {
    for (const user of [owner, stranger]) {
      if (user) await users.remove(user);
    }
    await closeDb?.();
  });

  // Meniru penjual menekan "Izinkan" di halaman izin simulator, lalu
  // mengambil kode dari alamat callback.
  async function issueCode(user: TestUser, marketplace: 'shopee' | 'tokopedia') {
    const { redirectUrl } = await simulator.authorize(db, WEB_ORIGIN, user.id, marketplace);
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Alamat callback tidak membawa kode');
    return code;
  }

  async function connect(user: TestUser, marketplace: 'shopee' | 'tokopedia') {
    await connections.getAuthUrl(db, adapters, user.id, marketplace);
    const code = await issueCode(user, marketplace);
    return connections.connectWithCode(db, adapters, user.id, marketplace, code);
  }

  const newProduct = (userId: string, sku = `SKU-${randomUUID().slice(0, 8)}`) =>
    createProduct(db, userId, {
      sku,
      name: 'Produk uji',
      categoryId: null,
      lowStockThreshold: 0,
      initialStock: 0,
    });

  let shopeeId: string;

  it('menghubungkan toko lewat kode izin, dan isi toko disalin dari katalog', async () => {
    const connection = await connect(owner, 'shopee');
    shopeeId = connection.id;

    expect(connection).toMatchObject({ marketplace: 'shopee', status: 'connected' });
    expect(connection).not.toHaveProperty('accessToken');
    const list = await connections.listConnections(db, owner.id);
    expect(list.map((c) => c.marketplace)).toEqual(['shopee']);
    expect(list[0]).not.toHaveProperty('accessToken');

    const items = await listings.listShopItems(db, adapters, owner.id, shopeeId);
    expect(items).toHaveLength(SIMULATOR_CATALOG.shopee.length);
  });

  it('kode izin hanya bisa ditukar sekali', async () => {
    const code = await issueCode(owner, 'tokopedia');

    await simulator.exchangeCode(db, 'tokopedia', code);
    await expect(simulator.exchangeCode(db, 'tokopedia', code)).rejects.toMatchObject({
      status: 400,
    });
  });

  it('kode izin yang kedaluwarsa ditolak', async () => {
    const code = await issueCode(owner, 'tokopedia');
    await db
      .update(simShops)
      .set({ authCodeExpiresAt: sql`now() - interval '1 second'` })
      .where(eq(simShops.authCode, code));

    await expect(simulator.exchangeCode(db, 'tokopedia', code)).rejects.toMatchObject({
      status: 400,
    });
  });

  it('toko kedua di marketplace yang sama ditolak tanpa merusak koneksi lama', async () => {
    await expect(connections.getAuthUrl(db, adapters, owner.id, 'shopee')).rejects.toMatchObject({
      status: 409,
    });
    const code = await issueCode(owner, 'shopee');
    await expect(
      connections.connectWithCode(db, adapters, owner.id, 'shopee', code),
    ).rejects.toMatchObject({ status: 409 });

    // Kode tidak sempat ditukar, jadi token koneksi lama tetap berlaku.
    const items = await listings.listShopItems(db, adapters, owner.id, shopeeId);
    expect(items.length).toBeGreaterThan(0);
  });

  it('marketplace tanpa simulator ditolak', async () => {
    const marketplace: Marketplace = 'tiktok';
    await expect(connections.getAuthUrl(db, adapters, owner.id, marketplace)).rejects.toMatchObject(
      { status: 400 },
    );
  });

  it('menyarankan produk dengan SKU yang sama persis', async () => {
    const product = await newProduct(owner.id, 'KOPI-ROB-250');

    const items = await listings.listShopItems(db, adapters, owner.id, shopeeId);
    const bySku = (sku: string) => items.find((i) => i.sku === sku);
    expect(bySku('KOPI-ROB-250')?.suggestedProductId).toBe(product.id);
    expect(bySku('KOPI-ARB-250')?.suggestedProductId).toBeNull();
  });

  let linkedProductId: string;
  let listingId: string;

  it('menautkan listing, lalu menolak tautan ganda', async () => {
    const product = await newProduct(owner.id);
    const other = await newProduct(owner.id);
    linkedProductId = product.id;
    const kaosM = { externalItemId: '22014530874', externalVariantId: '180331202' };

    const listing = await listings.linkListing(db, adapters, owner.id, product.id, {
      connectionId: shopeeId,
      ...kaosM,
    });
    listingId = listing.id;
    // Stok UIST (0) langsung didorong ke barang yang baru ditautkan.
    expect(listing).toMatchObject({
      syncStatus: 'synced',
      lastPushedStock: 0,
      productId: product.id,
    });

    const items = await listings.listShopItems(db, adapters, owner.id, shopeeId);
    const linked = items.find(
      (i) =>
        i.externalItemId === kaosM.externalItemId &&
        i.externalVariantId === kaosM.externalVariantId,
    );
    expect(linked?.linkedProductId).toBe(product.id);

    // Barang yang sama ke produk lain.
    await expect(
      listings.linkListing(db, adapters, owner.id, other.id, { connectionId: shopeeId, ...kaosM }),
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('sudah tertaut') });

    // Produk yang sama ke barang lain di toko yang sama.
    await expect(
      listings.linkListing(db, adapters, owner.id, product.id, {
        connectionId: shopeeId,
        externalItemId: '22014530871',
        externalVariantId: null,
      }),
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('sudah punya listing'),
    });

    // Barang tanpa varian tidak cocok kalau ID varian diisi, dan sebaliknya.
    await expect(
      listings.linkListing(db, adapters, owner.id, other.id, {
        connectionId: shopeeId,
        externalItemId: '22014530874',
        externalVariantId: null,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const productListings = await listings.listProductListings(db, owner.id, product.id);
    expect(productListings).toHaveLength(1);
    expect(productListings[0]).toMatchObject({ marketplace: 'shopee', id: listing.id });
  });

  it('pengguna lain tidak bisa memakai toko, produk, atau listing milik orang lain', async () => {
    const strangerProduct = await newProduct(stranger.id);
    const ownerProduct = await newProduct(owner.id);
    const item = { externalItemId: '22014530872', externalVariantId: null };

    await expect(listings.listShopItems(db, adapters, stranger.id, shopeeId)).rejects.toMatchObject(
      { status: 404 },
    );
    await expect(
      listings.linkListing(db, adapters, stranger.id, strangerProduct.id, {
        connectionId: shopeeId,
        ...item,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      listings.linkListing(db, adapters, stranger.id, ownerProduct.id, {
        connectionId: shopeeId,
        ...item,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(listings.unlinkListing(db, stranger.id, listingId)).rejects.toMatchObject({
      status: 404,
    });
    await expect(connections.disconnect(db, stranger.id, shopeeId)).rejects.toMatchObject({
      status: 404,
    });
  });

  it('memutus toko menghapus listingnya, dan toko simulator dipakai lagi saat terhubung ulang', async () => {
    const before = (await connections.listConnections(db, owner.id))[0];

    await connections.disconnect(db, owner.id, shopeeId);
    expect(await listings.listProductListings(db, owner.id, linkedProductId)).toEqual([]);

    const again = await connect(owner, 'shopee');
    expect(again.externalShopId).toBe(before?.externalShopId);
  });
});
