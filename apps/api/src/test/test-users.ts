import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { authAdmin } from '../db/auth-admin';
import type { DbTestEnv } from './test-env';

// Semua pengguna uji memakai pola email ini. Hanya akun yang cocok dengan
// pola ini yang boleh dihapus test, sehingga akun demo dan akun asli tidak
// mungkin tersentuh.
const TEST_EMAIL_PATTERN = /^test\+[a-z0-9]+@uist\.test$/;

const userSchema = z.object({
  id: z.uuid(),
  email: z.string().optional(),
  created_at: z.string().optional(),
});
const userListSchema = z.object({ users: z.array(userSchema) });

export type TestUser = { id: string; email: string };

export function createTestUsers(env: DbTestEnv) {
  const config = { supabaseUrl: env.SUPABASE_URL, secretKey: env.SUPABASE_SECRET_KEY };
  const demoEmail = env.DEMO_USER_EMAIL?.toLowerCase();

  const isDeletable = (email: string) => TEST_EMAIL_PATTERN.test(email) && email !== demoEmail;

  async function remove(user: TestUser) {
    if (!isDeletable(user.email)) {
      throw new Error(`Menolak menghapus akun yang bukan pengguna uji: ${user.email}`);
    }
    // Menghapus akun ikut menghapus profil dan semua datanya lewat cascade.
    await authAdmin(config, `/users/${user.id}`, { method: 'DELETE' });
  }

  return {
    // Membersihkan pengguna uji yang tertinggal dari run sebelumnya yang
    // berhenti di tengah jalan. Hanya akun berumur lebih dari 15 menit:
    // Vitest menjalankan file test secara paralel, jadi akun yang lebih baru
    // bisa jadi sedang dipakai file test lain.
    async removeLeftovers() {
      const leftovers: TestUser[] = [];
      const cutoff = Date.now() - 15 * 60 * 1000;
      for (let page = 1; ; page++) {
        const { users } = userListSchema.parse(
          await authAdmin(config, `/users?page=${page}&per_page=1000`, { method: 'GET' }),
        );
        for (const u of users) {
          const email = u.email?.toLowerCase();
          const createdAt = u.created_at ? Date.parse(u.created_at) : 0;
          if (email && isDeletable(email) && createdAt < cutoff) {
            leftovers.push({ id: u.id, email });
          }
        }
        if (users.length < 1000) break;
      }
      for (const user of leftovers) await remove(user);
      return leftovers.length;
    },

    async create(): Promise<TestUser> {
      const email = `test+${randomBytes(6).toString('hex')}@uist.test`;
      const created = userSchema.parse(
        await authAdmin(config, '/users', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password: randomBytes(24).toString('base64url'),
            email_confirm: true,
          }),
        }),
      );
      return { id: created.id, email };
    },

    remove,
  };
}
