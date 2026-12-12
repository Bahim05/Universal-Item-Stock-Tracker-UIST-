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

export interface MarketplaceAdapter {
  // Alamat halaman izin milik marketplace yang dibuka penjual.
  getAuthUrl(): string;
  // Menukar kode sekali pakai dari halaman izin dengan token toko.
  exchangeCode(code: string): Promise<AuthorizedShop>;
  // Semua barang di toko, satu objek per varian.
  listItems(shop: ShopCredentials): Promise<ExternalItem[]>;
  // Fase 4 menambahkan updateStock() untuk mendorong angka stok dan
  // parseWebhook() untuk mengubah payload pesanan menjadi event UIST.
}

// Mengembalikan adapter untuk satu marketplace. Dibuat sekali di app.ts lalu
// diteruskan ke service, supaya test bisa memberi resolver sendiri.
export type AdapterResolver = (marketplace: Marketplace) => MarketplaceAdapter;
