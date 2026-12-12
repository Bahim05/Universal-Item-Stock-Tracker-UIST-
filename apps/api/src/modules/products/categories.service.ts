import type { CategoryInput } from '@uist/shared';
import type { Db } from '../../db/client';
import { isUniqueViolation } from '../../db/errors';
import { conflict, notFound } from '../../lib/errors';
import * as repo from './categories.repository';

const DUPLICATE_NAME = 'Nama kategori sudah dipakai';

export function listCategories(db: Db, userId: string) {
  return repo.listCategories(db, userId);
}

// Dipakai service produk untuk memastikan kategori yang dipilih milik
// pengguna itu sendiri. Foreign key saja tidak cukup, karena kategori
// pengguna lain juga ada di tabel yang sama.
export async function assertCategoryOwned(db: Db, userId: string, categoryId: string) {
  if (!(await repo.categoryExists(db, userId, categoryId))) {
    throw notFound('Kategori tidak ditemukan');
  }
}

export async function createCategory(db: Db, userId: string, input: CategoryInput) {
  try {
    return await repo.insertCategory(db, userId, input.name);
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict(DUPLICATE_NAME);
    throw err;
  }
}

export async function updateCategory(
  db: Db,
  userId: string,
  categoryId: string,
  input: CategoryInput,
) {
  try {
    const row = await repo.updateCategory(db, userId, categoryId, input.name);
    if (!row) throw notFound('Kategori tidak ditemukan');
    return row;
  } catch (err) {
    if (isUniqueViolation(err)) throw conflict(DUPLICATE_NAME);
    throw err;
  }
}

export async function deleteCategory(db: Db, userId: string, categoryId: string) {
  if (!(await repo.deleteCategory(db, userId, categoryId))) {
    throw notFound('Kategori tidak ditemukan');
  }
}
