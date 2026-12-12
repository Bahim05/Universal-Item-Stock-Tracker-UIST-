import { and, desc, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdapterResolver } from '../../adapters';
import type { AdapterResolver, ItemRef } from '../../adapters/marketplace.adapter';
import { SIMULATOR_CATALOG, type SimulatedMarketplace } from '../../adapters/simulator/catalog';
import * as simulator from '../../adapters/simulator/simulator.service';
import type { SimulatorWebhookPayload, WebhookDelivery } from '../../adapters/simulator/webhook';
import { createApp } from '../../app';
import { createDb, type Db } from '../../db/client';
import {
  inboundEvents,
  products,
  simItems,
  simShops,
  stockMovements,
  syncLogs,
} from '../../db/schema';
import { AppError } from '../../lib/errors';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile, getProfile } from '../auth/auth.service';
import { adjustStock } from '../inventory/inventory.service';
import * as connections from '../marketplace/connections.service';
import * as listings from '../marketplace/listings.service';
import { createProduct } from '../products/products.service';
import { retryListing } from './push.service';
import { receiveWebhook } from './webhook.service';

// Test alur sinkronisasi dengan simulator dan database Supabase sungguhan:
// webhook pesanan, idempotency, pembatalan, push ke toko lain, dan tombol
// coba lagi. Test berjalan berurutan dan meneruskan stok dari test
// sebelumnya; angka stok yang diharapkan ditulis di setiap test.

const WEB_ORIGIN = 'http://localhost:5173';
const SKU = 'KOPI-ROB-250';

// Barang dengan SKU tertentu di katalog simulator.
function catalogItem(marketplace: SimulatedMarketplace, sku: string): ItemRef {
  const item = SIMULATOR_CATALOG[marketplace].find((i) => i.sku === sku);
  if (!item) throw new Error(`SKU ${sku} tidak ada di katalog ${marketplace}`);
  return { externalItemId: item.externalItemId, externalVariantId: item.externalVariantId };
}

