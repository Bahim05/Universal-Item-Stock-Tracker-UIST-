import { eq, sql } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { plans, profiles } from '../../db/schema';

// Membuat profil dengan paket `free` kalau belum ada. ON CONFLICT DO
// NOTHING membuat query ini aman dipanggil di setiap request, juga kalau
// dua request pertama datang bersamaan.
export async function insertProfileIfMissing(db: Db, userId: string, fullName: string) {
  await db.execute(sql`
    INSERT INTO profiles (id, full_name, business_name, plan_id)
    SELECT ${userId}, ${fullName}, '', id FROM plans WHERE code = 'free'
    ON CONFLICT (id) DO NOTHING
  `);
}

export async function findProfileWithPlan(db: Db, userId: string) {
  const [row] = await db
    .select({ profile: profiles, plan: plans })
    .from(profiles)
    .innerJoin(plans, eq(plans.id, profiles.planId))
    .where(eq(profiles.id, userId));
  return row;
}

export async function updateProfile(
  db: Db,
  userId: string,
  values: { fullName?: string; businessName?: string },
) {
  await db.update(profiles).set(values).where(eq(profiles.id, userId));
}
