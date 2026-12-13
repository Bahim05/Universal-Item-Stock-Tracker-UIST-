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

  it('membuang path dari SUPABASE_URL, misalnya /rest/v1/', () => {
    const env = parseEnv({ ...validEnv, SUPABASE_URL: 'https://contoh.supabase.co/rest/v1/' });
    expect(env.SUPABASE_URL).toBe('https://contoh.supabase.co');
  });

  it('membuang "/" di ujung WEB_ORIGIN supaya cocok dengan header Origin', () => {
    const env = parseEnv({ ...validEnv, WEB_ORIGIN: 'https://uist.vercel.app/' });
    expect(env.WEB_ORIGIN).toBe('https://uist.vercel.app');
  });

  it('menolak env yang kosong dengan pesan yang menyebut nama variabel', () => {
    expect(() => parseEnv({})).toThrow(/SUPABASE_URL/);
  });
});
