import type { ExternalItem, Marketplace } from '@uist/shared';

// Kontrak yang dipenuhi setiap marketplace (simulator sekarang, Shopee asli
// nanti). Service UIST hanya bicara lewat interface ini, jadi mengganti
// simulator dengan adapter asli tidak mengubah logika inti.

// Identitas toko yang dikirim di setiap panggilan, seperti API marketplace
// asli yang meminta shop_id dan access token.
export type ShopCredentials = {
  externalShopId: string;
  accessToken: string;
};

// Hasil menukar kode otorisasi: data toko dan token untuk memanggil API-nya.
export type AuthorizedShop = {
  externalShopId: string;
  shopName: string;
  accessToken: string;
  refreshToken: string | null;
};

// Penunjuk satu varian barang di toko. externalVariantId null untuk barang
// tanpa varian.
export type ItemRef = {
  externalItemId: string;
  externalVariantId: string | null;
};

// Event pesanan dalam bentuk standar UIST. Setiap adapter menerjemahkan
// payload webhook marketplace-nya ke bentuk ini, jadi service sync tidak
// perlu tahu format milik tiap marketplace.
export type MarketplaceEvent = {
  externalShopId: string;
  // ID unik event dari marketplace, kunci idempotency di inbound_events.
  externalEventId: string;
  type: 'order_created' | 'order_cancelled';
  // Nomor pesanan, dicatat sebagai reference di ledger stok.
  orderRef: string;
  items: (ItemRef & { quantity: number })[];
};

export interface MarketplaceAdapter {
  // Alamat halaman izin milik marketplace yang dibuka penjual.
  getAuthUrl(): string;
  // Menukar kode sekali pakai dari halaman izin dengan token toko.
  exchangeCode(code: string): Promise<AuthorizedShop>;
  // Semua barang di toko, satu objek per varian.
  listItems(shop: ShopCredentials): Promise<ExternalItem[]>;
  // Mengganti angka stok satu varian di toko. Melempar error kalau gagal;
  // pemanggil yang mencatat kegagalan itu.
  updateStock(shop: ShopCredentials, item: ItemRef, quantity: number): Promise<void>;
  // Mengubah body webhook pesanan menjadi event standar. Melempar error
  // (dibalas 400) kalau payload tidak sesuai format marketplace ini.
  parseWebhook(body: unknown): MarketplaceEvent;
}

// Mengembalikan adapter untuk satu marketplace. Dibuat sekali di app.ts lalu
// diteruskan ke service, supaya test bisa memberi resolver sendiri.
export type AdapterResolver = (marketplace: Marketplace) => MarketplaceAdapter;
