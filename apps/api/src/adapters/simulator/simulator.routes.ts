import { marketplaceSchema, simulateOrderSchema } from '@uist/shared';
import type { Context } from 'hono';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { AppError } from '../../lib/errors';
import { parseJson } from '../../lib/validate';
import type { AppEnv } from '../../middleware/auth';
import { isSimulatedMarketplace } from './catalog';
import * as simulator from './simulator.service';
import type { WebhookDelivery } from './webhook';

function parseSimulatedMarketplace(c: Context) {
  const marketplace = marketplaceSchema.parse(c.req.param('marketplace'));
  if (!isSimulatedMarketplace(marketplace)) {
    throw new AppError(400, 'Simulator hanya tersedia untuk Shopee dan Tokopedia');
  }
  return marketplace;
}

// Endpoint milik marketplace tiruan, dipanggil halaman izin simulator dan
// tombol simulasi pesanan di frontend. Dipasang di bawah /api, jadi penjual
// harus login; di simulator, akun UIST sekaligus berperan sebagai akun
// penjual di marketplace.
export function simulatorRoutes(db: Db, webOrigin: string, deliverWebhook: WebhookDelivery) {
  return new Hono<AppEnv>()
    .post('/:marketplace/authorize', async (c) =>
      c.json(
        await simulator.authorize(db, webOrigin, c.get('userId'), parseSimulatedMarketplace(c)),
      ),
    )
    .post('/:marketplace/orders', async (c) => {
      const marketplace = parseSimulatedMarketplace(c);
      const input = await parseJson(c, simulateOrderSchema);
      const result = await simulator.placeOrder(
        db,
        deliverWebhook,
        c.get('userId'),
        marketplace,
        input,
      );
      return c.json(result, 201);
    });
}
