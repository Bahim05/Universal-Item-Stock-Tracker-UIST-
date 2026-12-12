import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { categories } from '../../db/schema';

export function listCategories(db: Db, userId: string) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(asc(categories.name));
}

export async function categoryExists(db: Db, userId: string, categoryId: string) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)));
  return row !== undefined;
}

export async function insertCategory(db: Db, userId: string, name: string) {
  const [row] = await db.insert(categories).values({ userId, name }).returning();
  return row;
}

export async function updateCategory(db: Db, userId: string, categoryId: string, name: string) {
  const [row] = await db
    .update(categories)
    .set({ name })
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .returning();
  return row;
}

// Produk di kategori ini tidak ikut terhapus: foreign key mengosongkan
// category_id mereka (ON DELETE SET NULL).
export async function deleteCategory(db: Db, userId: string, categoryId: string) {
  const rows = await db
    .delete(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .returning({ id: categories.id });
  return rows.length > 0;
}
