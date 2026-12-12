import type { ProfileUpdateInput } from '@uist/shared';
import type { Db } from '../../db/client';
import { notFound } from '../../lib/errors';
import * as repo from './auth.repository';

export function ensureProfile(db: Db, userId: string, fullName: string) {
  return repo.insertProfileIfMissing(db, userId, fullName);
}

export async function getProfile(db: Db, userId: string) {
  const row = await repo.findProfileWithPlan(db, userId);
  if (!row) {
    // Hanya terjadi kalau paket `free` belum ada (seed belum dijalankan).
    throw notFound('Profil tidak ditemukan');
  }
  return { ...row.profile, plan: row.plan };
}

export async function updateProfile(db: Db, userId: string, input: ProfileUpdateInput) {
  if (Object.keys(input).length > 0) {
    await repo.updateProfile(db, userId, input);
  }
  return getProfile(db, userId);
}
