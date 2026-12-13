import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdapterResolver } from '../../adapters';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import { SIMULATOR_CATALOG } from '../../adapters/simulator/catalog';
import * as simulator from '../../adapters/simulator/simulator.service';
import { createDb, type Db } from '../../db/client';
import { listings, stockMovements } from '../../db/schema';
import { addDays, wibDate, wibTime } from '../../lib/wib';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile } from '../auth/auth.service';
import { adjustStock, applyStockChange } from '../inventory/inventory.service';
import * as connections from '../marketplace/connections.service';
import * as linkService from '../marketplace/listings.service';
import { createProduct } from '../products/products.service';
import { getDashboard, RECENT_MOVEMENTS_LIMIT } from './dashboard.service';

const WEB_ORIGIN = 'http://localhost:5173';

// Ringkasan Dasbor dengan database Supabase sungguhan: hitungan produk,
// listing gagal, dan aktivitas terbaru yang wajib mengikuti batas
// history_days paket serta hanya berisi data milik sendiri.
describe.skipIf(!dbTestEnv)('ringkasan dasbor', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  let adapters: AdapterResolver;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let stranger: TestUser;

  const newProduct = (userId: string, initialStock: number, lowStockThreshold: number) =>
    createProduct(db, userId, {
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      name: 'Produk uji',
      categoryId: null,
      lowStockThreshold,
      initialStock,
    });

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
    }
  });

  afterAll(async () => {
    for (const user of [owner, stranger]) {
      if (user) await users.remove(user);
    }
    await closeDb?.();
  });

  it('menghitung produk, stok menipis, dan listing gagal milik sendiri saja', async () => {
    // Menipis: 2 <= 5 dan 0 <= 0. Aman: 10 > 3.
    const low = await newProduct(owner.id, 2, 5);
    await newProduct(owner.id, 0, 0);
    await newProduct(owner.id, 10, 3);
    // Produk orang lain yang menipis tidak boleh ikut terhitung.
    await newProduct(stranger.id, 0, 5);

    const { redirectUrl } = await simulator.authorize(db, WEB_ORIGIN, owner.id, 'shopee');
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Alamat callback tidak membawa kode');
    const shop = await connections.connectWithCode(db, adapters, owner.id, 'shopee', code);
    const item = SIMULATOR_CATALOG.shopee[0];
    if (!item) throw new Error('Katalog Shopee kosong');
    const listing = await linkService.linkListing(db, adapters, owner.id, low.id, {
      connectionId: shop.id,
      externalItemId: item.externalItemId,
      externalVariantId: item.externalVariantId,
    });

    // Simulator tidak pernah gagal, jadi status gagal disetel langsung.
    await db
      .update(listings)
      .set({ syncStatus: 'failed', lastError: 'Gagal menghubungi marketplace' })
      .where(eq(listings.id, listing.id));

    const summary = await getDashboard(db, owner.id);
    expect(summary.totalProducts).toBe(3);
    expect(summary.lowStockCount).toBe(2);
    expect(summary.failedListings).toHaveLength(1);
    expect(summary.failedListings[0]).toMatchObject({
      id: listing.id,
      productId: low.id,
      marketplace: 'shopee',
      lastError: 'Gagal menghubungi marketplace',
    });
    expect(summary.recentMovements.every((m) => m.productName === 'Produk uji')).toBe(true);

    const strangerSummary = await getDashboard(db, stranger.id);
    expect(strangerSummary.totalProducts).toBe(1);
    expect(strangerSummary.failedListings).toEqual([]);
  });

  it('aktivitas terbaru mengikuti batas riwayat paket dan dibatasi jumlahnya', async () => {
    const product = await newProduct(owner.id, 0, 0);
    const old = await adjustStock(db, adapters, owner.id, product.id, { type: 'in', quantity: 1 });
    await db
      .update(stockMovements)
      .set({ createdAt: sql`now() - interval '8 days'` })
      .where(eq(stockMovements.id, old.id));

    // Paket Gratis menyimpan riwayat 7 hari, jadi baris 8 hari lalu hilang.
    const summary = await getDashboard(db, owner.id);
    expect(summary.recentMovements.map((m) => m.id)).not.toContain(old.id);

    for (let i = 0; i < RECENT_MOVEMENTS_LIMIT; i++) {
      await adjustStock(db, adapters, owner.id, product.id, { type: 'in', quantity: 1 });
    }
    const full = await getDashboard(db, owner.id);
    expect(full.recentMovements).toHaveLength(RECENT_MOVEMENTS_LIMIT);
    expect(full.recentMovements.every((m) => m.productId === product.id)).toBe(true);
  });

  it('meringkas penjualan per hari, termasuk pesanan bertanggal mundur', async () => {
    const product = await newProduct(stranger.id, 20, 0);
    const { redirectUrl } = await simulator.authorize(db, WEB_ORIGIN, stranger.id, 'shopee');
    const code = new URL(redirectUrl).searchParams.get('code');
    if (!code) throw new Error('Alamat callback tidak membawa kode');
    const shop = await connections.connectWithCode(db, adapters, stranger.id, 'shopee', code);

    const yesterday = wibTime(addDays(wibDate(new Date()), -1), 12, 0);
    const order = (delta: number, reference: string, occurredAt?: Date) =>
      db.transaction((tx) =>
        applyStockChange(tx, {
          userId: stranger.id,
          productId: product.id,
          delta,
          reason: 'marketplace_order',
          connectionId: shop.id,
          reference,
          occurredAt,
        }),
      );
    const backdated = await order(-3, 'KEMARIN', yesterday);
    await order(-1, 'HARI-INI');

    expect(backdated.createdAt).toEqual(yesterday);
    const summary = await getDashboard(db, stranger.id);
    expect(summary.ordersToday).toBe(1);
    expect(summary.ordersYesterday).toBe(1);
    expect(summary.unitsSold).toBe(4);
    expect(summary.salesByDay.slice(-2).map((d) => d.units.shopee)).toEqual([3, 1]);
    expect(summary.topProducts[0]).toMatchObject({ productId: product.id, units: 4 });
    expect(summary.shops).toHaveLength(1);
    expect(summary.shops[0]?.lastOrderAt).not.toBeNull();
  });
});
