import { PRODUCT_IMAGE_MAX_BYTES, UPLOAD_PATH_PREFIX } from '@uist/shared';
import { getEnv } from './env';

// Foto unggahan ada di API, foto contoh ada di aplikasi web sendiri.
export function imageSrc(path: string): string {
  return path.startsWith(UPLOAD_PATH_PREFIX) ? `${getEnv().VITE_API_URL}${path}` : path;
}

// Sisi terpanjang foto setelah dikecilkan. Cukup tajam untuk kotak 96 px
// di layar beresolusi tinggi.
const MAX_SIDE = 640;

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

/*
 * Mengecilkan foto di browser sebelum diunggah. Menggambar ulang ke canvas
 * juga membuang metadata EXIF, termasuk lokasi GPS yang sering menempel di
 * foto HP. WebP dipilih karena kecil dan tetap mendukung latar transparan.
 */
export async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('Foto tidak bisa dibaca. Pakai file PNG, JPG, atau WebP.');

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser ini tidak bisa mengolah foto.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Browser yang belum bisa membuat WebP menghasilkan PNG, yang untuk foto
  // bisa melebihi batas. Kalau begitu, pakai JPG berlatar putih.
  let blob = await toBlob(canvas, 'image/webp');
  if (blob && blob.size > PRODUCT_IMAGE_MAX_BYTES) {
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, 'image/jpeg');
  }
  if (!blob) throw new Error('Foto gagal diolah. Coba foto lain.');
  return blob;
}
