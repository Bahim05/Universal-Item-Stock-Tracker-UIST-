import type { LinkListingInput, ShopItem } from '@uist/shared';
import type { AdapterResolver } from '../../adapters/marketplace.adapter';
import type { Db } from '../../db/client';
import { violatedUniqueConstraint } from '../../db/errors';
import { LISTING_PRODUCT_CONNECTION_UNIQUE } from '../../db/schema';
import { conflict, notFound } from '../../lib/errors';
import { assertCanLinkProduct } from '../billing/billing.service';
import { findProductsBySkus, getProduct } from '../products/products.service';
import { pushListing } from '../sync/push.service';
import { getConnectionWithCredentials } from './connections.service';
import * as repo from './listings.repository';

// Kunci untuk mencocokkan barang toko dengan listing: ID barang + ID varian.
const itemKey = (externalItemId: string, externalVariantId: string | null) =>
  `${externalItemId}:${externalVariantId ?? ''}`;

async function fetchShopItems(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  connectionId: string,
) {
  const connection = await getConnectionWithCredentials(db, userId, connectionId);
  const items = await adapters(connection.marketplace).listItems({
    externalShopId: connection.externalShopId,
    accessToken: connection.accessToken,
  });
  return { connection, items };
}

// Barang di toko, masing-masing ditandai produk yang sudah tertaut dan
// saran produk dengan SKU yang sama. Saran tidak menautkan apa pun; penjual
// tetap memilih satu per satu (impor seluruh toko khusus paket Pro).
export async function listShopItems(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  connectionId: string,
): Promise<ShopItem[]> {
  const { items } = await fetchShopItems(db, adapters, userId, connectionId);
  const existing = await repo.listByConnection(db, userId, connectionId);

  const linkedByItem = new Map(
    existing.map((l) => [itemKey(l.externalItemId, l.externalVariantId), l.productId]),
  );
  // Produk yang sudah punya listing di toko ini tidak disarankan lagi,
  // karena satu produk hanya boleh punya satu listing per toko.
  const productsInShop = new Set(existing.map((l) => l.productId));

  const skus = [...new Set(items.flatMap((item) => (item.sku ? [item.sku] : [])))];
  const productIdBySku = new Map(
    (await findProductsBySkus(db, userId, skus)).map((p) => [p.sku, p.id]),
  );

  return items.map((item) => {
    const linkedProductId = linkedByItem.get(itemKey(item.externalItemId, item.externalVariantId));
    const match = item.sku ? productIdBySku.get(item.sku) : undefined;
    return {
      ...item,
      linkedProductId: linkedProductId ?? null,
      suggestedProductId: !linkedProductId && match && !productsInShop.has(match) ? match : null,
    };
  });
}

export async function linkListing(
  db: Db,
  adapters: AdapterResolver,
  userId: string,
  productId: string,
  input: LinkListingInput,
) {
  await getProduct(db, userId, productId);
  const { connection, items } = await fetchShopItems(db, adapters, userId, input.connectionId);

  // Data barang diambil dari marketplace, bukan dari request, supaya yang
  // tersimpan pasti barang yang benar-benar ada di toko.
  const item = items.find(
    (i) =>
      i.externalItemId === input.externalItemId && i.externalVariantId === input.externalVariantId,
  );
  if (!item) throw notFound('Barang tidak ditemukan di toko');

  let listing: Awaited<ReturnType<typeof repo.insertListing>>;
  try {
    // Kuota dicek dan listing disisipkan dalam satu transaksi, supaya dua
    // tautan bersamaan tidak sama-sama lolos saat kuota tinggal satu.
    // Listing yang ditolak kuota tidak pernah dibuat, jadi juga tidak
    // pernah didorong ke marketplace.
    listing = await db.transaction(async (tx) => {
      await assertCanLinkProduct(tx, userId, productId);
      // Status pending sampai push pertama di bawah selesai.
      return repo.insertListing(tx, {
        userId,
        productId,
        connectionId: connection.id,
        externalItemId: item.externalItemId,
        externalVariantId: item.externalVariantId,
        externalImageUrl: item.imageUrl,
        syncStatus: 'pending',
      });
    });
  } catch (err) {
    const constraint = violatedUniqueConstraint(err);
    if (constraint === LISTING_PRODUCT_CONNECTION_UNIQUE) {
      throw conflict(`Produk ini sudah punya listing di ${connection.shopName}`);
    }
    // Barang sudah tertaut, entah ke produk ini atau produk lain.
    if (constraint) {
      throw conflict(
        'Barang ini sudah tertaut ke produk. Lepaskan dulu tautannya kalau ingin mengganti',
      );
    }
    throw err;
  }

  // Stok di marketplace langsung diganti stok UIST, supaya angka di semua
  // toko sama sejak listing ditautkan. Hasilnya (synced atau failed) ikut
  // dikembalikan.
  const synced = await pushListing(db, adapters, userId, listing.id);
  return { ...listing, ...synced };
}

export async function listProductListings(db: Db, userId: string, productId: string) {
  await getProduct(db, userId, productId);
  return repo.listByProduct(db, userId, productId);
}

export async function unlinkListing(db: Db, userId: string, listingId: string) {
  if (!(await repo.deleteListing(db, userId, listingId))) {
    throw notFound('Listing tidak ditemukan');
  }
}