describe.skipIf(!dbTestEnv)('sinkronisasi stok', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  let adapters: AdapterResolver;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let stranger: TestUser;
  let shopee: { id: string; externalShopId: string };
  let tokopedia: { id: string; externalShopId: string };
  let productId: string;

  async function connect(user: TestUser, marketplace: SimulatedMarketplace) {
    const { redirectUrl } = await simulator.authorize(db, WEB_ORIGIN, user.id, marketplace);
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Alamat callback tidak membawa kode');
    return connections.connectWithCode(db, adapters, user.id, marketplace, code);
  }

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
    shopee = await connect(owner, 'shopee');
    tokopedia = await connect(owner, 'tokopedia');
  });

  afterAll(async () => {
    for (const user of [owner, stranger]) {
      if (user) await users.remove(user);
    }
    await closeDb?.();
  });

  const newProduct = (userId: string, initialStock: number) =>
    createProduct(db, userId, {
      sku: SKU,
      name: 'Kopi Robusta',
      categoryId: null,
      lowStockThreshold: 0,
      initialStock,
    });

  async function readStock(id = productId) {
    const [row] = await db
      .select({ stock: products.stockOnHand })
      .from(products)
      .where(eq(products.id, id));
    return row?.stock;
  }

  // Stok barang di toko simulator, dibaca langsung dari tabel sim_items.
  async function simStock(userId: string, marketplace: SimulatedMarketplace, item: ItemRef) {
    const [row] = await db
      .select({ stock: simItems.stock })
      .from(simItems)
      .innerJoin(simShops, eq(simShops.id, simItems.shopId))
      .where(
        and(
          eq(simShops.ownerUserId, userId),
          eq(simShops.marketplace, marketplace),
          eq(simItems.externalItemId, item.externalItemId),
          sql`${simItems.externalVariantId} is not distinct from ${item.externalVariantId}`,
        ),
      );
    return row?.stock;
  }

  async function listingIn(connectionId: string, userId = owner.id, id = productId) {
    const rows = await listings.listProductListings(db, userId, id);
    const found = rows.find((l) => l.connectionId === connectionId);
    if (!found) throw new Error('Listing tidak ditemukan');
    return found;
  }

  async function latestLog(listingId: string) {
    const [row] = await db
      .select()
      .from(syncLogs)
      .where(eq(syncLogs.listingId, listingId))
      .orderBy(desc(syncLogs.createdAt))
      .limit(1);
    return row;
  }

  type OrderItem = { item: ItemRef; quantity: number };

  function payload(
    externalShopId: string,
    eventId: string,
    orderSn: string,
    items: OrderItem[],
    event: SimulatorWebhookPayload['event'] = 'order.created',
  ): SimulatorWebhookPayload {
    return {
      shop_id: externalShopId,
      event_id: eventId,
      event,
      order_sn: orderSn,
      items: items.map(({ item, quantity }) => ({
        item_id: item.externalItemId,
        model_id: item.externalVariantId,
        quantity,
      })),
    };
  }

  const shopeeRob = catalogItem('shopee', SKU);
  const tokopediaRob = catalogItem('tokopedia', SKU);

  const shopeeOrder = (eventId: string, orderSn: string, quantity: number) =>
    receiveWebhook(
      db,
      adapters,
      'shopee',
      payload(shopee.externalShopId, eventId, orderSn, [{ item: shopeeRob, quantity }]),
    );

  const shopeeCancel = (eventId: string, orderSn: string, quantity: number) =>
    receiveWebhook(
      db,
      adapters,
      'shopee',
      payload(
        shopee.externalShopId,
        eventId,
        orderSn,
        [{ item: shopeeRob, quantity }],
        'order.cancelled',
      ),
    );

  it('menautkan listing langsung mengganti stok di marketplace dengan stok UIST', async () => {
    const product = await newProduct(owner.id, 10);
    productId = product.id;

    for (const [connection, item] of [
      [shopee, shopeeRob],
      [tokopedia, tokopediaRob],
    ] as const) {
      const listing = await listings.linkListing(db, adapters, owner.id, productId, {
        connectionId: connection.id,
        ...item,
      });
      expect(listing).toMatchObject({ syncStatus: 'synced', lastPushedStock: 10 });
      expect(await latestLog(listing.id)).toMatchObject({
        status: 'success',
        targetStock: 10,
        attempts: 1,
      });
    }
    expect(await simStock(owner.id, 'shopee', shopeeRob)).toBe(10);
    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(10);
  });

  it('pesanan masuk mengurangi stok induk lalu mendorongnya ke toko lain saja', async () => {
    const result = await shopeeOrder('evt-1', 'SO-1', 3);

    expect(result).toEqual({ status: 'processed', changedProducts: 1, unlinkedItems: 0 });
    expect(await readStock()).toBe(7);

    const [movement] = await db
      .select()
      .from(stockMovements)
      .where(eq(stockMovements.productId, productId))
      .orderBy(desc(stockMovements.createdAt))
      .limit(1);
    expect(movement).toMatchObject({
      delta: -3,
      reason: 'marketplace_order',
      reference: 'SO-1',
      connectionId: shopee.id,
      createdBy: null,
      balanceAfter: 7,
    });

    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(7);
    expect(await listingIn(tokopedia.id)).toMatchObject({
      syncStatus: 'synced',
      lastPushedStock: 7,
    });
    // Toko asal tidak didorong: marketplace itu sudah mengurangi stoknya sendiri.
    expect((await listingIn(shopee.id)).lastPushedStock).toBe(10);
  });

  it('event yang sama tidak mengurangi stok dua kali, juga kalau datang bersamaan', async () => {
    expect(await shopeeOrder('evt-1', 'SO-1', 3)).toEqual({ status: 'duplicate' });
    expect(await readStock()).toBe(7);

    const results = await Promise.all([
      shopeeOrder('evt-2', 'SO-2', 2),
      shopeeOrder('evt-2', 'SO-2', 2),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(['duplicate', 'processed']);
    expect(await readStock()).toBe(5);

    const events = await db
      .select()
      .from(inboundEvents)
      .where(
        and(eq(inboundEvents.connectionId, shopee.id), eq(inboundEvents.externalEventId, 'evt-2')),
      );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ status: 'processed', eventType: 'order_created' });
  });

  it('pesanan melebihi stok membuat stok induk negatif, tetapi yang didorong 0', async () => {
    await shopeeOrder('evt-3', 'SO-3', 8);

    expect(await readStock()).toBe(-3);
    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(0);
    expect((await listingIn(tokopedia.id)).lastPushedStock).toBe(0);
  });

  it('pembatalan hanya mengembalikan stok yang pernah dikurangi pesanan itu', async () => {
    expect(await shopeeCancel('evt-4', 'SO-3', 8)).toMatchObject({ changedProducts: 1 });
    expect(await readStock()).toBe(5);
    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(5);

    // Pembatalan kedua untuk pesanan yang sama, dengan event berbeda.
    expect(await shopeeCancel('evt-5', 'SO-3', 8)).toMatchObject({ changedProducts: 0 });
    // Pesanan yang tidak pernah tercatat.
    expect(await shopeeCancel('evt-6', 'SO-TIDAK-ADA', 4)).toMatchObject({ changedProducts: 0 });
    expect(await readStock()).toBe(5);

    // SO-2 hanya mengurangi 2, jadi yang dikembalikan paling banyak 2.
    await shopeeCancel('evt-7', 'SO-2', 5);
    expect(await readStock()).toBe(7);
  });

  it('barang yang belum ditautkan dilewati', async () => {
    const result = await receiveWebhook(
      db,
      adapters,
      'shopee',
      payload(shopee.externalShopId, 'evt-8', 'SO-8', [
        { item: shopeeRob, quantity: 1 },
        { item: catalogItem('shopee', 'KOPI-ARB-250'), quantity: 2 },
      ]),
    );

    expect(result).toEqual({ status: 'processed', changedProducts: 1, unlinkedItems: 1 });
    expect(await readStock()).toBe(6);
  });

  it('endpoint webhook terbuka tanpa login dan menolak toko atau payload yang salah', async () => {
    const app = createApp({
      webOrigin: WEB_ORIGIN,
      db,
      auth: { issuer: 'https://contoh.supabase.co/auth/v1', getKeys: async () => [] },
    });
    const post = (path: string, body: string) =>
      app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

    const valid = payload(shopee.externalShopId, 'evt-9', 'SO-9', [
      { item: shopeeRob, quantity: 1 },
    ]);
    const ok = await post('/webhooks/shopee', JSON.stringify(valid));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ status: 'processed' });
    expect(await readStock()).toBe(5);

    const unknownShop = { ...valid, shop_id: '1' };
    expect((await post('/webhooks/shopee', JSON.stringify(unknownShop))).status).toBe(404);
    expect((await post('/webhooks/shopee', JSON.stringify({ shop_id: 'x' }))).status).toBe(400);
    expect((await post('/webhooks/shopee', 'bukan json')).status).toBe(400);
    expect((await post('/webhooks/tiktok', JSON.stringify(valid))).status).toBe(400);
    expect(await readStock()).toBe(5);
  });

  it('webhook ke toko pengguna lain hanya mengubah data pengguna itu', async () => {
    const strangerShopee = await connect(stranger, 'shopee');
    const strangerProduct = await newProduct(stranger.id, 10);
    await listings.linkListing(db, adapters, stranger.id, strangerProduct.id, {
      connectionId: strangerShopee.id,
      ...shopeeRob,
    });

    // ID event sama dengan pesanan pemilik: idempotency berlaku per toko.
    const result = await receiveWebhook(
      db,
      adapters,
      'shopee',
      payload(strangerShopee.externalShopId, 'evt-1', 'SO-1', [{ item: shopeeRob, quantity: 4 }]),
    );

    expect(result).toMatchObject({ status: 'processed', changedProducts: 1 });
    expect(await readStock(strangerProduct.id)).toBe(6);
    expect(await readStock()).toBe(5);
  });

  it('stok manual didorong ke semua listing, dan listing yang gagal bisa dicoba lagi', async () => {
    // Adapter Tokopedia yang bisa dibuat gagal, untuk meniru gangguan marketplace.
    let tokopediaDown = true;
    const flaky: AdapterResolver = (marketplace) => {
      const adapter = adapters(marketplace);
      if (marketplace !== 'tokopedia') return adapter;
      return {
        ...adapter,
        updateStock: async (shop, item, quantity) => {
          if (tokopediaDown) throw new AppError(409, 'Marketplace sedang gangguan');
          return adapter.updateStock(shop, item, quantity);
        },
      };
    };

    await adjustStock(db, flaky, owner.id, productId, { type: 'in', quantity: 10 });
    expect(await readStock()).toBe(15);
    expect(await listingIn(shopee.id)).toMatchObject({ syncStatus: 'synced', lastPushedStock: 15 });
    expect(await simStock(owner.id, 'shopee', shopeeRob)).toBe(15);

    const failed = await listingIn(tokopedia.id);
    expect(failed).toMatchObject({
      syncStatus: 'failed',
      lastError: 'Marketplace sedang gangguan',
      // Angka terakhir yang benar-benar sampai di marketplace.
      lastPushedStock: 5,
    });
    const failedLog = await latestLog(failed.id);
    expect(failedLog).toMatchObject({ status: 'failed', attempts: 1, targetStock: 15 });

    // Coba lagi saat marketplace masih gangguan: log yang sama, attempts bertambah.
    expect(await retryListing(db, flaky, owner.id, failed.id)).toMatchObject({
      syncStatus: 'failed',
    });
    expect(await latestLog(failed.id)).toMatchObject({ id: failedLog?.id, attempts: 2 });

    tokopediaDown = false;
    expect(await retryListing(db, flaky, owner.id, failed.id)).toMatchObject({
      syncStatus: 'synced',
      lastPushedStock: 15,
      lastError: null,
    });
    expect(await latestLog(failed.id)).toMatchObject({
      id: failedLog?.id,
      status: 'success',
      attempts: 3,
      error: null,
    });
    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(15);

    await expect(retryListing(db, flaky, owner.id, failed.id)).rejects.toMatchObject({
      status: 409,
    });
    await expect(retryListing(db, adapters, stranger.id, failed.id)).rejects.toMatchObject({
      status: 404,
    });
  });

  it('simulasi pesanan mengurangi stok toko asal lalu mengirim webhook ke UIST', async () => {
    let delivered = 0;
    const deliver: WebhookDelivery = async (marketplace, body) => {
      delivered++;
      return { status: 200, body: await receiveWebhook(db, adapters, marketplace, body) };
    };

    const order = await simulator.placeOrder(db, deliver, owner.id, 'shopee', {
      ...shopeeRob,
      quantity: 2,
    });

    expect(order.orderRef).toMatch(/^\d{6}[0-9A-F]{8}$/);
    expect(order.webhook).toMatchObject({ status: 200, body: { status: 'processed' } });
    expect(await simStock(owner.id, 'shopee', shopeeRob)).toBe(13);
    expect(await readStock()).toBe(13);
    expect(await simStock(owner.id, 'tokopedia', tokopediaRob)).toBe(13);

    // Marketplace menolak pesanan yang melebihi stok tokonya, jadi tidak ada webhook.
    await expect(
      simulator.placeOrder(db, deliver, owner.id, 'shopee', { ...shopeeRob, quantity: 14 }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      simulator.placeOrder(db, deliver, owner.id, 'shopee', {
        externalItemId: 'tidak-ada',
        externalVariantId: null,
        quantity: 1,
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(delivered).toBe(1);
    expect(await readStock()).toBe(13);
  });
});
