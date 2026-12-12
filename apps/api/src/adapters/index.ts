import { MARKETPLACE_LABELS, type Marketplace } from '@uist/shared';
import type { Db } from '../db/client';
import { AppError } from '../lib/errors';
import type { AdapterResolver } from './marketplace.adapter';
import { isSimulatedMarketplace } from './simulator/catalog';
import { createSimulatorAdapter } from './simulator/simulator.adapter';

type AdapterDeps = { db: Db; webOrigin: string };

// Untuk prototype semua marketplace dilayani simulator. Environment
// variable untuk memilih adapter baru ditambahkan bersama adapter asli,
// karena sekarang pilihannya hanya satu.
export function createAdapterResolver(deps: AdapterDeps): AdapterResolver {
  return (marketplace: Marketplace) => {
    if (!isSimulatedMarketplace(marketplace)) {
      throw new AppError(400, `${MARKETPLACE_LABELS[marketplace]} belum didukung`);
    }
    return createSimulatorAdapter(deps, marketplace);
  };
}
