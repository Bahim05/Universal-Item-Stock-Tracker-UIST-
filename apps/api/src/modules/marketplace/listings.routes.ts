import { linkListingSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import * as service from './listings.service';

// Dipasang langsung di bawah /api karena memakai dua awalan:
// /api/products/:id/listings dan /api/listings/:id.
export function listingsRoutes(db: Db, adapters: AdapterResolver) {
  return new Hono<AppEnv>()
    .get('/products/:id/listings', async (c) =>
      c.json(await service.listProductListings(db, c.get('userId'), parseIdParam(c))),
    )
    .post('/products/:id/listings', async (c) => {
      const input = await parseJson(c, linkListingSchema);
      const listing = await service.linkListing(
        db,
        adapters,
        c.get('userId'),
        parseIdParam(c),
        input,
      );
      return c.json(listing, 201);
    })
    .delete('/listings/:id', async (c) => {
      await service.unlinkListing(db, c.get('userId'), parseIdParam(c));
      return c.body(null, 204);
    });
}
