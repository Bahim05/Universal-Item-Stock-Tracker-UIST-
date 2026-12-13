import { and, eq } from 'drizzle-orm';
import type { Db, Tx } from '../../db/client';
import { productImages, products } from '../../db/schema';

export async function insertImage(tx: Tx, values: typeof productImages.$inferInsert) {
  const [row] = await tx.insert(productImages).values(values).returning({ id: productImages.id });
  if (!row) throw new Error('Insert product_images tidak mengembalikan baris');
  return row;
}

export async function deleteImage(tx: Tx, userId: string, productId: string) {
  await tx
    .delete(productImages)
    .where(and(eq(productImages.userId, userId), eq(productImages.productId, productId)));
}

export async function setImagePath(
  tx: Tx,
  userId: string,
  productId: string,
  imagePath: string | null,
) {
  const [row] = await tx
    .update(products)
    .set({ imagePath })
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .returning();
  return row;
}

// Sengaja tanpa filter user_id: tag <img> tidak bisa mengirim token login,
// jadi foto diambil lewat ID acaknya saja (seperti foto produk di
// marketplace). Lihat docs/05-database.md.
export async function findImage(db: Db, imageId: string) {
  const [row] = await db
    .select({ contentType: productImages.contentType, data: productImages.data })
    .from(productImages)
    .where(eq(productImages.id, imageId));
  return row;
}
