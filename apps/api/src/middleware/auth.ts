import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { verifyWithJwks } from 'hono/jwt';
import type { HonoJsonWebKey } from 'hono/utils/jwt/jws';
import { z } from 'zod';

// Data yang disimpan middleware di context dan dibaca route lewat c.get().
export type AuthVariables = {
  userId: string;
  // Nama dari formulir daftar Supabase (user_metadata), kalau ada.
  userFullName: string;
};

export type AppEnv = { Variables: AuthVariables };

export type AuthOptions = {
  // Penerbit token yang diterima, yaitu `${SUPABASE_URL}/auth/v1`.
  issuer: string;
  getKeys: () => Promise<HonoJsonWebKey[]>;
};

const claimsSchema = z.object({
  sub: z.uuid(),
  user_metadata: z.object({ full_name: z.string().optional() }).optional(),
});

function unauthorized(message: string) {
  return new HTTPException(401, {
    res: Response.json({ error: message }, { status: 401 }),
  });
}

// Memverifikasi token login Supabase secara lokal dengan kunci publik
// project (JWKS). Tanda tangan, kedaluwarsa (exp), penerbit (iss), dan
// audiens (aud) diperiksa oleh Hono. Algoritma dibatasi ES256, yaitu
// algoritma signing key project ini, supaya token dengan algoritma lain
// (misalnya HS256 atau "none") tidak pernah diterima.
export function createAuthMiddleware(options: AuthOptions) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const header = c.req.header('Authorization');
    const token = header?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) {
      throw unauthorized('Silakan masuk terlebih dahulu');
    }

    // Diambil di luar try: kalau Supabase tidak bisa dihubungi, itu error
    // server (500), bukan kesalahan pengguna.
    const keys = await options.getKeys();

    let payload: unknown;
    try {
      payload = await verifyWithJwks(token, {
        keys,
        allowedAlgorithms: ['ES256'],
        verification: { iss: options.issuer, aud: 'authenticated' },
      });
    } catch {
      throw unauthorized('Sesi tidak valid atau sudah berakhir. Silakan masuk lagi');
    }

    const claims = claimsSchema.safeParse(payload);
    if (!claims.success) {
      throw unauthorized('Sesi tidak valid. Silakan masuk lagi');
    }

    c.set('userId', claims.data.sub);
    c.set('userFullName', claims.data.user_metadata?.full_name ?? '');
    await next();
  });
}

// Hanya field kunci publik yang dipakai untuk verifikasi EC dan RSA.
const jwkSchema = z.object({
  kty: z.string(),
  kid: z.string().optional(),
  alg: z.string().optional(),
  use: z.string().optional(),
  crv: z.string().optional(),
  x: z.string().optional(),
  y: z.string().optional(),
  n: z.string().optional(),
  e: z.string().optional(),
});
const jwksSchema = z.object({ keys: z.array(jwkSchema) });

// Mengambil kunci publik Supabase lalu menyimpannya di memori selama
// `ttlMs`. Tanpa cache, kunci diambil ulang lewat jaringan di setiap
// request. 10 menit sama dengan lama cache JWKS di sisi Supabase, jadi
// pergantian kunci tetap terbaca dalam waktu yang wajar.
export function createJwksFetcher(jwksUrl: string, ttlMs = 10 * 60 * 1000) {
  let cached: { keys: HonoJsonWebKey[]; expiresAt: number } | undefined;

  return async (): Promise<HonoJsonWebKey[]> => {
    if (cached && cached.expiresAt > Date.now()) {
      return cached.keys;
    }
    const res = await fetch(jwksUrl);
    if (!res.ok) {
      throw new Error(`Gagal mengambil JWKS: ${res.status}`);
    }
    const { keys } = jwksSchema.parse(await res.json());
    cached = { keys, expiresAt: Date.now() + ttlMs };
    return cached.keys;
  };
}
