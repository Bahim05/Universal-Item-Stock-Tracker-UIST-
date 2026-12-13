import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Db } from '../../db/client';
import { productImages } from '../../db/schema';
import { dbTestEnv } from '../../test/test-env';
import { createTestUsers, type TestUser } from '../../test/test-users';
import { ensureProfile } from '../auth/auth.service';
import { detectImageType, getImage, removeProductImage, saveProductImage } from './images.service';
import { createProduct, deleteProduct, getProduct } from './products.service';

// Byte pertama sebuah PNG, cukup untuk dikenali sebagai gambar.
const png = (tail: number) =>
  new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, tail]);
const imageId = (path: string | null) => path?.replace('/uploads/', '') ?? '';

describe('detectImageType', () => {
  it('mengenali PNG, JPEG, dan WebP dari isinya, dan menolak yang lain', () => {
    expect(detectImageType(png(0))).toBe('image/png');
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    const webp = new TextEncoder().encode('RIFF0000WEBPVP8 ');
    expect(detectImageType(webp)).toBe('image/webp');
    expect(detectImageType(new TextEncoder().encode('<svg onload="x()">'))).toBeNull();
  });
});

describe.skipIf(!dbTestEnv)('foto produk', () => {
  let db: Db;
  let closeDb: () => Promise<void>;
  let users: ReturnType<typeof createTestUsers>;
  let owner: TestUser;
  let stranger: TestUser;

  const newProduct = (userId: string) =>
    createProduct(db, userId, {
      sku: `SKU-${randomUUID().slice(0, 8)}`,
      name: 'Produk uji',
      categoryId: null,
      lowStockThreshold: 0,
      initialStock: 0,
    });

  beforeAll(async () => {
    if (!dbTestEnv) return;
    users = createTestUsers(dbTestEnv);
    await users.removeLeftovers();
    ({ db, close: closeDb } = createDb(dbTestEnv.DATABASE_URL));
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

  it('menyimpan, mengganti, dan menghapus foto milik sendiri', async () => {
    const product = await newProduct(owner.id);
    const first = await saveProductImage(db, owner.id, product.id, png(1));
    expect(first?.imagePath).toMatch(/^\/uploads\//);
    const stored = await getImage(db, imageId(first?.imagePath ?? null));
    expect(stored.contentType).toBe('image/png');
    expect(new Uint8Array(stored.data)).toEqual(png(1));

    const second = await saveProductImage(db, owner.id, product.id, png(2));
    expect(second?.imagePath).not.toBe(first?.imagePath);
    await expect(getImage(db, imageId(first?.imagePath ?? null))).rejects.toMatchObject({
      status: 404,
    });

    const removed = await removeProductImage(db, owner.id, product.id);
    expect(removed?.imagePath).toBeNull();
    await expect(getImage(db, imageId(second?.imagePath ?? null))).rejects.toMatchObject({
      status: 404,
    });
  });

  it('menolak produk orang lain dan file yang bukan gambar', async () => {
    const product = await newProduct(owner.id);
    await expect(saveProductImage(db, stranger.id, product.id, png(1))).rejects.toMatchObject({
      status: 404,
    });
    expect((await getProduct(db, owner.id, product.id)).imagePath).toBeNull();
    expect(() =>
      saveProductImage(db, owner.id, product.id, new TextEncoder().encode('bukan gambar')),
    ).toThrow('Foto harus berformat PNG, JPG, atau WebP');
  });

  it('foto ikut terhapus bersama produknya', async () => {
    const product = await newProduct(owner.id);
    await saveProductImage(db, owner.id, product.id, png(1));
    await deleteProduct(db, owner.id, product.id);
    const left = await db
      .select({ id: productImages.id })
      .from(productImages)
      .where(eq(productImages.productId, product.id));
    expect(left).toEqual([]);
  });
});
