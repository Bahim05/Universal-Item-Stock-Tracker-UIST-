import { connectionCallbackSchema, marketplaceSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './connections.service';
import { listShopItems } from './listings.service';

// Dipasang di bawah /api/connections.
export function connectionsRoutes(db: Db, adapters: AdapterResolver) {
  return new Hono<AppEnv>()
    .get('/', async (c) => c.json(await service.listConnections(db, c.get('userId'))))
    .post('/:marketplace/authorize', async (c) => {
      const marketplace = marketplaceSchema.parse(c.req.param('marketplace'));
      return c.json(await service.getAuthUrl(db, adapters, c.get('userId'), marketplace));
    })
    .post('/:marketplace/callback', async (c) => {
      const marketplace = marketplaceSchema.parse(c.req.param('marketplace'));
      const { code } = await parseJson(c, connectionCallbackSchema);
      const connection = await service.connectWithCode(
        db,
        adapters,
        c.get('userId'),
        marketplace,
        code,
      );
      return c.json(connection, 201);
    })
    .delete('/:id', async (c) => {
      await service.disconnect(db, c.get('userId'), parseIdParam(c));
      return c.body(null, 204);
    })
    .get('/:id/items', async (c) =>
      c.json(await listShopItems(db, adapters, c.get('userId'), parseIdParam(c))),
    );
}
