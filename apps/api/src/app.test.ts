import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createDb } from './db/client';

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

  it('route /api menolak request tanpa token dengan 401', async () => {
    const res = await app.request('/api/products');

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Silakan masuk terlebih dahulu' });
  });
});
