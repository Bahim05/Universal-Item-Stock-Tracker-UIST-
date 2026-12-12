import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createDb } from './db/client';
import { WEBHOOK_MAX_BYTES } from './modules/sync/sync.routes';

// postgres.js baru membuka koneksi saat query pertama, jadi alamat palsu ini
// aman: test di file ini tidak pernah sampai ke database.
const { db } = createDb('postgresql://test:test@localhost:5432/test');

const app = createApp({
  webOrigin: 'http://localhost:5173',
  db,
  auth: { issuer: 'https://contoh.supabase.co/auth/v1', getKeys: async () => [] },
});

describe('createApp', () => {
  it('GET /health membalas status ok tanpa login', async () => {
    const res = await app.request('/health');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', app: 'UIST' });
  });

  it('webhook menolak body di atas 64 KB dan pesanan berisi lebih dari 100 barang', async () => {
    // Kedua penolakan terjadi sebelum toko dicari, jadi test ini tidak
    // menyentuh database.
    const post = (body: string) =>
      app.request('/webhooks/shopee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });

    const tooLarge = await post(JSON.stringify({ pad: 'x'.repeat(WEBHOOK_MAX_BYTES) }));
    expect(tooLarge.status).toBe(413);
    expect(await tooLarge.json()).toEqual({ error: 'Payload webhook terlalu besar' });

    const item = { item_id: '1', model_id: null, quantity: 1 };
    const tooManyItems = await post(
      JSON.stringify({
        shop_id: '1',
        event_id: 'evt-1',
        event: 'order.created',
        order_sn: 'SO-1',
        items: Array.from({ length: 101 }, () => item),
      }),
    );
    expect(tooManyItems.status).toBe(400);
  });

  it('route /api menolak request tanpa token dengan 401', async () => {
    const res = await app.request('/api/products');

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Silakan masuk terlebih dahulu' });
  });
});
