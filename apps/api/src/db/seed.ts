import { z } from 'zod';
import { authAdmin as callAuthAdmin } from './auth-admin';
import { createDb } from './client';
import { seedDemoData } from './demo-data';
import { plans, profiles } from './schema';

// Seed aman dijalankan berulang kali: paket di-upsert berdasarkan `code`,
// akun demo dicari dulu sebelum dibuat, dan profilnya di-upsert. Data akun
// demo (produk, toko, riwayat) dikosongkan lalu dibuat ulang setiap kali,
// supaya demo selalu mulai dari keadaan yang sama (lihat demo-data.ts).

const seedEnvSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgresql://'),
  // Hanya ambil bagian dasar alamat. Dashboard Supabase kadang menampilkan
  // alamat Data API yang berakhiran /rest/v1/, dan path itu tidak dipakai di sini.
  SUPABASE_URL: z.url().transform((value) => new URL(value).origin),
  SUPABASE_SECRET_KEY: z.string().min(1),
  DEMO_USER_EMAIL: z.email(),
  DEMO_USER_PASSWORD: z.string().min(8),
  // Hanya dipakai simulator untuk menyusun alamat callback izin toko.
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
});

// Nilai paket dari docs/01-product.md. null berarti tak terbatas atau penuh.
const planSeeds = [
  {
    code: 'free',
    name: 'Gratis',
    priceMonthly: 0,
    maxLinkedProducts: 10,
    maxConnections: 2,
    historyDays: 7,
    canImportAll: false,
    hasEmailNotification: false,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'starter',
    name: 'Starter',
    priceMonthly: 49_000,
    maxLinkedProducts: 50,
    maxConnections: 2,
    historyDays: 30,
    canImportAll: false,
    hasEmailNotification: true,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'basic',
    name: 'Basic',
    priceMonthly: 79_000,
    maxLinkedProducts: 150,
    maxConnections: 3,
    historyDays: null,
    canImportAll: false,
    hasEmailNotification: true,
    hasWhatsappNotification: false,
    hasSalesReport: false,
  },
  {
    code: 'pro',
    name: 'Pro',
    priceMonthly: 149_000,
    maxLinkedProducts: null,
    maxConnections: null,
    historyDays: null,
    canImportAll: true,
    hasEmailNotification: true,
    hasWhatsappNotification: true,
    hasSalesReport: true,
  },
] satisfies (typeof plans.$inferInsert)[];

type SeedEnv = z.infer<typeof seedEnvSchema>;

const authUserSchema = z.object({ id: z.uuid(), email: z.string().optional() });
const userListSchema = z.object({ users: z.array(authUserSchema) });

const authAdmin = (env: SeedEnv, path: string, init: RequestInit) =>
  callAuthAdmin({ supabaseUrl: env.SUPABASE_URL, secretKey: env.SUPABASE_SECRET_KEY }, path, init);

// Mencari akun demo berdasarkan email. Kalau sudah ada, password disamakan
// dengan .env supaya hasil seed selalu sama; kalau belum, akun dibuat.
async function ensureDemoUser(env: SeedEnv): Promise<string> {
  const list = userListSchema.parse(
    await authAdmin(env, '/users?page=1&per_page=1000', { method: 'GET' }),
  );
  const email = env.DEMO_USER_EMAIL.toLowerCase();
  const existing = list.users.find((u) => u.email?.toLowerCase() === email);

  if (existing) {
    await authAdmin(env, `/users/${existing.id}`, {
      method: 'PUT',
      body: JSON.stringify({ password: env.DEMO_USER_PASSWORD }),
    });
    return existing.id;
  }

  const created = authUserSchema.parse(
    await authAdmin(env, '/users', {
      method: 'POST',
      body: JSON.stringify({
        email: env.DEMO_USER_EMAIL,
        password: env.DEMO_USER_PASSWORD,
        email_confirm: true,
      }),
    }),
  );
  return created.id;
}

async function main() {
  const parsed = seedEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Variabel untuk seed belum lengkap. Cek apps/api/.env:\n${fields.join('\n')}`);
  }
  const env = parsed.data;
  const { db, close } = createDb(env.DATABASE_URL);

  try {
    for (const plan of planSeeds) {
      await db.insert(plans).values(plan).onConflictDoUpdate({ target: plans.code, set: plan });
    }
    console.log(`Paket: ${planSeeds.length} paket siap.`);

    const freePlan = await db.query.plans.findFirst({ where: (p, { eq }) => eq(p.code, 'free') });
    if (!freePlan) {
      throw new Error('Paket free tidak ditemukan setelah seed.');
    }

    const demoUserId = await ensureDemoUser(env);
    const demoProfile = {
      id: demoUserId,
      fullName: 'Akun Demo',
      businessName: 'Toko Demo UIST',
      planId: freePlan.id,
    };
    // Nama dan nama usaha yang sudah diubah di halaman Akun dipertahankan;
    // hanya paket yang dikembalikan ke Gratis.
    await db
      .insert(profiles)
      .values(demoProfile)
      .onConflictDoUpdate({ target: profiles.id, set: { planId: freePlan.id } });
    console.log('Akun demo dan profilnya siap (paket Gratis).');

    const demo = await seedDemoData(db, demoUserId, env.WEB_ORIGIN);
    console.log(
      `Data demo: ${demo.categories} kategori, ${demo.products} produk, ` +
        `${demo.linkedProducts} produk tertaut ke Shopee dan Tokopedia simulator, ` +
        `${demo.historySteps} perubahan stok.`,
    );
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
