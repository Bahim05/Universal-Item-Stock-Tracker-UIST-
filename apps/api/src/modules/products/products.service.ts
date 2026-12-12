import type {
  Marketplace,
  ProductCreateInput,
  ProductListQuery,
  ProductUpdateInput,
  SyncStatus,
} from '@uist/shared';
import type { Db } from '../../db/client';
import { isUniqueViolation } from '../../db/errors';
import { conflict, notFound } from '../../lib/errors';
import { applyStockChange } from '../inventory/inventory.service';
import { assertCategoryOwned } from './categories.service';
import * as repo from './products.repository';

const DUPLICATE_SKU = 'SKU sudah dipakai produk lain';

// Daftar produk beserta toko tempat tiap produk tertaut, untuk kolom
// "Toko tertaut" di halaman Produk.
export async function listProducts(db: Db, userId: string, query: ProductListQuery) {
  const rows = await repo.listProducts(db, userId, query);
  const summaries = await repo.listListingSummaries(
    db,
    userId,
    rows.map((p) => p.id),
  );
  const byProduct = new Map<string, { marketplace: Marketplace; syncStatus: SyncStatus }[]>();
  for (const { productId, marketplace, syncStatus } of summaries) {
    const list = byProduct.get(productId) ?? [];
    list.push({ marketplace, syncStatus });
    byProduct.set(productId, list);
  }
  return rows.map((product) => ({ ...product, listings: byProduct.get(product.id) ?? [] }));
}

export async function getProduct(db: Db, userId: string, productId: string) {
  const row = await repo.findProduct(db, userId, productId);
  if (!row) throw notFound('Produk tidak ditemukan');
  return row;
}

// Dipakai modul marketplace untuk mencari produk yang SKU-nya sama dengan
// SKU barang di toko.
export function findProductsBySkus(db: Db, userId: string, skus: string[]) {
  return repo.findProductsBySkus(db, userId, skus);
}

export async function createProduct(db: Db, userId: string, input: ProductCreateInput) {
  if (input.categoryId) {
    await assertCategoryOwned(db, userId, input.categoryId);
  }
  try {
    // Produk dan stok awalnya dibuat dalam satu transaksi: kalau pencatatan
    // stok gagal, produknya juga batal dibuat.
    return await db.transaction(async (tx) => {
      const product = await repo.insertProduct(tx, {
        userId,
        sku: input.sku,
        name: input.name,
        categoryId: input.categoryId,
        lowStockThreshold: input.lowStockThreshold,
      });
      if (input.initialStock === 0) {
        return product;
      }
      await applyStockChange(tx, {
        userId,
        productId: product.id,
        delta: input.initialStock,
        reason: 'adjustment',
        reference: 'Stok awal',
        createdBy: userId,
      });
      const withStock = await repo.findProduct(tx, userId, product.id);
      if (!withStock) throw new Error('Produk hilang di tengah transaksi');
      return withStock;
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict(DUPLICATE_SKU);
    throw err;
  }
}

export async function updateProduct(
  db: Db,
  userId: string,
  productId: string,
  input: ProductUpdateInput,
) {
  if (Object.keys(input).length === 0) {
    return getProduct(db, userId, productId);
  }
  if (input.categoryId) {
    await assertCategoryOwned(db, userId, input.categoryId);
  }
  try {
    const row = await repo.updateProduct(db, userId, productId, input);
    if (!row) throw notFound('Produk tidak ditemukan');
    return row;
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict(DUPLICATE_SKU);
    throw err;
  }
}

export async function deleteProduct(db: Db, userId: string, productId: string) {
  if (!(await repo.deleteProduct(db, userId, productId))) {
    throw notFound('Produk tidak ditemukan');
  }
}
