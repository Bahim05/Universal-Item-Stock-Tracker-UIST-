import { stockAdjustmentSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './inventory.service';

// Dipasang di bawah /api/products, jadi alamat lengkapnya
// /api/products/:id/stock dan /api/products/:id/movements.
export function inventoryRoutes(db: Db) {
  return new Hono<AppEnv>()
    .post('/:id/stock', async (c) => {
      const input = await parseJson(c, stockAdjustmentSchema);
      const movement = await service.adjustStock(db, c.get('userId'), parseIdParam(c), input);
      return c.json(movement, 201);
    })
    .get('/:id/movements', async (c) =>
      c.json(await service.listMovements(db, c.get('userId'), parseIdParam(c))),
    );
}
