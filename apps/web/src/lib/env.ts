import { z } from 'zod';

// Variabel VITE_* ikut terkirim ke browser, jadi di sini hanya ada nilai
// publik. Dicek sekali saat app dibuka supaya kesalahan isi .env langsung
// terlihat jelas, bukan berupa error aneh saat login.
const envSchema = z.object({
  VITE_SUPABASE_URL: z.url('VITE_SUPABASE_URL harus berupa alamat URL'),
  VITE_SUPABASE_PUBLISHABLE_KEY: z
    .string('VITE_SUPABASE_PUBLISHABLE_KEY wajib diisi')
    .min(1, 'VITE_SUPABASE_PUBLISHABLE_KEY wajib diisi'),
  // Path API selalu diawali "/", jadi "/" di ujung alamat dibuang supaya
  // hasil gabungannya tidak menjadi "//api".
  VITE_API_URL: z
    .url('VITE_API_URL harus berupa alamat URL')
    .default('http://localhost:3000')
    .transform((value) => new URL(value).origin),
});

export type Env = z.infer<typeof envSchema>;

export const envResult = envSchema.safeParse(import.meta.env);

// Dipakai modul lain setelah main.tsx memastikan envResult berhasil.
export function getEnv(): Env {
  if (!envResult.success) {
    throw new Error('Environment variable web belum lengkap');
  }
  return envResult.data;
}
