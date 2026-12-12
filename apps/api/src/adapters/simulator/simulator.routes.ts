import { marketplaceSchema } from '@uist/shared';
import { Hono } from 'hono';
import type { Db } from '../../db/client';
import { AppError } from '../../lib/errors';
import type { AppEnv } from '../../middleware/auth';
import { isSimulatedMarketplace } from './catalog';
import * as simulator from './simulator.service';

// Endpoint milik marketplace tiruan, dipanggil halaman izin simulator di
// frontend. Dipasang di bawah /api, jadi penjual harus login; di simulator,
// akun UIST sekaligus berperan sebagai akun penjual di marketplace.
export function simulatorRoutes(db: Db, webOrigin: string) {
  return new Hono<AppEnv>().post('/:marketplace/authorize', async (c) => {
    const marketplace = marketplaceSchema.parse(c.req.param('marketplace'));
    if (!isSimulatedMarketplace(marketplace)) {
      throw new AppError(400, 'Simulator hanya tersedia untuk Shopee dan Tokopedia');
    }
    return c.json(await simulator.authorize(db, webOrigin, c.get('userId'), marketplace));
  });
}
