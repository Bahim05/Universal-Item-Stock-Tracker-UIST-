import type { ExternalItem, Marketplace } from '@uist/shared';

// Isi awal toko tiruan. Disalin ke tabel sim_items saat toko simulator
// pertama kali dibuat, dan sengaja berupa data murni (tanpa akses database)
// supaya seed data demo di Fase 8 bisa memakainya ulang, misalnya untuk
// membuat produk UIST dengan SKU yang sama.
//
// Barangnya dagangan UMKM fiktif tanpa merek asli. Kedua toko menjual barang
// yang sama dengan ID dan stok berbeda, seperti penjual sungguhan:
// - SKU yang sama di kedua toko (KOPI-ROB-250, KOPI-ARB-250, KAOS-HTM-M,
//   KAOS-HTM-L, PCH-KRF-250) memunculkan saran pencocokan di keduanya.
// - Kopi susu ditulis dengan SKU berbeda di tiap toko, dan beberapa barang
//   tidak diberi SKU, supaya terlihat bahwa saran hanya muncul kalau SKU
//   sama persis.
// - Shopee memakai varian di dalam satu barang (seperti model_id Shopee),
//   sedangkan di Tokopedia tiap ukuran kaos adalah barang tersendiri tanpa
//   varian. Dengan begitu kedua bentuk externalVariantId ikut teruji.
//
// Foto contoh ada di apps/web/public/products; sumber dan lisensinya
// dicatat di docs/references/foto-produk.md.

export const SIMULATED_MARKETPLACES = ['shopee', 'tokopedia'] as const;

export type SimulatedMarketplace = (typeof SIMULATED_MARKETPLACES)[number];

export function isSimulatedMarketplace(
  marketplace: Marketplace,
): marketplace is SimulatedMarketplace {
  return (SIMULATED_MARKETPLACES as readonly Marketplace[]).includes(marketplace);
}

// Juga dipakai seed untuk gambar produk UIST.
export const PRODUCT_IMAGES = {
  kopiRobusta: '/products/kopi-robusta.png',
  kopiArabika: '/products/kopi-arabika.png',
  kopiSusu: '/products/kopi-susu.png',
  kaosHitam: '/products/kaos-hitam.png',
  kaosPutih: '/products/kaos-putih.png',
  pouchKraft: '/products/pouch-kraft.png',
  paperCup: '/products/paper-cup.png',
  gulaAren: '/products/gula-aren.png',
  totebag: '/products/totebag.png',
} as const;

type CatalogItem = ExternalItem;

const shopeeKaos = (
  externalItemId: string,
  color: string,
  variants: [variantId: string, size: string, stock: number][],
): CatalogItem[] =>
  variants.map(([externalVariantId, size, stock]) => ({
    externalItemId,
    externalVariantId,
    name: `Kaos Polos Katun Combed 30s ${color}`,
    variantName: size,
    sku: `KAOS-${color === 'Hitam' ? 'HTM' : 'PTH'}-${size}`,
    imageUrl: color === 'Hitam' ? PRODUCT_IMAGES.kaosHitam : PRODUCT_IMAGES.kaosPutih,
    stock,
  }));

const noVariant = (
  externalItemId: string,
  name: string,
  sku: string | null,
  stock: number,
  imageUrl: string,
): CatalogItem => ({
  externalItemId,
  externalVariantId: null,
  name,
  variantName: null,
  sku,
  imageUrl,
  stock,
});

export const SIMULATOR_CATALOG: Record<SimulatedMarketplace, readonly CatalogItem[]> = {
  shopee: [
    noVariant(
      '22014530871',
      'Kopi Bubuk Robusta Temanggung 250 g',
      'KOPI-ROB-250',
      24,
      PRODUCT_IMAGES.kopiRobusta,
    ),
    noVariant(
      '22014530872',
      'Kopi Bubuk Arabika Gayo 250 g',
      'KOPI-ARB-250',
      15,
      PRODUCT_IMAGES.kopiArabika,
    ),
    noVariant(
      '22014530873',
      'Kopi Susu Gula Aren 1 Liter',
      'KOPISUSU1L',
      8,
      PRODUCT_IMAGES.kopiSusu,
    ),
    ...shopeeKaos('22014530874', 'Hitam', [
      ['180331201', 'S', 12],
      ['180331202', 'M', 20],
      ['180331203', 'L', 18],
      ['180331204', 'XL', 6],
    ]),
    ...shopeeKaos('22014530875', 'Putih', [
      ['180331211', 'M', 10],
      ['180331212', 'L', 9],
    ]),
    noVariant(
      '22014530876',
      'Standing Pouch Kraft Zipper 250 g isi 50',
      'PCH-KRF-250',
      30,
      PRODUCT_IMAGES.pouchKraft,
    ),
    noVariant(
      '22014530877',
      'Paper Cup Kopi 8 oz isi 50',
      'CUP-8OZ-50',
      40,
      PRODUCT_IMAGES.paperCup,
    ),
    noVariant('22014530878', 'Totebag Kanvas Natural Polos', null, 5, PRODUCT_IMAGES.totebag),
  ],
  tokopedia: [
    noVariant(
      '3301827710',
      'Kopi Bubuk Robusta Temanggung 250 g',
      'KOPI-ROB-250',
      19,
      PRODUCT_IMAGES.kopiRobusta,
    ),
    noVariant(
      '3301827711',
      'Kopi Bubuk Arabika Gayo 250 g',
      'KOPI-ARB-250',
      11,
      PRODUCT_IMAGES.kopiArabika,
    ),
    noVariant(
      '3301827712',
      'Kopi Susu Gula Aren 1 Liter',
      'KOPI-SUSU-1L',
      6,
      PRODUCT_IMAGES.kopiSusu,
    ),
    noVariant(
      '3301827713',
      'Kaos Polos Katun Combed 30s Hitam - M',
      'KAOS-HTM-M',
      14,
      PRODUCT_IMAGES.kaosHitam,
    ),
    noVariant(
      '3301827714',
      'Kaos Polos Katun Combed 30s Hitam - L',
      'KAOS-HTM-L',
      11,
      PRODUCT_IMAGES.kaosHitam,
    ),
    noVariant(
      '3301827715',
      'Standing Pouch Kraft Zipper 250 g isi 50',
      'PCH-KRF-250',
      22,
      PRODUCT_IMAGES.pouchKraft,
    ),
    noVariant('3301827716', 'Paper Cup Kopi 8 oz isi 50', null, 35, PRODUCT_IMAGES.paperCup),
    noVariant('3301827717', 'Gula Aren Cair 500 ml', 'GULA-AREN-500', 9, PRODUCT_IMAGES.gulaAren),
  ],
};
