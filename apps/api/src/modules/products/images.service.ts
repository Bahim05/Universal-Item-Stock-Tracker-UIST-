import { type ProductImageType, UPLOAD_PATH_PREFIX } from '@uist/shared';
import type { Db } from '../../db/client';
import { AppError, notFound } from '../../lib/errors';
import * as repo from './images.repository';
import * as products from './products.repository';

// Jenis file ditentukan dari byte pertamanya, bukan dari nama atau header
// yang dikirim browser, supaya file lain (misalnya SVG berisi skrip) tidak
// bisa lolos dengan mengaku sebagai gambar.
export function detectImageType(bytes: Uint8Array): ProductImageType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg';
  // "RIFF" lalu "WEBP" di byte ke-8.
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp';
  }
  return null;
}

// Menyimpan foto baru dan menggantikan yang lama. ID-nya selalu baru, jadi
// alamatnya berubah dan browser tidak menampilkan foto lama dari cache.
export function saveProductImage(db: Db, userId: string, productId: string, bytes: Uint8Array) {
  const contentType = detectImageType(bytes);
  if (!contentType) throw new AppError(400, 'Foto harus berformat PNG, JPG, atau WebP');

  return db.transaction(async (tx) => {
    if (!(await products.findProduct(tx, userId, productId))) {
      throw notFound('Produk tidak ditemukan');
    }
    await repo.deleteImage(tx, userId, productId);
    const image = await repo.insertImage(tx, { userId, productId, contentType, data: bytes });
    return repo.setImagePath(tx, userId, productId, `${UPLOAD_PATH_PREFIX}${image.id}`);
  });
}

export function removeProductImage(db: Db, userId: string, productId: string) {
  return db.transaction(async (tx) => {
    if (!(await products.findProduct(tx, userId, productId))) {
      throw notFound('Produk tidak ditemukan');
    }
    await repo.deleteImage(tx, userId, productId);
    return repo.setImagePath(tx, userId, productId, null);
  });
}

export async function getImage(db: Db, imageId: string) {
  const image = await repo.findImage(db, imageId);
  if (!image) throw notFound('Foto tidak ditemukan');
  return image;
}
