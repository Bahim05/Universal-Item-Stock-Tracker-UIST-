import type { Marketplace } from '@uist/shared';
import type { AdapterResolver, MarketplaceEvent } from '../../adapters/marketplace.adapter';
import type { Db, Tx } from '../../db/client';
import { notFound } from '../../lib/errors';
import { applyStockChange, returnableOrderQuantity } from '../inventory/inventory.service';
import { findConnectionByShop } from '../marketplace/connections.service';
import { pushProductStock } from './push.service';
import * as repo from './sync.repository';

type Owner = { userId: string; connectionId: string };

// Jumlah barang yang dipesan per produk UIST. Barang yang belum ditautkan
// tidak memengaruhi stok dan hanya dihitung.
async function quantitiesByProduct(tx: Tx, owner: Owner, event: MarketplaceEvent) {
  const quantities = new Map<string, number>();
  let unlinkedItems = 0;
  for (const item of event.items) {
    const productId = await repo.findLinkedProductId(tx, owner.userId, owner.connectionId, item);
    if (!productId) {
      unlinkedItems++;
      continue;
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + item.quantity);
  }
  return { quantities, unlinkedItems };
}

// Mengubah stok semua produk di satu event. Produk diproses urut ID: dua
// pesanan bersamaan yang berisi produk A dan B selalu mengunci A dulu baru
// B, sehingga tidak bisa saling menunggu selamanya (deadlock).
async function applyEvent(tx: Tx, owner: Owner, event: MarketplaceEvent) {
  const { quantities, unlinkedItems } = await quantitiesByProduct(tx, owner, event);
  const changedProductIds: string[] = [];

  for (const [productId, quantity] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
    const delta =
      event.type === 'order_created'
        ? -quantity
        : // Pembatalan hanya mengembalikan stok yang benar-benar pernah
          // dikurangi pesanan ini, sehingga pembatalan ganda atau pembatalan
          // pesanan yang tidak dikenal tidak menaikkan stok.
          Math.min(
            quantity,
            await returnableOrderQuantity(
              tx,
              owner.userId,
              productId,
              owner.connectionId,
              event.orderRef,
            ),
          );
    if (delta === 0) continue;

    await applyStockChange(tx, {
      userId: owner.userId,
      productId,
      delta,
      reason: event.type === 'order_created' ? 'marketplace_order' : 'order_cancelled',
      connectionId: owner.connectionId,
      reference: event.orderRef,
      createdBy: null,
    });
    changedProductIds.push(productId);
  }
  return { changedProductIds, unlinkedItems };
}

// Alur webhook pesanan: terjemahkan payload, cari pemilik toko, catat event
// dan ubah stok dalam satu transaksi, lalu dorong stok baru ke toko lain.
// Kalau pemrosesan gagal, insert event ikut dibatalkan, jadi kiriman ulang
// dari marketplace akan diproses dari awal.
export async function receiveWebhook(
  db: Db,
  adapters: AdapterResolver,
  marketplace: Marketplace,
  body: unknown,
) {
  const event = adapters(marketplace).parseWebhook(body);
  const connection = await findConnectionByShop(db, marketplace, event.externalShopId);
  if (!connection) throw notFound('Toko tidak terhubung ke UIST');
  const owner = { userId: connection.userId, connectionId: connection.id };

  const result = await db.transaction(async (tx) => {
    const inserted = await repo.insertInboundEvent(tx, {
      userId: owner.userId,
      connectionId: owner.connectionId,
      externalEventId: event.externalEventId,
      eventType: event.type,
      payload: body,
    });
    // Event ini sudah pernah diproses (idempotency): stok tidak disentuh.
    if (!inserted) return undefined;
    return applyEvent(tx, owner, event);
  });
  if (!result) return { status: 'duplicate' as const };

  await Promise.all(
    result.changedProductIds.map((productId) =>
      pushProductStock(db, adapters, owner.userId, productId, {
        excludeConnectionId: owner.connectionId,
      }),
    ),
  );
  return {
    status: 'processed' as const,
    changedProducts: result.changedProductIds.length,
    unlinkedItems: result.unlinkedItems,
  };
}
