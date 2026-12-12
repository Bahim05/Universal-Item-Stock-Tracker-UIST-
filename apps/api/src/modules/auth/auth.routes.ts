import { profileUpdateSchema } from '@uist/shared';
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { Db } from '../../db/client';
import { parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './auth.service';

// Dipasang setelah middleware auth. Profil dibuat saat pengguna pertama
// kali memanggil API, sehingga route lain bisa menganggap profil sudah ada.
export function ensureProfileMiddleware(db: Db) {
  return createMiddleware<AppEnv>(async (c, next) => {
    await service.ensureProfile(db, c.get('userId'), c.get('userFullName'));
    await next();
  });
}

export function authRoutes(db: Db) {
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await service.getProfile(db, c.get('userId'))))
    .patch('/', async (c) => {
      const input = await parseJson(c, profileUpdateSchema);
      return c.json(await service.updateProfile(db, c.get('userId'), input));
    });
}
