import type { ShopItem } from '@uist/shared';

// Nama barang beserta variannya, misalnya "Kaos Polos Hitam (M)".
export function itemLabel(item: Pick<ShopItem, 'name' | 'variantName'>): string {
  return item.variantName ? `${item.name} (${item.variantName})` : item.name;
}

// Kunci unik satu barang di toko: ID barang ditambah ID varian.
export function itemKey(item: Pick<ShopItem, 'externalItemId' | 'externalVariantId'>): string {
  return `${item.externalItemId}:${item.externalVariantId ?? ''}`;
}
