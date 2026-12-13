import { z } from 'zod';

// Semua environment variable dibaca dan dicek sekali di sini, supaya
// server langsung berhenti dengan pesan jelas kalau .env belum lengkap,
// bukan gagal diam-diam saat fitur tertentu dipakai.
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  // Aturan CORS membandingkan alamat ini persis dengan header Origin dari
  // browser, yang tidak pernah berakhiran "/".
  WEB_ORIGIN: z.url().transform((value) => new URL(value).origin),
  // Hanya ambil bagian dasar alamat. Dashboard Supabase kadang menampilkan
  // alamat Data API yang berakhiran /rest/v1/, dan path itu tidak dipakai di sini.
  SUPABASE_URL: z.url().transform((value) => new URL(value).origin),
  SUPABASE_SECRET_KEY: z.string().min(1),
  DATABASE_URL: z.string().startsWith('postgresql://'),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const fields = result.error.issues.map(
      (issue) => `- ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(
      `Environment variable belum lengkap atau salah format. Cek apps/api/.env:\n${fields.join('\n')}`,
    );
  }
  return result.data;
}
