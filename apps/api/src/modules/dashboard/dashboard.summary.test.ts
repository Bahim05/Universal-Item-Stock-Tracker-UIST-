import { describe, expect, it } from 'vitest';
import { wibTime } from '../../lib/wib';
import { type SalesRow, summarizeSales } from './dashboard.summary';

const products = [
  { id: 'kopi', name: 'Kopi', imagePath: null, stockOnHand: 10 },
  { id: 'kaos', name: 'Kaos', imagePath: null, stockOnHand: 0 },
  { id: 'gula', name: 'Gula', imagePath: null, stockOnHand: 5 },
];

const row = (values: Partial<SalesRow>): SalesRow => ({
  createdAt: wibTime('2026-12-13', 9, 0),
  delta: -1,
  reason: 'marketplace_order',
  productId: 'kopi',
  connectionId: 'toko-a',
  reference: 'A',
  marketplace: 'shopee',
  ...values,
});

describe('ringkasan penjualan', () => {
  const summary = summarizeSales(
    [
      // Dua barang dalam satu pesanan hari ini.
      row({ delta: -2 }),
      row({ delta: -1, productId: 'kaos' }),
      // 00.30 WIB hari ini masih 17.30 UTC kemarin.
      row({ delta: -1, reference: 'B', createdAt: wibTime('2026-12-13', 0, 30) }),
      row({ delta: -4, reference: 'C', createdAt: wibTime('2026-12-12', 20, 0) }),
      row({ delta: 1, reason: 'order_cancelled', reference: 'C' }),
      // Di luar periode 7 hari.
      row({ delta: -9, createdAt: wibTime('2026-12-06', 12, 0) }),
    ],
    products,
    { today: '2026-12-13', days: 7 },
  );

  it('menghitung pesanan per nomor dan unit per hari WIB', () => {
    expect(summary.ordersToday).toBe(2);
    expect(summary.ordersYesterday).toBe(1);
    expect(summary.unitsSold).toBe(7);
    expect(summary.salesByDay).toHaveLength(7);
    expect(summary.salesByDay.at(-2)).toEqual({ date: '2026-12-12', units: { shopee: 4 } });
    expect(summary.salesByDay.at(-1)).toEqual({ date: '2026-12-13', units: { shopee: 3 } });
  });

  it('memperkirakan stok habis dan mengurutkan produk terlaris', () => {
    expect(summary.topProducts.map((p) => [p.productId, p.units])).toEqual([
      ['kopi', 6],
      ['kaos', 1],
    ]);
    // Kaos sudah habis. Kopi 10 unit dengan 6 terjual per 7 hari = 11 hari.
    // Gula tidak terjual, jadi tidak bisa diperkirakan.
    expect(summary.forecasts.map((f) => [f.productId, f.daysLeft])).toEqual([
      ['kaos', 0],
      ['kopi', 11],
    ]);
  });
});
