import { describe, expect, it } from 'vitest';
import { wibDate } from '../lib/wib';
import { buildDemoHistory, HISTORY_DAYS } from './demo-history';

const finalStock = [
  { sku: 'KOPI-ROB-250', stock: 42 },
  { sku: 'KOPI-ARB-250', stock: 12 },
  { sku: 'KOPI-SUSU-1L', stock: 7 },
  { sku: 'KAOS-HTM-M', stock: 9 },
  { sku: 'KAOS-HTM-L', stock: 18 },
  { sku: 'KAOS-HTM-XL', stock: 4 },
  { sku: 'PCH-KRF-250', stock: 55 },
  { sku: 'CUP-8OZ-50', stock: 45 },
  { sku: 'GULA-AREN-500', stock: 15 },
  { sku: 'TOTE-KNVS-NTR', stock: 8 },
];

describe('riwayat data demo', () => {
  const now = new Date('2026-12-13T05:00:00Z');
  const { events, today } = buildDemoHistory(finalStock, now);

  it('berakhir di stok yang diinginkan dan tidak pernah minus di tengah jalan', () => {
    for (const product of finalStock) {
      let stock = 0;
      for (const event of events.filter((e) => e.sku === product.sku)) {
        stock += event.delta;
        expect(stock, `${product.sku} pada ${event.at.toISOString()}`).toBeGreaterThanOrEqual(0);
      }
      const soldToday = today
        .filter((o) => o.sku === product.sku)
        .reduce((total, o) => total + o.quantity, 0);
      expect(stock - soldToday).toBe(product.stock);
    }
  });

  it('punya pesanan di setiap hari sebelum hari ini, di dua toko', () => {
    const orders = events.filter((e) => e.reason === 'marketplace_order');
    const days = new Set(orders.map((e) => wibDate(e.at)));
    expect(days.size).toBe(HISTORY_DAYS - 1);
    expect(days.has(wibDate(now))).toBe(false);
    expect(new Set(orders.map((e) => e.marketplace))).toEqual(new Set(['shopee', 'tokopedia']));
    expect(events.filter((e) => e.reason === 'order_cancelled')).toHaveLength(1);
  });

  it('hasilnya sama kalau dijalankan lagi', () => {
    expect(buildDemoHistory(finalStock, now).events).toEqual(events);
  });
});
