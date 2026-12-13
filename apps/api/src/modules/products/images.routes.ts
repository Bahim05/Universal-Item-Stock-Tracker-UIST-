import { PRODUCT_IMAGE_MAX_BYTES } from '@uist/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Db } from '../../db/client';
import { parseIdParam } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './images.service';

// Dipasang di bawah /api/products: unggah dan hapus foto (wajib login).
// Body berisi file gambarnya langsung.
export function productImageRoutes(db: Db) {
  return new Hono<AppEnv>()
    .put(
      '/:id/image',
      bodyLimit({
        maxSize: PRODUCT_IMAGE_MAX_BYTES,
        onError: (c) => c.json({ error: 'Foto terlalu besar, maksimal 1 MB' }, 413),
      }),
      async (c) => {
        const bytes = new Uint8Array(await c.req.arrayBuffer());
        return c.json(await service.saveProductImage(db, c.get('userId'), parseIdParam(c), bytes));
      },
    )
    .delete('/:id/image', async (c) =>
      c.json(await service.removeProductImage(db, c.get('userId'), parseIdParam(c))),
    );
}

// Dipasang di /uploads tanpa login, supaya bisa dipakai tag <img>.
export function uploadRoutes(db: Db) {
  return new Hono().get('/:id', async (c) => {
    const image = await service.getImage(db, parseIdParam(c));
    return c.body(new Uint8Array(image.data), 200, {
      'Content-Type': image.contentType,
      // Foto baru selalu beralamat baru, jadi boleh di-cache lama.
      'Cache-Control': 'public, max-age=31536000, immutable',
      // Browser tidak boleh menebak jenis lain dari isinya.
      'X-Content-Type-Options': 'nosniff',
    });
  });
}
