import { changePlanSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './billing.service';

// Dipasang di bawah /api/billing.
export function billingRoutes(db: Db) {
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await service.getSummary(db, c.get('userId'))))
    .get('/plans', async (c) => c.json(await service.listPlans(db)))
    .post('/plan', async (c) => {
      const input = await parseJson(c, changePlanSchema);
      return c.json(await service.changePlan(db, c.get('userId'), input));
    });
}
