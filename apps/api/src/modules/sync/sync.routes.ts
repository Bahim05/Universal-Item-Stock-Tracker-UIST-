import { marketplaceSchema } from '@uist/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { parseIdParam, parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import { retryListing } from './push.service';
import { receiveWebhook } from './webhook.service';

// Penerima webhook pesanan. Dipasang di luar /api karena marketplace tidak
// membawa token login UIST; pemilik toko dicari dari isi payload. Bentuk
// body diperiksa adapter marketplace masing-masing, jadi di sini cukup
// dipastikan berupa JSON.
export function webhookRoutes(db: Db, adapters: AdapterResolver) {
  return new Hono().post('/:marketplace', async (c) => {
    const marketplace = marketplaceSchema.parse(c.req.param('marketplace'));
    const body = await parseJson(c, z.unknown());
    return c.json(await receiveWebhook(db, adapters, marketplace, body));
  });
}

// Dipasang di bawah /api (wajib login): /api/listings/:id/retry.
export function syncRoutes(db: Db, adapters: AdapterResolver) {
  return new Hono<AppEnv>().post('/listings/:id/retry', async (c) =>
    c.json(await retryListing(db, adapters, c.get('userId'), parseIdParam(c))),
  );
}
