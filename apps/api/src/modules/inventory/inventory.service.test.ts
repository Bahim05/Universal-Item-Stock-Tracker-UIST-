import { randomUUID } from 'node:crypto';
import { asc, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAdapterResolver } from '../../adapters';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import { createDb, type Db } from '../../db/client';
import { products, stockMovements } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile, getProfile } from '../auth/auth.service';
import { createProduct } from '../products/products.service';
import { adjustStock, applyStockChange, listAllMovements } from './inventory.service';

// Test ini memakai database Supabase sungguhan, karena yang dibuktikan
// adalah perilaku transaksi dan penguncian baris di PostgreSQL. Data dibuat
// atas nama pengguna uji sementara (test+<acak>@uist.test) yang dihapus di
// akhir; akun demo tidak pernah dibaca atau diubah.

describe.skipIf(!dbTestEnv)('inventory dengan database Supabase', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  // Produk di test ini tidak punya listing, jadi push setelah stok manual
  // tidak memanggil marketplace mana pun.
  let adapters: AdapterResolver;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let stranger: TestUser;

  beforeAll(async () => {
    if (!dbTestEnv) return;
    users = createTestUsers(dbTestEnv);
    await users.removeLeftovers();

    ({ db, close: closeDb } = createDb(dbTestEnv.DATABASE_URL));
    adapters = createAdapterResolver({ db, webOrigin: 'http://localhost:5173' });
    owner = await users.create();
    stranger = await users.create();
    for (const user of [owner, stranger]) {
      await ensureProfile(db, user.id, 'Pengguna Uji');
      // Gagal di sini berarti paket `free` belum ada: jalankan `pnpm db:seed`.
      await getProfile(db, user.id);
    }
  });

  afterAll(async () => {
    for (const user of [owner, stranger]) {
      if (user) await users.remove(user);
    }
    await closeDb?.();
  });

  const newProduct = (initialStock: number) =>
    createProduct(db, owner.id, {
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      name: 'Produk uji',
      categoryId: null,
      lowStockThreshold: 0,
      initialStock,
    });

  async function readStock(productId: string) {
    const [row] = await db
      .select({ stock: products.stockOnHand })
      .from(products)
      .where(eq(products.id, productId));
    return row?.stock;
  }

  function readMovements(productId: string) {
    return db
      .select()
      .from(stockMovements)
      .where(eq(stockMovements.productId, productId))
      .orderBy(asc(stockMovements.balanceAfter));
  }

  // Aturan inti ledger: stok produk selalu sama dengan jumlah semua delta.
  async function expectLedgerConsistent(productId: string) {
    const [row] = await db
      .select({ total: sql<number>`coalesce(sum(${stockMovements.delta}), 0)::int` })
      .from(stockMovements)
      .where(eq(stockMovements.productId, productId));
    expect(await readStock(productId)).toBe(row?.total);
  }

  it('stok awal produk baru dicatat di ledger sebagai adjustment', async () => {
    const product = await newProduct(5);

    expect(product.stockOnHand).toBe(5);
    const movements = await readMovements(product.id);
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({ delta: 5, reason: 'adjustment', balanceAfter: 5 });
    await expectLedgerConsistent(product.id);
  });

  it('stok masuk dan keluar mengubah stok dan mencatat saldo sesudahnya', async () => {
    const product = await newProduct(0);

    await adjustStock(db, adapters, owner.id, product.id, {
      type: 'in',
      quantity: 10,
      note: 'Restok',
    });
    await adjustStock(db, adapters, owner.id, product.id, { type: 'out', quantity: 3 });

    expect(await readStock(product.id)).toBe(7);
    const movements = await readMovements(product.id);
    expect(movements.map((m) => [m.reason, m.delta, m.balanceAfter])).toEqual([
      ['manual_out', -3, 7],
      ['manual_in', 10, 10],
    ]);
    expect(movements.find((m) => m.reason === 'manual_in')?.reference).toBe('Restok');
    await expectLedgerConsistent(product.id);
  });

  it('stok boleh menjadi negatif (oversell)', async () => {
    const product = await newProduct(2);

    await adjustStock(db, adapters, owner.id, product.id, { type: 'out', quantity: 5 });

    expect(await readStock(product.id)).toBe(-3);
    await expectLedgerConsistent(product.id);
  });

  it('10 pengurangan bersamaan tidak saling menimpa', async () => {
    const product = await newProduct(100);

    await Promise.all(
      Array.from({ length: 10 }, () =>
        adjustStock(db, adapters, owner.id, product.id, { type: 'out', quantity: 1 }),
      ),
    );

    expect(await readStock(product.id)).toBe(90);
    // Setiap perubahan melihat saldo yang berbeda: 99, 98, ..., 90.
    const balances = (await readMovements(product.id))
      .filter((m) => m.reason === 'manual_out')
      .map((m) => m.balanceAfter);
    expect(balances).toEqual([90, 91, 92, 93, 94, 95, 96, 97, 98, 99]);
    await expectLedgerConsistent(product.id);
  });

  it('stok batal berubah kalau pencatatan ledger gagal', async () => {
    const product = await newProduct(10);

    // connection_id yang tidak ada melanggar foreign key saat insert ledger,
    // setelah UPDATE stok sudah berjalan. Seluruh transaksi harus batal.
    await expect(
      db.transaction((tx) =>
        applyStockChange(tx, {
          userId: owner.id,
          productId: product.id,
          delta: -4,
          reason: 'marketplace_order',
          connectionId: randomUUID(),
        }),
      ),
    ).rejects.toThrow();

    expect(await readStock(product.id)).toBe(10);
    expect(await readMovements(product.id)).toHaveLength(1);
  });

  it('pengguna lain tidak bisa mengubah stok produk yang bukan miliknya', async () => {
    const product = await newProduct(8);

    const attempt = adjustStock(db, adapters, stranger.id, product.id, {
      type: 'out',
      quantity: 8,
    });

    await expect(attempt).rejects.toBeInstanceOf(AppError);
    await expect(attempt).rejects.toMatchObject({ status: 404 });
    expect(await readStock(product.id)).toBe(8);
    expect(await readMovements(product.id)).toHaveLength(1);
  });

  it('Riwayat Stok semua produk hanya berisi milik pengguna sendiri dan bisa disaring', async () => {
    const product = await newProduct(4);
    const stockIn = await adjustStock(db, adapters, owner.id, product.id, {
      type: 'in',
      quantity: 6,
      note: 'Restok',
    });

    const all = await listAllMovements(db, owner.id, { productId: product.id });
    expect(all.map((m) => m.reason)).toEqual(['manual_in', 'adjustment']);
    expect(all[0]).toMatchObject({ productSku: product.sku, marketplace: null, balanceAfter: 10 });

    const onlyIn = await listAllMovements(db, owner.id, {
      reason: 'manual_in',
      productId: product.id,
    });
    expect(onlyIn.map((m) => m.id)).toEqual([stockIn.id]);

    // Tanggal di masa depan tidak punya riwayat.
    const future = await listAllMovements(db, owner.id, { from: '2999-01-01' });
    expect(future).toEqual([]);

    const strangerView = await listAllMovements(db, stranger.id, { productId: product.id });
    expect(strangerView).toEqual([]);
  });
});
