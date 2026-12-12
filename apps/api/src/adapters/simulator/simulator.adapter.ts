import type { Db } from '../../db/client';
import type { MarketplaceAdapter } from '../marketplace.adapter';
import type { SimulatedMarketplace } from './catalog';
import * as simulator from './simulator.service';
import { parseSimulatorWebhook } from './webhook';

type SimulatorDeps = { db: Db; webOrigin: string };

// Adapter untuk marketplace tiruan. Adapter asli akan memanggil API
// marketplace lewat HTTP; simulator berjalan di proses yang sama, jadi
// adapter ini langsung memanggil service simulator.
export function createSimulatorAdapter(
  deps: SimulatorDeps,
  marketplace: SimulatedMarketplace,
): MarketplaceAdapter {
  return {
    // Halaman izin tiruan ada di frontend (dibuat di Fase 7).
    getAuthUrl: () => new URL(`/simulator/${marketplace}/izin`, deps.webOrigin).toString(),
    exchangeCode: (code) => simulator.exchangeCode(deps.db, marketplace, code),
    listItems: (shop) => simulator.listItems(deps.db, marketplace, shop),
    updateStock: (shop, item, quantity) =>
      simulator.updateStock(deps.db, marketplace, shop, item, quantity),
    parseWebhook: parseSimulatorWebhook,
  };
}
