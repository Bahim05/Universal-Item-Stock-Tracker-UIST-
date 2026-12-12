import { Hono } from 'hono';
import { sign } from 'hono/jwt';
import { beforeAll, describe, expect, it } from 'vitest';
import { type AppEnv, createAuthMiddleware } from './auth';
import { errorHandler } from './error-handler';

// Test ini membuat pasangan kunci ES256 sendiri, meniru signing key
// Supabase, jadi tidak butuh jaringan maupun project Supabase.
const ISSUER = 'https://contoh.supabase.co/auth/v1';
const USER_ID = '11111111-2222-4333-8444-555555555555';

let privateKey: JsonWebKey & { kid: string; alg: 'ES256' };
let otherPrivateKey: JsonWebKey & { kid: string; alg: 'ES256' };
let app: Hono<AppEnv>;

async function generateKey(kid: string) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ]);
  return {
    privateJwk: {
      ...(await crypto.subtle.exportKey('jwk', pair.privateKey)),
      kid,
      alg: 'ES256' as const,
    },
    publicJwk: { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid, alg: 'ES256' },
  };
}

const now = () => Math.floor(Date.now() / 1000);

function claims(overrides: Record<string, unknown> = {}) {
  return {
    sub: USER_ID,
    iss: ISSUER,
    aud: 'authenticated',
    role: 'authenticated',
    iat: now(),
    exp: now() + 3600,
    user_metadata: { full_name: 'Siti Penjual' },
    ...overrides,
  };
}

function request(token?: string) {
  return app.request('/whoami', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

beforeAll(async () => {
  const main = await generateKey('kunci-utama');
  // Kunci dengan kid yang sama dengan JWKS tapi pasangan berbeda, untuk
  // meniru token palsu yang ditandatangani orang lain.
  const forged = await generateKey('kunci-utama');
  privateKey = main.privateJwk;
  otherPrivateKey = forged.privateJwk;

  app = new Hono<AppEnv>();
  app.onError(errorHandler);
  app.use(createAuthMiddleware({ issuer: ISSUER, getKeys: async () => [main.publicJwk] }));
  app.get('/whoami', (c) => c.json({ userId: c.get('userId'), name: c.get('userFullName') }));
});

describe('middleware auth', () => {
  it('menerima token valid dan menyimpan id serta nama pengguna', async () => {
    const res = await request(await sign(claims(), privateKey));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: USER_ID, name: 'Siti Penjual' });
  });

  it('menolak request tanpa token', async () => {
    expect((await request()).status).toBe(401);
  });

  it('menolak token yang sudah kedaluwarsa', async () => {
    const token = await sign(claims({ exp: now() - 60 }), privateKey);
    expect((await request(token)).status).toBe(401);
  });

  it('menolak token dari project Supabase lain (iss berbeda)', async () => {
    const token = await sign(claims({ iss: 'https://lain.supabase.co/auth/v1' }), privateKey);
    expect((await request(token)).status).toBe(401);
  });

  it('menolak token dengan aud selain authenticated', async () => {
    const token = await sign(claims({ aud: 'anon' }), privateKey);
    expect((await request(token)).status).toBe(401);
  });

  it('menolak token yang ditandatangani kunci lain', async () => {
    const token = await sign(claims(), otherPrivateKey);
    expect((await request(token)).status).toBe(401);
  });

  it('menolak token HS256 walaupun isinya benar', async () => {
    const token = await sign(claims(), 'rahasia-bersama', 'HS256');
    expect((await request(token)).status).toBe(401);
  });
});
