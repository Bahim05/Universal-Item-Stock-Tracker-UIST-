import { z } from 'zod';
import type { MarketplaceEvent } from '../marketplace.adapter';
import type { SimulatedMarketplace } from './catalog';

// Format webhook pesanan milik marketplace tiruan. Sengaja memakai nama
// field gaya marketplace (snake_case, order_sn, model_id), bukan bentuk
// UIST, supaya terlihat bahwa adapter-lah yang menerjemahkan payload ke
// MarketplaceEvent. Shopee dan Tokopedia simulator memakai format yang sama.
export const simulatorWebhookSchema = z.object({
  shop_id: z.string().min(1),
  event_id: z.string().min(1),
  event: z.enum(['order.created', 'order.cancelled']),
  order_sn: z.string().min(1),
  items: z
    .array(
      z.object({
        item_id: z.string().min(1),
        // null untuk barang tanpa varian.
        model_id: z.string().min(1).nullable(),
        quantity: z.number().int().min(1).max(1_000_000),
      }),
    )
    .min(1)
    // Setiap barang memicu query di dalam satu transaksi, jadi jumlahnya
    // dibatasi supaya satu webhook tidak bisa membebani database.
    .max(100),
});

export type SimulatorWebhookPayload = z.infer<typeof simulatorWebhookSchema>;

// Payload yang tidak cocok melempar ZodError, yang dibalas 400 oleh error
// handler.
export function parseSimulatorWebhook(body: unknown): MarketplaceEvent {
  const payload = simulatorWebhookSchema.parse(body);
  return {
    externalShopId: payload.shop_id,
    externalEventId: payload.event_id,
    type: payload.event === 'order.created' ? 'order_created' : 'order_cancelled',
    orderRef: payload.order_sn,
    items: payload.items.map((item) => ({
      externalItemId: item.item_id,
      externalVariantId: item.model_id,
      quantity: item.quantity,
    })),
  };
}

// Cara simulator mengirim webhook ke UIST. Diisi di app.ts, supaya
// simulator tidak perlu tahu alamat server dan test bisa memberi versi
// sendiri.
export type WebhookDelivery = (
  marketplace: SimulatedMarketplace,
  payload: SimulatorWebhookPayload,
) => Promise<{ status: number; body: unknown }>;
