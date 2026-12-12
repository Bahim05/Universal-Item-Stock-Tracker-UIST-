import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Vitest tidak membaca .env sendiri. Test yang memakai database Supabase
// memuat apps/api/.env kalau ada; kalau tidak ada, test itu dilewati.
const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const dbTestEnvSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgresql://'),
  SUPABASE_URL: z.url().transform((value) => new URL(value).origin),
  SUPABASE_SECRET_KEY: z.string().min(1),
  DEMO_USER_EMAIL: z.string().optional(),
});

export type DbTestEnv = z.infer<typeof dbTestEnvSchema>;

const parsed = dbTestEnvSchema.safeParse(process.env);

export const dbTestEnv: DbTestEnv | null = parsed.success ? parsed.data : null;
