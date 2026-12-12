import type { Marketplace, SyncStatus } from '@uist/shared';

/*
 * DATA CONTOH untuk halaman Produk di Fase 6. Bukan data asli dan tidak
 * berasal dari API. Di Fase 7 file ini dihapus dan diganti data dari
 * GET /api/products dan GET /api/products/:id/listings.
 *
 * Isinya meniru katalog simulator (kopi, kaos, kemasan, totebag) dan sengaja
 * memuat semua keadaan yang perlu dicek tampilannya: tersinkron, gagal,
 * menunggu, stok menipis, stok habis, stok minus, dan produk belum tertaut.
 */

export type SampleCategory = { id: string; name: string };

export type SampleListing = { marketplace: Marketplace; syncStatus: SyncStatus };

export type SampleProduct = {
  id: string;
  sku: string;
  name: string;
  categoryId: string | null;
  stock: number;
  lowStockThreshold: number;
  listings: SampleListing[];
};

const kopi = '7d1f5c2a-0b6e-4c39-9a51-1f0d2e3b4a01';
const kaos = '7d1f5c2a-0b6e-4c39-9a51-1f0d2e3b4a02';
const tas = '7d1f5c2a-0b6e-4c39-9a51-1f0d2e3b4a03';

export const sampleCategories: SampleCategory[] = [
  { id: kopi, name: 'Kopi' },
  { id: kaos, name: 'Kaos' },
  { id: tas, name: 'Tas' },
];

export const sampleProducts: SampleProduct[] = [
  {
    id: 'a0000000-0000-4000-8000-000000000001',
    sku: 'KOPI-ARB-250',
    name: 'Kopi Arabika Gayo 250 g',
    categoryId: kopi,
    stock: 148,
    lowStockThreshold: 20,
    listings: [
      { marketplace: 'shopee', syncStatus: 'synced' },
      { marketplace: 'tokopedia', syncStatus: 'synced' },
    ],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000002',
    sku: 'KOPI-SUSU-1L',
    name: 'Kopi Susu Gula Aren 1 L',
    categoryId: kopi,
    stock: 12,
    lowStockThreshold: 15,
    listings: [
      { marketplace: 'shopee', syncStatus: 'synced' },
      { marketplace: 'tokopedia', syncStatus: 'failed' },
    ],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000003',
    sku: 'KAOS-HTM-M',
    name: 'Kaos Polos Hitam M',
    categoryId: kaos,
    stock: 64,
    lowStockThreshold: 10,
    listings: [
      { marketplace: 'shopee', syncStatus: 'synced' },
      { marketplace: 'tokopedia', syncStatus: 'pending' },
    ],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000004',
    sku: 'KAOS-HTM-L',
    name: 'Kaos Polos Hitam L',
    categoryId: kaos,
    stock: 0,
    lowStockThreshold: 10,
    listings: [{ marketplace: 'shopee', syncStatus: 'synced' }],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000005',
    sku: 'KAOS-PTH-XL',
    name: 'Kaos Polos Putih XL',
    categoryId: kaos,
    // Minus karena pesanan masuk saat stok sudah habis (oversell).
    stock: -2,
    lowStockThreshold: 5,
    listings: [
      { marketplace: 'shopee', syncStatus: 'synced' },
      { marketplace: 'tokopedia', syncStatus: 'synced' },
    ],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000006',
    sku: 'TOTE-KNVS-NTR',
    name: 'Totebag Kanvas Natural',
    categoryId: tas,
    stock: 1250,
    lowStockThreshold: 50,
    listings: [{ marketplace: 'tokopedia', syncStatus: 'synced' }],
  },
  {
    id: 'a0000000-0000-4000-8000-000000000007',
    sku: 'POUCH-KRF-100',
    name: 'Standing Pouch Kraft isi 100',
    categoryId: null,
    stock: 7,
    lowStockThreshold: 10,
    listings: [],
  },
];
