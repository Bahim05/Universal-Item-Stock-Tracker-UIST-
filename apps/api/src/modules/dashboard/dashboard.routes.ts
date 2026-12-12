import { Hono } from 'hono';
import type { Db } from '../../db/client';
import type { AppEnv } from '../../middleware/auth';
import * as service from './dashboard.service';

// Dipasang di bawah /api/dashboard.
export function dashboardRoutes(db: Db) {
  return new Hono<AppEnv>().get('/', async (c) =>
    c.json(await service.getDashboard(db, c.get('userId'))),
  );
}
