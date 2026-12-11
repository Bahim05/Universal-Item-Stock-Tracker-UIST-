import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const validEnv = {
  WEB_ORIGIN: 'http://localhost:5173',
  SUPABASE_URL: 'https://contoh.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_contoh',
  DATABASE_URL: 'postgresql://postgres.contoh:pw@aws-0.pooler.supabase.com:5432/postgres',
};

describe('parseEnv', () => {
  it('menerima env lengkap dan memakai PORT bawaan 3000', () => {
    expect(parseEnv(validEnv).PORT).toBe(3000);
  });

  it('menolak env yang kosong dengan pesan yang menyebut nama variabel', () => {
    expect(() => parseEnv({})).toThrow(/SUPABASE_URL/);
  });
});
